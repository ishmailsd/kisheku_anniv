import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE,
  ASHOBI_COOKIE,
  GUEST_COOKIE,
  verifyAdminSession,
  verifyAshobiSession,
  verifyGuestSession,
  type AdminSessionPayload,
  type AshobiSessionPayload,
  type GuestSessionPayload,
} from "@/lib/session";

/*
 * Server-side session guards for API routes and server components.
 */

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!token) return null;
  try {
    return await verifyAdminSession(token);
  } catch {
    return null;
  }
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
