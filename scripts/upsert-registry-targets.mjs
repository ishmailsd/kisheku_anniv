/**
 * Upsert the three soft-goal registry items with confirmed targets.
 * Run: node --env-file=.env scripts/upsert-registry-targets.mjs
 * (or ensure DATABASE_URL is in the environment)
 *
 * Targets (leone amounts use new SLE scale, stored in totalPriceSLL):
 *   Weekend Getaway — 24,000 / $1,000 · 10 shares
 *   Concert         — 12,000 / $500   · 10 shares
 *   Dinner for Two  — 12,000 / $500   · 10 shares
 */

import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

const TARGETS = [
  {
    match: /weekend|getaway|mozza/i,
    name: "Weekend Getaway — Mozza Resort",
    description: "Help us enjoy a weekend getaway at Mozza Resort.",
    category: "Experience",
    totalPriceSLL: 24_000,
    totalPriceUSD: 1_000,
    divisions: 10,
    sortOrder: 0,
  },
  {
    match: /concert/i,
    name: "Concert",
    description: "Treat us to a night of live music.",
    category: "Experience",
    totalPriceSLL: 12_000,
    totalPriceUSD: 500,
    divisions: 10,
    sortOrder: 1,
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
  },
];

async function main() {
  const existing = await db.registryItem.findMany();

  for (const target of TARGETS) {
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
    };

    if (found) {
      await db.registryItem.update({ where: { id: found.id }, data });
      console.log(`Updated: ${target.name} (${found.id})`);
    } else {
      const created = await db.registryItem.create({ data });
      console.log(`Created: ${target.name} (${created.id})`);
    }
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
