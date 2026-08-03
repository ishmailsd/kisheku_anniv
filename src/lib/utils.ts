import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/*
 * Normalize a phone number to E.164.
 * Default country: Sierra Leone (+232).
 *
 * Examples:
 *   "076 123 456"    → "+23276123456"
 *   "23276123456"    → "+23276123456"
 *   "+23276123456"   → "+23276123456"
 *   "0044 7911 ..."  → "+447911..."
 *
 * Returns null if the result doesn't look like a plausible E.164 number.
 */
export function normalizePhone(input: string, defaultCountryCode = "232"): string | null {
  let digits = input.replace(/[^\d+]/g, "");

  if (digits.startsWith("00")) {
    // International dialing prefix → +
    digits = `+${digits.slice(2)}`;
  } else if (digits.startsWith("0")) {
    // Local format → prepend default country code
    digits = `+${defaultCountryCode}${digits.slice(1)}`;
  } else if (!digits.startsWith("+")) {
    // Bare number — assume it already includes a country code if long enough,
    // otherwise treat as local
    digits = digits.length > 9 ? `+${digits}` : `+${defaultCountryCode}${digits}`;
  }

  // E.164: + followed by 8–15 digits
  return /^\+\d{8,15}$/.test(digits) ? digits : null;
}
