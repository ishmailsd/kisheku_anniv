import { NextResponse } from "next/server";
import { db } from "@/lib/db";

/*
 * GET /api/registry  (public — no auth)
 *
 * Response: {
 *   items: [{
 *     id, name, description, imageUrl, category,
 *     totalPriceSLL, totalPriceUSD, divisions,
 *     pricePerSlotSLL, pricePerSlotUSD,
 *     slotsFilled,   // PAID + PENDING (informational; soft goal — never blocks pledges)
 *     slotsPaid      // PAID only — public progress bar / "goal reached" uses this
 *   }]
 * }
 *
 * Frontend: RegistrySection.tsx on the homepage. Only active items are returned.
 */

export async function GET() {
  const items = await db.registryItem.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    include: {
      pledges: {
        where: { status: { in: ["PAID", "PENDING"] } },
        select: { slots: true, status: true },
      },
    },
  });

  const shaped = items.map((item) => {
    const slotsFilled = item.pledges.reduce((sum, p) => sum + p.slots, 0);
    const slotsPaid = item.pledges
      .filter((p) => p.status === "PAID")
      .reduce((sum, p) => sum + p.slots, 0);

    return {
      id: item.id,
      name: item.name,
      description: item.description,
      imageUrl: item.imageUrl,
      category: item.category,
      totalPriceSLL: item.totalPriceSLL,
      totalPriceUSD: item.totalPriceUSD,
      divisions: item.divisions,
      pricePerSlotSLL: item.pricePerSlotSLL,
      pricePerSlotUSD: item.pricePerSlotUSD,
      slotsFilled,
      slotsPaid,
    };
  });

  return NextResponse.json({ items: shaped });
}
