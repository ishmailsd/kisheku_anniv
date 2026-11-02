import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE,
  ASHOBI_COOKIE,
  GUEST_COOKIE,
  verifyAdminSession,
  verifyAshobiSession,
  verifyGuestSession,
  type AdminRole,
  type AdminSessionPayload,
  type AshobiSessionPayload,
  type GuestSessionPayload,
} from "@/lib/session";

/*
 * Server-side session guards for API routes and server components.
 *
 * Roles (JWT claim `role`):
 *   admin — full panel
 *   usher — door check-in only (legacy cookies without role → treated as admin)
 */

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!token) return null;
  try {
    const session = await verifyAdminSession(token);
    // Back-compat: sessions minted before role claim
    if (!session.role) {
      return { ...session, role: "admin" as AdminRole };
    }
    return session;
  } catch {
    return null;
  }
}

/** Any logged-in staff (admin or usher). */
export async function requireStaffSession(): Promise<AdminSessionPayload | null> {
  return getAdminSession();
}

/** Full admin only — use on mutating / sensitive admin APIs. */
export async function requireFullAdmin(): Promise<AdminSessionPayload | null> {
  const session = await getAdminSession();
  if (!session || session.role === "usher") return null;
  return session;
}

export function forbidden() {
  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}

export async function getAshobiSession(): Promise<AshobiSessionPayload | null> {
  const token = (await cookies()).get(ASHOBI_COOKIE)?.value;
  if (!token) return null;
  try {
    return await verifyAshobiSession(token);
  } catch {
    return null;
  }
}

export async function getGuestSession(): Promise<GuestSessionPayload | null> {
  const token = (await cookies()).get(GUEST_COOKIE)?.value;
  if (!token) return null;
  try {
    return await verifyGuestSession(token);
  } catch {
    return null;
  }
}

/** Standard 401 response for protected API routes. */
export function unauthorized() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}
