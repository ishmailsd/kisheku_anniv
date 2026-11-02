import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireFullAdmin, unauthorized } from "@/lib/guards";
import { deleteFromGCS } from "@/lib/storage";

/*
 * PATCH  /api/admin/photos/[id]  { isVisible: boolean }
 * DELETE /api/admin/photos/[id]  — removes DB row + GCS objects
 */

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await requireFullAdmin())) return unauthorized();

  const { id } = await params;
  const body = await req.json();
  if (typeof body.isVisible !== "boolean") {
    return NextResponse.json({ error: "isVisible (boolean) required." }, { status: 400 });
  }

  const photo = await db.guestPhoto.update({
    where: { id },
    data: { isVisible: body.isVisible },
  });
  return NextResponse.json({ photo });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await requireFullAdmin())) return unauthorized();

  const { id } = await params;
  const photo = await db.guestPhoto.findUnique({ where: { id } });
  if (!photo) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  await deleteFromGCS(photo.storagePath);
  if (photo.thumbnailPath) await deleteFromGCS(photo.thumbnailPath);
  await db.guestPhoto.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
