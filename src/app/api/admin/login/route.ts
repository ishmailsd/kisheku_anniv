import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { signAdminSession, ADMIN_COOKIE, SESSION_COOKIE_OPTIONS } from "@/lib/session";
import { adminLoginLimiter } from "@/lib/rateLimit";

/*
 * POST /api/admin/login
 *
 * Request:  { email: string, password: string }
 * Response: 200 { success: true }  (sets httpOnly admin_session cookie, 24h)
 *           401 { error }          (bad credentials — same message for both cases)
 *           429 { error }          (rate limited: 5 attempts / 15 min / IP)
 *
 * Frontend: /admin/login page POSTs here, then router.push("/admin").
 */

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

/**
 * Normalize ADMIN_PASSWORD_HASH for both local .env and Vercel.
 * - Local Next.js .env often stores: "\$2b\$12\$...." (escaped $)
 * - Vercel should store the raw hash: $2b$12$.... (no backslashes, no quotes)
 * Pasting the local value into Vercel used to break login with 401.
 */
function normalizePasswordHash(raw: string): string {
  let h = raw.trim();
  if (
    (h.startsWith('"') && h.endsWith('"')) ||
    (h.startsWith("'") && h.endsWith("'"))
  ) {
    h = h.slice(1, -1);
  }
  // Turn \$ → $ (from local .env escaping)
  h = h.replace(/\\\$/g, "$");
  return h.trim();
}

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

    const adminEmail = process.env.ADMIN_EMAIL;
    const passwordHashRaw = process.env.ADMIN_PASSWORD_HASH;
    if (!adminEmail || !passwordHashRaw) {
      console.error("[admin/login] ADMIN_EMAIL / ADMIN_PASSWORD_HASH not configured");
      return NextResponse.json({ error: "Server configuration error." }, { status: 500 });
    }

    const passwordHash = normalizePasswordHash(passwordHashRaw);
    if (!passwordHash.startsWith("$2")) {
      console.error(
        "[admin/login] ADMIN_PASSWORD_HASH does not look like a bcrypt hash (expected to start with $2a$/$2b$). Check Vercel env — paste the raw hash without quotes; no need to escape $ on Vercel."
      );
      return NextResponse.json({ error: "Server configuration error." }, { status: 500 });
    }

    const email = parsed.data.email.trim().toLowerCase();
    const emailMatches = email === adminEmail.trim().toLowerCase();
    // Always run bcrypt.compare to keep timing consistent
    const passwordMatches = await bcrypt.compare(parsed.data.password, passwordHash);

    if (!emailMatches || !passwordMatches) {
      return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
    }

    const token = await signAdminSession({ sub: email });
    const res = NextResponse.json({ success: true });
    res.cookies.set(ADMIN_COOKIE, token, { ...SESSION_COOKIE_OPTIONS, maxAge: 60 * 60 * 24 });
    return res;
  } catch (error) {
    console.error("[admin/login] Unexpected error:", error);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}
