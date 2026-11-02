import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireFullAdmin, unauthorized } from "@/lib/guards";

/*
 * PATCH  /api/admin/ashobi-codes/[id]
 *   Request:  { isActive: boolean }  — activate/deactivate a code
 *   Response: { code }
 *
 * DELETE /api/admin/ashobi-codes/[id]
 *   Response: { success: true }
 */

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await requireFullAdmin())) return unauthorized();

  const { id } = await params;
  const body = await req.json();
  if (typeof body.isActive !== "boolean") {
    return NextResponse.json({ error: "isActive (boolean) required." }, { status: 400 });
  }

  const code = await db.ashobiCode.update({
    where: { id },
    data: { isActive: body.isActive },
  });

  return NextResponse.json({ code });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await requireFullAdmin())) return unauthorized();

  const { id } = await params;
  await db.ashobiCode.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
