import { NextResponse } from "next/server";
import { getAshobiSession, unauthorized } from "@/lib/guards";
import {
  isGalleryAsset,
  listGCSPrefix,
  mediaTypeFromContentType,
  publicUrl,
} from "@/lib/storage";

/*
 * GET /api/ashobi/content  (requires ashobi_session cookie)
 *
 * Lists Henna Night + Dance media from GCS.
 * Response: {
 *   henna: MediaItem[],
 *   dance: MediaItem[],
 *   source: "gcs" | "empty"
 * }
 *
 * Frontend: AshobiGallery — if both arrays empty, show placeholders.
 */

export type AshobiMediaItem = {
  type: "image" | "video";
  src: string;
  poster?: string;
  caption: string;
  storagePath: string;
};

function toItems(
  assets: Awaited<ReturnType<typeof listGCSPrefix>>
): AshobiMediaItem[] {
  return assets
    .filter(isGalleryAsset)
    .sort((a, b) => (a.updated < b.updated ? 1 : -1))
    .map((a) => {
      const type = mediaTypeFromContentType(a.contentType);
      const posterPath = a.meta.posterPath;
      return {
        type,
        src: a.publicUrl,
        poster: posterPath ? publicUrl(posterPath) : undefined,
        caption: a.meta.caption || "",
        storagePath: a.storagePath,
      };
    });
}

export async function GET() {
  const session = await getAshobiSession();
  if (!session) return unauthorized();

  try {
    const [hennaRaw, danceRaw] = await Promise.all([
      listGCSPrefix("ashobi/henna/"),
      listGCSPrefix("ashobi/dance/"),
    ]);
    const henna = toItems(hennaRaw);
    const dance = toItems(danceRaw);
    return NextResponse.json({
      henna,
      dance,
      source: henna.length + dance.length > 0 ? "gcs" : "empty",
    });
  } catch (error) {
    console.error("[ashobi/content]", error);
    const message = error instanceof Error ? error.message : "Could not load content.";
    // GCS misconfig → treat as empty so placeholders still show in UI
    if (message.includes("GCS") || message.includes("not configured")) {
      return NextResponse.json({ henna: [], dance: [], source: "empty", warning: message });
    }
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
