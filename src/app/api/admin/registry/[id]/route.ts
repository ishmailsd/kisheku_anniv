import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireFullAdmin, unauthorized } from "@/lib/guards";

/*
 * PATCH  /api/admin/registry/[id]  — update any subset of item fields
 *   Request:  Partial item fields (same shape as POST /api/admin/registry)
 *   Response: { item }  (pricePerSlot* recomputed when price/divisions change)
 *
 * DELETE /api/admin/registry/[id]
 *   Response: { success: true } — refuses (409) if the item has pledges;
 *   deactivate instead (PATCH { isActive: false }) to preserve pledge history.
 */

const patchSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  description: z.string().min(1).max(1000).optional(),
  imageUrl: z.string().url().nullable().optional().or(z.literal("")),
  category: z.string().max(40).nullable().optional().or(z.literal("")),
  totalPriceSLL: z.coerce.number().min(0).optional(),
  totalPriceUSD: z.coerce.number().min(0).optional(),
  divisions: z.coerce.number().int().min(1).max(500).optional(),
  sortOrder: z.coerce.number().int().optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await requireFullAdmin())) return unauthorized();

  const { id } = await params;
  const parsed = patchSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid item data." }, { status: 400 });
  }

  const existing = await db.registryItem.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Item not found." }, { status: 404 });
  }

  const d = parsed.data;
  const totalSLL = d.totalPriceSLL ?? existing.totalPriceSLL;
  const totalUSD = d.totalPriceUSD ?? existing.totalPriceUSD;
  const divisions = d.divisions ?? existing.divisions;

  const item = await db.registryItem.update({
    where: { id },
    data: {
      ...(d.name !== undefined && { name: d.name }),
      ...(d.description !== undefined && { description: d.description }),
      ...(d.imageUrl !== undefined && { imageUrl: d.imageUrl || null }),
      ...(d.category !== undefined && { category: d.category || null }),
      ...(d.sortOrder !== undefined && { sortOrder: d.sortOrder }),
      ...(d.isActive !== undefined && { isActive: d.isActive }),
      totalPriceSLL: totalSLL,
      totalPriceUSD: totalUSD,
      divisions,
      pricePerSlotSLL: totalSLL / divisions,
      pricePerSlotUSD: totalUSD / divisions,
    },
  });

  return NextResponse.json({ item });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await requireFullAdmin())) return unauthorized();

  const { id } = await params;
  const pledgeCount = await db.pledge.count({ where: { itemId: id } });
  if (pledgeCount > 0) {
    return NextResponse.json(
      { error: "Item has pledges — deactivate it instead of deleting." },
      { status: 409 }
    );
  }

  await db.registryItem.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
