"use server";

import { eq, sql } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { coupons, orderEvents, orderItems, orders, payments, products, subscriptions, user } from "@/db/schema";
import { ACTION_META, actionsFor, type OrderAction } from "@/lib/orders";
import { formatPrice } from "@/lib/products";
import { CATALOG_TAG } from "./catalog";
import { orderUpdateEmail } from "./email-templates";
import { sendEmail } from "./mail";
import { RazorpayError, refundPayment } from "./razorpay";
import { requireAdmin } from "./session";

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

const COURIERS = ["Delhivery", "Blue Dart", "Shiprocket · Xpressbees", "DTDC"];
const randomId = (prefix: string) => prefix + crypto.randomUUID().replace(/-/g, "").slice(0, 14);

const orderActionSchema = z.object({
  orderId: z.uuid(),
  action: z.enum(["pack", "ship", "deliver", "cancel", "refund"]),
});

export async function updateOrderStatus(input: { orderId: string; action: OrderAction }): Promise<ActionResult> {
  const session = await requireAdmin();
  const parsed = orderActionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid request." };
  const { orderId, action } = parsed.data;
  const to = ACTION_META[action].to;

  // real (test mode) orders go through Razorpay. seeded ones are fake, so no API call
  let gatewayRefund: { id: string } | null = null;
  if (action === "refund") {
    const order = await db.query.orders.findFirst({ where: eq(orders.id, orderId) });
    if (order && !order.isSeed && order.paymentMethod === "razorpay" && actionsFor(order.status, order.paymentMethod).includes("refund")) {
      const payment = await db.query.payments.findFirst({ where: eq(payments.orderId, order.id) });
      if (payment?.providerPaymentId && payment.status === "captured") {
        try {
          gatewayRefund = await refundPayment(payment.providerPaymentId, { notes: { order: order.number, by: session.user.email } });
        } catch (err) {
          return { ok: false, error: `Razorpay refund failed: ${err instanceof RazorpayError ? err.message : "network error"}` };
        }
      }
    }
  }

  const result = await db.transaction(async (tx) => {
    // lock the row so two admins clicking at once can't both apply
    const [order] = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update");
    if (!order) return { ok: false as const, error: "Order not found." };
    if (!actionsFor(order.status, order.paymentMethod).includes(action))
      return { ok: false as const, error: `Can't ${action} an order that is ${order.status.replace("_", " ")}.` };

    let message = "";
    let meta: Record<string, unknown> = { by: session.user.email };
    let detail: string | undefined;

    switch (action) {
      case "pack":
        message = "Packed at Bengaluru warehouse";
        break;
      case "ship": {
        const courier = COURIERS[Math.floor(Math.random() * COURIERS.length)];
        const awb = String(Math.floor(1e11 + Math.random() * 8e11));
        message = `Shipped with ${courier} · AWB ${awb}`;
        meta = { ...meta, courier, awb };
        detail = `${courier} · tracking number ${awb}`;
        break;
      }
      case "deliver":
        message = `Delivered to ${order.shippingAddress.city} ${order.shippingAddress.pincode}`;
        if (order.paymentMethod === "cod")
          await tx.update(payments).set({ status: "captured", updatedAt: new Date() }).where(eq(payments.orderId, order.id));
        break;
      case "refund": {
        const refundId = gatewayRefund?.id ?? randomId("rfnd_");
        message = `Refund of ${formatPrice(order.total)} issued${gatewayRefund ? " via Razorpay" : ""} · ${refundId}`;
        meta = { ...meta, refundId };
        detail = `${formatPrice(order.total)} back to your original payment method · ref ${refundId}`;
        await tx.update(payments).set({ status: "refunded", updatedAt: new Date() }).where(eq(payments.orderId, order.id));
        break;
      }
      case "cancel":
        message = "Cancelled by store";
        break;
    }

    // not shipped yet, put the tins back
    const restock = (action === "cancel" || action === "refund") && (order.status === "paid" || order.status === "packed");
    if (restock) {
      const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, order.id));
      for (const item of items) {
        await tx
          .update(products)
          .set({ stock: sql`${products.stock} + ${item.qty}`, updatedAt: new Date() })
          .where(eq(products.slug, item.productSlug));
      }
      message += " · stock restored";
    }

    // also stop the subscription this order started
    if (action === "cancel" || action === "refund")
      await tx
        .update(subscriptions)
        .set({ status: "cancelled", updatedAt: new Date() })
        .where(eq(subscriptions.sourceOrderId, order.id));

    await tx.update(orders).set({ status: to, updatedAt: new Date() }).where(eq(orders.id, order.id));
    await tx.insert(orderEvents).values({ orderId: order.id, type: to, message, meta });
    return { ok: true as const, order, restock, detail };
  });

  if (!result.ok) return result;

  // ends up in /demo/inbox, nothing is actually emailed
  const customer = await db.query.user.findFirst({ where: eq(user.id, result.order.userId) });
  if (customer && to !== "packed") {
    const mail = orderUpdateEmail({ name: customer.name, number: result.order.number, status: to as Parameters<typeof orderUpdateEmail>[0]["status"], detail: result.detail });
    await sendEmail({ to: customer.email, subject: mail.subject, kind: `order-${to}`, html: mail.html, userId: customer.id });
  }

  if (result.restock) updateTag(CATALOG_TAG);
  refresh();
  const emailed = !!customer && to !== "packed";
  return { ok: true, message: `${result.order.number} is now ${to}${emailed ? " · email sent to your demo inbox" : ""}.` };
}

