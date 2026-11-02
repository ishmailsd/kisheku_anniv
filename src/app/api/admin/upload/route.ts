import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { requireFullAdmin, unauthorized } from "@/lib/guards";
import { uploadToGCS } from "@/lib/storage";

/*
 * POST /api/admin/upload  (multipart)
 *
 * Form fields:
 *   file       — image or short video
 *   folder     — "registry" | "ashobi/henna" | "ashobi/dance" | "guests"
 *   caption?   — optional text (stored as GCS object metadata)
 *   thumbnail? — optional JPEG poster when file is a video (Ashobi)
 *
 * Response: { storagePath, publicUrl, posterPath?, posterUrl? }
 */

const ALLOWED_FOLDERS = new Set(["registry", "ashobi/henna", "ashobi/dance", "guests"]);
const MAX_BYTES = 25 * 1024 * 1024; // 25MB

export async function POST(req: NextRequest) {
  if (!(await requireFullAdmin())) return unauthorized();

  try {
    const form = await req.formData();
    const file = form.get("file");
    const folderRaw = String(form.get("folder") ?? "registry");
    const folder = ALLOWED_FOLDERS.has(folderRaw) ? folderRaw : "registry";
    const caption = String(form.get("caption") ?? "").trim().slice(0, 200);
    const thumb = form.get("thumbnail");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "file required." }, { status: 400 });
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "File too large (max 25MB)." }, { status: 400 });
    }

    const contentType = file.type || "application/octet-stream";
    const isVideo = contentType.startsWith("video/");
    const isImage = contentType.startsWith("image/");
    if (!isVideo && !isImage) {
      return NextResponse.json({ error: "Only images and videos are allowed." }, { status: 400 });
    }

    const ext = (file.name.split(".").pop() || (isVideo ? "mp4" : "jpg"))
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
    const id = randomUUID();
    const storagePath = `${folder}/${id}.${ext || "bin"}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    let posterPath: string | undefined;
    let posterUrl: string | undefined;

    if (
      isVideo &&
      thumb instanceof File &&
      thumb.size > 0 &&
      thumb.size < 5 * 1024 * 1024
    ) {
      posterPath = `${folder}/${id}-poster.jpg`;
      const tBuf = Buffer.from(await thumb.arrayBuffer());
      const tUp = await uploadToGCS(tBuf, posterPath, thumb.type || "image/jpeg", {
        role: "poster",
      });
      posterUrl = tUp.publicUrl;
    }

    const meta: Record<string, string> = { role: "media" };
    if (caption) meta.caption = caption;
    if (posterPath) meta.posterPath = posterPath;

    const result = await uploadToGCS(buffer, storagePath, contentType, meta);
    return NextResponse.json({
      ...result,
      posterPath: posterPath ?? null,
      posterUrl: posterUrl ?? null,
    });
  } catch (error) {
    console.error("[admin/upload]", error);
    const message = error instanceof Error ? error.message : "Upload failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
