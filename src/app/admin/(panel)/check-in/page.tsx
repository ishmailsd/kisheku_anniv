"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Loader2, ScanLine } from "lucide-react";

/*
 * /admin/check-in — door tablet (admin + usher):
 *   - paste URL/token, name search, camera QR (Chrome Android)
 *   - read-only roster with RSVP / table / door filters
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

type RsvpFilter = "all" | "yes" | "no" | "pending";
type DoorFilter = "all" | "in" | "not_in" | "partial";

const RSVP_FILTERS: { id: RsvpFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "yes", label: "Coming" },
  { id: "no", label: "Not coming" },
  { id: "pending", label: "No reply" },
];

const DOOR_FILTERS: { id: DoorFilter; label: string }[] = [
  { id: "all", label: "All door" },
  { id: "in", label: "Fully in" },
  { id: "partial", label: "Partial" },
  { id: "not_in", label: "Not in yet" },
];

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        active
          ? "rounded-full border border-amber-500/50 bg-amber-500/20 px-3 py-1 text-xs text-amber-200"
          : "rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-amber-100/50 hover:border-white/20 hover:text-amber-100/70"
      }
    >
      {children}
    </button>
  );
}

function expectedSeats(inv: Invite) {
  return inv.seatsClaimed ?? inv.seatsAllowed;
}

function doorState(inv: Invite): "in" | "partial" | "not_in" {
  const exp = expectedSeats(inv);
  if (inv.checkedInCount <= 0) return "not_in";
  if (inv.checkedInCount >= exp) return "in";
  return "partial";
}

export default function AdminCheckInPage() {
  const [query, setQuery] = useState("");
  const [invite, setInvite] = useState<Invite | null>(null);
  const [matches, setMatches] = useState<Invite[]>([]);
  const [roster, setRoster] = useState<Invite[]>([]);
  const [rosterLoading, setRosterLoading] = useState(true);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [rsvpFilter, setRsvpFilter] = useState<RsvpFilter>("yes");
  const [tableFilter, setTableFilter] = useState<string>("all");
  const [doorFilter, setDoorFilter] = useState<DoorFilter>("all");
  const [rosterSearch, setRosterSearch] = useState("");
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

  const loadRoster = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/invites/roster");
      const json = await res.json();
      if (res.ok) setRoster(json.invites ?? []);
    } catch {
      /* non-fatal */
    } finally {
      setRosterLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRoster();
    const t = setInterval(loadRoster, 30_000);
    return () => clearInterval(t);
  }, [loadRoster]);

  const tableOptions = useMemo(() => {
    const set = new Set<string>();
    for (const inv of roster) {
      const t = inv.tableNumber?.trim();
      if (t) set.add(t);
    }
    return [...set].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }, [roster]);

  const filteredRoster = useMemo(() => {
    const q = rosterSearch.trim().toLowerCase();
    return roster.filter((inv) => {
      if (rsvpFilter === "yes" && inv.attending !== "yes") return false;
      if (rsvpFilter === "no" && inv.attending !== "no") return false;
      if (rsvpFilter === "pending" && inv.attending != null) return false;

      const tableKey = inv.tableNumber?.trim() || "Unassigned";
      if (tableFilter === "unassigned" && inv.tableNumber?.trim()) return false;
      if (tableFilter !== "all" && tableFilter !== "unassigned" && tableKey !== tableFilter) {
        return false;
      }

      const door = doorState(inv);
      if (doorFilter === "in" && door !== "in") return false;
      if (doorFilter === "partial" && door !== "partial") return false;
      if (doorFilter === "not_in" && door !== "not_in") return false;

      if (q) {
        const hay = `${inv.displayName} ${(inv.guestNames ?? []).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [roster, rsvpFilter, tableFilter, doorFilter, rosterSearch]);

  const stats = useMemo(() => {
    const coming = roster.filter((r) => r.attending === "yes");
    let inCount = 0;
    let notIn = 0;
    let partial = 0;
    for (const r of coming) {
      const d = doorState(r);
      if (d === "in") inCount += 1;
      else if (d === "partial") partial += 1;
      else notIn += 1;
    }
    return { coming: coming.length, inCount, notIn, partial, total: roster.length };
  }, [roster]);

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

  const selectParty = (party: Invite) => {
    setInvite(party);
    setMatches([]);
    setQuery(party.displayName);
    setStatus("");
    setError("");
    // Scroll to action card
    window.scrollTo({ top: 0, behavior: "smooth" });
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
      await loadRoster();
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

  const expected = invite ? expectedSeats(invite) : 0;

  return (
    <div className="mx-auto max-w-lg space-y-6 md:max-w-2xl">
      <header>
        <h1 className="font-serif text-3xl text-amber-200">Door check-in</h1>
        <p className="text-sm text-amber-100/50">
          Scan QR, search by name, or pick from the roster below.
        </p>
        <p className="mt-1 text-xs text-amber-100/40">
          Coming {stats.coming} · In {stats.inCount}
          {stats.partial > 0 ? ` · Partial ${stats.partial}` : ""} · Waiting {stats.notIn}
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
              const exp = expectedSeats(m);
              return (
                <li key={m.id}>
                  <button
                    type="button"
                    className="flex w-full flex-col items-start gap-0.5 py-3 text-left hover:bg-white/5"
                    onClick={() => selectParty(m)}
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

      {/* Read-only roster — ushers + admins */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-serif text-xl text-amber-200">Guest roster</h2>
          <button
            type="button"
            className="text-xs text-amber-300/80 underline"
            onClick={() => {
              setRosterLoading(true);
              loadRoster();
            }}
          >
            Refresh
          </button>
        </div>

        <div className="glass space-y-3 rounded-2xl p-4">
          <div className="flex flex-wrap gap-2">
            {RSVP_FILTERS.map((f) => (
              <Chip key={f.id} active={rsvpFilter === f.id} onClick={() => setRsvpFilter(f.id)}>
                {f.label}
              </Chip>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Chip active={tableFilter === "all"} onClick={() => setTableFilter("all")}>
              All tables
            </Chip>
            <Chip
              active={tableFilter === "unassigned"}
              onClick={() => setTableFilter("unassigned")}
            >
              Unassigned
            </Chip>
            {tableOptions.map((t) => (
              <Chip key={t} active={tableFilter === t} onClick={() => setTableFilter(t)}>
                Table {t}
              </Chip>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {DOOR_FILTERS.map((f) => (
              <Chip key={f.id} active={doorFilter === f.id} onClick={() => setDoorFilter(f.id)}>
                {f.label}
              </Chip>
            ))}
          </div>
          <input
            className="form-input"
            placeholder="Filter roster by name…"
            value={rosterSearch}
            onChange={(e) => setRosterSearch(e.target.value)}
          />
          <p className="text-xs text-amber-100/40">
            Showing {filteredRoster.length} of {roster.length}
          </p>
        </div>

        {rosterLoading ? (
          <Loader2 className="animate-spin text-amber-300" size={20} />
        ) : filteredRoster.length === 0 ? (
          <p className="text-sm text-amber-100/40">No guests match these filters.</p>
        ) : (
          <div className="glass overflow-hidden rounded-2xl">
            <ul className="max-h-[28rem] divide-y divide-white/5 overflow-y-auto">
              {filteredRoster.map((r) => {
                const exp = expectedSeats(r);
                const door = doorState(r);
                return (
                  <li key={r.id}>
                    <button
                      type="button"
                      className="flex w-full items-start justify-between gap-3 px-4 py-3 text-left hover:bg-white/5"
                      onClick={() => selectParty(r)}
                    >
                      <span>
                        <span className="block font-serif text-base text-amber-100">
                          {r.displayName}
                        </span>
                        <span className="text-xs text-amber-100/45">
                          {r.attending === "yes"
                            ? "Coming"
                            : r.attending === "no"
                              ? "Declined"
                              : "Pending"}
                          {r.tableNumber ? ` · Table ${r.tableNumber}` : " · No table"}
                        </span>
                      </span>
                      <span
                        className={
                          door === "in"
                            ? "shrink-0 rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[11px] text-amber-200"
                            : door === "partial"
                              ? "shrink-0 rounded-full border border-amber-500/25 bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-100/70"
                              : "shrink-0 rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-amber-100/40"
                        }
                      >
                        {door === "in"
                          ? `In ${r.checkedInCount}/${exp}`
                          : door === "partial"
                            ? `Partial ${r.checkedInCount}/${exp}`
                            : r.attending === "yes"
                              ? `0/${exp}`
                              : "—"}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
