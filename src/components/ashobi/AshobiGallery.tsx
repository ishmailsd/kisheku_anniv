"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

/*
 * Ashobi gallery — Henna Night + The Dance.
 * Loads real GCS media via GET /api/ashobi/content when available;
 * falls back to thematic placeholders until admin uploads.
 */

type Tab = "henna" | "dance";

interface MediaItem {
  type: "image" | "video";
  src: string;
  poster?: string;
  caption: string;
  storagePath?: string;
}

const PLACEHOLDER_MEDIA: Record<Tab, MediaItem[]> = {
  henna: [
    {
      type: "image",
      src: "https://images.unsplash.com/photo-1753597500229-d2534c9a01f8?w=800&q=80",
      caption: "Intricate henna on the palms",
    },
    {
      type: "image",
      src: "https://images.unsplash.com/photo-1712193040462-6bc6d753aa89?w=800&q=80",
      caption: "Mehndi with bangles",
    },
    {
      type: "video",
      src: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
      poster: "https://images.unsplash.com/photo-1771992230380-bc023f41771e?w=800&q=80",
      caption: "Henna night atmosphere (placeholder clip)",
    },
    {
      type: "image",
      src: "https://images.unsplash.com/photo-1771992230380-bc023f41771e?w=800&q=80",
      caption: "Bridal henna & florals",
    },
    {
      type: "image",
      src: "https://images.unsplash.com/photo-1762950350005-1b235449a4af?w=800&q=80",
      caption: "Fresh mehndi detail",
    },
    {
      type: "image",
      src: "https://images.unsplash.com/photo-1606800052052-a08af7148866?w=800&q=80",
      caption: "Hands adorned for the evening",
    },
  ],
  dance: [
    {
      type: "image",
      src: "https://images.unsplash.com/photo-1547153760-18fc86374405?w=800&q=80",
      caption: "Costume dance in full colour",
    },
    {
      type: "video",
      src: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
      poster: "https://images.unsplash.com/photo-1504609773096-104ff2c73ba4?w=800&q=80",
      caption: "Ashobi dance energy (placeholder clip)",
    },
    {
      type: "image",
      src: "https://images.unsplash.com/photo-1504609773096-104ff2c73ba4?w=800&q=80",
      caption: "Celebration on the dance floor",
    },
    {
      type: "image",
      src: "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=800&q=80",
      caption: "Matching fabrics & joy",
    },
    {
      type: "image",
      src: "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=800&q=80",
      caption: "Guests in traditional dress",
    },
    {
      type: "image",
      src: "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?w=800&q=80",
      caption: "Into the night",
    },
  ],
};

const TABS: { value: Tab; label: string; blurb: string }[] = [
  { value: "henna", label: "Henna Night", blurb: "An intimate evening of henna, music, and tradition." },
  { value: "dance", label: "The Dance", blurb: "Matching Ashobi, one dance floor, endless joy." },
];

export default function AshobiGallery() {
  const [tab, setTab] = useState<Tab>("henna");
  const [henna, setHenna] = useState<MediaItem[]>(PLACEHOLDER_MEDIA.henna);
  const [dance, setDance] = useState<MediaItem[]>(PLACEHOLDER_MEDIA.dance);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/ashobi/content");
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? "Could not load gallery.");
        if (cancelled) return;
        const h = (json.henna ?? []) as MediaItem[];
        const d = (json.dance ?? []) as MediaItem[];
        if (h.length + d.length > 0) {
          setHenna(h.length ? h : PLACEHOLDER_MEDIA.henna);
          setDance(d.length ? d : PLACEHOLDER_MEDIA.dance);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load gallery.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const activeTab = TABS.find((t) => t.value === tab)!;
  const media = tab === "henna" ? henna : dance;
  const tabIsPlaceholder = media.every((m) => !m.storagePath);

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
      <motion.header
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7 }}
        className="mb-10 text-center"
      >
        <p className="mb-3 text-xs uppercase tracking-[0.3em] text-amber-300/70">Private Celebration</p>
        <h1 className="font-script text-5xl text-amber-200 sm:text-6xl">Ashobi</h1>
        <p className="mx-auto mt-4 max-w-lg text-sm text-amber-100/60 sm:text-base">
          Welcome to our inner circle. Photos and clips from the Henna Night and the Ashobi Dance
          live here.
        </p>
        {tabIsPlaceholder && !loading && (
          <p className="mx-auto mt-3 inline-block rounded-full border border-amber-500/30 bg-amber-500/10 px-4 py-1 text-[11px] text-amber-200/70">
            Preview placeholders — real media appears once uploaded by the couple
          </p>
        )}
        {error && <p className="mt-3 text-sm text-red-300/80">{error}</p>}
      </motion.header>

      <div className="mb-3 flex justify-center gap-2" role="tablist" aria-label="Ashobi sections">
        {TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={tab === t.value}
            onClick={() => setTab(t.value)}
            className={cn(
              "rounded-full border px-5 py-2 font-serif text-sm tracking-wide transition-colors sm:px-6",
              tab === t.value
                ? "border-amber-500/50 bg-amber-500/20 text-amber-200"
                : "border-white/10 bg-white/5 text-amber-100/50 hover:text-amber-100"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      <p className="mb-8 text-center text-sm italic text-amber-100/45">{activeTab.blurb}</p>

      {loading ? (
        <p className="py-16 text-center text-sm text-amber-100/40">Loading gallery…</p>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            role="tabpanel"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.4 }}
            className="columns-1 gap-4 sm:columns-2 lg:columns-3 [&>*]:mb-4"
          >
            {media.map((item) => (
              <figure
                key={item.storagePath ?? item.src}
                className="glass break-inside-avoid overflow-hidden rounded-2xl"
              >
                {item.type === "image" ? (
                  <Image
                    src={item.src}
                    alt={item.caption || "Ashobi photo"}
                    width={600}
                    height={600}
                    className="h-auto w-full object-cover"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    unoptimized
                  />
                ) : (
                  <video
                    src={item.src}
                    poster={item.poster}
                    controls
                    playsInline
                    preload="metadata"
                    className="h-auto w-full"
                    aria-label={item.caption || "Ashobi video"}
                  />
                )}
                {item.caption ? (
                  <figcaption className="px-4 py-2.5 text-xs text-amber-100/50">{item.caption}</figcaption>
                ) : null}
              </figure>
            ))}
          </motion.div>
        </AnimatePresence>
      )}

      <div className="mt-12 text-center">
        <Link href="/" className="text-sm text-amber-100/40 hover:text-amber-100/70">
          ← Back to the invitation
        </Link>
      </div>
    </div>
  );
}
