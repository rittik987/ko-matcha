import "server-only";
import { and, desc, eq, inArray, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  addresses,
  cartItems,
  carts,
  coupons,
  orderEvents,
  orderItems,
  orders,
  payments,
  products,
  subscriptions,
  user,
  type ShippingAddress,
} from "@/db/schema";
import { getProduct, unitPriceFor } from "@/lib/products";
import { commerce, site } from "@/lib/site";
import { orderConfirmationEmail } from "./email-templates";
import { sendEmail } from "./mail";
import { refundPayment, type RazorpayPayment } from "./razorpay";

// Used by both the checkout actions and the webhook.

export const HOLD_MINUTES = 15;
class StockGoneError extends Error {}
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Executor = typeof db | Tx;

export type PaymentMethod = "razorpay" | "cod";
export type QuoteLine = { slug: string; name: string; plan: "once" | "subscription"; qty: number; unitPrice: number; lineTotal: number };
export type Quote = {
  lines: QuoteLine[];
  subtotal: number;
  discount: number;
  couponCode: string | null;
  couponError: string | null;
  shipping: number;
  codFee: number;
  total: number;
  gst: number;
  problems: string[];
};

// prices always come from the db, never from the client
export async function quote(
  ex: Executor,
  lines: { slug: string; plan: "once" | "subscription"; qty: number }[],
  opts: { couponCode?: string | null; method: PaymentMethod },
): Promise<Quote> {
  const slugs = [...new Set(lines.map((l) => l.slug))];
  const rows = slugs.length ? await ex.select().from(products).where(inArray(products.slug, slugs)) : [];
  const bySlug = new Map(rows.map((r) => [r.slug, r]));
  const problems: string[] = [];

  const priced: QuoteLine[] = [];
  for (const l of lines) {
    const p = bySlug.get(l.slug);
    if (!p || !p.active) {
      problems.push(`${getProduct(l.slug)?.name ?? l.slug} is no longer available.`);
      continue;
    }
    const unitPrice = unitPriceFor(p.price, l.plan);
    priced.push({ slug: l.slug, name: p.name, plan: l.plan, qty: l.qty, unitPrice, lineTotal: unitPrice * l.qty });
  }
  for (const slug of slugs) {
    const p = bySlug.get(slug);
    const wanted = lines.filter((l) => l.slug === slug).reduce((n, l) => n + l.qty, 0);
    if (p?.active && p.stock < wanted)
      problems.push(p.stock === 0 ? `${p.name} is sold out.` : `Only ${p.stock} tins of ${p.name} left — please reduce the quantity.`);
  }

  const subtotal = priced.reduce((s, l) => s + l.lineTotal, 0);
  let discount = 0;
  let couponCode: string | null = null;
  let couponError: string | null = null;
  const code = opts.couponCode?.trim().toUpperCase();
  if (code) {
    const [c] = await ex.select().from(coupons).where(eq(coupons.code, code));
    if (!c || !c.active) couponError = "That code isn't valid.";
    else if (c.expiresAt && c.expiresAt < new Date()) couponError = "That code has expired.";
    else if (c.maxRedemptions !== null && c.redemptions >= c.maxRedemptions) couponError = "That code has been fully used.";
    else if (subtotal < c.minSubtotal)
      couponError = `Add ₹${((c.minSubtotal - subtotal) / 100).toLocaleString("en-IN")} more to use ${c.code}.`;
    else {
      couponCode = c.code;
      discount = c.type === "percent" ? Math.round((subtotal * c.value) / 100 / 100) * 100 : Math.min(c.value, subtotal);
    }
  }

  const afterDiscount = subtotal - discount;
  const shipping = priced.length === 0 || afterDiscount >= commerce.freeShippingThreshold ? 0 : commerce.shippingFee;
  const codFee = opts.method === "cod" && priced.length ? commerce.codFee : 0;
  const total = afterDiscount + shipping + codFee;
  const gst = Math.round((total * commerce.gstRate) / (1 + commerce.gstRate));
  return { lines: priced, subtotal, discount, couponCode, couponError, shipping, codFee, total, gst, problems };
}

export async function releaseHold(tx: Tx, orderId: string, message: string) {
  const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, orderId));
  for (const i of items)
    await tx.update(products).set({ stock: sql`${products.stock} + ${i.qty}` }).where(eq(products.slug, i.productSlug));
  await tx.update(orders).set({ status: "cancelled", reservedUntil: null, updatedAt: new Date() }).where(eq(orders.id, orderId));
  await tx.update(payments).set({ status: "failed", updatedAt: new Date() }).where(and(eq(payments.orderId, orderId), eq(payments.status, "created")));
  await tx.insert(orderEvents).values({ orderId, type: "cancelled", message });
  return items.length > 0;
}

export async function releaseExpiredHolds(userId?: string) {
  return db.transaction(async (tx) => {
    const expired = await tx
      .select({ id: orders.id })
      .from(orders)
      .where(
        and(
          inArray(orders.status, ["pending_payment", "payment_failed"]),
          lt(orders.reservedUntil, new Date()),
          userId ? eq(orders.userId, userId) : undefined,
        ),
      )
      .for("update", { skipLocked: true });
    for (const o of expired) await releaseHold(tx, o.id, `Payment window of ${HOLD_MINUTES} minutes expired · stock released`);
    return expired.length;
  });
}

