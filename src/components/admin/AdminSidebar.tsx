"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Mail,
  Users,
  Gift,
  KeyRound,
  LogOut,
  Camera,
  QrCode,
  Ticket,
  ScanLine,
} from "lucide-react";
import { cn } from "@/lib/utils";

/*
 * Admin sidebar — nav + unread messages badge (polls /api/admin/notifications
 * every 60s) + logout. Rendered by the (panel) layout on every admin page.
 */

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/messages", label: "Messages", icon: Mail },
  { href: "/admin/invites", label: "Invites", icon: Ticket },
  { href: "/admin/check-in", label: "Check-in", icon: ScanLine },
  { href: "/admin/rsvp", label: "RSVPs", icon: Users },
  { href: "/admin/registry", label: "Registry", icon: Gift },
  { href: "/admin/photos", label: "Photos", icon: Camera },
  { href: "/admin/ashobi", label: "Ashobi", icon: KeyRound },
  { href: "/admin/qr", label: "Table QR", icon: QrCode },
];

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const fetchUnread = async () => {
      try {
        const res = await fetch("/api/admin/notifications?limit=1");
        if (!res.ok) return;
        const json = await res.json();
        if (!cancelled) setUnread(json.unreadCount ?? 0);
      } catch {
        /* Silent — badge is non-critical */
      }
    };

    fetchUnread();
    const interval = setInterval(fetchUnread, 60_000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [pathname]); // Refetch on navigation (e.g. after reading messages)

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <aside className="glass-dark flex w-full flex-row items-center gap-1 overflow-x-auto rounded-2xl p-2 md:min-h-[80vh] md:w-56 md:flex-col md:items-stretch md:p-4">
      <div className="hidden md:block px-3 pb-4 border-b border-white/10 mb-2">
        <p className="font-script text-2xl text-amber-300">S &amp; K</p>
        <p className="text-[11px] uppercase tracking-widest text-amber-100/40">Admin Panel</p>
      </div>

      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors whitespace-nowrap",
              active
                ? "bg-amber-500/20 text-amber-200 border border-amber-500/30"
                : "text-amber-100/60 hover:bg-white/5 hover:text-amber-100"
            )}
          >
            <Icon size={16} />
            <span>{label}</span>
            {label === "Messages" && unread > 0 && (
              <span className="ml-auto rounded-full bg-amber-500 px-2 py-0.5 text-[11px] font-bold text-purple-950">
                {unread}
              </span>
            )}
          </Link>
        );
      })}

      <button
        onClick={handleLogout}
        className="mt-auto flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-amber-100/50 transition-colors hover:bg-white/5 hover:text-amber-100 whitespace-nowrap"
      >
        <LogOut size={16} />
        <span>Log Out</span>
      </button>
    </aside>
  );
}
