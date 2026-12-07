import type { Metadata } from "next";
import { count, eq } from "drizzle-orm";
import { Suspense } from "react";
import { db } from "@/db";
import { carts, products, user } from "@/db/schema";
import { formatPrice } from "@/lib/products";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default function AdminPage() {
  return (
    <section className="mx-auto max-w-7xl px-4 pb-28 pt-32 md:px-10 md:pt-40">
      <Suspense fallback={<div className="h-96 animate-pulse bg-rice-deep" />}>
        <Admin />
      </Suspense>
    </section>
  );
}

async function Admin() {
  const session = await requireAdmin("/admin");
  const [[customers], [demoCustomers], [activeCarts], catalogue] = await Promise.all([
    db.select({ n: count() }).from(user).where(eq(user.role, "customer")),
    db.select({ n: count() }).from(user).where(eq(user.isDemo, true)),
    db.select({ n: count() }).from(carts),
    db.select().from(products).orderBy(products.price),
  ]);

  return (
    <>
      <p className="text-[11px] uppercase tracking-[0.32em] text-stone">Admin · signed in as {session.user.email}</p>
      <h1 className="mt-6 font-serif text-5xl leading-none text-matcha-deep md:text-7xl">
        Dashboard <em className="text-persimmon">preview.</em>
      </h1>
      <p className="mt-6 max-w-xl text-ink/70">
        Live numbers from Postgres. Orders, revenue charts, stock editing and the simulate buttons arrive with checkout
        and the full admin panel.
      </p>

      <dl className="mt-14 grid gap-6 md:grid-cols-3">
        {[
          ["Customers", customers.n],
          ["Demo accounts created", demoCustomers.n],
          ["Carts in database", activeCarts.n],
        ].map(([label, value]) => (
          <div key={label} className="bg-rice-deep p-8">
            <dt className="text-[11px] uppercase tracking-[0.3em] text-stone">{label}</dt>
            <dd className="mt-3 font-serif text-6xl">{value}</dd>
          </div>
        ))}
      </dl>

      <h2 className="mt-16 font-serif text-3xl">Catalogue</h2>
      <table className="mt-6 w-full text-left text-sm">
        <thead className="border-b border-ink/15 text-[11px] uppercase tracking-[0.2em] text-stone">
          <tr>
            <th className="py-3 font-normal">Product</th>
            <th className="py-3 font-normal">Price</th>
            <th className="py-3 font-normal">Stock</th>
            <th className="py-3 font-normal">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-ink/10">
          {catalogue.map((p) => (
            <tr key={p.slug}>
              <td className="py-4 font-serif text-xl">{p.name}</td>
              <td className="py-4">{formatPrice(p.price)}</td>
              <td className="py-4">{p.stock}</td>
              <td className="py-4">{p.active ? "Active" : "Hidden"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
