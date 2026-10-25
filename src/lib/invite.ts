import { randomBytes } from "crypto";
import { normalizePhone } from "@/lib/utils";
import { SITE_CONFIG } from "@/lib/constants";

/*
 * Invite / ticketing helpers.
 *
 * Frontend:
 *   - Admin Compose creates a party → copy WhatsApp link via whatsappInviteUrl()
 *   - Guest ticket QR encodes invitePublicUrl(token)
 *   - Check-in scanner parses token from that URL (or raw token)
 */

/** URL-safe opaque token (22 chars). Not the Mongo ObjectId. */
export function generateInviteToken(): string {
  return randomBytes(16).toString("base64url");
}

export function appBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
  return raw && raw.length > 0 ? raw : "http://localhost:3000";
}

export function invitePublicUrl(token: string): string {
  return `${appBaseUrl()}/invite/${token}`;
}

/**
 * Extract invite token from a pasted URL or raw token.
 * Accepts: full /invite/<token> URL, trailing slash, or bare token.
 */
export function parseInviteToken(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  try {
    if (trimmed.includes("/invite/")) {
      const u = new URL(trimmed, appBaseUrl());
      const parts = u.pathname.split("/").filter(Boolean);
      const idx = parts.indexOf("invite");
      if (idx >= 0 && parts[idx + 1]) {
        return parts[idx + 1].replace(/[^A-Za-z0-9_-]/g, "") || null;
      }
    }
  } catch {
    /* fall through to bare token */
  }

  const bare = trimmed.replace(/[^A-Za-z0-9_-]/g, "");
  return bare.length >= 8 ? bare : null;
}

/**
 * wa.me deep link with a prefilled invite message.
 * phoneInput: any local/E.164 format; returns null if phone can't be normalized.
 */
export function whatsappInviteUrl(phoneInput: string, token: string, displayName: string): string | null {
  const e164 = normalizePhone(phoneInput);
  if (!e164) return null;
  const digits = e164.replace(/\D/g, "");
  const link = invitePublicUrl(token);
  const text = [
    `Hi ${displayName}!`,
    ``,
    `You're invited to celebrate ${SITE_CONFIG.couple.combinedName}'s ${SITE_CONFIG.event.anniversary} year anniversary.`,
    `${SITE_CONFIG.event.displayDate} · ${SITE_CONFIG.event.venue.shortName ?? SITE_CONFIG.event.venue.name}`,
    ``,
    `Please RSVP and save your ticket here:`,
    link,
  ].join("\n");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

/** Safe public shape for guest /invite/[token] (never expose internal ids beyond token). */
export function publicInviteShape(party: {
  token: string;
  displayName: string;
  seatsAllowed: number;
  attending: string | null;
  seatsClaimed: number | null;
  guestNames: string[];
  mealPref: string | null;
  dietary: string | null;
  message: string | null;
  tableNumber: string | null;
  checkedInAt: Date | null;
  checkedInCount: number;
}) {
  return {
    token: party.token,
    displayName: party.displayName,
    seatsAllowed: party.seatsAllowed,
    attending: party.attending,
    seatsClaimed: party.seatsClaimed,
    guestNames: party.guestNames,
    mealPref: party.mealPref,
    dietary: party.dietary,
    message: party.message,
    tableNumber: party.tableNumber,
    checkedIn: Boolean(party.checkedInAt),
    checkedInCount: party.checkedInCount,
    ticketUrl: invitePublicUrl(party.token),
  };
}
