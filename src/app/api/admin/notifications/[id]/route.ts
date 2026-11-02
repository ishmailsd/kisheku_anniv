import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireFullAdmin, unauthorized } from "@/lib/guards";

/*
 * PATCH /api/admin/notifications/[id]
 * Marks a single notification as read. Response: { success: true }
 */

export async function PATCH(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await requireFullAdmin())) return unauthorized();

  const { id } = await params;
  await db.adminNotification.update({
    where: { id },
    data: { isRead: true },
  });

  return NextResponse.json({ success: true });
}
