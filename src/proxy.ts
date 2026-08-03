import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE, verifyAdminSession } from "@/lib/session";

/*
 * Proxy (Next 16 rename of middleware) — protects the admin panel pages.
 *
 * /admin/login  → accessible without a session (redirects to /admin if already logged in)
 * /admin/**     → requires a valid admin_session cookie, else redirect to /admin/login
 *
 * Note: /ashobi is guarded at the page level (server component reads the
 * ashobi_session cookie and renders the code-entry gate if absent), and
 * admin API routes each call getAdminSession() themselves — the proxy
 * only handles page navigation UX.
 */

export default async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get(ADMIN_COOKIE)?.value;

  let isAuthed = false;
  if (token) {
    try {
      await verifyAdminSession(token);
      isAuthed = true;
    } catch {
      isAuthed = false;
    }
  }

  if (pathname === "/admin/login") {
    if (isAuthed) {
      return NextResponse.redirect(new URL("/admin", req.url));
    }
    return NextResponse.next();
  }

  if (!isAuthed) {
    return NextResponse.redirect(new URL("/admin/login", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/admin"],
};
