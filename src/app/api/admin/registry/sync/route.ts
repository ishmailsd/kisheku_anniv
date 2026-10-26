import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAdminSession, unauthorized } from "@/lib/guards";
import {
  CANONICAL_REGISTRY_ITEMS,
  isCanonicalRegistryName,
} from "@/lib/registryCanonical";

/*
 * POST /api/admin/registry/sync
 *
 * Resets the public registry to the official 3 gifts:
 *   Weekend Getaway — Mozza Resort · Concert · Dinner for Two
 * Renames mismatches (e.g. Tokeh → Mozza, Dinner for Twelve → Two),
 * sets thematic images + soft-goal prices, deletes (or deactivates) everything else.
 *
 * Frontend: /admin/registry “Reset to official 3 gifts” button.
 */

export async function POST() {
  if (!(await getAdminSession())) return unauthorized();

  const existing = await db.registryItem.findMany({
    include: { _count: { select: { pledges: true } } },
  });

  const keptIds = new Set<string>();
  const upserted: string[] = [];

  for (const target of CANONICAL_REGISTRY_ITEMS) {
    const found = existing.find((i) => target.match.test(i.name));
    const pricePerSlotSLL = target.totalPriceSLL / target.divisions;
    const pricePerSlotUSD = target.totalPriceUSD / target.divisions;
    const data = {
      name: target.name,
      description: target.description,
      category: target.category,
      totalPriceSLL: target.totalPriceSLL,
      totalPriceUSD: target.totalPriceUSD,
      divisions: target.divisions,
      pricePerSlotSLL,
      pricePerSlotUSD,
      isActive: true,
      sortOrder: target.sortOrder,
      imageUrl: target.imageUrl,
    };

    if (found) {
      await db.registryItem.update({ where: { id: found.id }, data });
      keptIds.add(found.id);
      upserted.push(`updated:${target.name}`);
    } else {
      const created = await db.registryItem.create({ data });
      keptIds.add(created.id);
      upserted.push(`created:${target.name}`);
    }
  }

  const removed: string[] = [];
  const deactivated: string[] = [];

  for (const item of existing) {
    if (keptIds.has(item.id)) continue;
    // Safety: never delete a row that already matched a canonical name but lost the race
    if (isCanonicalRegistryName(item.name) && keptIds.size < 3) continue;

    if (item._count.pledges > 0) {
      await db.registryItem.update({
        where: { id: item.id },
        data: { isActive: false },
      });
      deactivated.push(item.name);
    } else {
      await db.registryItem.delete({ where: { id: item.id } });
      removed.push(item.name);
    }
  }

  const items = await db.registryItem.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
  });

  return NextResponse.json({
    success: true,
    upserted,
    removed,
    deactivated,
    items,
  });
}
