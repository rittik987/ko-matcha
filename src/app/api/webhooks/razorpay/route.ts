import { createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { revalidateTag } from "next/cache";
import { db } from "@/db";
import { orderEvents, orders, webhookEvents } from "@/db/schema";
import { CATALOG_TAG } from "@/server/catalog";
import { markOrderPaid, recordPaymentFailure } from "@/server/orders";
import { verifyWebhookSignature, type RazorpayPayment } from "@/server/razorpay";

// Razorpay webhook. The checkout handler is the fast path, but this is what really
// confirms a payment (e.g. if the customer closes the tab right after paying).
// Enable payment.captured, payment.failed and order.paid in the dashboard.
// Razorpay can deliver the same event more than once, hence the event id check.
export async function POST(req: Request) {
  const raw = await req.text();
  const signature = req.headers.get("x-razorpay-signature") ?? "";
  if (!verifyWebhookSignature(raw, signature)) return Response.json({ error: "invalid signature" }, { status: 400 });

  let event: { event: string; payload?: { payment?: { entity: RazorpayPayment }; order?: { entity: { id: string } } } };
  try {
    event = JSON.parse(raw);
  } catch {
    return Response.json({ error: "invalid json" }, { status: 400 });
  }
  const eventId = req.headers.get("x-razorpay-event-id") ?? createHash("sha256").update(raw).digest("hex");

  const seen = await db.query.webhookEvents.findFirst({ where: eq(webhookEvents.id, eventId), columns: { id: true } });
  if (seen) return Response.json({ ok: true, duplicate: true });

  const payment = event.payload?.payment?.entity;
  const razorpayOrderId = payment?.order_id ?? event.payload?.order?.entity.id;
  const order = razorpayOrderId
    ? await db.query.orders.findFirst({ where: eq(orders.razorpayOrderId, razorpayOrderId) })
    : undefined;

  let outcome = "ignored";
  if (order && payment) {
    switch (event.event) {
      case "payment.captured":
      case "order.paid": {
        if (payment.amount !== order.total) {
          outcome = "amount-mismatch";
          await db.insert(orderEvents).values({
            orderId: order.id,
            type: "webhook.mismatch",
            message: `Webhook ${event.event} amount ${payment.amount} ≠ order total ${order.total} · not applied`,
          });
          break;
        }
        const res = await markOrderPaid(order.id, payment, "webhook");
        outcome = res.changed ? "paid" : res.reason;
        if ((res.changed && res.stockChanged) || res.reason === "refunded") revalidateTag(CATALOG_TAG, "max");
        break;
      }
      case "payment.failed":
        await recordPaymentFailure(order.id, payment.error_description ?? "Declined", payment.id);
        outcome = "failed";
        break;
    }
  }

  await db
    .insert(webhookEvents)
    .values({ id: eventId, provider: "razorpay", type: event.event, payload: event })
    .onConflictDoNothing();
  return Response.json({ ok: true, outcome });
}
