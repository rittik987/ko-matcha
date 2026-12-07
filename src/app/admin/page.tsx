import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { RevenueChart } from "@/components/admin/RevenueChart";
import { Panel, StatusBadge, formatDateTime } from "@/components/admin/ui";
import { formatPrice } from "@/lib/products";
import { getOverview } from "@/server/admin";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = { title: { absolute: "Overview · Admin · KŌ" } };

export default function OverviewPage() {
  return (
    <Suspense fallback={<div className="h-[40rem] animate-pulse bg-rice-deep" />}>
      <Overview />
    </Suspense>
  );
}

function Delta({ now, before }: { now: number; before: number }) {
  if (!before) return null;
  const pct = Math.round(((now - before) / before) * 100);
  const up = pct >= 0;
  return (
    <span className={`text-xs ${up ? "text-matcha" : "text-persimmon"}`}>
      {up ? "▲" : "▼"} {Math.abs(pct)}% <span className="text-stone">vs previous 30 days</span>
    </span>
  );
}

async function Overview() {
  await requireAdmin("/admin");
  const o = await getOverview();
  const avg = (r: { revenue: number; orders: number }) => (r.orders ? Math.round(r.revenue / r.orders / 100) * 100 : 0);
  const aov = avg(o.current);
  const prevAov = avg(o.previous);

  const tiles = [
    { label: "Revenue · 30 days", value: formatPrice(o.current.revenue), delta: <Delta now={o.current.revenue} before={o.previous.revenue} /> },
    { label: "Orders · 30 days", value: o.current.orders, delta: <Delta now={o.current.orders} before={o.previous.orders} /> },
    { label: "Average order", value: formatPrice(aov), delta: <Delta now={aov} before={prevAov} /> },
    {
      label: "Waiting to ship",
      value: o.toShip,
      delta: (
        <Link href="/admin/orders?status=to_ship" className="link-underline text-xs text-persimmon">
          Open queue →
        </Link>
      ),
    },
    { label: "Active subscriptions", value: o.activeSubscriptions, delta: <span className="text-xs text-stone">Every 4 weeks, −15%</span> },
  ];

  return (
    <div className="space-y-8">
      <dl className="grid gap-px border border-ink/10 bg-ink/10 sm:grid-cols-2 lg:grid-cols-5">
        {tiles.map((t) => (
          <div key={t.label} className="bg-rice p-6">
            <dt className="text-[10px] uppercase tracking-[0.25em] text-stone">{t.label}</dt>
            <dd className="mt-3 font-serif text-4xl tabular-nums">{t.value}</dd>
            <dd className="mt-2 min-h-4">{t.delta}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className="border border-ink/10 bg-rice p-6 md:p-8">
          <RevenueChart data={o.monthly} />
        </section>

        <Panel
          title="Recent orders"
          action={
            <Link href="/admin/orders" className="link-underline text-xs text-stone">
              All orders →
            </Link>
          }
        >
          <ul className="divide-y divide-ink/10">
            {o.recent.map((r) => (
              <li key={r.id}>
                <Link href={`/admin/orders/${r.id}`} className="flex items-center justify-between gap-4 py-3 hover:bg-rice-deep/60">
                  <span>
                    <span className="block text-sm">
                      {r.number} · {r.name}
                    </span>
                    <span className="block text-xs text-stone">{formatDateTime(r.createdAt)}</span>
                  </span>
                  <span className="flex flex-col items-end gap-1">
                    <span className="text-sm tabular-nums">{formatPrice(r.total)}</span>
                    <StatusBadge status={r.status} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel
        title="Inventory"
        action={
          <Link href="/admin/products" className="link-underline text-xs text-stone">
            Edit products →
          </Link>
        }
      >
        <div className="grid gap-6 md:grid-cols-2">
          {o.stock.map((p) => {
            const sold = o.unitsByProduct[p.slug] ?? 0;
            const daysLeft = sold ? Math.floor(p.stock / (sold / 30)) : null;
            const low = p.stock <= 10;
            return (
              <div key={p.slug} className="bg-rice-deep p-6">
                <div className="flex items-baseline justify-between">
                  <p className="font-serif text-2xl">{p.name}</p>
                  <p className="text-xs text-stone">{p.active ? "Live" : "Hidden from store"}</p>
                </div>
                <p className="mt-4 font-serif text-5xl tabular-nums">
                  {p.stock} <span className="text-base text-stone">tins</span>
                </p>
                <p className={`mt-2 text-xs ${low ? "text-persimmon" : "text-stone"}`}>
                  {low ? "Low stock · " : ""}
                  {sold} sold in 30 days{daysLeft !== null ? ` · about ${daysLeft} days of stock` : ""}
                </p>
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}
