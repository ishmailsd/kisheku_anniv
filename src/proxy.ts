import { NextRequest, NextResponse } from "next/server";
import { isUsherAllowedPath } from "@/lib/adminAuth";
import { ADMIN_COOKIE, verifyAdminSession } from "@/lib/session";

/*
 * Proxy (Next 16 rename of middleware) — protects the admin panel pages.
 *
 * /admin/login  → accessible without a session (redirects if already logged in)
 * /admin/**     → requires admin_session cookie
 * usher role    → only /admin/check-in (other paths redirect there)
 *
 * Note: /ashobi is gated at the page level. Admin API routes enforce
 * requireFullAdmin / requireStaffSession themselves.
 */

export default async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get(ADMIN_COOKIE)?.value;

  let role: "admin" | "usher" | null = null;
  if (token) {
    try {
      const session = await verifyAdminSession(token);
      role = session.role === "usher" ? "usher" : "admin";
    } catch {
      role = null;
    }
  }

  const isAuthed = role !== null;

  if (pathname === "/admin/login") {
    if (isAuthed) {
      const dest = role === "usher" ? "/admin/check-in" : "/admin";
      return NextResponse.redirect(new URL(dest, req.url));
    }
    return NextResponse.next();
  }

  if (!isAuthed) {
    return NextResponse.redirect(new URL("/admin/login", req.url));
  }

  if (role === "usher" && !isUsherAllowedPath(pathname)) {
    return NextResponse.redirect(new URL("/admin/check-in", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/admin"],
};
