import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { authenticateAdminCredentials } from "@/lib/adminAuth";
import { signAdminSession, ADMIN_COOKIE, SESSION_COOKIE_OPTIONS } from "@/lib/session";
import { adminLoginLimiter } from "@/lib/rateLimit";

/*
 * POST /api/admin/login
 *
 * Request:  { email: string, password: string }
 * Response: 200 { success: true, role: "admin" | "usher" }
 *           (sets httpOnly admin_session cookie, 24h)
 *           401 { error } | 429 { error }
 *
 * Credentials (Vercel env):
 *   ADMIN_EMAIL + ADMIN_PASSWORD_HASH → role admin (full panel)
 *   USHER_EMAIL + USHER_PASSWORD_HASH → role usher (check-in only)
 *
 * Frontend: /admin/login → admin dashboard or /admin/check-in for ushers.
 */

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    const { allowed } = await adminLoginLimiter(ip);
    if (!allowed) {
      return NextResponse.json(
        { error: "Too many attempts. Try again in 15 minutes." },
        { status: 429 }
      );
    }

    const parsed = loginSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
    }

    if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD_HASH) {
      console.error("[admin/login] ADMIN_EMAIL / ADMIN_PASSWORD_HASH not configured");
      return NextResponse.json({ error: "Server configuration error." }, { status: 500 });
    }

    const matched = await authenticateAdminCredentials(
      parsed.data.email,
      parsed.data.password
    );

    if (!matched) {
      return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
    }

    const token = await signAdminSession({ sub: matched.email, role: matched.role });
    const res = NextResponse.json({ success: true, role: matched.role });
    res.cookies.set(ADMIN_COOKIE, token, { ...SESSION_COOKIE_OPTIONS, maxAge: 60 * 60 * 24 });
    return res;
  } catch (error) {
    console.error("[admin/login] Unexpected error:", error);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}
