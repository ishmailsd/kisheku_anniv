"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X, Smartphone, Loader2 } from "lucide-react";

/*
 * 3-step pledge modal (portal) — Monime only:
 *   1) Choose shares (soft goal — always allowed)
 *   2) Guest details
 *   3) Pay with Monime → redirect (guest picks Orange / Afrimoney on Monime)
 *
 * POST /api/registry/pledge → POST /api/registry/payment/initiate → redirect
 */

export interface PledgeItem {
  id: string;
  name: string;
  divisions: number;
  slotsFilled: number;
  slotsPaid: number;
  pricePerSlotSLL: number;
  pricePerSlotUSD: number;
}

interface PledgeModalProps {
  item: PledgeItem;
  onClose: () => void;
  onComplete: () => void;
}

type Step = "slots" | "details" | "pay";

/** Soft max per pledge so a single guest cannot claim absurd share counts. */
const MAX_SHARES_PER_PLEDGE = 20;

export default function PledgeModal({ item, onClose }: PledgeModalProps) {
  const [mounted, setMounted] = useState(false);
  const [step, setStep] = useState<Step>("slots");
  const goalReached = item.slotsPaid >= item.divisions;
  const [slots, setSlots] = useState(1);
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setMounted(true);
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  const amountSLL = slots * item.pricePerSlotSLL;
  const amountUSD = slots * item.pricePerSlotUSD;

  const payWithMonime = async () => {
    setLoading(true);
    setError("");
    try {
      const pledgeRes = await fetch("/api/registry/pledge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemId: item.id,
          guestName,
          guestEmail,
          guestPhone: guestPhone || undefined,
          slots,
          notes: notes || undefined,
        }),
      });
      const pledgeJson = await pledgeRes.json();
      if (!pledgeRes.ok) throw new Error(pledgeJson.error ?? "Could not create pledge.");

      const res = await fetch("/api/registry/payment/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pledgeId: pledgeJson.pledge.id }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not start payment.");
      window.location.href = json.paymentUrl;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment failed.");
      setLoading(false);
    }
  };

  if (!mounted) return null;

  const modal = (
    <>
      <div className="fixed inset-0 z-[100] bg-black/60" onClick={onClose} />
      <div className="fixed inset-x-4 top-[6vh] z-[101] mx-auto max-h-[88vh] max-w-md overflow-y-auto rounded-3xl border border-white/15 bg-[#241539] p-6 shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-widest text-amber-100/40">Contribute</p>
            <h2 className="font-serif text-2xl text-amber-200">{item.name}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-amber-100/50 hover:bg-white/10 hover:text-amber-100"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {step === "slots" && (
          <div className="space-y-4">
            <p className="text-sm text-amber-100/60">
              {goalReached
                ? "Goal reached — still accepting gifts."
                : `${item.slotsPaid} of ${item.divisions} shares confirmed`}
              {" · "}
              SLL {item.pricePerSlotSLL.toLocaleString()} (${item.pricePerSlotUSD.toLocaleString()}) each
            </p>
            <label className="form-label" htmlFor="slots">
              How many shares?
            </label>
            <input
              id="slots"
              type="number"
              min={1}
              max={MAX_SHARES_PER_PLEDGE}
              className="form-input"
              value={slots}
              onChange={(e) =>
                setSlots(Math.min(MAX_SHARES_PER_PLEDGE, Math.max(1, Number(e.target.value) || 1)))
              }
            />
            <p className="text-amber-200">
              Total: SLL {amountSLL.toLocaleString()} · ${amountUSD.toLocaleString()}
            </p>
            <button type="button" className="glass-btn w-full" onClick={() => setStep("details")}>
              Continue
            </button>
          </div>
        )}

        {step === "details" && (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              setStep("pay");
            }}
          >
            <div>
              <label className="form-label" htmlFor="guestName">
                Your name *
              </label>
              <input
                id="guestName"
                className="form-input"
                required
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
              />
            </div>
            <div>
              <label className="form-label" htmlFor="guestEmail">
                Email *
              </label>
              <input
                id="guestEmail"
                type="email"
                className="form-input"
                required
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
              />
            </div>
            <div>
              <label className="form-label" htmlFor="guestPhone">
                Phone (optional)
              </label>
              <input
                id="guestPhone"
                type="tel"
                className="form-input"
                placeholder="+232 …"
                value={guestPhone}
                onChange={(e) => setGuestPhone(e.target.value)}
              />
            </div>
            <div>
              <label className="form-label" htmlFor="notes">
                Message (optional)
              </label>
              <textarea
                id="notes"
                className="form-input"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                className="glass-btn glass-btn-white !px-4 !py-2 !text-sm"
                onClick={() => setStep("slots")}
              >
                Back
              </button>
              <button type="submit" className="glass-btn flex-1 !py-2 !text-sm">
                Continue to payment
              </button>
            </div>
          </form>
        )}

        {step === "pay" && (
          <div className="space-y-4">
            <p className="text-sm text-amber-100/70">
              {guestName} · {slots} share{slots > 1 ? "s" : ""} · SLL {amountSLL.toLocaleString()} / $
              {amountUSD.toLocaleString()}
            </p>
            <p className="text-xs text-amber-100/45">
              You&apos;ll be redirected to Monime to pay with Orange Money or Afrimoney.
            </p>

            {error && <p className="form-error">{error}</p>}

            <button
              type="button"
              disabled={loading}
              onClick={payWithMonime}
              className="glass-btn flex w-full items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : <Smartphone size={16} />}
              Pay with Monime
            </button>

            <button
              type="button"
              className="text-xs text-amber-100/40 hover:text-amber-100/70"
              onClick={() => setStep("details")}
            >
              ← Back
            </button>
          </div>
        )}
      </div>
    </>
  );

  return createPortal(modal, document.body);
}
