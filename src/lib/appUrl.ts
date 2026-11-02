/*
 * Canonical public site URL — used for invite links, Monime redirects, QR codes.
 *
 * Production: prefer https://www.shekish.com (Vercel currently 308s apex → www).
 * Monime webhooks must hit the non-redirect host or deliveries fail as non-2xx.
 * Override anytime with NEXT_PUBLIC_APP_URL (no trailing slash).
 *
 * Localhost fallback is ONLY for local `next dev` when the env var is unset.
 * On Vercel/production, we never fall back to localhost — that would put
 * dead links in WhatsApp invite messages.
 */

export const PRODUCTION_APP_URL = "https://www.shekish.com";

export function appBaseUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, "");
  if (fromEnv && fromEnv.length > 0) {
    return fromEnv;
  }

  // Vercel / NODE_ENV=production → real domain, never localhost
  if (
    process.env.VERCEL_ENV === "production" ||
    process.env.NODE_ENV === "production"
  ) {
    return PRODUCTION_APP_URL;
  }

  // Preview deployments on Vercel without NEXT_PUBLIC_APP_URL
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL.replace(/^https?:\/\//, "")}`;
  }

  return "http://localhost:3000";
}
