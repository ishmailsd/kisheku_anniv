import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireFullAdmin, unauthorized } from "@/lib/guards";
import { getGuestUploadCap } from "@/lib/guest";

/*
 * PATCH /api/admin/sessions/[id]
 * Body: { resetQuota: true }  — sets photoCount to 0 (photos stay on the wall)
 *
 * Use during testing when a cookie has hit the upload cap.
 */

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await requireFullAdmin())) return unauthorized();

  const { id } = await params;
  const body = await req.json();

  if (!body?.resetQuota) {
    return NextResponse.json({ error: "Pass { resetQuota: true }." }, { status: 400 });
  }

  const existing = await db.guestSession.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Session not found." }, { status: 404 });
  }

  const session = await db.guestSession.update({
    where: { id },
    data: { photoCount: 0 },
  });
  const uploadCap = await getGuestUploadCap();

  return NextResponse.json({
    session: {
      id: session.id,
      photoCount: session.photoCount,
      remaining: uploadCap,
      tableNumber: session.tableNumber,
      displayName: session.displayName,
    },
  });
}
