import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { db } from "@/lib/db";
import { getGuestSession, unauthorized } from "@/lib/guards";
import { uploadToGCS } from "@/lib/storage";
import { GUEST_UPLOAD_MAX_BYTES, getGuestUploadCap } from "@/lib/guest";

/*
 * POST /api/guest/upload  (multipart, requires guest_session cookie)
 *
 * Fields:
 *   file        — image or video (required)
 *   thumbnail   — optional JPEG poster for videos
 *   caption?    — max 200
 *   displayName? — optional "from …" label
 *
 * Cap: SiteSettings.guestUploadCap (admin-editable).
 * Size: GUEST_UPLOAD_MAX_BYTES (20 MB) per file.
 *
 * Response: { photo, remaining, photoCount, uploadCap }
 */

const MAX_BYTES = GUEST_UPLOAD_MAX_BYTES;
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"]);
const VIDEO_TYPES = new Set(["video/mp4", "video/quicktime", "video/webm"]);

export async function POST(req: NextRequest) {
  const guest = await getGuestSession();
  if (!guest) return unauthorized();

  try {
    const session = await db.guestSession.findUnique({ where: { id: guest.sub } });
    if (!session) return unauthorized();

    const uploadCap = await getGuestUploadCap();
    if (session.photoCount >= uploadCap) {
      return NextResponse.json(
        { error: `You've reached the limit of ${uploadCap} uploads from this device.` },
        { status: 429 }
      );
    }

    const form = await req.formData();
    const file = form.get("file");
    const thumb = form.get("thumbnail");
    const caption = String(form.get("caption") ?? "").trim().slice(0, 200) || null;
    const displayName = String(form.get("displayName") ?? "").trim().slice(0, 60) || null;

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "file required." }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "File too large (max 20MB)." }, { status: 400 });
    }

    const contentType = file.type || "application/octet-stream";
    const isImage = IMAGE_TYPES.has(contentType) || contentType.startsWith("image/");
    const isVideo = VIDEO_TYPES.has(contentType) || contentType.startsWith("video/");
    if (!isImage && !isVideo) {
      return NextResponse.json({ error: "Only photos and short videos are allowed." }, { status: 400 });
    }

    const tableSeg = (session.tableNumber || "general").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 30) || "general";
    const ext = (file.name.split(".").pop() || (isVideo ? "mp4" : "jpg")).toLowerCase().replace(/[^a-z0-9]/g, "") || "bin";
    const storagePath = `guests/${tableSeg}/${randomUUID()}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    const uploaded = await uploadToGCS(buffer, storagePath, contentType);

    let thumbnailUrl: string | null = null;
    let thumbnailPath: string | null = null;
    if (isVideo && thumb instanceof File && thumb.size > 0 && thumb.size < 5 * 1024 * 1024) {
      const tPath = `guests/${tableSeg}/${randomUUID()}-poster.jpg`;
      const tBuf = Buffer.from(await thumb.arrayBuffer());
      const tUp = await uploadToGCS(tBuf, tPath, thumb.type || "image/jpeg");
      thumbnailUrl = tUp.publicUrl;
      thumbnailPath = tUp.storagePath;
    }

    const photo = await db.guestPhoto.create({
      data: {
        storagePath: uploaded.storagePath,
        imageUrl: uploaded.publicUrl,
        mediaType: isVideo ? "video" : "image",
        thumbnailUrl,
        thumbnailPath,
        caption,
        uploaderId: session.id,
        displayName: displayName ?? session.displayName,
        tableNumber: session.tableNumber,
      },
    });

    const updated = await db.guestSession.update({
      where: { id: session.id },
      data: {
        photoCount: { increment: 1 },
        ...(displayName ? { displayName } : {}),
      },
    });

    await db.adminNotification.create({
      data: {
        type: "photo",
        title: `New ${isVideo ? "video" : "photo"} upload${displayName ? ` — ${displayName}` : ""}`,
        body: caption,
        relatedId: photo.id,
      },
    });

    return NextResponse.json({
      photo: {
        id: photo.id,
        imageUrl: photo.imageUrl,
        mediaType: photo.mediaType,
        thumbnailUrl: photo.thumbnailUrl,
        caption: photo.caption,
        displayName: photo.displayName,
        tableNumber: photo.tableNumber,
        heartCount: photo.heartCount,
        uploadedAt: photo.uploadedAt,
      },
      remaining: Math.max(0, uploadCap - updated.photoCount),
      photoCount: updated.photoCount,
      uploadCap,
    });
  } catch (error) {
    console.error("[guest/upload]", error);
    const message = error instanceof Error ? error.message : "Upload failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
