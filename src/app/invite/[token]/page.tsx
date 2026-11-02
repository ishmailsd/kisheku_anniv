"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import QRCode from "react-qr-code";
import { CheckCircle2, Loader2, Ticket, Home, Gift } from "lucide-react";
import { SITE_CONFIG } from "@/lib/constants";
import { rememberInviteToken } from "@/lib/inviteStorage";

/*
 * Guest private invite — RSVP + ticket QR (same link).
 * After RSVP: countdown → homepage (cancelable) + Open celebration site.
 * Before RSVP: leaving for main site prompts “RSVP later?” confirm.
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

const COUNTDOWN_YES_SEC = 10;
const COUNTDOWN_NO_SEC = 6;

export default function InviteTicketPage() {
  const params = useParams();
  const router = useRouter();
  const token = String(params.token ?? "");
  const [invite, setInvite] = useState<Invite | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [mounted, setMounted] = useState(false);

  const [attending, setAttending] = useState<"yes" | "no" | "">("");
  const [seatsClaimed, setSeatsClaimed] = useState(1);
  const [mealPref, setMealPref] = useState("no_preference");
  const [dietary, setDietary] = useState("");
  const [message, setMessage] = useState("");

  const [countdown, setCountdown] = useState<number | null>(null);
  const [leaveHref, setLeaveHref] = useState<string | null>(null);

  useEffect(() => setMounted(true), []);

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

  // Countdown after a fresh RSVP this session
  useEffect(() => {
    if (countdown === null) return;
    if (countdown <= 0) {
      router.push("/");
      return;
    }
    const t = window.setTimeout(() => setCountdown((c) => (c === null ? null : c - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [countdown, router]);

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
      setCountdown(attending === "yes" ? COUNTDOWN_YES_SEC : COUNTDOWN_NO_SEC);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  };

  const needsRsvpGate = Boolean(invite && !invite.attending);

  const requestSiteNav = (href: string) => {
    if (needsRsvpGate) {
      setLeaveHref(href);
      return;
    }
    router.push(href);
  };

  const confirmLeaveWithoutRsvp = () => {
    if (!leaveHref) return;
    const href = leaveHref;
    setLeaveHref(null);
    router.push(href);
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

  const leaveModal =
    leaveHref && mounted
      ? createPortal(
          <>
            <div
              className="fixed inset-0 z-[100] bg-black/60"
              onClick={() => setLeaveHref(null)}
            />
            <div className="fixed inset-x-4 top-[20vh] z-[101] mx-auto max-w-sm rounded-3xl border border-white/15 bg-[#241539] p-6 shadow-2xl">
              <p className="font-serif text-xl text-amber-200">Reply later?</p>
              <p className="mt-2 text-sm text-amber-100/60">
                You haven&apos;t RSVP&apos;d yet. You can continue to the celebration site — your
                invite link stays valid, and <strong className="text-amber-100/80">Your ticket</strong>{" "}
                will appear in the menu when you&apos;re ready to reply.
              </p>
              <div className="mt-5 flex flex-col gap-2">
                <button type="button" className="glass-btn w-full" onClick={() => setLeaveHref(null)}>
                  Stay and RSVP
                </button>
                <button
                  type="button"
                  className="glass-btn glass-btn-white w-full"
                  onClick={confirmLeaveWithoutRsvp}
                >
                  Continue to site
                </button>
              </div>
            </div>
          </>,
          document.body
        )
      : null;

  return (
    <main className="relative z-10 mx-auto min-h-screen max-w-lg px-6 py-12">
      <nav
        className="mb-8 flex flex-wrap items-center justify-center gap-2 text-sm"
        aria-label="Invite shortcuts"
      >
        <button
          type="button"
          onClick={() => requestSiteNav("/")}
          className="glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-amber-100/80 transition-colors hover:text-amber-100"
        >
          <Home size={14} aria-hidden />
          Celebration site
        </button>
        <button
          type="button"
          onClick={() => requestSiteNav("/#details")}
          className="glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-amber-100/80 transition-colors hover:text-amber-100"
        >
          Details
        </button>
        <button
          type="button"
          onClick={() => requestSiteNav("/#registry")}
          className="glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-amber-100/80 transition-colors hover:text-amber-100"
        >
          <Gift size={14} aria-hidden />
          Registry
        </button>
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

      {countdown !== null && (
        <div className="glass mb-8 space-y-3 rounded-3xl p-6 text-center">
          <p className="font-serif text-xl text-amber-200">
            {invite.attending === "yes" ? "You're on the list" : "Reply saved"}
          </p>
          <p className="text-sm text-amber-100/60">
            {invite.attending === "yes"
              ? "Your entry QR is below. Explore our story, details & gifts on the celebration site."
              : "You can still browse the celebration site anytime."}
          </p>
          <p className="text-xs text-amber-100/45">
            Opening celebration site in {countdown}…
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
            <button
              type="button"
              className="glass-btn !px-5 !py-2.5 !text-sm"
              onClick={() => {
                setCountdown(null);
                router.push("/");
              }}
            >
              Open celebration site
            </button>
            <button
              type="button"
              className="glass-btn glass-btn-white !px-5 !py-2.5 !text-sm"
              onClick={() => setCountdown(null)}
            >
              {invite.attending === "yes" ? "Stay on ticket" : "Stay here"}
            </button>
          </div>
        </div>
      )}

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
          {countdown === null && invite.attending === "yes" && (
            <button
              type="button"
              className="glass-btn !px-5 !py-2.5 !text-sm"
              onClick={() => router.push("/")}
            >
              Open celebration site
            </button>
          )}
          <p className="max-w-[14rem] break-all text-[10px] text-amber-100/35">{invite.ticketUrl}</p>
          {invite.checkedIn && (
            <p className="text-xs text-amber-300/80">
              Checked in ({invite.checkedInCount})
            </p>
          )}
        </div>
      )}

      {invite.attending === "no" && countdown === null && (
        <div className="glass mb-8 space-y-3 rounded-3xl p-6 text-center">
          <p className="font-serif text-xl text-amber-200">We&apos;ll miss you</p>
          <p className="mt-2 text-sm text-amber-100/55">
            Your decline is recorded. You can change your reply below if plans change.
          </p>
          <button
            type="button"
            className="glass-btn !px-5 !py-2.5 !text-sm"
            onClick={() => router.push("/")}
          >
            Open celebration site
          </button>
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
        This page is your invitation &amp; ticket. Use{" "}
        <span className="text-amber-100/55">Your ticket</span> in the celebration site menu to return
        here.
      </p>

      {leaveModal}
    </main>
  );
}
