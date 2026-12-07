import type { Metadata } from "next";
import { Suspense } from "react";
import { CouponForm } from "@/components/admin/CouponForm";
import { CouponRowActions } from "@/components/admin/CouponRowActions";
import { Panel, Th, formatDate } from "@/components/admin/ui";
import { formatPrice } from "@/lib/products";
import { listCoupons } from "@/server/admin";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = { title: "Coupons" };

export default function CouponsPage() {
  return (
    <Suspense fallback={<div className="h-[32rem] animate-pulse bg-rice-deep" />}>
      <Coupons />
    </Suspense>
  );
}

async function Coupons() {
  await requireAdmin("/admin/coupons");
  const rows = await listCoupons();
  const now = new Date();

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <section className="overflow-x-auto border border-ink/10 bg-rice" data-lenis-prevent>
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-ink/15">
            <tr>
              <Th className="pl-5">Code</Th>
              <Th>Discount</Th>
              <Th>Min. order</Th>
              <Th className="text-right">Used</Th>
              <Th>Expires</Th>
              <Th className="pr-5 text-right">Active</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10">
            {rows.map((c) => {
              const expired = c.expiresAt && c.expiresAt < now;
              const usedUp = c.maxRedemptions !== null && c.redemptions >= c.maxRedemptions;
              return (
                <tr key={c.code} className={c.active ? "" : "text-stone"}>
                  <td className="py-4 pl-5 pr-4 font-mono tracking-[0.1em]">{c.code}</td>
                  <td className="py-4 pr-4">{c.type === "percent" ? `${c.value}% off` : `${formatPrice(c.value)} off`}</td>
                  <td className="py-4 pr-4">{c.minSubtotal ? formatPrice(c.minSubtotal) : "—"}</td>
                  <td className="py-4 pr-4 text-right tabular-nums">
                    {c.redemptions}
                    {c.maxRedemptions !== null && <span className="text-stone"> / {c.maxRedemptions}</span>}
                  </td>
                  <td className="py-4 pr-4">
                    {c.expiresAt ? formatDate(c.expiresAt) : "Never"}
                    {(expired || usedUp) && (
                      <span className="ml-2 text-[10px] uppercase tracking-[0.2em] text-persimmon">{expired ? "Expired" : "Used up"}</span>
                    )}
                  </td>
                  <td className="py-4 pr-5">
                    <CouponRowActions code={c.code} active={c.active} />
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="py-16 text-center text-stone">
                  No coupons yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      <Panel title="New coupon">
        <CouponForm />
      </Panel>
    </div>
  );
}
