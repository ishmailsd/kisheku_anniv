/*
 * Browser-only bookmark of the guest's private invite token.
 * Set when /invite/[token] loads successfully; homepage Navigation reads it
 * to show “Your ticket”. Not a security boundary — the token URL is the
 * credential; this only helps them find it again on the same device.
 */

export const INVITE_TOKEN_STORAGE_KEY = "kisheku_invite_token";

export function rememberInviteToken(token: string): void {
  if (typeof window === "undefined") return;
  const clean = token.replace(/[^A-Za-z0-9_-]/g, "");
  if (clean.length < 8) return;
  try {
    window.localStorage.setItem(INVITE_TOKEN_STORAGE_KEY, clean);
  } catch {
    /* private mode / quota — non-fatal */
  }
}

export function readRememberedInviteToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(INVITE_TOKEN_STORAGE_KEY);
    if (!raw) return null;
    const clean = raw.replace(/[^A-Za-z0-9_-]/g, "");
    return clean.length >= 8 ? clean : null;
  } catch {
    return null;
  }
}

export function invitePathFromToken(token: string): string {
  return `/invite/${encodeURIComponent(token)}`;
}
