"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import { createPortal } from "react-dom";
import { Heart, Upload, Play, X, Loader2, Camera } from "lucide-react";
import { cn } from "@/lib/utils";
import { DEFAULT_GUEST_UPLOAD_CAP, GUEST_UPLOAD_MAX_BYTES } from "@/lib/guest";
import { compressImageForUpload } from "@/lib/compressImage";

interface WallPhoto {
  id: string;
  imageUrl: string;
  mediaType: string;
  thumbnailUrl: string | null;
  caption: string | null;
  displayName: string | null;
  tableNumber: string | null;
  heartCount: number;
  heartedByMe: boolean;
  uploadedAt: string;
}

async function captureVideoPoster(file: File): Promise<Blob | null> {
  try {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.src = url;
    video.muted = true;
    video.playsInline = true;
    await new Promise<void>((resolve, reject) => {
      video.onloadeddata = () => resolve();
      video.onerror = () => reject(new Error("video load failed"));
    });
    video.currentTime = Math.min(0.5, (video.duration || 1) * 0.1);
    await new Promise<void>((resolve) => {
      video.onseeked = () => resolve();
    });
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 360;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(url);
    return await new Promise((resolve) => canvas.toBlob((b) => resolve(b), "image/jpeg", 0.8));
  } catch {
    return null;
  }
}

