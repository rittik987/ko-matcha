import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { products } from "@/db/schema";

export type CatalogEntry = { slug: string; price: number; stock: number; active: boolean };
export type Catalog = Record<string, CatalogEntry>;

export const CATALOG_TAG = "catalog";

// Cached for days and baked into the static pages.
// Admin edits call updateTag(CATALOG_TAG) so changes show up right away.
export async function getCatalog(): Promise<Catalog> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("days");
  const rows = await db
    .select({ slug: products.slug, price: products.price, stock: products.stock, active: products.active })
    .from(products);
  return Object.fromEntries(rows.map((r) => [r.slug, r]));
}
