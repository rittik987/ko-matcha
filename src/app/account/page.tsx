import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { desc, eq, sql } from "drizzle-orm";
import { StatusBadge, formatDate } from "@/components/admin/ui";
import { db } from "@/db";
import { orderItems, orders } from "@/db/schema";
import { nameFromEmail } from "@/lib/auth";
import { formatPrice } from "@/lib/products";
import { requireUser } from "@/server/session";
import { SignOutButton } from "./SignOutButton";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

export default function AccountPage() {
  return (
    <section className="mx-auto max-w-5xl px-4 pb-28 pt-36 md:px-10 md:pt-48">
      <Suspense fallback={<div className="h-64 animate-pulse bg-rice-deep" />}>
        <Account />
      </Suspense>
    </section>
  );
}

async function Account() {
  const { user } = await requireUser("/account");
  const firstName = (user.name || nameFromEmail(user.email)).split(" ")[0];
  const myOrders = await db
    .select({
      id: orders.id,
      number: orders.number,
      status: orders.status,
      paymentMethod: orders.paymentMethod,
      total: orders.total,
      createdAt: orders.createdAt,
      items: sql<number>`(select coalesce(sum(qty), 0)::int from ${orderItems} where ${orderItems.orderId} = ${orders.id})`,
    })
    .from(orders)
    .where(eq(orders.userId, user.id))
    .orderBy(desc(orders.createdAt))
    .limit(20);

  return (
    <>
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <p className="text-[11px] uppercase tracking-[0.32em] text-stone">Your account</p>
          <h1 className="mt-6 font-serif text-5xl leading-none text-matcha-deep md:text-7xl">
            Hello, <em className="text-persimmon">{firstName}.</em>
          </h1>
          <p className="mt-4 text-sm text-stone">
            {user.email}
            {user.isDemo && " · temporary demo account"}
          </p>
        </div>
        <SignOutButton />
      </div>

      <section className="mt-16">
        <h2 className="font-serif text-3xl">Orders</h2>
        {myOrders.length === 0 ? (
          <p className="mt-4 text-sm text-stone">
            No orders yet.{" "}
            <Link href="/#shop" className="link-underline text-ink">
              Shop matcha →
            </Link>
          </p>
        ) : (
          <ul className="mt-6 divide-y divide-ink/10 border-y border-ink/10">
            {myOrders.map((o) => (
              <li key={o.id}>
                <Link href={`/account/orders/${o.id}`} className="flex flex-wrap items-center justify-between gap-4 py-4 hover:bg-rice-deep/60">
                  <span>
                    <span className="block font-serif text-xl">{o.number}</span>
                    <span className="block text-xs text-stone">
                      {formatDate(o.createdAt)} · {o.items} item{o.items === 1 ? "" : "s"}
                    </span>
                  </span>
                  <span className="flex items-center gap-4">
                    <span className="tabular-nums">{formatPrice(o.total)}</span>
                    <StatusBadge status={o.status} method={o.paymentMethod} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-16 grid gap-6 md:grid-cols-2">
        {[
          { title: "Subscription", body: "Subscribe & save 15% — manage, pause or skip deliveries here.", href: "/shop/ceremonial", cta: "Start one" },
          { title: "Demo inbox", body: "Every email we send you — sign-in codes, receipts, shipping updates.", href: "/demo/inbox", cta: "Open inbox" },
        ].map((card) => (
          <div key={card.title} className="flex flex-col bg-rice-deep p-8">
            <p className="font-serif text-3xl">{card.title}</p>
            <p className="mt-3 flex-1 text-sm text-ink/70">{card.body}</p>
            <Link href={card.href} className="mt-8 text-[11px] uppercase tracking-[0.3em] text-persimmon">
              {card.cta} →
            </Link>
          </div>
        ))}
      </div>
    </>
  );
}