export default function GuestPhotosClient() {
  const searchParams = useSearchParams();
  const tableFromQr = searchParams.get("table") ?? undefined;

  const [ready, setReady] = useState(false);
  const [remaining, setRemaining] = useState(DEFAULT_GUEST_UPLOAD_CAP);
  const [uploadCap, setUploadCap] = useState(DEFAULT_GUEST_UPLOAD_CAP);
  const [maxBytes, setMaxBytes] = useState(GUEST_UPLOAD_MAX_BYTES);
  const [photos, setPhotos] = useState<WallPhoto[]>([]);
  const [sort, setSort] = useState<"recent" | "loved">("recent");
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingWall, setLoadingWall] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [caption, setCaption] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [lightbox, setLightbox] = useState<WallPhoto | null>(null);
  const [mounted, setMounted] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(null);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [lightbox]);

  useEffect(() => {
    fetch("/api/guest/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ table: tableFromQr }),
    })
      .then((r) => r.json())
      .then((j) => {
        setRemaining(j.remaining ?? DEFAULT_GUEST_UPLOAD_CAP);
        setUploadCap(j.uploadCap ?? DEFAULT_GUEST_UPLOAD_CAP);
        if (typeof j.maxBytes === "number") setMaxBytes(j.maxBytes);
        setReady(true);
      })
      .catch(() => setReady(true));
  }, [tableFromQr]);

  const loadPhotos = useCallback(async (opts: { reset: boolean; cursor?: string | null }) => {
    setLoadingWall(true);
    try {
      const qs = new URLSearchParams({
        sort,
        limit: "20",
        ...(opts.cursor ? { cursor: opts.cursor } : {}),
      });
      const res = await fetch(`/api/guest/photos?${qs}`);
      const json = await res.json();
      setPhotos((prev) => (opts.reset ? json.photos ?? [] : [...prev, ...(json.photos ?? [])]));
      setNextCursor(json.nextCursor ?? null);
    } finally {
      setLoadingWall(false);
    }
  }, [sort]);

  useEffect(() => {
    setNextCursor(null);
    void loadPhotos({ reset: true });
  }, [loadPhotos]);

  const toggleHeart = async (photo: WallPhoto) => {
    try {
      const res = await fetch(`/api/guest/photos/${photo.id}/heart`, { method: "POST" });
      if (res.status === 401) {
        setError("Refresh the page to start a guest session, then try again.");
        return;
      }
      const json = await res.json();
      if (!res.ok) return;
      setPhotos((prev) =>
        prev.map((p) =>
          p.id === photo.id
            ? { ...p, heartCount: json.heartCount, heartedByMe: json.heartedByMe }
            : p
        )
      );
      if (lightbox?.id === photo.id) {
        setLightbox({ ...photo, heartCount: json.heartCount, heartedByMe: json.heartedByMe });
      }
    } catch {
      /* ignore */
    }
  };

  const onFile = async (file: File) => {
    setUploading(true);
    setError("");
    try {
      if (file.size > maxBytes) {
        throw new Error(`File too large (max ${Math.round(maxBytes / (1024 * 1024))}MB).`);
      }
      const prepared = file.type.startsWith("image/")
        ? await compressImageForUpload(file)
        : file;
      if (prepared.size > maxBytes) {
        throw new Error(`File too large after compression (max ${Math.round(maxBytes / (1024 * 1024))}MB).`);
      }
      const fd = new FormData();
      fd.set("file", prepared);
      if (caption) fd.set("caption", caption);
      if (displayName) fd.set("displayName", displayName);
      if (prepared.type.startsWith("video/") || file.type.startsWith("video/")) {
        const poster = await captureVideoPoster(file);
        if (poster) fd.set("thumbnail", poster, "poster.jpg");
      }
      const res = await fetch("/api/guest/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Upload failed.");
      setRemaining(json.remaining ?? 0);
      if (typeof json.uploadCap === "number") setUploadCap(json.uploadCap);
      setCaption("");
      setPhotos((prev) => [
        {
          ...json.photo,
          heartedByMe: false,
          uploadedAt: json.photo.uploadedAt ?? new Date().toISOString(),
        },
        ...prev,
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const lightboxPortal =
    mounted && lightbox
      ? createPortal(
          <>
            <div
              className="fixed inset-0 z-[100] bg-black/80"
              onClick={() => setLightbox(null)}
              aria-hidden
            />
            <div
              className="fixed inset-4 z-[101] mx-auto flex max-w-4xl flex-col items-center justify-center"
              role="dialog"
              aria-modal="true"
              aria-label="Photo viewer"
            >
              <button
                type="button"
                className="absolute right-2 top-2 rounded-full bg-black/50 p-2 text-white"
                onClick={() => setLightbox(null)}
                aria-label="Close"
              >
                <X size={20} />
              </button>
              {lightbox.mediaType === "video" ? (
                <video
                  src={lightbox.imageUrl}
                  poster={lightbox.thumbnailUrl ?? undefined}
                  controls
                  autoPlay
                  playsInline
                  className="max-h-[80vh] w-full rounded-2xl"
                />
              ) : (
                <Image
                  src={lightbox.imageUrl}
                  alt={lightbox.caption ?? "Guest photo"}
                  width={1200}
                  height={900}
                  className="max-h-[80vh] w-auto rounded-2xl object-contain"
                  unoptimized
                />
              )}
              {(lightbox.caption || lightbox.displayName) && (
                <p className="mt-3 text-center text-sm text-amber-100/80">
                  {lightbox.caption}
                  {lightbox.displayName ? ` — ${lightbox.displayName}` : ""}
                </p>
              )}
            </div>
          </>,
          document.body
        )
      : null;

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 md:px-6">
      <header className="mb-10 text-center">
        <p className="mb-2 text-xs uppercase tracking-[0.3em] text-amber-300/70">Live from the celebration</p>
        <h1 className="font-script text-5xl text-amber-200 md:text-6xl">Guest Photo Wall</h1>
        <p className="mx-auto mt-4 max-w-lg text-sm text-amber-100/60">
          Scan, snap, share — no sign-up. Each device can upload up to {uploadCap} photos or short
          videos (max {Math.round(maxBytes / (1024 * 1024))}MB each).
          {tableFromQr ? ` You're at table ${tableFromQr}.` : ""}
        </p>
      </header>

      {/* Upload panel */}
      <div className="glass mb-10 rounded-3xl p-5 md:p-6">
        {!ready ? (
          <p className="text-center text-sm text-amber-100/40">Preparing…</p>
        ) : remaining <= 0 ? (
          <p className="text-center text-sm text-amber-100/60">
            You&apos;ve used all {uploadCap} uploads from this device — thank you!
          </p>
        ) : (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="form-label" htmlFor="displayName">
                  Your name (optional)
                </label>
                <input
                  id="displayName"
                  className="form-input"
                  placeholder="e.g. Aminata"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                />
              </div>
              <div>
                <label className="form-label" htmlFor="caption">
                  Caption (optional)
                </label>
                <input
                  id="caption"
                  className="form-input"
                  placeholder="A moment to remember…"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                />
              </div>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*,video/mp4,video/quicktime,video/webm"
              className="hidden"
              aria-label="Choose photo or video to upload"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void onFile(f);
              }}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="glass-btn flex w-full items-center justify-center gap-2 disabled:opacity-50"
            >
              {uploading ? <Loader2 className="animate-spin" size={18} /> : <Camera size={18} />}
              {uploading ? "Uploading…" : `Add photo or video · ${remaining} left`}
            </button>
            {error && <p className="form-error text-center">{error}</p>}
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="mb-6 flex justify-center gap-2">
        {(
          [
            { id: "recent", label: "Most Recent" },
            { id: "loved", label: "Most Loved" },
          ] as const
        ).map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setSort(f.id)}
            className={cn(
              "rounded-full border px-5 py-2 text-sm transition-colors",
              sort === f.id
                ? "border-amber-500/50 bg-amber-500/20 text-amber-200"
                : "border-white/10 bg-white/5 text-amber-100/50 hover:text-amber-100"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Wall */}
      {photos.length === 0 && !loadingWall ? (
        <div className="glass rounded-3xl py-16 text-center text-sm text-amber-100/40">
          <Upload className="mx-auto mb-3 opacity-50" size={28} />
          Be the first to share a moment.
        </div>
      ) : (
        <div className="columns-1 gap-4 sm:columns-2 lg:columns-3 [&>*]:mb-4">
          {photos.map((p) => (
            <figure key={p.id} className="glass break-inside-avoid overflow-hidden rounded-2xl">
              <button type="button" className="relative block w-full" onClick={() => setLightbox(p)}>
                {p.mediaType === "video" ? (
                  <>
                    <Image
                      src={p.thumbnailUrl || p.imageUrl}
                      alt={p.caption ?? "Guest video"}
                      width={600}
                      height={400}
                      className="h-auto w-full object-cover"
                      unoptimized
                    />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                      <Play className="text-white drop-shadow" size={36} fill="white" />
                    </span>
                  </>
                ) : (
                  <Image
                    src={p.imageUrl}
                    alt={p.caption ?? "Guest photo"}
                    width={600}
                    height={600}
                    className="h-auto w-full object-cover"
                    unoptimized
                  />
                )}
              </button>
              <figcaption className="flex items-start justify-between gap-2 px-3 py-2.5">
                <div className="min-w-0 text-xs text-amber-100/55">
                  {p.caption && <p className="line-clamp-2 text-amber-100/75">{p.caption}</p>}
                  <p className="mt-0.5">
                    {p.displayName || "A guest"}
                    {p.tableNumber ? ` · Table ${p.tableNumber}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void toggleHeart(p)}
                  className={cn(
                    "flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-xs",
                    p.heartedByMe ? "text-amber-300" : "text-amber-100/45 hover:text-amber-200"
                  )}
                  aria-label={
                    p.heartedByMe
                      ? `Remove heart (${p.heartCount})`
                      : `Heart this photo (${p.heartCount})`
                  }
                  aria-pressed={p.heartedByMe}
                >
                  <Heart size={14} fill={p.heartedByMe ? "currentColor" : "none"} />
                  {p.heartCount}
                </button>
              </figcaption>
            </figure>
          ))}
        </div>
      )}

      {nextCursor && (
        <div className="mt-8 text-center">
          <button
            type="button"
            disabled={loadingWall}
            onClick={() => loadPhotos({ reset: false, cursor: nextCursor })}
            className="glass-btn glass-btn-white !px-6 !py-2 !text-sm disabled:opacity-50"
          >
            {loadingWall ? "Loading…" : "Load more"}
          </button>
        </div>
      )}

      {lightboxPortal}
    </div>
  );
}
