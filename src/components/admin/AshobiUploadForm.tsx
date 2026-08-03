"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Loader2, Trash2, Upload } from "lucide-react";
import { cn } from "@/lib/utils";

/*
 * Admin Ashobi media manager — upload to GCS ashobi/henna|dance via /api/admin/upload,
 * list/delete via /api/admin/ashobi-content.
 */

type Section = "henna" | "dance";

interface MediaRow {
  storagePath: string;
  publicUrl: string;
  mediaType: "image" | "video";
  caption: string;
  posterUrl: string | null;
  section: Section;
  updated: string;
}

async function captureVideoPoster(file: File): Promise<Blob | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";
    video.muted = true;
    video.playsInline = true;
    video.src = url;
    const cleanup = () => URL.revokeObjectURL(url);
    video.onloadeddata = () => {
      video.currentTime = Math.min(0.5, (video.duration || 1) / 4);
    };
    video.onseeked = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 360;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          cleanup();
          resolve(null);
          return;
        }
        ctx.drawImage(video, 0, 0);
        canvas.toBlob(
          (b) => {
            cleanup();
            resolve(b);
          },
          "image/jpeg",
          0.85
        );
      } catch {
        cleanup();
        resolve(null);
      }
    };
    video.onerror = () => {
      cleanup();
      resolve(null);
    };
  });
}

export default function AshobiUploadForm() {
  const [section, setSection] = useState<Section>("henna");
  const [items, setItems] = useState<MediaRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [caption, setCaption] = useState("");
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/ashobi-content?section=all");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not load media.");
      setItems(json.items ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Load failed.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const onUpload = async (file: File) => {
    setUploading(true);
    setError("");
    setMsg("");
    try {
      const fd = new FormData();
      fd.set("file", file);
      fd.set("folder", `ashobi/${section}`);
      if (caption.trim()) fd.set("caption", caption.trim());
      if (file.type.startsWith("video/")) {
        const poster = await captureVideoPoster(file);
        if (poster) fd.set("thumbnail", poster, "poster.jpg");
      }
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Upload failed.");
      setCaption("");
      setMsg(`Uploaded to ${section}.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const remove = async (item: MediaRow) => {
    if (!window.confirm("Delete this media from Ashobi?")) return;
    setError("");
    try {
      const res = await fetch("/api/admin/ashobi-content", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storagePath: item.storagePath }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Delete failed.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    }
  };

  const filtered = items.filter((i) => i.section === section);

  return (
    <section className="space-y-4">
      <header>
        <h2 className="font-serif text-xl text-amber-200">Ashobi media</h2>
        <p className="text-xs text-amber-100/45">
          Upload photos &amp; short videos for Henna Night and The Dance. Guests see these on{" "}
          <code className="text-amber-200/70">/ashobi</code> after entering a code. Max 25MB.
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "henna" as const, label: "Henna Night" },
            { id: "dance" as const, label: "The Dance" },
          ]
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSection(t.id)}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm transition-colors",
              section === t.id
                ? "border-amber-500/50 bg-amber-500/20 text-amber-200"
                : "border-white/10 text-amber-100/50 hover:text-amber-100"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="glass space-y-3 rounded-2xl p-4">
        <div>
          <label className="form-label" htmlFor="ashobi-caption">
            Caption (optional)
          </label>
          <input
            id="ashobi-caption"
            className="form-input"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="e.g. Applying the first design"
          />
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*,video/mp4,video/quicktime,video/webm"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void onUpload(f);
          }}
        />
        <button
          type="button"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
          className="glass-btn flex w-full items-center justify-center gap-2 !text-sm disabled:opacity-50"
        >
          {uploading ? <Loader2 className="animate-spin" size={16} /> : <Upload size={16} />}
          {uploading ? "Uploading…" : `Upload to ${section === "henna" ? "Henna Night" : "The Dance"}`}
        </button>
        {error && <p className="form-error">{error}</p>}
        {msg && <p className="text-center text-xs text-amber-200/70">{msg}</p>}
      </div>

      {loading ? (
        <p className="text-sm text-amber-100/40">Loading media…</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 py-10 text-center text-sm text-amber-100/40">
          No {section} uploads yet — placeholders show on /ashobi until you add media.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <div key={item.storagePath} className="glass overflow-hidden rounded-2xl">
              <div className="relative h-36 w-full bg-black/30">
                <Image
                  src={item.posterUrl || item.publicUrl}
                  alt={item.caption || "Ashobi media"}
                  fill
                  className="object-cover"
                  unoptimized
                />
                {item.mediaType === "video" && (
                  <span className="absolute left-2 top-2 rounded bg-black/50 px-2 py-0.5 text-[10px] text-white">
                    VIDEO
                  </span>
                )}
              </div>
              <div className="flex items-start justify-between gap-2 p-3">
                <p className="line-clamp-2 text-xs text-amber-100/55">
                  {item.caption || "No caption"}
                </p>
                <button
                  type="button"
                  onClick={() => void remove(item)}
                  className="rounded-lg p-2 text-amber-100/45 hover:bg-red-500/20 hover:text-red-300"
                  aria-label="Delete media"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
