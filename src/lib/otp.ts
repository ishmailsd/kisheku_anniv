import { randomInt, createHash } from "crypto";
import bcrypt from "bcryptjs";

/*
 * OTP helpers — optional / unused by the current guest photo wall.
 * Photo wall identity is an anonymous httpOnly cookie (see lib/guest.ts + POST /api/guest/session).
 * Kept for a possible future SMS path; do not wire into /guest-photos without an explicit product decision.
 *
 * hashPhone() remains available if a future flow needs stable phone digests.
 */

export function generateOTP(): string {
  // crypto.randomInt is CSPRNG-backed; zero-padded to 6 digits
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

export async function hashOTP(otp: string): Promise<string> {
  return bcrypt.hash(otp, 10);
}

export async function verifyOTP(input: string, hash: string): Promise<boolean> {
  return bcrypt.compare(input, hash);
}

export function hashPhone(phone: string): string {
  return createHash("sha256").update(phone).digest("hex");
}

/** OTP validity window in milliseconds (10 minutes). */
export const OTP_TTL_MS = 10 * 60 * 1000;
