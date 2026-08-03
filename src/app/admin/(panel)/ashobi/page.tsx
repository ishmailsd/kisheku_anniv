"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Copy, Check, Power, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import AshobiUploadForm from "@/components/admin/AshobiUploadForm";

/*
 * /admin/ashobi — codes + GCS media for Henna Night / The Dance.
 */

interface AshobiCode {
  id: string;
  code: string;
  guestName: string | null;
  guestPhone: string | null;
  isActive: boolean;
  usedAt: string | null;
  lastUsedAt: string | null;
  createdAt: string;
}

export default function AdminAshobiPage() {
  const [codes, setCodes] = useState<AshobiCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [guestName, setGuestName] = useState("");
  const [creating, setCreating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [formError, setFormError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/ashobi-codes");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not load codes.");
      setCodes(json.codes ?? []);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Load failed.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setFormError("");
    try {
      const res = await fetch("/api/admin/ashobi-codes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guestName }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not create code.");
      setGuestName("");
      await load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Create failed.");
    } finally {
      setCreating(false);
    }
  };

  const copyCode = async (code: AshobiCode) => {
    await navigator.clipboard.writeText(code.code);
    setCopiedId(code.id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const toggle = async (code: AshobiCode) => {
    await fetch(`/api/admin/ashobi-codes/${code.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !code.isActive }),
    });
    await load();
  };

  const remove = async (code: AshobiCode) => {
    if (!window.confirm(`Delete code ${code.code}?`)) return;
    await fetch(`/api/admin/ashobi-codes/${code.id}`, { method: "DELETE" });
    await load();
  };

  return (
    <div className="space-y-10">
      <header>
        <h1 className="font-serif text-3xl text-amber-200">Ashobi</h1>
        <p className="text-sm text-amber-100/50">
          Access codes + Henna Night / Dance media (GCS)
        </p>
      </header>

      <AshobiUploadForm />

      <section className="space-y-4">
        <header>
          <h2 className="font-serif text-xl text-amber-200">Access codes</h2>
          <p className="text-xs text-amber-100/45">
            Share codes with guests — they unlock /ashobi
          </p>
        </header>

        <form onSubmit={create} className="glass flex flex-wrap items-end gap-3 rounded-2xl p-4">
          <div className="min-w-[200px] flex-1">
            <label className="form-label" htmlFor="guestName">
              Guest name (optional — for your tracking)
            </label>
            <input
              id="guestName"
              className="form-input"
              placeholder="e.g. Aunty Fatmata"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
            />
          </div>
          <button
            type="submit"
            disabled={creating}
            className="glass-btn !px-4 !py-2.5 !text-sm disabled:opacity-50"
          >
            <Plus size={15} /> Generate Code
          </button>
          {formError && <p className="w-full form-error">{formError}</p>}
        </form>

        {loading ? (
          <p className="py-12 text-center text-sm text-amber-100/40">Loading…</p>
        ) : codes.length === 0 ? (
          <div className="glass rounded-2xl py-12 text-center text-sm text-amber-100/40">
            No codes yet — generate one above.
          </div>
        ) : (
          <div className="space-y-2">
            {codes.map((c) => (
              <div
                key={c.id}
                className={cn(
                  "glass flex flex-wrap items-center gap-3 rounded-2xl px-4 py-3",
                  !c.isActive && "opacity-50"
                )}
              >
                <code className="rounded-lg bg-black/30 px-3 py-1.5 font-mono text-sm tracking-widest text-amber-300">
                  {c.code}
                </code>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-amber-100/70">{c.guestName || "Unassigned"}</p>
                  <p className="text-[11px] text-amber-100/35">
                    {c.usedAt
                      ? `First used ${new Date(c.usedAt).toLocaleDateString()}`
                      : "Never used"}
                    {!c.isActive && " · deactivated"}
                  </p>
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => void copyCode(c)}
                    title="Copy code"
                    aria-label={`Copy code ${c.code}`}
                    className="rounded-lg p-2 text-amber-100/50 hover:bg-white/10 hover:text-amber-100"
                  >
                    {copiedId === c.id ? <Check size={14} className="text-amber-300" /> : <Copy size={14} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => void toggle(c)}
                    title={c.isActive ? "Deactivate" : "Activate"}
                    aria-label={c.isActive ? "Deactivate code" : "Activate code"}
                    className="rounded-lg p-2 text-amber-100/50 hover:bg-white/10 hover:text-amber-100"
                  >
                    <Power size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => void remove(c)}
                    title="Delete"
                    aria-label={`Delete code ${c.code}`}
                    className="rounded-lg p-2 text-amber-100/50 hover:bg-red-500/20 hover:text-red-300"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
