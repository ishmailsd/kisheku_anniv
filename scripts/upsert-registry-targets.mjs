/**
 * Sync registry to the official 3 soft-goal gifts (mirrors src/lib/registryCanonical.ts).
 * Run: npm run registry:upsert-targets
 * (requires DATABASE_URL in .env)
 *
 * Prefer the in-app button: Admin → Registry → “Reset to official 3 gifts”
 * (POST /api/admin/registry/sync) when the site is already deployed.
 */

import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

const TARGETS = [
  {
    match: /weekend|getaway|mozza|tokeh/i,
    name: "Weekend Getaway — Mozza Resort",
    description: "Help us enjoy a weekend getaway at Mozza Resort.",
    category: "Experience",
    totalPriceSLL: 24_000,
    totalPriceUSD: 1_000,
    divisions: 10,
    sortOrder: 0,
    imageUrl:
      "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80",
  },
  {
    match: /concert|live music/i,
    name: "Concert",
    description: "Treat us to a night of live music.",
    category: "Experience",
    totalPriceSLL: 12_000,
    totalPriceUSD: 500,
    divisions: 10,
    sortOrder: 1,
    imageUrl:
      "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1200&q=80",
  },
  {
    match: /dinner/i,
    name: "Dinner for Two",
    description: "A special dinner date on us — thank you.",
    category: "Experience",
    totalPriceSLL: 12_000,
    totalPriceUSD: 500,
    divisions: 10,
    sortOrder: 2,
    imageUrl:
      "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1200&q=80",
  },
];

async function main() {
  const existing = await db.registryItem.findMany({
    include: { _count: { select: { pledges: true } } },
  });

  const keptIds = new Set();

  for (const target of TARGETS) {
    const found = existing.find((i) => target.match.test(i.name));
    const data = {
      name: target.name,
      description: target.description,
      category: target.category,
      totalPriceSLL: target.totalPriceSLL,
      totalPriceUSD: target.totalPriceUSD,
      divisions: target.divisions,
      pricePerSlotSLL: target.totalPriceSLL / target.divisions,
      pricePerSlotUSD: target.totalPriceUSD / target.divisions,
      isActive: true,
      sortOrder: target.sortOrder,
      imageUrl: target.imageUrl,
    };

    if (found) {
      await db.registryItem.update({ where: { id: found.id }, data });
      keptIds.add(found.id);
      console.log(`Updated: ${target.name}`);
    } else {
      const created = await db.registryItem.create({ data });
      keptIds.add(created.id);
      console.log(`Created: ${target.name}`);
    }
  }

  for (const item of existing) {
    if (keptIds.has(item.id)) continue;
    if (item._count.pledges > 0) {
      await db.registryItem.update({
        where: { id: item.id },
        data: { isActive: false },
      });
      console.log(`Deactivated (has pledges): ${item.name}`);
    } else {
      await db.registryItem.delete({ where: { id: item.id } });
      console.log(`Deleted: ${item.name}`);
    }
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
