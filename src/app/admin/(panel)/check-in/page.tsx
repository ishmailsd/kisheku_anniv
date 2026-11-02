"use client";

import { useEffect, useRef, useState } from "react";
import { ClipboardPaste, Loader2, ScanLine } from "lucide-react";

/*
 * /admin/check-in — door tablet: paste URL/token or use camera (BarcodeDetector when available).
 * Confirm check-in via POST /api/admin/invites/check-in.
 */

type Invite = {
  id: string;
  token: string;
  displayName: string;
  attending: string | null;
  seatsAllowed: number;
  seatsClaimed: number | null;
  tableNumber: string | null;
  tableNotes: string | null;
  checkedInAt: string | null;
  checkedInCount: number;
};

export default function AdminCheckInPage() {
  const [query, setQuery] = useState("");
  const [invite, setInvite] = useState<Invite | null>(null);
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
    try {
      const res = await fetch(`/api/admin/invites/lookup?q=${encodeURIComponent(raw)}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Not found.");
      setInvite(json.invite);
      setQuery(raw);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Lookup failed.");
    } finally {
      setBusy(false);
    }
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
    // BarcodeDetector is available on Chrome Android — ideal for door phones.
    const BD = (window as unknown as { BarcodeDetector?: new (opts: { formats: string[] }) => {
      detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue: string }>>;
    } }).BarcodeDetector;

    if (!BD) {
      setError("Camera scan needs Chrome on Android. Paste the ticket URL instead.");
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
      setError("Could not open camera. Paste the ticket URL instead.");
      stopCamera();
    }
  };

  const expected = invite ? invite.seatsClaimed ?? invite.seatsAllowed : 0;

  const pasteAndLookup = async () => {
    setError("");
    try {
      const text = (await navigator.clipboard.readText()).trim();
      if (!text) {
        setError("Clipboard is empty — copy the ticket link from the guest’s phone first.");
        return;
      }
      setQuery(text);
      await lookup(text);
    } catch {
      setError("Could not read clipboard. Long-press the field and Paste, then Look up.");
    }
  };

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <header>
        <h1 className="font-serif text-3xl text-amber-200">Door check-in</h1>
        <p className="text-sm text-amber-100/50">
          Scan guest QR (Android Chrome) or paste their ticket link (best on iPhone).
        </p>
      </header>

      <div className="glass space-y-3 rounded-2xl p-5">
        <label className="form-label" htmlFor="q">
          Ticket URL or token
        </label>
        <input
          id="q"
          className="form-input"
          placeholder="https://…/invite/… or paste token"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          inputMode="url"
          autoCapitalize="off"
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
            disabled={busy}
            className="glass-btn glass-btn-white !px-4 !py-2 !text-sm disabled:opacity-50"
            onClick={pasteAndLookup}
          >
            <span className="inline-flex items-center gap-2">
              <ClipboardPaste size={14} />
              Paste & look up
            </span>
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
          <video ref={videoRef} className="mt-2 aspect-square w-full rounded-xl bg-black object-cover" muted playsInline />
        )}
      </div>

      {busy && <Loader2 className="mx-auto animate-spin text-amber-300" size={22} />}
      {error && <p className="form-error text-center">{error}</p>}
      {status && <p className="text-center text-sm text-amber-300">{status}</p>}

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
