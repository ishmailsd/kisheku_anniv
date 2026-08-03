"use client";

import { useCallback, useEffect, useState } from "react";
import { Users, Gift, Camera, Bell, CheckCheck } from "lucide-react";
import { cn } from "@/lib/utils";

/*
 * /admin/messages — internal notification inbox (primary channel for
 * RSVPs, pledges, and photo uploads; replaces email dependence).
 */

interface Notification {
  id: string;
  type: "rsvp" | "pledge" | "photo" | "system";
  title: string;
  body: string | null;
  relatedId: string | null;
  isRead: boolean;
  createdAt: string;
}

const TYPE_ICONS = { rsvp: Users, pledge: Gift, photo: Camera, system: Bell };
const FILTERS = [
  { value: "", label: "All" },
  { value: "rsvp", label: "RSVPs" },
  { value: "pledge", label: "Pledges" },
  { value: "photo", label: "Photos" },
] as const;

function timeAgo(iso: string): string {
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

export default function AdminMessagesPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (typeFilter: string) => {
    setLoading(true);
    try {
      const qs = typeFilter ? `?type=${typeFilter}` : "";
      const res = await fetch(`/api/admin/notifications${qs}`);
      const json = await res.json();
      setNotifications(json.notifications ?? []);
      setUnreadCount(json.unreadCount ?? 0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(filter);
  }, [filter, load]);

  const markRead = async (id: string) => {
    // Optimistic update
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
    await fetch(`/api/admin/notifications/${id}`, { method: "PATCH" });
  };

  const markAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    await fetch("/api/admin/notifications", { method: "POST" });
  };

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl text-amber-200">Messages</h1>
          <p className="text-sm text-amber-100/50">
            {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
          </p>
        </div>
        {unreadCount > 0 && (
          <button onClick={markAllRead} className="glass-btn !px-4 !py-2 !text-sm">
            <CheckCheck size={15} /> Mark all read
          </button>
        )}
      </header>

      {/* Filter pills */}
      <div className="flex gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={cn(
              "rounded-full border px-4 py-1.5 text-xs tracking-wide transition-colors",
              filter === f.value
                ? "border-amber-500/50 bg-amber-500/20 text-amber-200"
                : "border-white/10 bg-white/5 text-amber-100/50 hover:text-amber-100"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="space-y-2">
        {loading ? (
          <p className="py-12 text-center text-sm text-amber-100/40">Loading…</p>
        ) : notifications.length === 0 ? (
          <div className="glass rounded-2xl py-12 text-center text-sm text-amber-100/40">
            No messages{filter ? ` of this type` : ""} yet. RSVPs, pledges, and photo uploads will appear here.
          </div>
        ) : (
          notifications.map((n) => {
            const Icon = TYPE_ICONS[n.type] ?? Bell;
            return (
              <button
                key={n.id}
                onClick={() => !n.isRead && markRead(n.id)}
                className={cn(
                  "glass w-full rounded-2xl p-4 text-left transition-colors",
                  !n.isRead && "border-amber-500/40 bg-amber-500/10"
                )}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={cn(
                      "mt-0.5 rounded-full p-2",
                      n.isRead ? "bg-white/5 text-amber-100/40" : "bg-amber-500/20 text-amber-300"
                    )}
                  >
                    <Icon size={15} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={cn("text-sm", n.isRead ? "text-amber-100/60" : "text-amber-100")}>
                      {n.title}
                    </p>
                    {n.body && (
                      <p className="mt-1 truncate text-xs italic text-amber-100/40">“{n.body}”</p>
                    )}
                  </div>
                  <span className="shrink-0 text-[11px] text-amber-100/30">{timeAgo(n.createdAt)}</span>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
