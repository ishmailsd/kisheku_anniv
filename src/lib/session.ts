import { SignJWT, jwtVerify, type JWTPayload } from "jose";

/*
 * JWT session helpers (jose — Edge-compatible, works in src/proxy.ts).
 *
 * Three independent session types, each with its own secret and cookie:
 *   guest_session  — photo wall (7d) — anonymous uploader cookie, set on first visit
 *   ashobi_session — ashobi page (72h) — set by /api/ashobi/verify
 *   admin_session  — admin panel (24h) — set by /api/admin/login
 *
 * Cookie settings (set by the API routes):
 *   httpOnly: true, sameSite: "lax", secure: NODE_ENV === "production", path: "/"
 */

export interface GuestSessionPayload extends JWTPayload {
  sub: string; // GuestSession.id (uploader cookie identity)
  table?: string;
}

export interface AshobiSessionPayload extends JWTPayload {
  sub: string; // AshobiCode document id
  code: string;
}

/** Full couple admin vs door usher (env credentials, Approach A). */
export type AdminRole = "admin" | "usher";

export interface AdminSessionPayload extends JWTPayload {
  sub: string; // Email
  /** Present on new logins; omit on legacy cookies → treated as admin */
  role?: AdminRole;
}

function secretKey(envVar: string): Uint8Array {
  const secret = process.env[envVar];
  if (!secret || secret.startsWith("generate_")) {
    throw new Error(`${envVar} is not configured — set it in .env.local`);
  }
  return new TextEncoder().encode(secret);
}

async function sign(payload: JWTPayload, envVar: string, expiresIn: string): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(secretKey(envVar));
}

async function verify<T extends JWTPayload>(token: string, envVar: string): Promise<T> {
  const { payload } = await jwtVerify(token, secretKey(envVar));
  return payload as T;
}

// ── Guest (photo wall) ──────────────────────────────────────
export const GUEST_COOKIE = "guest_session";

export function signGuestSession(payload: { sub: string; table?: string }) {
  return sign(payload, "GUEST_SESSION_SECRET", "7d");
}

export function verifyGuestSession(token: string) {
  return verify<GuestSessionPayload>(token, "GUEST_SESSION_SECRET");
}

// ── Ashobi ──────────────────────────────────────────────────
export const ASHOBI_COOKIE = "ashobi_session";

export function signAshobiSession(payload: { sub: string; code: string }) {
  return sign(payload, "ASHOBI_SESSION_SECRET", "72h");
}

export function verifyAshobiSession(token: string) {
  return verify<AshobiSessionPayload>(token, "ASHOBI_SESSION_SECRET");
}

// ── Admin ───────────────────────────────────────────────────
export const ADMIN_COOKIE = "admin_session";

export function signAdminSession(payload: { sub: string; role: AdminRole }) {
  return sign(payload, "ADMIN_SESSION_SECRET", "24h");
}

export function verifyAdminSession(token: string) {
  return verify<AdminSessionPayload>(token, "ADMIN_SESSION_SECRET");
}

/** Shared cookie options for all session cookies. */
export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};
