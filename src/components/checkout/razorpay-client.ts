"use client";

import { confirmPayment, reportPaymentFailure, type RazorpayCheckout } from "@/server/checkout-actions";

// Just opens the Razorpay modal. Creating the order and verifying payment happens on the server.

type RazorpayResponse = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };
type RazorpayFailure = { error: { description: string; reason?: string; metadata?: { payment_id?: string } } };
type RazorpayInstance = { open: () => void; on: (event: "payment.failed", cb: (r: RazorpayFailure) => void) => void };
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

let loading: Promise<void> | null = null;
function loadCheckoutJs() {
  if (window.Razorpay) return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      loading = null;
      reject(new Error("Couldn't load Razorpay. Check your connection and try again."));
    };
    document.body.appendChild(s);
  });
  return loading;
}

export type PayOutcome = "paid" | "processing" | "dismissed" | "failed";

export async function payWithRazorpay(orderId: string, rp: RazorpayCheckout): Promise<PayOutcome> {
  await loadCheckoutJs();
  return new Promise<PayOutcome>((resolve) => {
    let settled = false;
    const done = (o: PayOutcome) => {
      if (!settled) {
        settled = true;
        resolve(o);
      }
    };
    const rzp = new window.Razorpay!({
      key: rp.key,
      amount: rp.amount,
      currency: "INR",
      order_id: rp.razorpayOrderId,
      name: "KŌ Matcha",
      description: `Order ${rp.orderNumber} · portfolio demo, test mode`,
      prefill: rp.prefill,
      notes: { order_id: orderId },
      theme: { color: "#2f3a1c" },
      modal: { ondismiss: () => done("dismissed"), confirm_close: true },
      handler: async (response: RazorpayResponse) => {
        const res = await confirmPayment({ orderId, ...response }).catch(() => null);
        // if this fails the webhook will still mark it paid
        done(res?.ok ? (res.status === "paid" ? "paid" : "processing") : res ? "failed" : "processing");
      },
    });
    rzp.on("payment.failed", (r) => {
      // modal stays open so they can retry, just log it
      void reportPaymentFailure({ orderId, description: r.error.description, paymentId: r.error.metadata?.payment_id });
    });
    rzp.open();
  });
}
