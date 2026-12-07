import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { Th, formatDate } from "@/components/admin/ui";
import { formatPrice } from "@/lib/products";
import { listCustomers } from "@/server/admin";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = { title: "Customers" };

export default function CustomersPage({ searchParams }: PageProps<"/admin/customers">) {
  return (
    <Suspense fallback={<div className="h-[40rem] animate-pulse bg-rice-deep" />}>
      <Customers searchParams={searchParams} />
    </Suspense>
  );
}

async function Customers({ searchParams }: { searchParams: PageProps<"/admin/customers">["searchParams"] }) {
  await requireAdmin("/admin/customers");
  const raw = (await searchParams).q;
  const q = ((Array.isArray(raw) ? raw[0] : raw) ?? "").slice(0, 80);
  const rows = await listCustomers(q);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-stone">
          {rows.length}
          {rows.length === 100 ? "+" : ""} customer{rows.length === 1 ? "" : "s"}
          {q && ` matching “${q}”`}
        </p>
        <Form action="/admin/customers" className="flex w-full max-w-xs border border-ink/15 focus-within:border-ink">
          <input
            name="q"
            defaultValue={q}
            placeholder="Name or email"
            aria-label="Search customers"
            className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm outline-none"
          />
          <button className="px-3 text-[10px] uppercase tracking-[0.2em] text-stone hover:text-ink">Search</button>
        </Form>
      </div>

      <div className="mt-6 overflow-x-auto border border-ink/10 bg-rice" data-lenis-prevent>
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-ink/15">
            <tr>
              <Th className="pl-5">Customer</Th>
              <Th>City</Th>
              <Th>Joined</Th>
              <Th className="text-right">Orders</Th>
              <Th className="text-right">Lifetime spend</Th>
              <Th>Last order</Th>
              <Th>Subscription</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10">
            {rows.map((c) => (
              <tr key={c.id} className="hover:bg-rice-deep/60">
                <td className="py-3 pl-5 pr-4">
                  <span className="block">
                    {c.name || "—"}
                    {c.isDemo && <span className="ml-2 text-[10px] uppercase tracking-[0.2em] text-persimmon">Demo visitor</span>}
                  </span>
                  <span className="block text-xs text-stone">{c.email}</span>
                </td>
                <td className="py-3 pr-4 text-stone">{c.city ?? "—"}</td>
                <td className="py-3 pr-4 text-stone">{formatDate(c.createdAt)}</td>
                <td className="py-3 pr-4 text-right tabular-nums">
                  {c.orders > 0 ? (
                    <Link href={`/admin/orders?q=${encodeURIComponent(c.email)}`} className="link-underline">
                      {c.orders}
                    </Link>
                  ) : (
                    0
                  )}
                </td>
                <td className="py-3 pr-4 text-right tabular-nums">{formatPrice(c.spent)}</td>
                <td className="py-3 pr-4 text-stone">{c.lastOrder ? formatDate(c.lastOrder) : "—"}</td>
                <td className="py-3 pr-4 text-xs">{c.subscriptions > 0 ? <span className="text-matcha">● Active</span> : <span className="text-stone">—</span>}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="py-16 text-center text-stone">
                  No customers match “{q}”.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
