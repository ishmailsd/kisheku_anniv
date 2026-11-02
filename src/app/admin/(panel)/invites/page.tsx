"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Contact, ExternalLink, Loader2, Trash2 } from "lucide-react";
import {
  isContactPickerSupported,
  pickContactFromDevice,
} from "@/lib/contactPicker";

/*
 * /admin/invites — compose at send time + list + seating.
 * Create → Open WhatsApp (wa.me) with the private /invite/<token> link.
 * Contact pick uses Contact Picker API when available (mainly Chrome Android).
 */

type Invite = {
  id: string;
  token: string;
  displayName: string;
  phone: string | null;
  email: string | null;
  seatsAllowed: number;
  attending: string | null;
  seatsClaimed: number | null;
  tableNumber: string | null;
  tableNotes: string | null;
  checkedInAt: string | null;
  checkedInCount: number;
  inviteUrl: string;
  whatsappUrl: string | null;
  createdAt: string;
};

const emptyForm = {
  displayName: "",
  seatsAllowed: "2",
  phone: "",
  email: "",
  tableNumber: "",
  tableNotes: "",
};

type RsvpFilter = "all" | "yes" | "no" | "pending";
type DoorFilter = "all" | "in" | "not_in";

const RSVP_FILTERS: { id: RsvpFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "yes", label: "Coming" },
  { id: "no", label: "Not coming" },
  { id: "pending", label: "No reply" },
];

const DOOR_FILTERS: { id: DoorFilter; label: string }[] = [
  { id: "all", label: "All door" },
  { id: "in", label: "Checked in" },
  { id: "not_in", label: "Not in yet" },
];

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

