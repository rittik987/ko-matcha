"use client";

import { createContext, useContext } from "react";
import { unitPriceFor } from "@/lib/products";
import type { Catalog, CatalogEntry } from "@/server/catalog";

const CatalogContext = createContext<Catalog>({});

export function CatalogProvider({ catalog, children }: { catalog: Catalog; children: React.ReactNode }) {
  return <CatalogContext.Provider value={catalog}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  return useContext(CatalogContext);
}

export function useCatalogEntry(slug: string): CatalogEntry | undefined {
  return useContext(CatalogContext)[slug];
}

export function usePricing() {
  const catalog = useContext(CatalogContext);
  return (slug: string, plan: "once" | "subscription") => {
    const entry = catalog[slug];
    return entry ? unitPriceFor(entry.price, plan) : 0;
  };
}
