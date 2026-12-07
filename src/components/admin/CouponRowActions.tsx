"use client";

import { useTransition } from "react";
import { deleteCoupon, setCouponActive } from "@/server/admin-actions";

export function CouponRowActions({ code, active }: { code: string; active: boolean }) {
  const [pending, start] = useTransition();
  return (
    <div className={`flex items-center justify-end gap-4 ${pending ? "opacity-50" : ""}`}>
      <button
        role="switch"
        aria-checked={active}
        aria-label={`${code} active`}
        disabled={pending}
        onClick={() => start(async () => void (await setCouponActive(code, !active)))}
        className={`relative h-5 w-9 rounded-full transition-colors ${active ? "bg-matcha" : "bg-ink/20"}`}
      >
        <span className={`absolute top-0.5 size-4 rounded-full bg-rice transition-all ${active ? "left-[18px]" : "left-0.5"}`} />
      </button>
      <button
        disabled={pending}
        onClick={() => window.confirm(`Delete coupon ${code}? Past orders keep their discount.`) && start(async () => void (await deleteCoupon(code)))}
        className="text-[10px] uppercase tracking-[0.2em] text-stone hover:text-persimmon"
      >
        Delete
      </button>
    </div>
  );
}
