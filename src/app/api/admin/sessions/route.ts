import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireFullAdmin, unauthorized } from "@/lib/guards";
import { getGuestUploadCap } from "@/lib/guest";

/*
 * GET /api/admin/sessions — list GuestSession rows for quota management
 * Response: { sessions: [...], uploadCap }
 *
 * Frontend: /admin/photos — reset quota without deleting uploaded photos.
 */

export async function GET() {
  if (!(await requireFullAdmin())) return unauthorized();

  const [sessions, uploadCap] = await Promise.all([
    db.guestSession.findMany({
      orderBy: { updatedAt: "desc" },
      take: 100,
    }),
    getGuestUploadCap(),
  ]);

  return NextResponse.json({
    uploadCap,
    sessions: sessions.map((s) => ({
      id: s.id,
      tableNumber: s.tableNumber,
      displayName: s.displayName,
      photoCount: s.photoCount,
      remaining: Math.max(0, uploadCap - s.photoCount),
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
    })),
  });
}
