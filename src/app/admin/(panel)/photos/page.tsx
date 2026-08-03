"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { Eye, EyeOff, Trash2, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

interface AdminPhoto {
  id: string;
  imageUrl: string;
  mediaType: string;
  thumbnailUrl: string | null;
  caption: string | null;
  displayName: string | null;
  tableNumber: string | null;
  heartCount: number;
  isVisible: boolean;
  uploadedAt: string;
  uploaderId?: string;
}

interface GuestSessionRow {
  id: string;
  tableNumber: string | null;
  displayName: string | null;
  photoCount: number;
  remaining: number;
  createdAt: string;
  updatedAt: string;
}

export default function AdminPhotosPage() {
  const [photos, setPhotos] = useState<AdminPhoto[]>([]);
  const [sessions, setSessions] = useState<GuestSessionRow[]>([]);
  const [uploadCap, setUploadCap] = useState(5);
  const [capDraft, setCapDraft] = useState("5");
  const [loading, setLoading] = useState(true);
  const [savingCap, setSavingCap] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [photosRes, sessionsRes, settingsRes] = await Promise.all([
        fetch("/api/admin/photos?all=1"),
        fetch("/api/admin/sessions"),
        fetch("/api/admin/settings"),
      ]);
      const photosJson = await photosRes.json();
      const sessionsJson = await sessionsRes.json();
      const settingsJson = await settingsRes.json();
      setPhotos(photosJson.photos ?? []);
      setSessions(sessionsJson.sessions ?? []);
      const cap = settingsJson.guestUploadCap ?? sessionsJson.uploadCap ?? 5;
      setUploadCap(cap);
      setCapDraft(String(cap));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const saveCap = async () => {
    const n = Number(capDraft);
    if (!Number.isFinite(n) || n < 1 || n > 100) {
      setMsg("Cap must be 1–100.");
      return;
    }
    setSavingCap(true);
    setMsg("");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guestUploadCap: n }),
      });
      const json = await res.json();
      if (!res.ok) {
        setMsg(json.error ?? "Could not save.");
        return;
      }
      setUploadCap(json.guestUploadCap);
      setCapDraft(String(json.guestUploadCap));
      setMsg(`Upload cap set to ${json.guestUploadCap} per device.`);
      await load();
    } finally {
      setSavingCap(false);
    }
  };

  const resetQuota = async (session: GuestSessionRow) => {
    if (
      !window.confirm(
        `Reset upload quota for ${session.displayName || "this device"}? Their photos stay on the wall; they can upload again up to the cap.`
      )
    ) {
      return;
    }
    await fetch(`/api/admin/sessions/${session.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resetQuota: true }),
    });
    setMsg("Quota reset.");
    await load();
  };

  const toggle = async (photo: AdminPhoto) => {
    await fetch(`/api/admin/photos/${photo.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isVisible: !photo.isVisible }),
    });
    await load();
  };

  const remove = async (photo: AdminPhoto) => {
    if (!window.confirm("Delete this media permanently?")) return;
    await fetch(`/api/admin/photos/${photo.id}`, { method: "DELETE" });
    await load();
  };

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-serif text-3xl text-amber-200">Guest Photos</h1>
        <p className="text-sm text-amber-100/50">
          Moderate uploads · set per-device cap · reset quotas for testing
        </p>
      </header>

      {msg && (
        <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-sm text-amber-100/80">
          {msg}
        </p>
      )}

      {/* Global cap */}
      <section className="glass space-y-3 rounded-2xl p-5">
        <h2 className="font-serif text-lg text-amber-200">Upload limit per device</h2>
        <p className="text-xs text-amber-100/45">
          Applies to every guest cookie. Raise this for event day or local GCS testing. File size
          limit is fixed at 20&nbsp;MB per upload.
        </p>
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="form-label" htmlFor="cap">
              Max uploads
            </label>
            <input
              id="cap"
              type="number"
              min={1}
              max={100}
              className="form-input w-28"
              value={capDraft}
              onChange={(e) => setCapDraft(e.target.value)}
            />
          </div>
          <button
            type="button"
            className="glass-btn !px-4 !py-2.5 !text-sm"
            disabled={savingCap}
            onClick={() => void saveCap()}
          >
            {savingCap ? "Saving…" : "Save"}
          </button>
          <span className="pb-2 text-xs text-amber-100/40">Current: {uploadCap}</span>
        </div>
      </section>

      {/* Sessions / reset */}
      <section className="space-y-3">
        <h2 className="font-serif text-lg text-amber-200">Guest devices (sessions)</h2>
        <p className="text-xs text-amber-100/45">
          Reset sets upload count to 0 for that cookie — useful when you hit the cap while testing.
          Tip: you can also clear site cookies in the browser to get a fresh session.
        </p>
        {loading ? (
          <p className="text-sm text-amber-100/40">Loading…</p>
        ) : sessions.length === 0 ? (
          <div className="glass rounded-2xl py-8 text-center text-sm text-amber-100/40">
            No guest sessions yet.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-full min-w-[32rem] text-left text-sm">
              <thead className="border-b border-white/10 text-xs uppercase tracking-wider text-amber-100/40">
                <tr>
                  <th className="px-3 py-2 font-medium">Device / name</th>
                  <th className="px-3 py-2 font-medium">Table</th>
                  <th className="px-3 py-2 font-medium">Used</th>
                  <th className="px-3 py-2 font-medium">Left</th>
                  <th className="px-3 py-2 font-medium" />
                </tr>
              </thead>
              <tbody>
                {sessions.map((s) => (
                  <tr key={s.id} className="border-b border-white/5 text-amber-100/70">
                    <td className="px-3 py-2.5">
                      <p className="font-medium text-amber-100/90">{s.displayName || "Anonymous"}</p>
                      <p className="font-mono text-[10px] text-amber-100/35">{s.id.slice(0, 12)}…</p>
                    </td>
                    <td className="px-3 py-2.5">{s.tableNumber ?? "—"}</td>
                    <td className="px-3 py-2.5">
                      {s.photoCount} / {uploadCap}
                    </td>
                    <td className="px-3 py-2.5">{s.remaining}</td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => void resetQuota(s)}
                        disabled={s.photoCount === 0}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-amber-100/50 hover:bg-white/10 hover:text-amber-100 disabled:opacity-30"
                        title="Reset upload quota"
                      >
                        <RotateCcw size={12} /> Reset
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Moderation grid */}
      <section className="space-y-3">
        <h2 className="font-serif text-lg text-amber-200">
          Media ({photos.length})
        </h2>
        {loading ? (
          <p className="py-12 text-center text-sm text-amber-100/40">Loading…</p>
        ) : photos.length === 0 ? (
          <div className="glass rounded-2xl py-12 text-center text-sm text-amber-100/40">
            No guest uploads yet.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {photos.map((p) => (
              <div
                key={p.id}
                className={cn("glass overflow-hidden rounded-2xl", !p.isVisible && "opacity-50")}
              >
                <div className="relative h-40 w-full bg-black/20">
                  <Image
                    src={p.thumbnailUrl || p.imageUrl}
                    alt={p.caption ?? "Guest media"}
                    fill
                    className="object-cover"
                    unoptimized
                  />
                  {p.mediaType === "video" && (
                    <span className="absolute left-2 top-2 rounded bg-black/50 px-2 py-0.5 text-[10px] text-white">
                      VIDEO
                    </span>
                  )}
                </div>
                <div className="space-y-2 p-3">
                  <p className="line-clamp-2 text-xs text-amber-100/60">
                    {p.caption || "No caption"} · {p.displayName || "Anonymous"}
                    {p.tableNumber ? ` · T${p.tableNumber}` : ""} · ♥ {p.heartCount}
                  </p>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => void toggle(p)}
                      className="rounded-lg p-2 text-amber-100/50 hover:bg-white/10 hover:text-amber-100"
                      title={p.isVisible ? "Hide" : "Show"}
                    >
                      {p.isVisible ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => void remove(p)}
                      className="rounded-lg p-2 text-amber-100/50 hover:bg-red-500/20 hover:text-red-300"
                      title="Delete"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
