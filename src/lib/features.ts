import { SITE_CONFIG } from "@/lib/constants";

/*
 * Feature visibility helpers for the public invite.
 *
 * NEXT_PUBLIC_SHOW_GUEST_PHOTOS:
 *   "true"  — always show Photos nav + teaser (default for testing / pre-event)
 *   "false" — hide
 *   "auto"  — show from 7 days before the event date onward
 */

export function isGuestPhotosPublic(): boolean {
  const flag = (process.env.NEXT_PUBLIC_SHOW_GUEST_PHOTOS ?? "true").toLowerCase();
  if (flag === "false" || flag === "0" || flag === "off") return false;
  if (flag === "true" || flag === "1" || flag === "on") return true;

  // auto
  const event = new Date(`${SITE_CONFIG.event.date}T00:00:00`);
  if (Number.isNaN(event.getTime())) return true;
  const start = new Date(event);
  start.setDate(start.getDate() - 7);
  return Date.now() >= start.getTime();
}
