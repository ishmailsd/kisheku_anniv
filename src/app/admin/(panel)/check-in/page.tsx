"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, ScanLine } from "lucide-react";

/*
 * /admin/check-in — door tablet:
 *   - paste URL/token
 *   - search by guest name (iPhone-friendly fallback)
 *   - camera QR when BarcodeDetector is available (Chrome Android)
 * Confirm via POST /api/admin/invites/check-in.
 */

type Invite = {
  id: string;
  token: string;
  displayName: string;
  attending: string | null;
  seatsAllowed: number;
  seatsClaimed: number | null;
  guestNames?: string[];
  tableNumber: string | null;
  tableNotes: string | null;
  checkedInAt: string | null;
  checkedInCount: number;
};

export default function AdminCheckInPage() {
  const [query, setQuery] = useState("");
  const [invite, setInvite] = useState<Invite | null>(null);
  const [matches, setMatches] = useState<Invite[]>([]);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanLoopRef = useRef<number | null>(null);

  const stopCamera = () => {
    if (scanLoopRef.current) cancelAnimationFrame(scanLoopRef.current);
    scanLoopRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOn(false);
  };

  useEffect(() => () => stopCamera(), []);

  const lookup = async (raw: string) => {
    setBusy(true);
    setError("");
    setStatus("");
    setInvite(null);
    setMatches([]);
    try {
      const res = await fetch(`/api/admin/invites/lookup?q=${encodeURIComponent(raw)}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Not found.");
      setQuery(raw);
      if (json.invite) {
        setInvite(json.invite);
        setMatches([]);
      } else if (Array.isArray(json.matches) && json.matches.length > 0) {
        setMatches(json.matches);
        setStatus(`${json.matches.length} guests matched — tap the right party.`);
      } else {
        throw new Error("Not found.");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Lookup failed.");
    } finally {
      setBusy(false);
    }
  };

  const selectMatch = (party: Invite) => {
    setInvite(party);
    setMatches([]);
    setStatus("");
    setError("");
  };

  const checkIn = async () => {
    const tokenOrUrl = invite?.token || query;
    if (!tokenOrUrl) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/invites/check-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tokenOrUrl }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Check-in failed.");
      setInvite(json.invite);
      setStatus(json.message ?? "Checked in.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Check-in failed.");
    } finally {
      setBusy(false);
    }
  };

  const startCamera = async () => {
    setError("");
    const BD = (window as unknown as {
      BarcodeDetector?: new (opts: { formats: string[] }) => {
        detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue: string }>>;
      };
    }).BarcodeDetector;

    if (!BD) {
      setError("Camera scan needs Chrome on Android. Search by guest name instead.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOn(true);
      await new Promise((r) => setTimeout(r, 50));
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      const detector = new BD({ formats: ["qr_code"] });
      const tick = async () => {
        if (!videoRef.current || videoRef.current.readyState < 2) {
          scanLoopRef.current = requestAnimationFrame(tick);
          return;
        }
        try {
          const codes = await detector.detect(videoRef.current);
          if (codes[0]?.rawValue) {
            const value = codes[0].rawValue;
            stopCamera();
            await lookup(value);
            return;
          }
        } catch {
          /* keep scanning */
        }
        scanLoopRef.current = requestAnimationFrame(tick);
      };
      scanLoopRef.current = requestAnimationFrame(tick);
    } catch {
      setError("Could not open camera. Search by guest name instead.");
      stopCamera();
    }
  };

  const expected = invite ? invite.seatsClaimed ?? invite.seatsAllowed : 0;

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <header>
        <h1 className="font-serif text-3xl text-amber-200">Door check-in</h1>
        <p className="text-sm text-amber-100/50">
          Scan QR, paste ticket link, or search by guest name.
        </p>
      </header>

      <div className="glass space-y-3 rounded-2xl p-5">
        <label className="form-label" htmlFor="q">
          Ticket link, token, or name
        </label>
        <input
          id="q"
          className="form-input"
          placeholder="Aminata… or https://…/invite/…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && query.trim()) {
              e.preventDefault();
              lookup(query);
            }
          }}
          autoCapitalize="words"
          autoCorrect="off"
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy || !query.trim()}
            className="glass-btn !px-4 !py-2 !text-sm disabled:opacity-50"
            onClick={() => lookup(query)}
          >
            Look up
          </button>
          <button
            type="button"
            className="glass-btn glass-btn-white !px-4 !py-2 !text-sm"
            onClick={() => (cameraOn ? stopCamera() : startCamera())}
          >
            <span className="inline-flex items-center gap-2">
              <ScanLine size={14} />
              {cameraOn ? "Stop camera" : "Scan QR"}
            </span>
          </button>
        </div>

        {cameraOn && (
          <video
            ref={videoRef}
            className="mt-2 aspect-square w-full rounded-xl bg-black object-cover"
            muted
            playsInline
          />
        )}
      </div>

      {busy && <Loader2 className="mx-auto animate-spin text-amber-300" size={22} />}
      {error && <p className="form-error text-center">{error}</p>}
      {status && <p className="text-center text-sm text-amber-300">{status}</p>}

      {matches.length > 0 && (
        <div className="glass space-y-2 rounded-2xl p-4">
          <p className="text-[11px] uppercase tracking-widest text-amber-100/40">Matches</p>
          <ul className="divide-y divide-white/5">
            {matches.map((m) => {
              const exp = m.seatsClaimed ?? m.seatsAllowed;
              return (
                <li key={m.id}>
                  <button
                    type="button"
                    className="flex w-full flex-col items-start gap-0.5 py-3 text-left hover:bg-white/5"
                    onClick={() => selectMatch(m)}
                  >
                    <span className="font-serif text-lg text-amber-100">{m.displayName}</span>
                    <span className="text-xs text-amber-100/45">
                      {m.attending === "yes"
                        ? `Coming · ${m.checkedInCount}/${exp} in`
                        : m.attending === "no"
                          ? "Declined"
                          : "No RSVP yet"}
                      {m.tableNumber ? ` · Table ${m.tableNumber}` : ""}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {invite && (
        <div className="glass space-y-3 rounded-2xl p-5">
          <p className="font-serif text-2xl text-amber-200">{invite.displayName}</p>
          <p className="text-sm text-amber-100/60">
            RSVP: {invite.attending ?? "pending"} · {invite.checkedInCount}/{expected} in
          </p>
          <p className="text-sm text-amber-100/70">
            Table: <strong className="text-amber-200">{invite.tableNumber || "—"}</strong>
          </p>
          {invite.tableNotes && (
            <p className="text-xs text-amber-100/45">{invite.tableNotes}</p>
          )}
          <button
            type="button"
            disabled={busy || invite.attending !== "yes" || invite.checkedInCount >= expected}
            className="glass-btn w-full disabled:opacity-50"
            onClick={checkIn}
          >
            {invite.checkedInCount >= expected && invite.attending === "yes"
              ? "Already fully checked in"
              : "Confirm check-in"}
          </button>
        </div>
      )}
    </div>
  );
}
