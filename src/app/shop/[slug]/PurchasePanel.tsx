"use client";

import { useState } from "react";
import { type Plan, useCart } from "@/components/cart/CartProvider";
import { useCatalogEntry, usePricing } from "@/components/CatalogProvider";
import { formatPrice } from "@/lib/products";
import { commerce, site } from "@/lib/site";

export function PurchasePanel({ slug, weight }: { slug: string; weight: string }) {
  const { add } = useCart();
  const entry = useCatalogEntry(slug);
  const priceOf = usePricing();
  const price = entry?.price ?? 0;
  const available = !!entry?.active && entry.stock > 0;
  const lowStock = available && entry.stock <= 10;
  const [plan, setPlan] = useState<Plan>("subscription");
  const [qty, setQty] = useState(1);

  const options: { value: Plan; label: string; sub: string }[] = [
    { value: "subscription", label: "Subscribe & save 15%", sub: "A fresh tin every 4 weeks · pause any time" },
    { value: "once", label: "One-time purchase", sub: `${weight} tin` },
  ];

  return (
    <div className="mt-10 space-y-6">
      <fieldset className="space-y-3">
        <legend className="sr-only">Purchase option</legend>
        {options.map((o) => {
          const selected = plan === o.value;
          return (
            <label
              key={o.value}
              className={`flex cursor-pointer items-center justify-between gap-4 border px-5 py-4 transition-colors ${
                selected ? "border-ink bg-rice-deep" : "border-ink/15 hover:border-ink/40"
              }`}
            >
              <input
                type="radio"
                name="plan"
                value={o.value}
                checked={selected}
                onChange={() => setPlan(o.value)}
                className="sr-only"
              />
              <span className="flex items-center gap-4">
                <span
                  className={`grid size-4 place-items-center rounded-full border ${selected ? "border-ink" : "border-ink/30"}`}
                >
                  {selected && <span className="size-2 rounded-full bg-persimmon" />}
                </span>
                <span>
                  <span className="block text-sm">{o.label}</span>
                  <span className="block text-xs text-stone">{o.sub}</span>
                </span>
              </span>
              <span className="text-right">
                <span className="block font-serif text-2xl">{formatPrice(priceOf(slug, o.value))}</span>
                {o.value === "subscription" && (
                  <span className="block text-xs text-stone line-through">{formatPrice(price)}</span>
                )}
              </span>
            </label>
          );
        })}
      </fieldset>

      <div className="flex gap-3">
        <div className="flex items-center border border-ink/15">
          <button aria-label="Decrease quantity" className="h-full px-4" onClick={() => setQty((q) => Math.max(1, q - 1))}>
            −
          </button>
          <span className="w-6 text-center text-sm" aria-live="polite">
            {qty}
          </span>
          <button aria-label="Increase quantity" className="h-full px-4" onClick={() => setQty((q) => Math.min(9, q + 1))}>
            +
          </button>
        </div>
        <button
          onClick={() => add(slug, plan, qty)}
          disabled={!available}
          className="flex-1 bg-persimmon py-4 text-[11px] uppercase tracking-[0.3em] text-rice transition-colors duration-500 hover:bg-ink disabled:cursor-not-allowed disabled:bg-stone"
        >
          {available ? `Add to bag · ${formatPrice(priceOf(slug, plan) * qty)}` : "Sold out"}
        </button>
      </div>
      {lowStock && <p className="text-xs text-persimmon">Only {entry.stock} tins left in this harvest.</p>}
      <p className="text-xs text-stone">
        Inclusive of all taxes · Ships from {site.shipsFrom} in 2–4 days · Free shipping over{" "}
        {formatPrice(commerce.freeShippingThreshold)}
      </p>
    </div>
  );
}
