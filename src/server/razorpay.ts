import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

// Small wrapper over the Razorpay REST api. Only need orders, payments and refunds,
// so I skipped the SDK. Amounts are in paise.

const API = "https://api.razorpay.com/v1";

export const razorpayKeyId = process.env.RAZORPAY_KEY_ID ?? "";
const keySecret = process.env.RAZORPAY_KEY_SECRET ?? "";
const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET ?? "";

// test keys only, this is a demo
export const razorpayEnabled = razorpayKeyId.startsWith("rzp_test_") && keySecret.length > 0;

export class RazorpayError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function call<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  if (!razorpayEnabled) throw new RazorpayError("Razorpay test keys are not configured.", 503);
  const res = await fetch(`${API}${path}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Basic ${Buffer.from(`${razorpayKeyId}:${keySecret}`).toString("base64")}`,
      "Content-Type": "application/json",
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new RazorpayError(data?.error?.description ?? `Razorpay request failed (${res.status})`, res.status);
  return data as T;
}

export type RazorpayOrder = {
  id: string;
  amount: number;
  amount_paid: number;
  amount_due: number;
  currency: string;
  receipt: string | null;
  status: "created" | "attempted" | "paid";
};

export type RazorpayPayment = {
  id: string;
  order_id: string | null;
  amount: number;
  currency: string;
  status: "created" | "authorized" | "captured" | "refunded" | "failed";
  method: string;
  captured: boolean;
  email?: string;
  contact?: string;
  error_description?: string | null;
};

export function createOrder(input: { amount: number; receipt: string; notes: Record<string, string> }) {
  return call<RazorpayOrder>("/orders", {
    method: "POST",
    body: { amount: input.amount, currency: "INR", receipt: input.receipt.slice(0, 40), notes: input.notes },
  });
}

export const fetchPayment = (paymentId: string) => call<RazorpayPayment>(`/payments/${encodeURIComponent(paymentId)}`);

export function refundPayment(paymentId: string, input: { amount?: number; notes?: Record<string, string> } = {}) {
  return call<{ id: string; amount: number; status: string }>(`/payments/${encodeURIComponent(paymentId)}/refund`, {
    method: "POST",
    body: input,
  });
}

function hmacMatches(data: string, secret: string, signature: string) {
  const expected = createHmac("sha256", secret).update(data).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

// hmac(order_id + "|" + payment_id) with the key secret
export function verifyPaymentSignature(razorpayOrderId: string, paymentId: string, signature: string) {
  return keySecret.length > 0 && hmacMatches(`${razorpayOrderId}|${paymentId}`, keySecret, signature);
}

// hmac of the raw body with the webhook secret
export function verifyWebhookSignature(rawBody: string, signature: string) {
  return webhookSecret.length > 0 && hmacMatches(rawBody, webhookSecret, signature);
}
