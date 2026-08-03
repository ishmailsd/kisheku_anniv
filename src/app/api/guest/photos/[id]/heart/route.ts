import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getGuestSession, unauthorized } from "@/lib/guards";
import { checkRateLimit } from "@/lib/rateLimit";

/*
 * POST /api/guest/photos/[id]/heart  (requires guest_session cookie)
 *
 * Toggles heart for this uploaderId. Response: { heartCount, heartedByMe }
 */

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const guest = await getGuestSession();
  if (!guest) return unauthorized();

  const { id } = await params;
  const { allowed } = await checkRateLimit(`heart:${guest.sub}`, 60, 60 * 1000);
  if (!allowed) {
    return NextResponse.json({ error: "Too many hearts — slow down a bit." }, { status: 429 });
  }

  const photo = await db.guestPhoto.findFirst({
    where: { id, isVisible: true },
  });
  if (!photo) {
    return NextResponse.json({ error: "Photo not found." }, { status: 404 });
  }

  const already = photo.heartedBy.includes(guest.sub);
  const heartedBy = already
    ? photo.heartedBy.filter((u) => u !== guest.sub)
    : [...photo.heartedBy, guest.sub];
  const heartCount = Math.max(0, photo.heartCount + (already ? -1 : 1));

  const updated = await db.guestPhoto.update({
    where: { id },
    data: { heartedBy, heartCount },
  });

  return NextResponse.json({
    heartCount: updated.heartCount,
    heartedByMe: !already,
  });
}
