"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import QRCode from "react-qr-code";
import { CheckCircle2, Copy, Check, Loader2, Ticket, Home, Gift } from "lucide-react";
import { SITE_CONFIG } from "@/lib/constants";
import { rememberInviteToken } from "@/lib/inviteStorage";

/*
 * Guest private invite — RSVP + ticket QR (same link).
 * Public; no admin session. Token is the credential.
 * Remembers token in localStorage so the main site can link “Your ticket”.
 * “Copy ticket link” — for door staff on iPhone who paste into /admin/check-in
 * instead of camera-scanning the QR (which opens the invite in the browser).
 */

type Invite = {
  token: string;
  displayName: string;
  seatsAllowed: number;
  attending: string | null;
  seatsClaimed: number | null;
  guestNames: string[];
  mealPref: string | null;
  dietary: string | null;
  message: string | null;
  tableNumber: string | null;
  checkedIn: boolean;
  checkedInCount: number;
  ticketUrl: string;
};

export default function InviteTicketPage() {
  const params = useParams();
  const token = String(params.token ?? "");
  const [invite, setInvite] = useState<Invite | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [attending, setAttending] = useState<"yes" | "no" | "">("");
  const [seatsClaimed, setSeatsClaimed] = useState(1);
  const [mealPref, setMealPref] = useState("no_preference");
  const [dietary, setDietary] = useState("");
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);

  const copyTicketUrl = async () => {
    if (!invite?.ticketUrl) return;
    try {
      await navigator.clipboard.writeText(invite.ticketUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for older WebViews: select via prompt
      window.prompt("Copy this ticket link:", invite.ticketUrl);
    }
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/invite/${encodeURIComponent(token)}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Invite not found.");
      const inv = json.invite as Invite;
      setInvite(inv);
      rememberInviteToken(inv.token);
      if (inv.attending === "yes" || inv.attending === "no") setAttending(inv.attending);
      setSeatsClaimed(inv.seatsClaimed ?? inv.seatsAllowed);
      setMealPref(inv.mealPref ?? "no_preference");
      setDietary(inv.dietary ?? "");
      setMessage(inv.message ?? "");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load invite.");
      setInvite(null);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) load();
  }, [token, load]);

  const submitRsvp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!attending) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`/api/invite/${encodeURIComponent(token)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attending,
          seatsClaimed: attending === "yes" ? seatsClaimed : undefined,
          mealPref: attending === "yes" ? mealPref : undefined,
          dietary: attending === "yes" ? dietary || undefined : undefined,
          message: message || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not save RSVP.");
      setInvite(json.invite);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6">
        <Loader2 className="animate-spin text-amber-300" size={28} />
      </main>
    );
  }

  if (!invite) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center">
        <Ticket className="text-amber-300/50" size={32} />
        <p className="font-serif text-2xl text-amber-200">Invite not found</p>
        <p className="text-sm text-amber-100/50">{error || "This link may be invalid."}</p>
        <Link href="/" className="mt-4 text-sm text-amber-200/80 underline-offset-2 hover:underline">
          Go to celebration site
        </Link>
      </main>
    );
  }

  const showTicket = invite.attending === "yes";

  return (
    <main className="relative z-10 mx-auto min-h-screen max-w-lg px-6 py-12">
      <nav
        className="mb-8 flex flex-wrap items-center justify-center gap-2 text-sm"
        aria-label="Invite shortcuts"
      >
        <Link
          href="/"
          className="glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-amber-100/80 transition-colors hover:text-amber-100"
        >
          <Home size={14} aria-hidden />
          Celebration site
        </Link>
        <Link
          href="/#details"
          className="glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-amber-100/80 transition-colors hover:text-amber-100"
        >
          Details
        </Link>
        <Link
          href="/#registry"
          className="glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-amber-100/80 transition-colors hover:text-amber-100"
        >
          <Gift size={14} aria-hidden />
          Registry
        </Link>
      </nav>

      <div className="mb-8 text-center">
        <p className="font-script text-4xl text-amber-200">{SITE_CONFIG.couple.combinedName}</p>
        <p className="mt-2 text-xs uppercase tracking-[0.25em] text-amber-100/45">
          {SITE_CONFIG.event.anniversary} year celebration
        </p>
        <p className="mt-4 font-serif text-2xl text-amber-100">{invite.displayName}</p>
        <p className="mt-1 text-sm text-amber-100/55">
          {SITE_CONFIG.event.displayDate} · {SITE_CONFIG.event.venue.shortName}
        </p>
        <p className="text-sm text-amber-100/45">
          Up to {invite.seatsAllowed} guest{invite.seatsAllowed > 1 ? "s" : ""} on this invite
        </p>
      </div>

      {showTicket && (
        <div className="glass mb-8 flex flex-col items-center gap-4 rounded-3xl p-6 text-center">
          <CheckCircle2 className="text-amber-300" size={28} />
          <p className="font-serif text-xl text-amber-200">Your ticket</p>
          <p className="text-sm text-amber-100/55">
            Show this QR at the door
            {invite.tableNumber ? ` · Table ${invite.tableNumber}` : ""}
          </p>
          <div className="rounded-2xl bg-white p-4">
            <QRCode value={invite.ticketUrl} size={180} level="M" />
          </div>
          <button
            type="button"
            onClick={copyTicketUrl}
            className="inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-sm text-amber-200 hover:bg-amber-500/20"
          >
            {copied ? <Check size={16} /> : <Copy size={16} />}
            {copied ? "Copied" : "Copy ticket link"}
          </button>
          <p className="max-w-xs text-xs text-amber-100/40">
            Door on iPhone? Copy this link and paste it into check-in (camera scan opens the invite
            instead of checking you in).
          </p>
          <p className="max-w-[14rem] break-all text-[10px] text-amber-100/35">{invite.ticketUrl}</p>
          {invite.checkedIn && (
            <p className="text-xs text-amber-300/80">
              Checked in ({invite.checkedInCount})
            </p>
          )}
        </div>
      )}

      {invite.attending === "no" && (
        <div className="glass mb-8 rounded-3xl p-6 text-center">
          <p className="font-serif text-xl text-amber-200">We&apos;ll miss you</p>
          <p className="mt-2 text-sm text-amber-100/55">
            Your decline is recorded. You can change your reply below if plans change.
          </p>
        </div>
      )}

      <form onSubmit={submitRsvp} className="glass space-y-4 rounded-3xl p-6">
        <p className="text-[11px] uppercase tracking-widest text-amber-100/40">
          {invite.attending ? "Update RSVP" : "RSVP"}
        </p>

        <div className="flex gap-2">
          {(
            [
              { val: "yes" as const, label: "Joyfully accept" },
              { val: "no" as const, label: "Regretfully decline" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.val}
              type="button"
              onClick={() => setAttending(opt.val)}
              className={`flex-1 rounded-xl border px-3 py-2.5 text-sm transition-colors ${
                attending === opt.val
                  ? "border-amber-500/50 bg-amber-500/20 text-amber-200"
                  : "border-white/10 text-amber-100/55 hover:bg-white/5"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {attending === "yes" && (
          <>
            <div>
              <label className="form-label" htmlFor="seats">
                Number attending (max {invite.seatsAllowed})
              </label>
              <select
                id="seats"
                className="form-input"
                value={seatsClaimed}
                onChange={(e) => setSeatsClaimed(Number(e.target.value))}
              >
                {Array.from({ length: invite.seatsAllowed }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="form-label" htmlFor="meal">
                Meal preference
              </label>
              <select
                id="meal"
                className="form-input"
                value={mealPref}
                onChange={(e) => setMealPref(e.target.value)}
              >
                <option value="chicken">Chicken</option>
                <option value="fish">Fish</option>
                <option value="vegetarian">Vegetarian</option>
                <option value="vegan">Vegan</option>
                <option value="no_preference">No preference</option>
              </select>
            </div>
            <div>
              <label className="form-label" htmlFor="dietary">
                Dietary notes
              </label>
              <input
                id="dietary"
                className="form-input"
                value={dietary}
                onChange={(e) => setDietary(e.target.value)}
              />
            </div>
          </>
        )}

        <div>
          <label className="form-label" htmlFor="message">
            Message (optional)
          </label>
          <textarea
            id="message"
            className="form-input"
            rows={2}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
        </div>

        {error && <p className="form-error">{error}</p>}

        <button type="submit" disabled={!attending || saving} className="glass-btn w-full disabled:opacity-50">
          {saving ? "Saving…" : invite.attending ? "Update reply" : "Send RSVP"}
        </button>
      </form>

      <p className="mt-8 text-center text-xs text-amber-100/40">
        This page is your invitation &amp; ticket.{" "}
        <Link href="/" className="text-amber-200/70 underline-offset-2 hover:underline">
          Browse the celebration site
        </Link>
        {" — "}use <span className="text-amber-100/55">Your ticket</span> in the menu to return here.
      </p>
    </main>
  );
}
