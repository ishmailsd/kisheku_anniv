import { NextResponse } from "next/server";
import { ADMIN_COOKIE, SESSION_COOKIE_OPTIONS } from "@/lib/session";

/*
 * POST /api/admin/logout
 * Clears the admin_session cookie. Frontend then router.push("/admin/login").
 */

export async function POST() {
  const res = NextResponse.json({ success: true });
  res.cookies.set(ADMIN_COOKIE, "", { ...SESSION_COOKIE_OPTIONS, maxAge: 0 });
  return res;
}
