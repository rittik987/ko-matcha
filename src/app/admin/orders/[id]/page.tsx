import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { OrderActions } from "@/components/admin/OrderActions";
import { Panel, StatusBadge, formatDate, formatDateTime } from "@/components/admin/ui";
import { actionsFor } from "@/lib/orders";
import { formatPrice } from "@/lib/products";
import { getOrder } from "@/server/admin";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = { title: "Order" };

export default function OrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  return (
    <Suspense fallback={<div className="h-[40rem] animate-pulse bg-rice-deep" />}>
      <OrderView params={params} />
    </Suspense>
  );
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function OrderView({ params }: { params: PageProps<"/admin/orders/[id]">["params"] }) {
  const { id } = await params;
  await requireAdmin(`/admin/orders/${id}`);
  if (!UUID.test(id)) notFound();
  const data = await getOrder(id);
  if (!data) notFound();
  const { order, customer, items, events, payments, history } = data;
  const a = order.shippingAddress;

  const totals: [string, string][] = [
    ["Subtotal", formatPrice(order.subtotal)],
    ...(order.discount ? [[`Coupon ${order.couponCode ?? ""}`, `− ${formatPrice(order.discount)}`] as [string, string]] : []),
    ["Shipping", order.shipping ? formatPrice(order.shipping) : "Free"],
    ...(order.codFee ? [["Cash-on-delivery fee", formatPrice(order.codFee)] as [string, string]] : []),
  ];

  return (
    <div>
      <Link href="/admin/orders" className="link-underline text-xs text-stone">
        ← All orders
      </Link>
      <div className="mt-6 flex flex-wrap items-start justify-between gap-6">
        <div>
          <div className="flex flex-wrap items-center gap-4">
            <h2 className="font-serif text-4xl md:text-5xl">{order.number}</h2>
            <StatusBadge status={order.status} />
            {order.isSeed && <span className="text-[10px] uppercase tracking-[0.2em] text-stone">Generated history</span>}
          </div>
          <p className="mt-2 text-sm text-stone">
            Placed {formatDateTime(order.createdAt)} · last update {formatDateTime(order.updatedAt)}
          </p>
        </div>
        <OrderActions orderId={order.id} actions={actionsFor(order.status, order.paymentMethod)} />
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-8">
          <Panel title="Items">
            <ul className="divide-y divide-ink/10">
              {items.map((i) => (
                <li key={i.id} className="flex justify-between gap-4 py-3 text-sm">
                  <span>
                    <span className="block font-serif text-lg">{i.name}</span>
                    <span className="block text-xs text-stone">
                      {i.plan === "subscription" ? "Subscription · every 4 weeks" : "One-time"} · {i.qty} × {formatPrice(i.unitPrice)}
                    </span>
                  </span>
                  <span className="tabular-nums">{formatPrice(i.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-2 border-t border-ink/10 pt-4 text-sm">
              {totals.map(([k, v]) => (
                <div key={k} className="flex justify-between">
                  <dt className="text-stone">{k}</dt>
                  <dd className="tabular-nums">{v}</dd>
                </div>
              ))}
              <div className="flex items-baseline justify-between border-t border-ink/10 pt-3">
                <dt className="text-[10px] uppercase tracking-[0.25em] text-stone">Total</dt>
                <dd className="font-serif text-3xl tabular-nums">{formatPrice(order.total)}</dd>
              </div>
              <p className="text-right text-xs text-stone">Includes {formatPrice(order.gst)} GST (5%)</p>
            </dl>
          </Panel>

          <Panel title="Timeline">
            <ol className="relative space-y-6 border-l border-ink/15 pl-6">
              {events.map((e, idx) => (
                <li key={e.id} className="relative">
                  <span
                    className={`absolute -left-[29px] top-1.5 size-2.5 rounded-full ${idx === 0 ? "bg-persimmon" : "bg-ink/30"}`}
                    aria-hidden
                  />
                  <p className="text-sm">{e.message}</p>
                  <p className="mt-0.5 text-xs text-stone">
                    {formatDateTime(e.createdAt)} · <code className="text-[11px]">{e.type}</code>
                    {typeof e.meta?.by === "string" && ` · by ${e.meta.by}`}
                  </p>
                </li>
              ))}
            </ol>
          </Panel>
        </div>

        <div className="space-y-8">
          <Panel
            title="Customer"
            action={
              customer && (
                <Link href={`/admin/orders?q=${encodeURIComponent(customer.email)}`} className="link-underline text-xs text-stone">
                  Their orders →
                </Link>
              )
            }
          >
            <p className="font-serif text-xl">{customer?.name ?? "Deleted customer"}</p>
            <p className="text-sm text-stone">{customer?.email}</p>
            {customer && (
              <p className="mt-3 text-xs text-stone">
                Customer since {formatDate(customer.createdAt)} · {history.n} order{history.n === 1 ? "" : "s"} ·{" "}
                {formatPrice(history.spent)} lifetime
              </p>
            )}
          </Panel>

          <Panel title="Ship to">
            <address className="text-sm not-italic leading-relaxed">
              {a.fullName}
              <br />
              {a.line1}
              {a.line2 && (
                <>
                  <br />
                  {a.line2}
                </>
              )}
              <br />
              {a.city}, {a.state} {a.pincode}
              <br />
              <span className="text-stone">+91 {a.phone}</span>
            </address>
          </Panel>

          <Panel title="Payment">
            <p className="text-sm">{order.paymentMethod === "cod" ? "Cash on delivery" : "Razorpay (test mode)"}</p>
            {order.razorpayOrderId && <p className="mt-1 font-mono text-xs text-stone">{order.razorpayOrderId}</p>}
            <ul className="mt-4 divide-y divide-ink/10 text-sm">
              {payments.map((p) => (
                <li key={p.id} className="flex justify-between gap-4 py-2">
                  <span>
                    <span className="block uppercase tracking-[0.15em] text-xs">{p.method ?? p.provider}</span>
                    {p.providerPaymentId && <span className="block font-mono text-xs text-stone">{p.providerPaymentId}</span>}
                  </span>
                  <span className="text-right">
                    <span className="block tabular-nums">{formatPrice(p.amount)}</span>
                    <span className="block text-xs text-stone">{p.status}</span>
                  </span>
                </li>
              ))}
              {payments.length === 0 && <li className="py-2 text-stone">No payment recorded.</li>}
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}