export default function AdminInvitesPage() {
  const [invites, setInvites] = useState<Invite[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [lastWhatsapp, setLastWhatsapp] = useState<string | null>(null);
  const [lastUrl, setLastUrl] = useState<string | null>(null);
  const [rsvpFilter, setRsvpFilter] = useState<RsvpFilter>("all");
  const [tableFilter, setTableFilter] = useState<string>("all");
  const [doorFilter, setDoorFilter] = useState<DoorFilter>("all");
  const [search, setSearch] = useState("");
  const [contactsSupported, setContactsSupported] = useState(false);
  const [pickingContact, setPickingContact] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/invites");
      const json = await res.json();
      setInvites(json.invites ?? []);
    } catch {
      setInvites([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setContactsSupported(isContactPickerSupported());
  }, []);

  const pickFromContacts = async () => {
    setPickingContact(true);
    setMsg("");
    try {
      const picked = await pickContactFromDevice();
      if (!picked) {
        setMsg("No contact selected (or picker unavailable). You can still type the phone.");
        return;
      }
      setForm((prev) => ({
        ...prev,
        displayName: picked.displayName || prev.displayName,
        phone: picked.phone || prev.phone,
        email: picked.email || prev.email,
      }));
      setMsg(
        picked.phone
          ? `Filled from contacts — check the number, then Create & open WhatsApp.`
          : `Name filled — add a WhatsApp phone number below.`
      );
    } finally {
      setPickingContact(false);
    }
  };

  const tableOptions = useMemo(() => {
    const set = new Set<string>();
    for (const inv of invites) {
      const t = inv.tableNumber?.trim();
      if (t) set.add(t);
    }
    return [...set].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }, [invites]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invites.filter((inv) => {
      if (rsvpFilter === "yes" && inv.attending !== "yes") return false;
      if (rsvpFilter === "no" && inv.attending !== "no") return false;
      if (rsvpFilter === "pending" && inv.attending != null) return false;

      const tableKey = inv.tableNumber?.trim() || "Unassigned";
      if (tableFilter === "unassigned" && inv.tableNumber?.trim()) return false;
      if (tableFilter !== "all" && tableFilter !== "unassigned" && tableKey !== tableFilter) {
        return false;
      }

      const expected = inv.seatsClaimed ?? inv.seatsAllowed;
      const fullyIn = inv.checkedInCount > 0 && inv.checkedInCount >= expected;
      const anyIn = inv.checkedInCount > 0;
      if (doorFilter === "in" && !anyIn) return false;
      if (doorFilter === "not_in" && fullyIn) return false;

      if (q) {
        const hay = `${inv.displayName} ${inv.phone ?? ""} ${inv.email ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [invites, rsvpFilter, tableFilter, doorFilter, search]);

  const byTable = useMemo(() => {
    const map = new Map<string, Invite[]>();
    for (const inv of filtered) {
      const key = inv.tableNumber?.trim() || "Unassigned";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(inv);
    }
    return [...map.entries()].sort(([a], [b]) => {
      if (a === "Unassigned") return 1;
      if (b === "Unassigned") return -1;
      return a.localeCompare(b, undefined, { numeric: true });
    });
  }, [filtered]);

  const filterCounts = useMemo(() => {
    let yes = 0;
    let no = 0;
    let pending = 0;
    for (const inv of invites) {
      if (inv.attending === "yes") yes += 1;
      else if (inv.attending === "no") no += 1;
      else pending += 1;
    }
    return { yes, no, pending, total: invites.length };
  }, [invites]);

  const createInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg("");
    setLastWhatsapp(null);
    setLastUrl(null);
    try {
      const res = await fetch("/api/admin/invites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: form.displayName,
          seatsAllowed: Number(form.seatsAllowed),
          phone: form.phone || undefined,
          email: form.email || undefined,
          tableNumber: form.tableNumber || undefined,
          tableNotes: form.tableNotes || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not create invite.");
      setLastUrl(json.inviteUrl);
      setLastWhatsapp(json.whatsappUrl);
      setMsg(`Created invite for ${json.invite.displayName}`);
      setForm(emptyForm);
      await load();
      if (json.whatsappUrl) {
        window.open(json.whatsappUrl, "_blank", "noopener,noreferrer");
      }
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Create failed.");
    } finally {
      setSaving(false);
    }
  };

  const updateTable = async (id: string, tableNumber: string) => {
    await fetch(`/api/admin/invites/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tableNumber: tableNumber || null }),
    });
    await load();
  };

  const remove = async (id: string, name: string) => {
    if (!confirm(`Delete invite for ${name}? Their link will stop working.`)) return;
    await fetch(`/api/admin/invites/${id}`, { method: "DELETE" });
    await load();
  };

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-serif text-3xl text-amber-200">Invites & seating</h1>
        <p className="text-sm text-amber-100/50">
          Compose when you send — creates the private link and opens WhatsApp.
        </p>
      </header>

      <form onSubmit={createInvite} className="glass space-y-3 rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] uppercase tracking-widest text-amber-100/40">Compose & send</p>
          {contactsSupported ? (
            <button
              type="button"
              onClick={pickFromContacts}
              disabled={pickingContact || saving}
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-200 hover:bg-amber-500/20 disabled:opacity-50"
            >
              <Contact size={14} />
              {pickingContact ? "Opening contacts…" : "Pick from contacts"}
            </button>
          ) : (
            <p className="text-[11px] text-amber-100/35">
              Contact pick works on Chrome Android — on iPhone type or paste the number
            </p>
          )}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="form-label" htmlFor="displayName">
              Name on invite *
            </label>
            <input
              id="displayName"
              className="form-input"
              required
              placeholder="Aminata Kamara / The Sesay Family"
              value={form.displayName}
              onChange={(e) => setForm({ ...form, displayName: e.target.value })}
            />
          </div>
          <div>
            <label className="form-label" htmlFor="seats">
              Seats allowed *
            </label>
            <input
              id="seats"
              type="number"
              min={1}
              max={20}
              className="form-input"
              required
              value={form.seatsAllowed}
              onChange={(e) => setForm({ ...form, seatsAllowed: e.target.value })}
            />
          </div>
          <div>
            <label className="form-label" htmlFor="phone">
              Phone (WhatsApp)
            </label>
            <input
              id="phone"
              className="form-input"
              placeholder="076… or paste from Contacts"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              inputMode="tel"
              autoComplete="tel"
            />
          </div>
          <div>
            <label className="form-label" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              type="email"
              className="form-input"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div>
            <label className="form-label" htmlFor="table">
              Table
            </label>
            <input
              id="table"
              className="form-input"
              placeholder="3"
              value={form.tableNumber}
              onChange={(e) => setForm({ ...form, tableNumber: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="form-label" htmlFor="notes">
              Seating notes
            </label>
            <input
              id="notes"
              className="form-input"
              placeholder="High chair, near stage…"
              value={form.tableNotes}
              onChange={(e) => setForm({ ...form, tableNotes: e.target.value })}
            />
          </div>
        </div>
        <button type="submit" disabled={saving} className="glass-btn !px-4 !py-2.5 !text-sm disabled:opacity-50">
          {saving ? "Creating…" : "Create & open WhatsApp"}
        </button>
        {msg && <p className="text-sm text-amber-100/60">{msg}</p>}
        {lastUrl && (
          <p className="break-all text-xs text-amber-100/40">
            Link: {lastUrl}
            {lastWhatsapp && (
              <>
                {" · "}
                <a href={lastWhatsapp} target="_blank" rel="noreferrer" className="text-amber-300 underline">
                  Reopen WhatsApp
                </a>
              </>
            )}
          </p>
        )}
      </form>

      {/* Filters — client-side over the loaded InviteParty list */}
      <section className="glass space-y-3 rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-2">
          {RSVP_FILTERS.map((f) => (
            <Chip key={f.id} active={rsvpFilter === f.id} onClick={() => setRsvpFilter(f.id)}>
              {f.label}
              {f.id === "yes"
                ? ` (${filterCounts.yes})`
                : f.id === "no"
                  ? ` (${filterCounts.no})`
                  : f.id === "pending"
                    ? ` (${filterCounts.pending})`
                    : ` (${filterCounts.total})`}
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Chip active={tableFilter === "all"} onClick={() => setTableFilter("all")}>
            All tables
          </Chip>
          <Chip
            active={tableFilter === "unassigned"}
            onClick={() => setTableFilter("unassigned")}
          >
            Unassigned
          </Chip>
          {tableOptions.map((t) => (
            <Chip key={t} active={tableFilter === t} onClick={() => setTableFilter(t)}>
              Table {t}
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {DOOR_FILTERS.map((f) => (
            <Chip key={f.id} active={doorFilter === f.id} onClick={() => setDoorFilter(f.id)}>
              {f.label}
            </Chip>
          ))}
        </div>
        <input
          className="form-input max-w-md"
          placeholder="Search name, phone, email…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <p className="text-xs text-amber-100/40">
          Showing {filtered.length} of {invites.length}
          {(rsvpFilter !== "all" || tableFilter !== "all" || doorFilter !== "all" || search.trim()) && (
            <>
              {" · "}
              <button
                type="button"
                className="text-amber-300 underline"
                onClick={() => {
                  setRsvpFilter("all");
                  setTableFilter("all");
                  setDoorFilter("all");
                  setSearch("");
                }}
              >
                Clear filters
              </button>
            </>
          )}
        </p>
      </section>

      {/* Seating chart */}
      <section className="space-y-3">
        <h2 className="font-serif text-xl text-amber-200">Seating chart</h2>
        {loading ? (
          <Loader2 className="animate-spin text-amber-300" size={20} />
        ) : byTable.length === 0 ? (
          <p className="text-sm text-amber-100/40">
            {invites.length === 0 ? "No invites yet." : "No invites match these filters."}
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {byTable.map(([table, rows]) => (
              <div key={table} className="glass rounded-2xl p-4">
                <p className="mb-2 text-xs uppercase tracking-widest text-amber-100/40">
                  {table === "Unassigned" ? "Unassigned" : `Table ${table}`}
                </p>
                <ul className="space-y-2 text-sm text-amber-100/75">
                  {rows.map((r) => (
                    <li key={r.id} className="border-b border-white/5 pb-2 last:border-0">
                      <span className="text-amber-100">{r.displayName}</span>
                      <span className="text-amber-100/40">
                        {" "}
                        · {r.seatsClaimed ?? "—"}/{r.seatsAllowed}
                        {r.attending === "yes" ? " ✓" : r.attending === "no" ? " declined" : " pending"}
                        {r.checkedInAt ? ` · in ${r.checkedInCount}` : ""}
                      </span>
                      {r.tableNotes && (
                        <p className="text-[11px] text-amber-100/35">{r.tableNotes}</p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Full list */}
      <section className="space-y-3">
        <h2 className="font-serif text-xl text-amber-200">
          Invites ({filtered.length}
          {filtered.length !== invites.length ? ` / ${invites.length}` : ""})
        </h2>
        <div className="glass overflow-x-auto rounded-2xl">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-[11px] uppercase tracking-widest text-amber-100/40">
                <th className="px-3 py-3">Name</th>
                <th className="px-3 py-3">Contact</th>
                <th className="px-3 py-3">RSVP</th>
                <th className="px-3 py-3">Table</th>
                <th className="px-3 py-3">Door</th>
                <th className="px-3 py-3">Link</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-8 text-center text-amber-100/40">
                    {invites.length === 0 ? "No invites yet." : "No invites match these filters."}
                  </td>
                </tr>
              ) : null}
              {filtered.map((r) => (
                <tr key={r.id} className="border-b border-white/5 text-amber-100/70">
                  <td className="px-3 py-2.5 text-amber-100">{r.displayName}</td>
                  <td className="px-3 py-2.5 text-xs">
                    {r.phone || "—"}
                    {r.email && <div className="text-amber-100/35">{r.email}</div>}
                  </td>
                  <td className="px-3 py-2.5">
                    {r.attending === "yes"
                      ? `Yes · ${r.seatsClaimed}/${r.seatsAllowed}`
                      : r.attending === "no"
                        ? "No"
                        : "—"}
                  </td>
                  <td className="px-3 py-2.5">
                    <input
                      className="form-input !w-16 !px-2 !py-1 !text-xs"
                      defaultValue={r.tableNumber ?? ""}
                      onBlur={(e) => {
                        if ((e.target.value || "") !== (r.tableNumber || "")) {
                          updateTable(r.id, e.target.value);
                        }
                      }}
                    />
                  </td>
                  <td className="px-3 py-2.5 text-xs">
                    {r.checkedInAt ? `${r.checkedInCount} in` : "—"}
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      {r.whatsappUrl && (
                        <a
                          href={r.whatsappUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-amber-300 hover:underline"
                          title="WhatsApp"
                        >
                          <ExternalLink size={14} />
                        </a>
                      )}
                      <button
                        type="button"
                        className="text-amber-100/40 hover:text-amber-200"
                        onClick={() => navigator.clipboard.writeText(r.inviteUrl)}
                        title="Copy link"
                      >
                        Copy
                      </button>
                      <button
                        type="button"
                        className="text-amber-100/30 hover:text-red-300"
                        onClick={() => remove(r.id, r.displayName)}
                        aria-label="Delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
