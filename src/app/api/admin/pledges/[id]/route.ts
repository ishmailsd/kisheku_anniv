import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireFullAdmin, unauthorized } from "@/lib/guards";

/*
 * PATCH /api/admin/pledges/[id]
 * Request: { status: "PAID" | "CANCELLED" }
 * Confirms (or cancels) a pending Monime pledge (e.g. missed webhook).
 */

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await requireFullAdmin())) return unauthorized();

  const { id } = await params;
  const body = await req.json();
  if (body.status !== "PAID" && body.status !== "CANCELLED") {
    return NextResponse.json({ error: "status must be PAID or CANCELLED." }, { status: 400 });
  }

  const existing = await db.pledge.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Pledge not found." }, { status: 404 });
  }

  const pledge = await db.pledge.update({
    where: { id },
    data: { status: body.status },
  });

  if (body.status === "PAID") {
    await db.adminNotification.create({
      data: {
        type: "pledge",
        title: `Manual payment confirmed — ${pledge.guestName}`,
        body: pledge.manualNote ?? null,
        relatedId: pledge.id,
      },
    });
  }

  return NextResponse.json({ pledge });
}
