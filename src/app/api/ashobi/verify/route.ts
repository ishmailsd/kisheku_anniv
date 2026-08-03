import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { signAshobiSession, ASHOBI_COOKIE, SESSION_COOKIE_OPTIONS } from "@/lib/session";
import { ashobiVerifyLimiter } from "@/lib/rateLimit";

/*
 * POST /api/ashobi/verify  (public)
 *
 * Request:  { code: string }
 * Response: 200 { success: true }  (sets httpOnly ashobi_session cookie, 72h)
 *           401 { error }          (invalid/deactivated code)
 *           429 { error }          (rate limited: 10 attempts / hour / IP)
 *
 * Frontend: AshobiGate component on /ashobi POSTs here, then router.refresh()
 * so the server component re-renders with the session and shows the gallery.
 */

const verifySchema = z.object({ code: z.string().min(1).max(40) });

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    const { allowed } = await ashobiVerifyLimiter(ip);
    if (!allowed) {
      return NextResponse.json(
        { error: "Too many attempts. Try again in an hour." },
        { status: 429 }
      );
    }

    const parsed = verifySchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Please enter a code." }, { status: 400 });
    }

    const code = parsed.data.code.trim().toUpperCase();
    const record = await db.ashobiCode.findUnique({ where: { code } });

    if (!record || !record.isActive) {
      return NextResponse.json(
        { error: "That code isn't valid. Please check with the couple." },
        { status: 401 }
      );
    }

    // Track usage (codes are reusable)
    await db.ashobiCode.update({
      where: { id: record.id },
      data: { usedAt: record.usedAt ?? new Date(), lastUsedAt: new Date() },
    });

    const token = await signAshobiSession({ sub: record.id, code: record.code });
    const res = NextResponse.json({ success: true });
    res.cookies.set(ASHOBI_COOKIE, token, { ...SESSION_COOKIE_OPTIONS, maxAge: 60 * 60 * 72 });
    return res;
  } catch (error) {
    console.error("[ashobi/verify] Unexpected error:", error);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}
