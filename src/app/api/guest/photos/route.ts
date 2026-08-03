import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getGuestSession } from "@/lib/guards";

/*
 * GET /api/guest/photos?sort=recent|loved&cursor=&limit=20  (public)
 *
 * Response: {
 *   photos: [...],
 *   nextCursor: string | null,
 *   uploaderId: string | null  // if cookie present — for heart UI state
 * }
 *
 * Each photo includes heartedByMe when the guest cookie is present.
 */

export async function GET(req: NextRequest) {
  const sort = req.nextUrl.searchParams.get("sort") === "loved" ? "loved" : "recent";
  const limit = Math.min(Number(req.nextUrl.searchParams.get("limit") ?? 20), 50);
  const cursor = req.nextUrl.searchParams.get("cursor");

  const guest = await getGuestSession();
  const uploaderId = guest?.sub ?? null;

  const photos = await db.guestPhoto.findMany({
    where: { isVisible: true },
    orderBy: sort === "loved" ? [{ heartCount: "desc" }, { uploadedAt: "desc" }] : { uploadedAt: "desc" },
    take: limit + 1,
    ...(cursor
      ? {
          skip: 1,
          cursor: { id: cursor },
        }
      : {}),
    select: {
      id: true,
      imageUrl: true,
      mediaType: true,
      thumbnailUrl: true,
      caption: true,
      displayName: true,
      tableNumber: true,
      heartCount: true,
      heartedBy: true,
      uploadedAt: true,
    },
  });

  const hasMore = photos.length > limit;
  const page = hasMore ? photos.slice(0, limit) : photos;
  const nextCursor = hasMore ? page[page.length - 1]?.id ?? null : null;

  return NextResponse.json({
    photos: page.map((p) => ({
      id: p.id,
      imageUrl: p.imageUrl,
      mediaType: p.mediaType,
      thumbnailUrl: p.thumbnailUrl,
      caption: p.caption,
      displayName: p.displayName,
      tableNumber: p.tableNumber,
      heartCount: p.heartCount,
      heartedByMe: uploaderId ? p.heartedBy.includes(uploaderId) : false,
      uploadedAt: p.uploadedAt,
    })),
    nextCursor,
    uploaderId,
  });
}
