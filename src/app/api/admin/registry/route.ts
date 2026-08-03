import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getAdminSession, unauthorized } from "@/lib/guards";

/*
 * GET  /api/admin/registry
 *   Response: { items: RegistryItem[] }  (includes inactive; sorted by sortOrder)
 *
 * POST /api/admin/registry
 *   Request:  { name, description, imageUrl?, category?, totalPriceSLL,
 *               totalPriceUSD, divisions, sortOrder? }
 *   Response: { item }  (pricePerSlot* computed server-side)
 *
 * Frontend: /admin/registry page. Image is a URL for now (placeholder or any
 * hosted image); direct GCS upload arrives with Phase 4.
 */

const itemSchema = z.object({
  name: z.string().min(1).max(120),
  description: z.string().min(1).max(1000),
  imageUrl: z.string().url().optional().or(z.literal("")),
  category: z.string().max(40).optional().or(z.literal("")),
  totalPriceSLL: z.coerce.number().min(0),
  totalPriceUSD: z.coerce.number().min(0),
  divisions: z.coerce.number().int().min(1).max(50),
  sortOrder: z.coerce.number().int().optional(),
  isActive: z.boolean().optional(),
});

export async function GET() {
  if (!(await getAdminSession())) return unauthorized();

  const items = await db.registryItem.findMany({
    orderBy: { sortOrder: "asc" },
    include: { pledges: { select: { slots: true, status: true } } },
  });

  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  if (!(await getAdminSession())) return unauthorized();

  const parsed = itemSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid item data." }, { status: 400 });
  }

  const d = parsed.data;
  const item = await db.registryItem.create({
    data: {
      name: d.name,
      description: d.description,
      imageUrl: d.imageUrl || null,
      category: d.category || null,
      totalPriceSLL: d.totalPriceSLL,
      totalPriceUSD: d.totalPriceUSD,
      divisions: d.divisions,
      pricePerSlotSLL: d.totalPriceSLL / d.divisions,
      pricePerSlotUSD: d.totalPriceUSD / d.divisions,
      sortOrder: d.sortOrder ?? 0,
      isActive: d.isActive ?? true,
    },
  });

  return NextResponse.json({ item });
}