// Both the checkout handler and the webhook call this, in whatever order.
// Only the first call does anything.
export async function markOrderPaid(
  orderId: string,
  payment: Pick<RazorpayPayment, "id" | "method" | "amount">,
  source: "checkout" | "webhook",
) {
  const result = await db.transaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update");
    if (!order) return { changed: false as const, reason: "missing" };
    if (!["pending_payment", "payment_failed", "cancelled"].includes(order.status)) return { changed: false as const, reason: "already" };

    const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, order.id));

    // paid after the hold expired, try to take the stock again (refund below if it's gone)
    let stockChanged = false;
    if (order.status === "cancelled") {
      for (const i of items) {
        const ok = await tx
          .update(products)
          .set({ stock: sql`${products.stock} - ${i.qty}` })
          .where(and(eq(products.slug, i.productSlug), sql`${products.stock} >= ${i.qty}`))
          .returning({ slug: products.slug });
        if (!ok.length) throw new StockGoneError();
      }
      stockChanged = true;
    }

    const via = source === "webhook" ? "Webhook payment.captured" : "Checkout handler";
    await tx.update(orders).set({ status: "paid", reservedUntil: null, updatedAt: new Date() }).where(eq(orders.id, order.id));
    await tx
      .update(payments)
      .set({ providerPaymentId: payment.id, method: payment.method, status: "captured", updatedAt: new Date() })
      .where(and(eq(payments.orderId, order.id), eq(payments.provider, "razorpay")));
    await tx.insert(orderEvents).values({
      orderId: order.id,
      type: "payment.captured",
      message: `${via} · ${payment.method.toUpperCase()} · signature verified · ${payment.id}`,
      meta: { paymentId: payment.id, source },
    });
    await afterConfirmed(tx, order, items);
    return { changed: true as const, order, items, stockChanged };
  }).catch(async (err) => {
    // late payment and no stock left, refund it
    if (err instanceof StockGoneError) {
      await refundPayment(payment.id, { notes: { reason: "Stock sold out after payment window expired" } }).catch(() => {});
      await db.insert(orderEvents).values({
        orderId,
        type: "refunded",
        message: "Paid after the payment window closed and the stock was gone · refunded automatically",
        meta: { paymentId: payment.id },
      });
      await db.update(orders).set({ status: "refunded", updatedAt: new Date() }).where(eq(orders.id, orderId));
      return { changed: false as const, reason: "refunded" };
    }
    throw err;
  });

  if (result.changed) await sendConfirmation(result.order, result.items);
  return result;
}

export async function afterConfirmed(
  tx: Tx,
  order: typeof orders.$inferSelect,
  items: (typeof orderItems.$inferSelect)[],
) {
  if (order.couponCode)
    await tx.update(coupons).set({ redemptions: sql`${coupons.redemptions} + 1` }).where(eq(coupons.code, order.couponCode));

  const [cart] = await tx.select({ id: carts.id }).from(carts).where(eq(carts.userId, order.userId));
  if (cart) await tx.delete(cartItems).where(eq(cartItems.cartId, cart.id));

  // subscribe & save lines start a subscription
  for (const i of items.filter((i) => i.plan === "subscription"))
    await tx.insert(subscriptions).values({
      userId: order.userId,
      productSlug: i.productSlug,
      qty: i.qty,
      nextChargeAt: new Date(Date.now() + 28 * 86_400_000),
      sourceOrderId: order.id,
    });
}

export async function sendConfirmation(order: typeof orders.$inferSelect, items: (typeof orderItems.$inferSelect)[]) {
  const customer = await db.query.user.findFirst({ where: eq(user.id, order.userId) });
  if (!customer) return;
  const mail = orderConfirmationEmail({
    name: customer.name,
    number: order.number,
    items,
    subtotal: order.subtotal,
    discount: order.discount,
    shipping: order.shipping,
    codFee: order.codFee,
    total: order.total,
    gst: order.gst,
    paymentMethod: order.paymentMethod,
    url: `${site.url}/account/orders/${order.id}`,
  });
  await sendEmail({ to: customer.email, subject: mail.subject, kind: "order-confirmation", html: mail.html, userId: customer.id });
}

export async function recordPaymentFailure(orderId: string, reason: string, paymentId?: string | null) {
  await db.transaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update");
    if (!order || !["pending_payment", "payment_failed"].includes(order.status)) return;
    // browser + webhook can both report the same failure
    const [dup] = await tx
      .select({ id: orderEvents.id })
      .from(orderEvents)
      .where(
        and(
          eq(orderEvents.orderId, orderId),
          eq(orderEvents.type, "payment.failed"),
          paymentId ? sql`${orderEvents.meta}->>'paymentId' = ${paymentId}` : sql`${orderEvents.createdAt} > now() - interval '30 seconds'`,
        ),
      )
      .limit(1);
    if (dup) return;
    await tx.update(orders).set({ status: "payment_failed", updatedAt: new Date() }).where(eq(orders.id, orderId));
    await tx.insert(orderEvents).values({
      orderId,
      type: "payment.failed",
      message: `Payment failed · ${reason}`.slice(0, 300),
      meta: paymentId ? { paymentId } : null,
    });
  });
}

export type { ShippingAddress };

// not a server action on purpose (it takes a userId)
export async function getDefaultAddress(userId: string) {
  const [a] = await db
    .select()
    .from(addresses)
    .where(eq(addresses.userId, userId))
    .orderBy(desc(addresses.isDefault), desc(addresses.createdAt))
    .limit(1);
  return a ?? null;
}

export function holdExpired(reservedUntil: Date | null) {
  return !reservedUntil || reservedUntil.getTime() < Date.now();
}
