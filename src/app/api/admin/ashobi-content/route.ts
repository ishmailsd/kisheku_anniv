import { NextRequest, NextResponse } from "next/server";
import { requireFullAdmin, unauthorized } from "@/lib/guards";
import {
  deleteFromGCS,
  isGalleryAsset,
  listGCSPrefix,
  mediaTypeFromContentType,
  publicUrl,
} from "@/lib/storage";

/*
 * GET    /api/admin/ashobi-content?section=henna|dance|all
 * DELETE /api/admin/ashobi-content  body: { storagePath: string }
 *
 * Frontend: /admin/ashobi media manager.
 */

type Section = "henna" | "dance";

function mapSection(section: Section) {
  return listGCSPrefix(`ashobi/${section}/`).then((assets) =>
    assets
      .filter(isGalleryAsset)
      .sort((a, b) => (a.updated < b.updated ? 1 : -1))
      .map((a) => ({
        storagePath: a.storagePath,
        publicUrl: a.publicUrl,
        mediaType: mediaTypeFromContentType(a.contentType),
        caption: a.meta.caption || "",
        posterUrl: a.meta.posterPath ? publicUrl(a.meta.posterPath) : null,
        posterPath: a.meta.posterPath || null,
        updated: a.updated,
        size: a.size,
        section,
      }))
  );
}

export async function GET(req: NextRequest) {
  if (!(await requireFullAdmin())) return unauthorized();

  const section = req.nextUrl.searchParams.get("section") ?? "all";

  try {
    if (section === "henna" || section === "dance") {
      const items = await mapSection(section);
      return NextResponse.json({ items });
    }

    const [henna, dance] = await Promise.all([mapSection("henna"), mapSection("dance")]);
    return NextResponse.json({ items: [...henna, ...dance] });
  } catch (error) {
    console.error("[admin/ashobi-content GET]", error);
    const message = error instanceof Error ? error.message : "List failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!(await requireFullAdmin())) return unauthorized();

  try {
    const body = await req.json();
    const storagePath = String(body?.storagePath ?? "");
    if (!storagePath.startsWith("ashobi/henna/") && !storagePath.startsWith("ashobi/dance/")) {
      return NextResponse.json({ error: "Invalid storagePath." }, { status: 400 });
    }

    // Load meta to also delete paired poster
    const prefix = storagePath.startsWith("ashobi/henna/") ? "ashobi/henna/" : "ashobi/dance/";
    const assets = await listGCSPrefix(prefix);
    const asset = assets.find((a) => a.storagePath === storagePath);
    await deleteFromGCS(storagePath);
    if (asset?.meta.posterPath) {
      await deleteFromGCS(asset.meta.posterPath);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[admin/ashobi-content DELETE]", error);
    const message = error instanceof Error ? error.message : "Delete failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
