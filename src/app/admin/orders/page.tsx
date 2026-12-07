import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { StatusBadge, Th, formatDateTime } from "@/components/admin/ui";
import { ORDER_FILTERS, type OrderFilter } from "@/lib/orders";
import { formatPrice } from "@/lib/products";
import { listOrders } from "@/server/admin";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = { title: "Orders" };

export default function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  return (
    <Suspense fallback={<div className="h-[40rem] animate-pulse bg-rice-deep" />}>
      <Orders searchParams={searchParams} />
    </Suspense>
  );
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

function href(params: { status: OrderFilter; q: string; page?: number }) {
  const sp = new URLSearchParams();
  if (params.status !== "all") sp.set("status", params.status);
  if (params.q) sp.set("q", params.q);
  if (params.page && params.page > 1) sp.set("page", String(params.page));
  const s = sp.toString();
  return `/admin/orders${s ? `?${s}` : ""}`;
}

async function Orders({ searchParams }: { searchParams: PageProps<"/admin/orders">["searchParams"] }) {
  await requireAdmin("/admin/orders");
  const sp = await searchParams;
  const status = (Object.hasOwn(ORDER_FILTERS, one(sp.status)) ? one(sp.status) : "all") as OrderFilter;
  const q = one(sp.q).slice(0, 80);
  const page = Math.max(1, Number.parseInt(one(sp.page)) || 1);
  const { rows, total, pages, filterCounts } = await listOrders({ filter: status, q, page });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <ul className="flex flex-wrap gap-2">
          {(Object.keys(ORDER_FILTERS) as OrderFilter[]).map((key) => (
            <li key={key}>
              <Link
                href={href({ status: key, q })}
                aria-current={key === status ? "page" : undefined}
                className={`inline-flex items-center gap-2 border px-3 py-1.5 text-xs transition-colors ${
                  key === status ? "border-ink bg-ink text-rice" : "border-ink/15 hover:border-ink/40"
                }`}
              >
                {ORDER_FILTERS[key].label}
                <span className={`tabular-nums ${key === status ? "text-rice/70" : "text-stone"}`}>{filterCounts[key]}</span>
              </Link>
            </li>
          ))}
        </ul>
        <Form action="/admin/orders" className="flex w-full max-w-xs border border-ink/15 focus-within:border-ink">
          {status !== "all" && <input type="hidden" name="status" value={status} />}
          <input
            name="q"
            defaultValue={q}
            placeholder="Order no., name or email"
            aria-label="Search orders"
            className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm outline-none"
          />
          <button className="px-3 text-[10px] uppercase tracking-[0.2em] text-stone hover:text-ink">Search</button>
        </Form>
      </div>

      <div className="mt-6 overflow-x-auto border border-ink/10 bg-rice" data-lenis-prevent>
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-ink/15">
            <tr>
              <Th className="pl-5">Order</Th>
              <Th>Placed</Th>
              <Th>Customer</Th>
              <Th className="text-right">Items</Th>
              <Th className="text-right">Total</Th>
              <Th>Payment</Th>
              <Th>Status</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10">
            {rows.map((o) => (
              <tr key={o.id} className="hover:bg-rice-deep/60">
                <td className="py-3 pl-5 pr-4">
                  <Link href={`/admin/orders/${o.id}`} className="link-underline font-medium">
                    {o.number}
                  </Link>
                </td>
                <td className="py-3 pr-4 text-stone">{formatDateTime(o.createdAt)}</td>
                <td className="py-3 pr-4">
                  <span className="block">{o.name}</span>
                  <span className="block text-xs text-stone">{o.city}</span>
                </td>
                <td className="py-3 pr-4 text-right tabular-nums">{o.items}</td>
                <td className="py-3 pr-4 text-right tabular-nums">{formatPrice(o.total)}</td>
                <td className="py-3 pr-4 text-xs uppercase tracking-[0.15em] text-stone">{o.paymentMethod === "cod" ? "COD" : "Razorpay"}</td>
                <td className="py-3 pr-4">
                  <StatusBadge status={o.status} />
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="py-16 text-center text-stone">
                  No orders match{q ? ` “${q}”` : ""}.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-6 flex items-center justify-between text-xs text-stone">
        <p>
          {total} order{total === 1 ? "" : "s"} · page {Math.min(page, pages)} of {pages}
        </p>
        <div className="flex gap-2">
          {page > 1 && (
            <Link href={href({ status, q, page: page - 1 })} className="border border-ink/15 px-3 py-1.5 hover:border-ink">
              ← Newer
            </Link>
          )}
          {page < pages && (
            <Link href={href({ status, q, page: page + 1 })} className="border border-ink/15 px-3 py-1.5 hover:border-ink">
              Older →
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
