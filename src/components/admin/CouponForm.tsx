"use client";

import { useActionState, useState } from "react";
import { createCoupon, type ActionResult } from "@/server/admin-actions";

const field = "mt-2 w-full border border-ink/15 bg-transparent px-3 py-2.5 text-sm outline-none focus:border-ink";
const label = "text-[10px] uppercase tracking-[0.25em] text-stone";

export function CouponForm() {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(createCoupon, null);
  const [type, setType] = useState<"percent" | "flat">("percent");

  return (
    <form action={action} className="space-y-4">
      <label className="block">
        <span className={label}>Code</span>
        <input name="code" required maxLength={16} placeholder="MONSOON15" className={`${field} uppercase tracking-[0.15em]`} />
      </label>
      <div className="grid grid-cols-2 gap-4">
        <label className="block">
          <span className={label}>Type</span>
          <select name="type" value={type} onChange={(e) => setType(e.target.value as "percent" | "flat")} className={field}>
            <option value="percent">Percent off</option>
            <option value="flat">Flat ₹ off</option>
          </select>
        </label>
        <label className="block">
          <span className={label}>{type === "percent" ? "Percent (1–50)" : "Amount ₹ (max 2,000)"}</span>
          <input name="value" type="number" required min={1} max={type === "percent" ? 50 : 2000} className={field} />
        </label>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <label className="block">
          <span className={label}>Min. order ₹</span>
          <input name="minSubtotal" type="number" min={0} defaultValue={0} className={field} />
        </label>
        <label className="block">
          <span className={label}>Max uses</span>
          <input name="maxRedemptions" type="number" min={1} placeholder="Unlimited" className={field} />
        </label>
      </div>
      <label className="block">
        <span className={label}>Expires</span>
        <input name="expiresAt" type="date" className={field} />
      </label>
      <button
        disabled={pending}
        className="w-full bg-ink py-3 text-[11px] uppercase tracking-[0.25em] text-rice transition-colors hover:bg-matcha disabled:opacity-50"
      >
        {pending ? "Creating…" : "Create coupon"}
      </button>
      <p aria-live="polite" className={`min-h-4 text-xs ${state?.ok === false ? "text-persimmon" : "text-matcha"}`}>
        {state ? (state.ok ? state.message : state.error) : null}
      </p>
    </form>
  );
}
