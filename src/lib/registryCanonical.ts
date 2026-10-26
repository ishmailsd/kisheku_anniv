/*
 * Official registry — exactly three soft-goal experience gifts.
 * Used by POST /api/admin/registry/sync and scripts/upsert-registry-targets.mjs
 * (script mirrors this list — keep them in sync).
 *
 * Images: Unsplash (allowed in next.config remotePatterns). Replace with GCS
 * uploads in /admin/registry anytime without changing names/prices.
 */

export type CanonicalRegistryItem = {
  /** Match existing DB rows to rename/update (e.g. Tokeh → Mozza, Twelve → Two). */
  match: RegExp;
  name: string;
  description: string;
  category: string;
  totalPriceSLL: number;
  totalPriceUSD: number;
  divisions: number;
  sortOrder: number;
  /** Thematic stock image until a custom GCS photo is uploaded. */
  imageUrl: string;
};

export const CANONICAL_REGISTRY_ITEMS: CanonicalRegistryItem[] = [
  {
    match: /weekend|getaway|mozza|tokeh/i,
    name: "Weekend Getaway — Mozza Resort",
    description: "Help us enjoy a weekend getaway at Mozza Resort.",
    category: "Experience",
    totalPriceSLL: 24_000,
    totalPriceUSD: 1_000,
    divisions: 10,
    sortOrder: 0,
    // Resort / pool getaway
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
    // Concert / stage lights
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
    // Romantic dinner table
    imageUrl:
      "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1200&q=80",
  },
];

export function isCanonicalRegistryName(name: string): boolean {
  return CANONICAL_REGISTRY_ITEMS.some((t) => t.match.test(name));
}
