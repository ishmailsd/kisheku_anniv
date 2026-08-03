import { db } from "@/lib/db";

/*
 * MongoDB-backed fixed-window rate limiter — no external service needed.
 * Counters live in the `rate_limit_entries` collection (RateLimitEntry model).
 *
 * How it works:
 *   - Each (key) has a counter and a windowStart timestamp.
 *   - If the window has expired, the counter resets to 1 with a fresh window.
 *   - Otherwise the counter increments; when it exceeds `max`, the request
 *     is rejected.
 *
 * Expired entries are lazily overwritten on next use — at wedding-guest
 * scale no cleanup job is needed.
 */

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
}

export async function checkRateLimit(
  key: string,
  max: number,
  windowMs: number
): Promise<RateLimitResult> {
  const now = new Date();
  const entry = await db.rateLimitEntry.findUnique({ where: { key } });

  // No entry yet, or window expired → start a fresh window
  if (!entry || now.getTime() - entry.windowStart.getTime() > windowMs) {
    await db.rateLimitEntry.upsert({
      where: { key },
      create: { key, count: 1, windowStart: now },
      update: { count: 1, windowStart: now },
    });
    return { allowed: true, remaining: max - 1 };
  }

  if (entry.count >= max) {
    return { allowed: false, remaining: 0 };
  }

  await db.rateLimitEntry.update({
    where: { key },
    data: { count: { increment: 1 } },
  });
  return { allowed: true, remaining: max - entry.count - 1 };
}

// ── Pre-configured limiters ─────────────────────────────────

/** 3 OTP requests per phone per 10 minutes. */
export const otpRequestLimiter = (phone: string) =>
  checkRateLimit(`otp-req:${phone}`, 3, 10 * 60 * 1000);

/** 5 OTP verification attempts per phone per 10 minutes. */
export const otpVerifyLimiter = (phone: string) =>
  checkRateLimit(`otp-verify:${phone}`, 5, 10 * 60 * 1000);

/** 5 uploads per guest session per 8 hours (session lifetime). */
export const uploadLimiter = (sessionId: string) =>
  checkRateLimit(`upload:${sessionId}`, 5, 8 * 60 * 60 * 1000);

/** 10 Ashobi code attempts per IP per hour. */
export const ashobiVerifyLimiter = (ip: string) =>
  checkRateLimit(`ashobi:${ip}`, 10, 60 * 60 * 1000);

/** 5 admin login attempts per IP per 15 minutes. */
export const adminLoginLimiter = (ip: string) =>
  checkRateLimit(`admin-login:${ip}`, 5, 15 * 60 * 1000);
