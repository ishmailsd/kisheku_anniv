"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { Gift, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import PledgeModal, { type PledgeItem } from "@/components/registry/PledgeModal";

/*
 * Registry section — product cards + PledgeModal (Monime only).
 * Soft goals: contribute stays open after the target; copy notes goal reached.
 * On return from Monime (?txRef=pledgeId#registry), verifies payment status.
 */

interface RegistryItem extends PledgeItem {
  description: string;
  imageUrl: string | null;
  category: string | null;
  totalPriceSLL: number;
  totalPriceUSD: number;
}

type ReturnStatus = "idle" | "checking" | "successful" | "pending" | "failed";

export default function RegistrySection() {
  const [items, setItems] = useState<RegistryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeItem, setActiveItem] = useState<RegistryItem | null>(null);
  const [returnStatus, setReturnStatus] = useState<ReturnStatus>("idle");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/registry");
      const json = await res.json();
      setItems(json.items ?? []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Handle Monime return: /?txRef=…#registry
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const txRef = params.get("txRef");
    const cancelled = params.get("pledgeCancelled");

    if (cancelled) {
      setReturnStatus("failed");
      window.history.replaceState({}, "", `${window.location.pathname}#registry`);
      return;
    }

    if (!txRef) return;

    setReturnStatus("checking");
    fetch(`/api/registry/payment/verify?txRef=${encodeURIComponent(txRef)}`)
      .then((res) => res.json())
      .then((json) => {
        const s = json.status as ReturnStatus;
        setReturnStatus(
          s === "successful" || s === "pending" || s === "failed" ? s : "pending"
        );
        if (s === "successful") load();
      })
      .catch(() => setReturnStatus("pending"))
      .finally(() => {
        window.history.replaceState({}, "", `${window.location.pathname}#registry`);
      });
  }, [load]);

  return (
    <section id="registry" className="section-wrapper" style={{ zIndex: 1 }}>
      <div className="mx-auto max-w-5xl px-6">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.7 }}
          className="mb-12 text-center"
        >
          <p className="text-xs uppercase tracking-[0.3em] text-amber-300/70 mb-3">Gift Registry</p>
          <h2 className="font-script text-5xl text-amber-200 md:text-6xl">With Grateful Hearts</h2>
          <p className="mx-auto mt-4 max-w-xl text-amber-100/60">
            Your presence is the greatest gift. If you&apos;d like to bless us further, you can
            contribute toward any of these — pay securely with Monime (Orange Money or Afrimoney).
          </p>
        </motion.div>

        {returnStatus !== "idle" && (
          <div className="glass mx-auto mb-8 flex max-w-lg items-center gap-3 rounded-2xl p-4 text-sm">
            {returnStatus === "checking" && (
              <>
                <Loader2 className="shrink-0 animate-spin text-amber-300" size={18} />
                <span className="text-amber-100/70">Confirming your payment…</span>
              </>
            )}
            {returnStatus === "successful" && (
              <>
                <CheckCircle2 className="shrink-0 text-amber-300" size={18} />
                <span className="text-amber-100">Thank you — your gift is confirmed!</span>
              </>
            )}
            {returnStatus === "pending" && (
              <>
                <Loader2 className="shrink-0 text-amber-300" size={18} />
                <span className="text-amber-100/70">
                  Payment is still processing. We&apos;ll update your shares shortly.
                </span>
              </>
            )}
            {returnStatus === "failed" && (
              <>
                <AlertCircle className="shrink-0 text-amber-200" size={18} />
                <span className="text-amber-100/70">
                  Payment was cancelled or didn&apos;t complete. You can try again anytime.
                </span>
              </>
            )}
          </div>
        )}

        {loading ? (
          <p className="py-10 text-center text-sm text-amber-100/40">Loading registry…</p>
        ) : items.length === 0 ? (
          <div className="glass mx-auto max-w-md rounded-3xl p-8 text-center">
            <Gift className="mx-auto mb-3 text-amber-300/60" size={28} />
            <p className="text-sm text-amber-100/60">The registry is being prepared — check back soon!</p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item, i) => {
              // Progress uses confirmed (PAID) shares only — abandoned checkouts don't inflate the bar.
              const progress = Math.min(
                100,
                Math.round((item.slotsPaid / Math.max(1, item.divisions)) * 100)
              );
              const goalReached = item.slotsPaid >= item.divisions;

              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-40px" }}
                  transition={{ duration: 0.6, delay: i * 0.08 }}
                  className="glass flex flex-col overflow-hidden rounded-3xl"
                >
                  <div className="relative h-44 w-full bg-white/5">
                    {item.imageUrl ? (
                      <Image src={item.imageUrl} alt={item.name} fill className="object-cover" unoptimized />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <Gift className="text-amber-300/40" size={36} />
                      </div>
                    )}
                    {item.category && (
                      <span className="absolute left-3 top-3 rounded-full border border-amber-500/40 bg-black/40 px-3 py-1 text-[10px] uppercase tracking-widest text-amber-200 backdrop-blur-sm">
                        {item.category}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col gap-3 p-5">
                    <div>
                      <h3 className="font-serif text-xl text-amber-100">{item.name}</h3>
                      <p className="mt-1 line-clamp-2 text-sm text-amber-100/55">{item.description}</p>
                    </div>

                    <p className="text-amber-200">
                      <span className="font-serif text-lg">SLL {item.totalPriceSLL.toLocaleString()}</span>
                      <span className="text-sm text-amber-100/50"> · ${item.totalPriceUSD.toLocaleString()}</span>
                    </p>

                    <div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-400 transition-all"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                      <p className="mt-1.5 text-[11px] text-amber-100/45">
                        {goalReached
                          ? "Goal reached — still accepting gifts"
                          : `${progress}% · ${item.slotsPaid} of ${item.divisions} shares · SLL ${item.pricePerSlotSLL.toLocaleString()} ($${item.pricePerSlotUSD.toLocaleString()}) per share`}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveItem(item)}
                      className="glass-btn mt-auto w-full !py-2.5 !text-sm"
                    >
                      Contribute
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {activeItem && (
        <PledgeModal
          item={activeItem}
          onClose={() => setActiveItem(null)}
          onComplete={() => {
            load();
          }}
        />
      )}
    </section>
  );
}
