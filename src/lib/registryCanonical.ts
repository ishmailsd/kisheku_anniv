/*
 * Official registry — exactly three soft-goal experience gifts.
 * Shares are fixed at SHARE_PRICE_LEONES (100) each — guest picks count, sees total.
 * Leone-only for guests; Monime Checkout uses SLE.
 *
 * Used by POST /api/admin/registry/sync and scripts/upsert-registry-targets.mjs
 */

export const SHARE_PRICE_LEONES = 100;

export type CanonicalRegistryItem = {
  /** Match existing DB rows to rename/update (e.g. Tokeh → Mozza, Twelve → Two). */
  match: RegExp;
  name: string;
  description: string;
  category: string;
  /** Soft goal in leones (SLE scale). */
  totalPriceSLL: number;
  /** Unused publicly — kept 0; schema still has the column. */
  totalPriceUSD: number;
  /** totalPriceSLL / SHARE_PRICE_LEONES */
  divisions: number;
  sortOrder: number;
  imageUrl: string;
};

function item(
  partial: Omit<CanonicalRegistryItem, "totalPriceUSD" | "divisions"> & {
    totalPriceSLL: number;
  }
): CanonicalRegistryItem {
  const divisions = Math.round(partial.totalPriceSLL / SHARE_PRICE_LEONES);
  return {
    ...partial,
    totalPriceUSD: 0,
    divisions,
  };
}

export const CANONICAL_REGISTRY_ITEMS: CanonicalRegistryItem[] = [
  item({
    match: /weekend|getaway|mozza|tokeh/i,
    name: "Weekend Getaway — Mozza Resort",
    description: "Help us enjoy a weekend getaway at Mozza Resort.",
    category: "Experience",
    totalPriceSLL: 24_000, // 240 × Le 100
    sortOrder: 0,
    imageUrl:
      "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80",
  }),
  item({
    match: /concert|live music/i,
    name: "Concert",
    description: "Treat us to a night of live music.",
    category: "Experience",
    totalPriceSLL: 12_000, // 120 × Le 100
    sortOrder: 1,
    imageUrl:
      "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1200&q=80",
  }),
  item({
    match: /dinner/i,
    name: "Dinner for Two",
    description: "A special dinner date on us — thank you.",
    category: "Experience",
    totalPriceSLL: 12_000, // 120 × Le 100
    sortOrder: 2,
    imageUrl:
      "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1200&q=80",
  }),
];

export function isCanonicalRegistryName(name: string): boolean {
  return CANONICAL_REGISTRY_ITEMS.some((t) => t.match.test(name));
}

/**
 * Unit price for one share. Product rule: always Le 100 — ignore stale DB
 * pricePerSlot (e.g. full goal as one “share”) so Monime never charges the
 * whole gift for slots=1.
 */
export function resolveSharePriceLeones(_item?: {
  pricePerSlotSLL: number;
  totalPriceSLL: number;
  divisions: number;
}): number {
  return SHARE_PRICE_LEONES;
}
