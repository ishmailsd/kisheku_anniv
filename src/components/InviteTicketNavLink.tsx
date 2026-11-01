"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Ticket } from "lucide-react";
import { invitePathFromToken, readRememberedInviteToken } from "@/lib/inviteStorage";

/*
 * Shows “Your ticket” in public nav when this browser previously opened
 * /invite/[token]. Additive — hidden until a token is remembered.
 */

export default function InviteTicketNavLink({
  onNavigate,
  className,
  variant = "desktop",
}: {
  onNavigate?: () => void;
  className?: string;
  variant?: "desktop" | "mobile";
}) {
  const [href, setHref] = useState<string | null>(null);

  useEffect(() => {
    const token = readRememberedInviteToken();
    setHref(token ? invitePathFromToken(token) : null);
  }, []);

  if (!href) return null;

  if (variant === "mobile") {
    return (
      <Link
        href={href}
        onClick={onNavigate}
        className={className}
        style={{ color: "rgba(253,230,138,0.85)" }}
      >
        Your ticket
      </Link>
    );
  }

  return (
    <Link
      href={href}
      onClick={onNavigate}
      className={
        className ??
        "inline-flex items-center gap-1.5 text-sm text-amber-200/80 transition-colors hover:text-amber-100"
      }
      title="Back to your invitation & ticket"
    >
      <Ticket size={14} aria-hidden />
      Your ticket
    </Link>
  );
}
