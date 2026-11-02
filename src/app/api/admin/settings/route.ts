import { NextRequest, NextResponse } from "next/server";
import { requireFullAdmin, unauthorized } from "@/lib/guards";
import { getGuestUploadCap, setGuestUploadCap } from "@/lib/guest";

/*
 * GET  /api/admin/settings — { guestUploadCap }
 * PATCH /api/admin/settings — { guestUploadCap: number } → updates singleton SiteSettings
 *
 * Frontend: /admin/photos settings strip. Guest session/upload APIs read the same value.
 */

export async function GET() {
  if (!(await requireFullAdmin())) return unauthorized();
  const guestUploadCap = await getGuestUploadCap();
  return NextResponse.json({ guestUploadCap });
}

export async function PATCH(req: NextRequest) {
  if (!(await requireFullAdmin())) return unauthorized();

  const body = await req.json();
  const raw = Number(body?.guestUploadCap);
  if (!Number.isFinite(raw) || raw < 1 || raw > 100) {
    return NextResponse.json({ error: "guestUploadCap must be 1–100." }, { status: 400 });
  }

  const guestUploadCap = await setGuestUploadCap(raw);
  return NextResponse.json({ guestUploadCap });
}
