import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { and, desc, eq } from "drizzle-orm";
import { StatusBadge, formatDateTime } from "@/components/admin/ui";
import { db } from "@/db";
import { orderEvents, orderItems, orders } from "@/db/schema";
import { formatPrice } from "@/lib/products";
import { holdExpired } from "@/server/orders";
import { requireUser } from "@/server/session";
import { OrderPayment } from "./OrderPayment";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };

export default function CustomerOrderPage({ params, searchParams }: PageProps<"/account/orders/[id]">) {
  return (
    <section className="mx-auto max-w-5xl px-4 pb-28 pt-32 md:px-10 md:pt-40">
      <Suspense fallback={<div className="h-[36rem] animate-pulse bg-rice-deep" />}>
        <OrderView params={params} searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// internal events, no need to show these to the customer
const HIDDEN = new Set(["razorpay.order_created", "signature.invalid", "webhook.mismatch"]);

async function OrderView({
  params,
  searchParams,
}: {
  params: PageProps<"/account/orders/[id]">["params"];
  searchParams: PageProps<"/account/orders/[id]">["searchParams"];
}) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const { user } = await requireUser(`/account/orders/${id}`);
  if (!UUID.test(id)) notFound();

  const order = await db.query.orders.findFirst({ where: and(eq(orders.id, id), eq(orders.userId, user.id)) });
  if (!order) notFound();
  const [items, events] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, id)),
    db.select().from(orderEvents).where(eq(orderEvents.orderId, id)).orderBy(desc(orderEvents.createdAt)),
  ]);
  const placed = sp.placed === "1";
  const unpaid = order.status === "pending_payment" || order.status === "payment_failed";
  // don't touch stock during render, checkout/cron will release it
  const holdOver = unpaid && holdExpired(order.reservedUntil);
  const a = order.shippingAddress;

  return (
    <>
      <Link href="/account" className="link-underline text-xs text-stone">
        ← Your account
      </Link>
      <p className="mt-8 text-[11px] uppercase tracking-[0.32em] text-stone">Order {order.number}</p>
      <h1 className="mt-4 font-serif text-5xl leading-none text-matcha-deep md:text-6xl">
        {unpaid ? (
          <>
            Awaiting <em className="text-persimmon">payment.</em>
          </>
        ) : placed && order.status === "paid" ? (
          <>
            Thank you. <em className="text-persimmon">It&apos;s ours to pack.</em>
          </>
        ) : (
          <>Your order</>
        )}
      </h1>
      <div className="mt-5 flex flex-wrap items-center gap-4 text-sm text-stone">
        <StatusBadge status={order.status} method={order.paymentMethod} />
        <span>Placed {formatDateTime(order.createdAt)}</span>
        {placed && !unpaid && (
          <Link href="/demo/inbox" className="link-underline text-ink">
            Confirmation email is in your demo inbox →
          </Link>
        )}
      </div>

      {unpaid && holdOver && (
        <p className="mt-10 bg-rice-deep p-6 text-sm text-ink/70">
          The 15-minute payment window closed, so this order was not placed and nothing was charged.{" "}
          <Link href="/#shop" className="link-underline text-ink">
            Shop again →
          </Link>
        </p>
      )}

      {unpaid && !holdOver && order.paymentMethod === "razorpay" && (
        <div className="mt-10">
          <OrderPayment orderId={order.id} holdUntil={order.reservedUntil?.toISOString() ?? null} />
        </div>
      )}

      <div className="mt-12 grid gap-10 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div>
          <h2 className="font-serif text-2xl">Timeline</h2>
          <ol className="mt-6 space-y-6 border-l border-ink/15 pl-6">
            {events
              .filter((e) => !HIDDEN.has(e.type))
              .map((e, i) => (
                <li key={e.id} className="relative">
                  <span className={`absolute -left-[29px] top-1.5 size-2.5 rounded-full ${i === 0 ? "bg-persimmon" : "bg-ink/30"}`} aria-hidden />
                  <p className="text-sm">{e.message.replace(/ · by .*$/, "")}</p>
                  <p className="mt-0.5 text-xs text-stone">{formatDateTime(e.createdAt)}</p>
                </li>
              ))}
          </ol>
        </div>

        <div className="space-y-8">
          <div className="bg-rice-deep p-6">
            <ul className="divide-y divide-ink/10">
              {items.map((i) => (
                <li key={i.id} className="flex justify-between gap-4 py-3 text-sm">
                  <span>
                    <span className="block font-serif text-lg">{i.name}</span>
                    <span className="block text-xs text-stone">
                      {i.plan === "subscription" ? "Every 4 weeks" : "One-time"} · {i.qty} × {formatPrice(i.unitPrice)}
                    </span>
                  </span>
                  <span className="tabular-nums">{formatPrice(i.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1.5 border-t border-ink/10 pt-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-stone">Subtotal</dt>
                <dd>{formatPrice(order.subtotal)}</dd>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-matcha">
                  <dt>Coupon {order.couponCode}</dt>
                  <dd>− {formatPrice(order.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-stone">Shipping</dt>
                <dd>{order.shipping ? formatPrice(order.shipping) : "Free"}</dd>
              </div>
              {order.codFee > 0 && (
                <div className="flex justify-between">
                  <dt className="text-stone">Cash-on-delivery fee</dt>
                  <dd>{formatPrice(order.codFee)}</dd>
                </div>
              )}
              <div className="flex items-baseline justify-between pt-2">
                <dt className="text-[10px] uppercase tracking-[0.25em] text-stone">Total</dt>
                <dd className="font-serif text-2xl">{formatPrice(order.total)}</dd>
              </div>
              <p className="text-right text-xs text-stone">Includes {formatPrice(order.gst)} GST · {order.paymentMethod === "cod" ? "Cash on delivery" : "Razorpay (test)"}</p>
            </dl>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-[0.25em] text-stone">Delivering to</p>
            <address className="mt-2 text-sm not-italic leading-relaxed">
              {a.fullName}
              <br />
              {a.line1}
              {a.line2 ? `, ${a.line2}` : ""}
              <br />
              {a.city}, {a.state} {a.pincode}
            </address>
          </div>
        </div>
      </div>
    </>
  );
}