const productSchema = z.object({
  slug: z.string().min(1).max(64),
  // rupees in the form, paise in the db
  priceRupees: z.coerce.number().int("Use whole rupees").min(100, "At least ₹100").max(50_000, "At most ₹50,000"),
  stock: z.coerce.number().int("Whole tins only").min(0, "Can't be negative").max(5_000, "At most 5,000"),
  active: z.boolean(),
});

export async function updateProduct(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  await requireAdmin();
  const parsed = productSchema.safeParse({
    slug: form.get("slug"),
    priceRupees: form.get("price"),
    stock: form.get("stock"),
    active: form.get("active") === "on",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { slug, priceRupees, stock, active } = parsed.data;

  const updated = await db
    .update(products)
    .set({ price: priceRupees * 100, stock, active, updatedAt: new Date() })
    .where(eq(products.slug, slug))
    .returning({ slug: products.slug });
  if (!updated.length) return { ok: false, error: "Product not found." };

  // storefront reads price/stock through this tag
  updateTag(CATALOG_TAG);
  return { ok: true, message: "Saved — live on the storefront." };
}

const couponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9]{4,16}$/, "Code: 4–16 letters or digits"),
    type: z.enum(["percent", "flat"]),
    value: z.coerce.number().int("Whole numbers only").positive("Value must be above 0"),
    minSubtotalRupees: z.coerce.number().int().min(0).max(100_000).default(0),
    maxRedemptions: z.union([z.literal("").transform(() => null), z.coerce.number().int().min(1).max(100_000)]),
    expiresAt: z.union([z.literal("").transform(() => null), z.coerce.date()]),
  })
  .refine((c) => (c.type === "percent" ? c.value <= 50 : c.value <= 2_000), {
    message: "Percent coupons max 50%, flat coupons max ₹2,000",
    path: ["value"],
  });

export async function createCoupon(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  await requireAdmin();
  const parsed = couponSchema.safeParse({
    code: form.get("code") ?? "",
    type: form.get("type"),
    value: form.get("value"),
    minSubtotalRupees: form.get("minSubtotal") || 0,
    maxRedemptions: form.get("maxRedemptions") ?? "",
    expiresAt: form.get("expiresAt") ?? "",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const c = parsed.data;

  const inserted = await db
    .insert(coupons)
    .values({
      code: c.code,
      type: c.type,
      value: c.type === "flat" ? c.value * 100 : c.value,
      minSubtotal: c.minSubtotalRupees * 100,
      maxRedemptions: c.maxRedemptions,
      expiresAt: c.expiresAt,
    })
    .onConflictDoNothing()
    .returning({ code: coupons.code });
  if (!inserted.length) return { ok: false, error: `${c.code} already exists.` };

  refresh();
  return { ok: true, message: `${c.code} created.` };
}

const codeSchema = z.string().regex(/^[A-Z0-9]{4,16}$/);

export async function setCouponActive(code: string, active: boolean): Promise<ActionResult> {
  await requireAdmin();
  if (!codeSchema.safeParse(code).success) return { ok: false, error: "Invalid code." };
  await db.update(coupons).set({ active, updatedAt: new Date() }).where(eq(coupons.code, code));
  refresh();
  return { ok: true };
}

export async function deleteCoupon(code: string): Promise<ActionResult> {
  await requireAdmin();
  if (!codeSchema.safeParse(code).success) return { ok: false, error: "Invalid code." };
  // orders keep the code as plain text so old orders are fine
  await db.delete(coupons).where(eq(coupons.code, code));
  refresh();
  return { ok: true };
}
