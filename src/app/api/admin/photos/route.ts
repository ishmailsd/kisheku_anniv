import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireFullAdmin, unauthorized } from "@/lib/guards";
import { deleteFromGCS } from "@/lib/storage";

/*
 * GET /api/admin/photos — list all (incl. hidden) for moderation
 * PATCH /api/admin/photos? — use [id] route
 */

export async function GET(req: NextRequest) {
  if (!(await requireFullAdmin())) return unauthorized();

  const includeHidden = req.nextUrl.searchParams.get("all") === "1";
  const photos = await db.guestPhoto.findMany({
    where: includeHidden ? undefined : { isVisible: true },
    orderBy: { uploadedAt: "desc" },
    take: 200,
  });

  return NextResponse.json({ photos });
}
