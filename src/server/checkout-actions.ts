"use server";

import { and, eq, inArray, sql } from "drizzle-orm";
import { cacheLife, updateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { addresses, orderEvents, orderItems, orders, payments, products } from "@/db/schema";
import { INDIAN_STATES, MOBILE_RE, PINCODE_RE, normaliseState } from "@/lib/india";
import { CATALOG_TAG } from "./catalog";
import { readLines, resolveCart } from "./cart";
import {
  HOLD_MINUTES,
  afterConfirmed,
  markOrderPaid,
  quote,
  recordPaymentFailure,
  releaseExpiredHolds,
  releaseHold,
  sendConfirmation,
  type PaymentMethod,
  type Quote,
} from "./orders";
import { RazorpayError, createOrder, fetchPayment, razorpayEnabled, razorpayKeyId, verifyPaymentSignature } from "./razorpay";
import { requireUser } from "./session";

const methodSchema = z.enum(["razorpay", "cod"]);

export async function getQuote(input: { couponCode?: string; method: PaymentMethod }): Promise<Quote> {
  await requireUser("/checkout");
  const method = methodSchema.parse(input.method);
  const couponCode = z.string().max(32).optional().parse(input.couponCode);
  const cart = await resolveCart({ create: false });
  const lines = cart ? await readLines(cart.id) : [];
  return quote(db, lines, { couponCode, method });
}

async function postOffice(pin: string) {
  "use cache";
  cacheLife("max");
  const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`, { signal: AbortSignal.timeout(5000) });
  const data = (await res.json()) as { Status: string; PostOffice: { District: string; State: string }[] | null }[];
  const office = data?.[0]?.Status === "Success" ? data[0].PostOffice?.[0] : null;
  if (!office) return null;
  return { city: office.District, state: normaliseState(office.State) };
}

export async function lookupPincode(pin: string): Promise<{ city: string; state: string | null } | null> {
  if (!PINCODE_RE.test(pin)) return null;
  try {
    return await postOffice(pin);
  } catch {
    return null; // the India Post api is flaky sometimes, they can just type it
  }
}

const addressSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(80),
  phone: z
    .string()
    .transform((v) => v.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, ""))
    .pipe(z.string().regex(MOBILE_RE, "Enter a 10-digit Indian mobile number")),
  line1: z.string().trim().min(3, "Enter your house and street").max(120),
  line2: z.string().trim().max(120).optional().transform((v) => v || null),
  city: z.string().trim().min(2, "Enter your city").max(60),
  state: z.enum(INDIAN_STATES, { error: "Choose your state" }),
  pincode: z.string().trim().regex(PINCODE_RE, "Enter a valid 6-digit PIN code"),
});

const placeSchema = z.object({
  address: addressSchema,
  couponCode: z.string().trim().max(32).optional(),
  method: methodSchema,
  saveAddress: z.boolean().default(true),
});

export type RazorpayCheckout = {
  key: string;
  razorpayOrderId: string;
  amount: number;
  orderNumber: string;
  prefill: { name: string; email: string; contact: string };
};

export type PlaceResult =
  | { ok: true; orderId: string; razorpay: RazorpayCheckout | null }
  | { ok: false; error: string; field?: string; quote?: Quote };

export async function placeOrder(input: {
  address: Record<string, string>;
  couponCode?: string;
  method: PaymentMethod;
  saveAddress?: boolean;
}): Promise<PlaceResult> {
  const session = await requireUser("/checkout");
  const parsed = placeSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: issue.message, field: issue.path.at(-1)?.toString() };
  }
  const { address, couponCode, method, saveAddress } = parsed.data;
  if (method === "razorpay" && !razorpayEnabled) return { ok: false, error: "Online payment isn't configured. Choose cash on delivery." };

  const cart = await resolveCart({ create: false });
  const lines = cart ? await readLines(cart.id) : [];
  if (!lines.length) return { ok: false, error: "Your bag is empty." };

  // free up expired holds, plus any earlier unpaid attempt by this user
  const released = await releaseExpiredHolds();
  if (released) updateTag(CATALOG_TAG);
  await db.transaction(async (tx) => {
    const mine = await tx
      .select({ id: orders.id })
      .from(orders)
      .where(and(eq(orders.userId, session.user.id), inArray(orders.status, ["pending_payment", "payment_failed"])))
      .for("update");
    for (const o of mine) await releaseHold(tx, o.id, "Replaced by a newer checkout · stock released");
  });

  type TxResult = { ok: false; error: string; quote?: Quote } | { ok: true; order: typeof orders.$inferSelect; items: (typeof orderItems.$inferSelect)[] };

  const result: TxResult = await db.transaction(async (tx) => {
    // lock the product rows so two people can't both get the last tin
    const slugs = [...new Set(lines.map((l) => l.slug))];
    await tx.select({ slug: products.slug }).from(products).where(inArray(products.slug, slugs)).for("update");

    const q = await quote(tx, lines, { couponCode, method });
    if (q.problems.length) return { ok: false, error: q.problems[0], quote: q };
    if (couponCode && q.couponError) return { ok: false, error: q.couponError, quote: q };

    for (const slug of slugs) {
      const qty = q.lines.filter((l) => l.slug === slug).reduce((n, l) => n + l.qty, 0);
      await tx.update(products).set({ stock: sql`${products.stock} - ${qty}` }).where(eq(products.slug, slug));
    }

    const cod = method === "cod";
    const [order] = await tx
      .insert(orders)
      .values({
        number: sql`'KO-' || nextval('order_number_seq')`,
        userId: session.user.id,
        status: cod ? "paid" : "pending_payment",
        paymentMethod: method,
        subtotal: q.subtotal,
        discount: q.discount,
        shipping: q.shipping,
        codFee: q.codFee,
        total: q.total,
        gst: q.gst,
        couponCode: q.couponCode,
        shippingAddress: address,
        reservedUntil: cod ? null : new Date(Date.now() + HOLD_MINUTES * 60_000),
      })
      .returning();

    const items = await tx
      .insert(orderItems)
      .values(
        q.lines.map((l) => ({
          orderId: order.id,
          productSlug: l.slug,
          name: l.name,
          plan: l.plan,
          unitPrice: l.unitPrice,
          qty: l.qty,
          lineTotal: l.lineTotal,
        })),
      )
      .returning();

    const count = q.lines.reduce((n, l) => n + l.qty, 0);
    // everything in a tx gets the same now(), so set times by hand to keep the order
    const t0 = Date.now();
    const at = (ms: number) => new Date(t0 + ms);
    await tx.insert(orderEvents).values({
      orderId: order.id,
      createdAt: at(0),
      type: "placed",
      message: `Order placed · ${count} item${count > 1 ? "s" : ""} · ₹${(q.total / 100).toLocaleString("en-IN")}`,
    });
    await tx.insert(payments).values({ orderId: order.id, provider: method, method: cod ? "cod" : null, amount: q.total, status: "created" });

    if (cod) {
      await tx.insert(orderEvents).values({ orderId: order.id, createdAt: at(1), type: "cod.confirmed", message: "Cash on delivery confirmed · pay when it arrives" });
      await afterConfirmed(tx, order, items);
    } else {
      await tx.insert(orderEvents).values({
        orderId: order.id,
        createdAt: at(1),
        type: "payment.pending",
        message: `Waiting for payment · stock held for ${HOLD_MINUTES} minutes`,
      });
    }

    if (saveAddress) {
      await tx.update(addresses).set({ isDefault: false }).where(eq(addresses.userId, session.user.id));
      await tx.insert(addresses).values({ ...address, userId: session.user.id, isDefault: true });
    }
    return { ok: true, order, items };
  });

  if (!result.ok) return { ok: false, error: result.error, quote: result.quote };
  updateTag(CATALOG_TAG);

  const { order, items } = result;
  if (method === "cod") {
    await sendConfirmation(order, items);
    return { ok: true, orderId: order.id, razorpay: null };
  }

  const checkout = await openRazorpayOrder(order, session.user);
  if (!checkout.ok) return checkout;
  return { ok: true, orderId: order.id, razorpay: checkout.razorpay };
}

async function openRazorpayOrder(
  order: typeof orders.$inferSelect,
  customer: { name: string; email: string },
): Promise<{ ok: true; razorpay: RazorpayCheckout } | { ok: false; error: string }> {
  let razorpayOrderId = order.razorpayOrderId;
  if (!razorpayOrderId) {
    try {
      const rp = await createOrder({
        amount: order.total,
        receipt: order.number,
        notes: { order_id: order.id, store: "KO matcha portfolio demo" },
      });
      razorpayOrderId = rp.id;
      await db.update(orders).set({ razorpayOrderId }).where(eq(orders.id, order.id));
      await db.insert(orderEvents).values({
        orderId: order.id,
        type: "razorpay.order_created",
        message: `Razorpay order created · ${rp.id}`,
        meta: { razorpayOrderId: rp.id },
      });
    } catch (err) {
      await db.transaction((tx) => releaseHold(tx, order.id, "Payment gateway unavailable · stock released"));
      updateTag(CATALOG_TAG);
      return { ok: false, error: err instanceof RazorpayError ? `Payment gateway: ${err.message}` : "Couldn't reach the payment gateway. Try again." };
    }
  }
  return {
    ok: true,
    razorpay: {
      key: razorpayKeyId,
      razorpayOrderId,
      amount: order.total,
      orderNumber: order.number,
      prefill: { name: order.shippingAddress.fullName || customer.name, email: customer.email, contact: `+91${order.shippingAddress.phone}` },
    },
  };
}

export async function resumePayment(orderId: string): Promise<{ ok: true; razorpay: RazorpayCheckout } | { ok: false; error: string }> {
  const session = await requireUser("/account");
  if (!z.uuid().safeParse(orderId).success) return { ok: false, error: "Order not found." };
  if (await releaseExpiredHolds(session.user.id)) updateTag(CATALOG_TAG);
  const order = await db.query.orders.findFirst({ where: and(eq(orders.id, orderId), eq(orders.userId, session.user.id)) });
  if (!order) return { ok: false, error: "Order not found." };
  if (!["pending_payment", "payment_failed"].includes(order.status) || order.paymentMethod !== "razorpay")
    return { ok: false, error: "This order can't be paid any more — its payment window has closed." };
  return openRazorpayOrder(order, session.user);
}

const confirmSchema = z.object({
  orderId: z.uuid(),
  razorpay_payment_id: z.string().regex(/^pay_[A-Za-z0-9]+$/),
  razorpay_order_id: z.string().regex(/^order_[A-Za-z0-9]+$/),
  razorpay_signature: z.string().regex(/^[a-f0-9]{64}$/),
});

export async function confirmPayment(input: z.input<typeof confirmSchema>): Promise<{ ok: boolean; status: string; error?: string }> {
  const session = await requireUser("/account");
  const parsed = confirmSchema.safeParse(input);
  if (!parsed.success) return { ok: false, status: "invalid", error: "Invalid payment response." };
  const { orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = parsed.data;

  const order = await db.query.orders.findFirst({ where: and(eq(orders.id, orderId), eq(orders.userId, session.user.id)) });
  if (!order?.razorpayOrderId) return { ok: false, status: "invalid", error: "Order not found." };

  // check against our stored order id, not the one the browser sent
  if (!verifyPaymentSignature(order.razorpayOrderId, paymentId, signature)) {
    await db.insert(orderEvents).values({ orderId, type: "signature.invalid", message: "Rejected a payment response with an invalid signature" });
    return { ok: false, status: "invalid", error: "Payment could not be verified." };
  }

  // and double check with Razorpay
  const payment = await fetchPayment(paymentId);
  if (payment.order_id !== order.razorpayOrderId || payment.amount !== order.total)
    return { ok: false, status: "invalid", error: "Payment does not match this order." };

  if (payment.status === "captured") {
    const res = await markOrderPaid(order.id, payment, "checkout");
    if (res.changed && res.stockChanged) updateTag(CATALOG_TAG);
    if (!res.changed && res.reason === "refunded") updateTag(CATALOG_TAG);
    return { ok: true, status: res.changed || res.reason === "already" ? "paid" : res.reason };
  }
  if (payment.status === "authorized") {
    await db.insert(orderEvents).values({
      orderId,
      type: "payment.authorized",
      message: `Payment authorised · waiting for capture · ${paymentId}`,
      meta: { paymentId },
    });
    return { ok: true, status: "processing" };
  }
  await recordPaymentFailure(order.id, payment.error_description ?? payment.status, paymentId);
  return { ok: false, status: "failed", error: payment.error_description ?? "Payment failed." };
}

const failureSchema = z.object({
  orderId: z.uuid(),
  description: z.string().max(300).default("Payment failed"),
  paymentId: z.string().max(40).nullish(),
});

// only for the timeline, the webhook is what counts
export async function reportPaymentFailure(input: z.input<typeof failureSchema>) {
  const session = await requireUser("/account");
  const parsed = failureSchema.safeParse(input);
  if (!parsed.success) return;
  const order = await db.query.orders.findFirst({
    where: and(eq(orders.id, parsed.data.orderId), eq(orders.userId, session.user.id)),
    columns: { id: true },
  });
  if (order) await recordPaymentFailure(order.id, parsed.data.description, parsed.data.paymentId);
}

export async function cancelUnpaidOrder(orderId: string): Promise<{ ok: boolean }> {
  const session = await requireUser("/account");
  if (!z.uuid().safeParse(orderId).success) return { ok: false };
  const done = await db.transaction(async (tx) => {
    const [order] = await tx
      .select()
      .from(orders)
      .where(and(eq(orders.id, orderId), eq(orders.userId, session.user.id)))
      .for("update");
    if (!order || !["pending_payment", "payment_failed"].includes(order.status)) return false;
    return releaseHold(tx, order.id, "Cancelled by customer before payment · stock released");
  });
  if (done) updateTag(CATALOG_TAG);
  return { ok: done };
}
