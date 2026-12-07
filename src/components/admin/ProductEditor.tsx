"use client";

import { useActionState, useState } from "react";
import { updateProduct, type ActionResult } from "@/server/admin-actions";

export function ProductEditor({ slug, price, stock, active }: { slug: string; price: number; stock: number; active: boolean }) {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(updateProduct, null);
  const [stockValue, setStock] = useState(stock);
  const [dirty, setDirty] = useState(false);

  return (
    <form action={action} onChange={() => setDirty(true)} onSubmit={() => setDirty(false)} className="space-y-5">
      <input type="hidden" name="slug" value={slug} />
      <div className="grid grid-cols-2 gap-4">
        <label className="block">
          <span className="text-[10px] uppercase tracking-[0.25em] text-stone">Price (₹, GST incl.)</span>
          <input
            name="price"
            type="number"
            inputMode="numeric"
            min={100}
            max={50000}
            step={1}
            defaultValue={price / 100}
            required
            className="mt-2 w-full border border-ink/15 bg-transparent px-3 py-2.5 font-serif text-2xl tabular-nums outline-none focus:border-ink"
          />
        </label>
        <label className="block">
          <span className="text-[10px] uppercase tracking-[0.25em] text-stone">Stock (tins)</span>
          <div className="mt-2 flex border border-ink/15 focus-within:border-ink">
            <button
              type="button"
              aria-label="Remove 10 tins"
              onClick={() => (setStock((s) => Math.max(0, s - 10)), setDirty(true))}
              className="px-3 text-stone hover:text-ink"
            >
              −10
            </button>
            <input
              name="stock"
              type="number"
              inputMode="numeric"
              min={0}
              max={5000}
              value={stockValue}
              onChange={(e) => setStock(Number(e.target.value))}
              required
              className="w-full min-w-0 bg-transparent px-2 py-2.5 text-center font-serif text-2xl tabular-nums outline-none"
            />
            <button
              type="button"
              aria-label="Add 10 tins"
              onClick={() => (setStock((s) => Math.min(5000, s + 10)), setDirty(true))}
              className="px-3 text-stone hover:text-ink"
            >
              +10
            </button>
          </div>
        </label>
      </div>
      <label className="flex cursor-pointer items-center gap-3 text-sm">
        <input name="active" type="checkbox" defaultChecked={active} className="size-4 accent-[#2f3a1c]" />
        Visible and purchasable on the storefront
      </label>
      <div className="flex items-center gap-4">
        <button
          disabled={pending}
          className="bg-ink px-6 py-3 text-[11px] uppercase tracking-[0.25em] text-rice transition-colors hover:bg-matcha disabled:opacity-50"
        >
          {pending ? "Saving…" : "Save changes"}
        </button>
        <p aria-live="polite" className={`text-xs ${state?.ok === false ? "text-persimmon" : "text-matcha"}`}>
          {dirty && !pending ? <span className="text-stone">Unsaved changes</span> : state ? (state.ok ? state.message : state.error) : null}
        </p>
      </div>
    </form>
  );
}
