import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireFullAdmin, unauthorized } from "@/lib/guards";

/*
 * GET /api/admin/notifications?type=rsvp|pledge|photo|system&limit=50
 *   Response: {
 *     notifications: [{ id, type, title, body, relatedId, isRead, createdAt }],
 *     unreadCount: number   // Total unread across ALL types (for the sidebar badge)
 *   }
 *
 * POST /api/admin/notifications   (no body)
 *   Marks ALL notifications as read. Response: { success: true }
 *
 * Frontend: /admin/messages page + AdminSidebar badge (polls GET every 60s).
 */

export async function GET(req: NextRequest) {
  if (!(await requireFullAdmin())) return unauthorized();

  const { searchParams } = req.nextUrl;
  const type = searchParams.get("type");
  const limit = Math.min(Number(searchParams.get("limit") ?? 50), 200);

  const [notifications, unreadCount] = await Promise.all([
    db.adminNotification.findMany({
      where: type ? { type } : undefined,
      orderBy: { createdAt: "desc" },
      take: limit,
    }),
    db.adminNotification.count({ where: { isRead: false } }),
  ]);

  return NextResponse.json({ notifications, unreadCount });
}

export async function POST() {
  if (!(await requireFullAdmin())) return unauthorized();

  await db.adminNotification.updateMany({
    where: { isRead: false },
    data: { isRead: true },
  });

  return NextResponse.json({ success: true });
}
