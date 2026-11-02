import { NextRequest, NextResponse } from "next/server";
import { randomInt } from "crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireFullAdmin, unauthorized } from "@/lib/guards";

/*
 * GET  /api/admin/ashobi-codes
 *   Response: { codes: AshobiCode[] }  (newest first)
 *
 * POST /api/admin/ashobi-codes
 *   Request:  { guestName?, guestPhone?, code? }  — code auto-generated if omitted
 *   Response: { code: AshobiCode }
 *
 * Frontend: /admin/ashobi page. Codes are shareable (e.g. "ASHOBI-4H7K")
 * and reusable until deactivated.
 */

const createSchema = z.object({
  guestName: z.string().max(80).optional().or(z.literal("")),
  guestPhone: z.string().max(25).optional().or(z.literal("")),
  code: z.string().min(4).max(30).optional().or(z.literal("")),
});

/** Unambiguous charset (no O/0/I/1/L). */
const CHARSET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function generateCode(): string {
  let suffix = "";
  for (let i = 0; i < 4; i++) suffix += CHARSET[randomInt(CHARSET.length)];
  return `ASHOBI-${suffix}`;
}

export async function GET() {
  if (!(await requireFullAdmin())) return unauthorized();

  const codes = await db.ashobiCode.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json({ codes });
}

export async function POST(req: NextRequest) {
  if (!(await requireFullAdmin())) return unauthorized();

  const parsed = createSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid data." }, { status: 400 });
  }

  // Custom code, or generate until unique (collision odds are tiny)
  let code = parsed.data.code?.trim().toUpperCase() || generateCode();
  for (let attempt = 0; attempt < 5; attempt++) {
    const exists = await db.ashobiCode.findUnique({ where: { code } });
    if (!exists) break;
    if (parsed.data.code) {
      return NextResponse.json({ error: "That code already exists." }, { status: 409 });
    }
    code = generateCode();
  }

  const created = await db.ashobiCode.create({
    data: {
      code,
      guestName: parsed.data.guestName || null,
      guestPhone: parsed.data.guestPhone || null,
    },
  });

  return NextResponse.json({ code: created });
}
