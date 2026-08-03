import { db } from "@/lib/db";

/** Fallback max uploads per cookie when SiteSettings row is missing. */
export const DEFAULT_GUEST_UPLOAD_CAP = 5;

/**
 * @deprecated Prefer getGuestUploadCap() — kept for client initial UI before session loads.
 * Server always uses getGuestUploadCap().
 */
export const GUEST_UPLOAD_CAP = DEFAULT_GUEST_UPLOAD_CAP;

/** Max bytes per guest upload (images + videos). Venue WiFi-friendly. */
export const GUEST_UPLOAD_MAX_BYTES = 20 * 1024 * 1024; // 20 MB

/** Guest photo-wall cookie lifetime (matches JWT exp). */
export const GUEST_COOKIE_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

const SETTINGS_ID = "singleton";

/**
 * Resolve the live upload cap from SiteSettings (admin-editable).
 * Upserts the singleton row so first boot never fails.
 *
 * Frontend: use `uploadCap` from POST /api/guest/session — do not hardcode.
 */
export async function getGuestUploadCap(): Promise<number> {
  const row = await db.siteSettings.upsert({
    where: { id: SETTINGS_ID },
    create: { id: SETTINGS_ID, guestUploadCap: DEFAULT_GUEST_UPLOAD_CAP },
    update: {},
  });
  const cap = row.guestUploadCap;
  if (!Number.isFinite(cap) || cap < 1) return DEFAULT_GUEST_UPLOAD_CAP;
  return Math.min(Math.floor(cap), 100);
}

export async function setGuestUploadCap(cap: number): Promise<number> {
  const next = Math.min(100, Math.max(1, Math.floor(cap)));
  const row = await db.siteSettings.upsert({
    where: { id: SETTINGS_ID },
    create: { id: SETTINGS_ID, guestUploadCap: next },
    update: { guestUploadCap: next },
  });
  return row.guestUploadCap;
}
