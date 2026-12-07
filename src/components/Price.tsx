"use client";

import { formatPrice } from "@/lib/products";
import { useCatalogEntry, usePricing } from "@/components/CatalogProvider";

export function Price({ slug, plan = "once", showSoldOut = false }: { slug: string; plan?: "once" | "subscription"; showSoldOut?: boolean }) {
  const priceOf = usePricing();
  const entry = useCatalogEntry(slug);
  const soldOut = showSoldOut && (!entry?.active || entry.stock <= 0);
  return (
    <>
      {formatPrice(priceOf(slug, plan))}
      {soldOut && <span className="ml-2 align-middle text-[10px] uppercase tracking-[0.25em] text-persimmon">Sold out</span>}
    </>
  );
}
