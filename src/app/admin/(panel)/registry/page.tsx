"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { Plus, Pencil, Trash2, EyeOff, Eye } from "lucide-react";
import { cn } from "@/lib/utils";

/*
 * /admin/registry — manage gift registry items.
 * Images are URLs for now (placeholders fine); GCS upload arrives in Phase 4.
 * The create/edit form renders in a modal via createPortal (per project rules).
 */

interface AdminRegistryItem {
  id: string;
  name: string;
  description: string;
  imageUrl: string | null;
  category: string | null;
  totalPriceSLL: number;
  totalPriceUSD: number;
  divisions: number;
  pricePerSlotSLL: number;
  pricePerSlotUSD: number;
  isActive: boolean;
  sortOrder: number;
  pledges: { slots: number; status: string }[];
}

interface FormState {
  name: string;
  description: string;
  imageUrl: string;
  category: string;
  totalPriceSLL: string;
  totalPriceUSD: string;
  divisions: string;
  sortOrder: string;
}

const EMPTY_FORM: FormState = {
  name: "",
  description: "",
  imageUrl: "",
  category: "",
  totalPriceSLL: "",
  totalPriceUSD: "",
  divisions: "1",
  sortOrder: "0",
};

export default function AdminRegistryPage() {
  const [items, setItems] = useState<AdminRegistryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [syncMsg, setSyncMsg] = useState("");
  type PledgeRow = {
    id: string;
    guestName: string;
    guestEmail: string | null;
    guestPhone: string | null;
    slots: number;
    amountSLL: number;
    amountUSD: number;
    currency: string;
    status: string;
    paymentMethod: string | null;
    manualNote: string | null;
    notes: string | null;
    thankYouSentAt: string | null;
    createdAt: string;
    item: { id: string; name: string };
  };

  const [pendingPledges, setPendingPledges] = useState<PledgeRow[]>([]);
  const [contributions, setContributions] = useState<PledgeRow[]>([]);
  const [contribStatus, setContribStatus] = useState<"all" | "PAID" | "PENDING" | "CANCELLED">(
    "PAID"
  );
  const [contribItemId, setContribItemId] = useState<string>("all");
  const [contribQ, setContribQ] = useState("");
  const [contribLoading, setContribLoading] = useState(false);

  useEffect(() => setMounted(true), []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [itemsRes, pledgesRes] = await Promise.all([
        fetch("/api/admin/registry"),
        fetch("/api/admin/pledges?status=PENDING"),
      ]);
      const itemsJson = await itemsRes.json();
      const pledgesJson = await pledgesRes.json();
      setItems(itemsJson.items ?? []);
      setPendingPledges(pledgesJson.pledges ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadContributions = useCallback(
    async (searchQ?: string) => {
      setContribLoading(true);
      try {
        const params = new URLSearchParams();
        if (contribStatus !== "all") params.set("status", contribStatus);
        if (contribItemId !== "all") params.set("itemId", contribItemId);
        const q = (searchQ ?? contribQ).trim();
        if (q) params.set("q", q);
        params.set("limit", "300");
        const res = await fetch(`/api/admin/pledges?${params}`);
        const json = await res.json();
        setContributions(json.pledges ?? []);
      } catch {
        setContributions([]);
      } finally {
        setContribLoading(false);
      }
    },
    [contribStatus, contribItemId, contribQ]
  );

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const t = window.setTimeout(() => loadContributions(contribQ), 250);
    return () => window.clearTimeout(t);
  }, [loadContributions, contribQ]);

  const contribTotals = useMemo(() => {
    const paid = contributions.filter((p) => p.status === "PAID");
    const le = paid.reduce((s, p) => s + (p.amountSLL || 0), 0);
    return { count: paid.length, le, shown: contributions.length };
  }, [contributions]);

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

  useEffect(() => {
    document.body.style.overflow = modalOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [modalOpen]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError("");
    setModalOpen(true);
  };

  const openEdit = (item: AdminRegistryItem) => {
    setEditingId(item.id);
    setForm({
      name: item.name,
      description: item.description,
      imageUrl: item.imageUrl ?? "",
      category: item.category ?? "",
      totalPriceSLL: String(item.totalPriceSLL),
      totalPriceUSD: String(item.totalPriceUSD),
      divisions: String(item.divisions),
      sortOrder: String(item.sortOrder),
    });
    setError("");
    setModalOpen(true);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    const payload = {
      name: form.name,
      description: form.description,
      imageUrl: form.imageUrl || "",
      category: form.category || "",
      totalPriceSLL: Number(form.totalPriceSLL),
      totalPriceUSD: 0,
      divisions: Number(form.divisions),
      sortOrder: Number(form.sortOrder),
    };

    try {
      const res = await fetch(
        editingId ? `/api/admin/registry/${editingId}` : "/api/admin/registry",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Save failed.");
        return;
      }
      setModalOpen(false);
      await load();
    } catch {
      setError("Network error.");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (item: AdminRegistryItem) => {
    await fetch(`/api/admin/registry/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !item.isActive }),
    });
    await load();
  };

  /** Keep only Mozza getaway · Concert · Dinner for Two; remove old seed SKUs. */
  const syncOfficialThree = async () => {
    if (
      !confirm(
        "Reset registry to the official 3 gifts (Le 100 per share, leone-only)?\n\n• Weekend Getaway — Mozza Resort (Le 24,000)\n• Concert (Le 12,000)\n• Dinner for Two (Le 12,000)\n\nOther items will be deleted if they have no pledges, or deactivated if they do."
      )
    ) {
      return;
    }
    setSyncing(true);
    setSyncMsg("");
    try {
      const res = await fetch("/api/admin/registry/sync", { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        setSyncMsg(json.error ?? "Sync failed.");
        return;
      }
      const bits = [
        json.removed?.length ? `removed ${json.removed.length}` : null,
        json.deactivated?.length ? `deactivated ${json.deactivated.length}` : null,
        `kept ${json.items?.length ?? 3}`,
      ].filter(Boolean);
      setSyncMsg(`Synced — ${bits.join(", ")}.`);
      await load();
    } catch {
      setSyncMsg("Network error during sync.");
    } finally {
      setSyncing(false);
    }
  };

  const uploadImage = async (file: File) => {
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.set("file", file);
      fd.set("folder", "registry");
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Upload failed.");
      setForm((f) => ({ ...f, imageUrl: json.publicUrl }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const confirmPledge = async (id: string) => {
    await fetch(`/api/admin/pledges/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "PAID" }),
    });
    await Promise.all([load(), loadContributions()]);
  };

  const cancelPledge = async (id: string) => {
    if (!window.confirm("Cancel this pending pledge?")) return;
    await fetch(`/api/admin/pledges/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "CANCELLED" }),
    });
    await Promise.all([load(), loadContributions()]);
  };

  const remove = async (item: AdminRegistryItem) => {
    if (!window.confirm(`Delete "${item.name}"? This cannot be undone.`)) return;
    const res = await fetch(`/api/admin/registry/${item.id}`, { method: "DELETE" });
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      window.alert(json.error ?? "Delete failed.");
      return;
    }
    await load();
  };

  const modal = modalOpen ? (
    <>
      <div className="fixed inset-0 z-[100] bg-black/60" onClick={() => setModalOpen(false)} />
      <div className="fixed inset-x-4 top-[5vh] z-[101] mx-auto max-h-[90vh] max-w-lg overflow-y-auto rounded-3xl border border-white/15 bg-[#241539] p-6 shadow-2xl">
        <h2 className="font-serif text-2xl text-amber-200 mb-4">
          {editingId ? "Edit Item" : "New Registry Item"}
        </h2>
        <form onSubmit={save} className="space-y-3">
          <div>
            <label className="form-label" htmlFor="name">Name *</label>
            <input id="name" className="form-input" required value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="form-label" htmlFor="description">Description *</label>
            <textarea id="description" className="form-input" rows={3} required value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div>
            <label className="form-label" htmlFor="imageUrl">Image</label>
            <input
              type="file"
              accept="image/*"
              className="mb-2 block w-full text-xs text-amber-100/50 file:mr-3 file:rounded-full file:border-0 file:bg-amber-500/20 file:px-3 file:py-1.5 file:text-amber-200"
              disabled={uploading}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void uploadImage(file);
              }}
            />
            {uploading && <p className="mb-2 text-xs text-amber-100/50">Uploading to GCS…</p>}
            <input id="imageUrl" className="form-input" type="url" placeholder="Or paste an image URL"
              value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="form-label" htmlFor="category">Category</label>
              <input id="category" className="form-input" placeholder="Home / Experience / Fund"
                value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="divisions">Shares (goal) *</label>
              <input id="divisions" className="form-input" type="number" min={1} max={500} required
                value={form.divisions} onChange={(e) => setForm({ ...form, divisions: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="priceSLL">Goal (Le) *</label>
              <input id="priceSLL" className="form-input" type="number" min={0} step="any" required
                value={form.totalPriceSLL} onChange={(e) => setForm({ ...form, totalPriceSLL: e.target.value })} />
              <p className="mt-1 text-[11px] text-amber-100/40">Prefer Le 100 per share (goal ÷ shares).</p>
            </div>
            <div>
              <label className="form-label" htmlFor="sortOrder">Sort Order</label>
              <input id="sortOrder" className="form-input" type="number"
                value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} />
            </div>
          </div>

          {error && <p className="form-error">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="glass-btn glass-btn-white !px-4 !py-2 !text-sm"
              onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className="glass-btn !px-4 !py-2 !text-sm disabled:opacity-50">
              {saving ? "Saving…" : editingId ? "Save Changes" : "Create Item"}
            </button>
          </div>
        </form>
      </div>
    </>
  ) : null;

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl text-amber-200">Registry</h1>
          <p className="text-sm text-amber-100/50">{items.length} items</p>
          {syncMsg && <p className="mt-1 text-xs text-amber-300/80">{syncMsg}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={syncOfficialThree}
            disabled={syncing}
            className="glass-btn glass-btn-white !px-4 !py-2 !text-sm disabled:opacity-50"
          >
            {syncing ? "Syncing…" : "Reset to official 3 gifts"}
          </button>
          <button type="button" onClick={openCreate} className="glass-btn !px-4 !py-2 !text-sm">
            <Plus size={15} /> New Item
          </button>
        </div>
      </header>

      {loading ? (
        <p className="py-12 text-center text-sm text-amber-100/40">Loading…</p>
      ) : items.length === 0 ? (
        <div className="glass rounded-2xl py-12 text-center text-sm text-amber-100/40">
          No registry items yet — click “New Item” to add the first one.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {items.map((item) => {
            const slotsFilled = item.pledges
              .filter((p) => p.status !== "CANCELLED")
              .reduce((s, p) => s + p.slots, 0);
            return (
              <div key={item.id} className={cn("glass overflow-hidden rounded-2xl", !item.isActive && "opacity-50")}>
                {item.imageUrl && (
                  <div className="relative h-36 w-full">
                    <Image src={item.imageUrl} alt={item.name} fill className="object-cover" unoptimized />
                  </div>
                )}
                <div className="space-y-2 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-amber-100">{item.name}</p>
                      {item.category && (
                        <span className="text-[11px] uppercase tracking-widest text-amber-100/40">{item.category}</span>
                      )}
                    </div>
                    <div className="flex gap-1">
                      <button onClick={() => openEdit(item)} title="Edit"
                        className="rounded-lg p-2 text-amber-100/50 hover:bg-white/10 hover:text-amber-100">
                        <Pencil size={14} />
                      </button>
                      <button onClick={() => toggleActive(item)} title={item.isActive ? "Deactivate" : "Activate"}
                        className="rounded-lg p-2 text-amber-100/50 hover:bg-white/10 hover:text-amber-100">
                        {item.isActive ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                      <button onClick={() => remove(item)} title="Delete"
                        className="rounded-lg p-2 text-amber-100/50 hover:bg-red-500/20 hover:text-red-300">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <p className="line-clamp-2 text-xs text-amber-100/50">{item.description}</p>
                  <p className="text-sm text-amber-200">
                    Le {item.totalPriceSLL.toLocaleString()} goal
                  </p>
                  <p className="text-xs text-amber-100/40">
                    {slotsFilled}/{item.divisions} shares · Le {item.pricePerSlotSLL.toLocaleString()} each
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Contributions ledger — who paid / pledged what for which gift */}
      <section className="space-y-3 pt-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-serif text-xl text-amber-200">Contributions</h2>
            <p className="text-xs text-amber-100/40">
              {contribStatus === "PAID"
                ? `Paid: ${contribTotals.count} · Le ${contribTotals.le.toLocaleString()}`
                : `Showing ${contribTotals.shown}`}
            </p>
          </div>
          <button
            type="button"
            className="text-xs text-amber-300/80 underline"
            onClick={() => loadContributions()}
          >
            Refresh
          </button>
        </div>

        <div className="glass space-y-3 rounded-2xl p-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "PAID" as const, label: "Paid" },
                { id: "PENDING" as const, label: "Pending" },
                { id: "CANCELLED" as const, label: "Cancelled" },
                { id: "all" as const, label: "All" },
              ] as const
            ).map((f) => (
              <Chip
                key={f.id}
                active={contribStatus === f.id}
                onClick={() => setContribStatus(f.id)}
              >
                {f.label}
              </Chip>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Chip active={contribItemId === "all"} onClick={() => setContribItemId("all")}>
              All gifts
            </Chip>
            {items.map((item) => (
              <Chip
                key={item.id}
                active={contribItemId === item.id}
                onClick={() => setContribItemId(item.id)}
              >
                {item.name}
              </Chip>
            ))}
          </div>
          <input
            className="form-input max-w-md"
            placeholder="Search name, email, phone…"
            value={contribQ}
            onChange={(e) => setContribQ(e.target.value)}
          />
        </div>

        {contribLoading ? (
          <p className="text-sm text-amber-100/40">Loading…</p>
        ) : contributions.length === 0 ? (
          <p className="text-sm text-amber-100/40">No contributions match these filters.</p>
        ) : (
          <div className="glass overflow-x-auto rounded-2xl">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-[11px] uppercase tracking-widest text-amber-100/40">
                  <th className="px-3 py-3">Guest</th>
                  <th className="px-3 py-3">Gift</th>
                  <th className="px-3 py-3">Shares</th>
                  <th className="px-3 py-3">Amount</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Thank-you</th>
                  <th className="px-3 py-3">Date</th>
                </tr>
              </thead>
              <tbody>
                {contributions.map((p) => (
                  <tr key={p.id} className="border-b border-white/5 text-amber-100/70">
                    <td className="px-3 py-2.5">
                      <div className="text-amber-100">{p.guestName}</div>
                      {p.guestEmail && (
                        <div className="text-xs text-amber-100/35">{p.guestEmail}</div>
                      )}
                      {p.guestPhone && (
                        <div className="text-xs text-amber-100/35">{p.guestPhone}</div>
                      )}
                      {!p.guestEmail && !p.guestPhone && (
                        <div className="text-xs text-amber-100/35">No contact</div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-amber-100/80">{p.item.name}</td>
                    <td className="px-3 py-2.5">{p.slots}</td>
                    <td className="px-3 py-2.5">Le {p.amountSLL.toLocaleString()}</td>
                    <td className="px-3 py-2.5">
                      <span
                        className={cn(
                          "rounded-full border px-2 py-0.5 text-[11px]",
                          p.status === "PAID"
                            ? "border-amber-500/40 bg-amber-500/15 text-amber-200"
                            : p.status === "PENDING"
                              ? "border-white/15 bg-white/5 text-amber-100/55"
                              : "border-white/10 text-amber-100/35"
                        )}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-amber-100/40">
                      {p.thankYouSentAt ? "Sent" : p.status === "PAID" ? "—" : ""}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-xs text-amber-100/40">
                      {new Date(p.createdAt).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Pending pledges — confirm stuck Monime payments if webhook/return missed */}
      <section className="space-y-3 pt-4">
        <h2 className="font-serif text-xl text-amber-200">Pending pledges</h2>
        {pendingPledges.length === 0 ? (
          <p className="text-sm text-amber-100/40">No pending Monime pledges.</p>
        ) : (
          <div className="space-y-2">
            {pendingPledges.map((p) => (
              <div key={p.id} className="glass flex flex-wrap items-center gap-3 rounded-2xl px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-amber-100">
                    {p.guestName} · {p.item.name} · {p.slots} share{p.slots > 1 ? "s" : ""}
                  </p>
                  <p className="text-xs text-amber-100/45">
                    {p.paymentMethod} · Le {p.amountSLL.toLocaleString()}
                    {p.manualNote ? ` · ref: ${p.manualNote}` : ""}
                    {p.guestEmail ? ` · ${p.guestEmail}` : ""}
                    {p.guestPhone ? ` · ${p.guestPhone}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => confirmPledge(p.id)}
                  className="glass-btn !px-3 !py-1.5 !text-xs"
                >
                  Confirm paid
                </button>
                <button
                  type="button"
                  onClick={() => cancelPledge(p.id)}
                  className="rounded-lg px-3 py-1.5 text-xs text-amber-100/40 hover:bg-red-500/15 hover:text-red-300"
                >
                  Cancel
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {mounted && modal && createPortal(modal, document.body)}
    </div>
  );
}
