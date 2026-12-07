"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { payWithRazorpay } from "@/components/checkout/razorpay-client";
import { cancelUnpaidOrder, resumePayment } from "@/server/checkout-actions";

export function OrderPayment({ orderId, holdUntil }: { orderId: string; holdUntil: string | null }) {
  const router = useRouter();
  const cart = useCart();
  const [busy, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    if (!holdUntil) return;
    const end = new Date(holdUntil).getTime();
    const tick = () => setLeft(Math.max(0, Math.floor((end - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [holdUntil]);

  // the webhook can mark it paid in the background, so keep checking
  useEffect(() => {
    const id = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(id);
  }, [router]);

  const expired = left === 0;
  const pay = () =>
    start(async () => {
      setError(null);
      const res = await resumePayment(orderId);
      if (!res.ok) return setError(res.error);
      await payWithRazorpay(orderId, res.razorpay).catch(() => setError("Couldn't open Razorpay."));
      cart.reload();
      router.refresh();
    });
  const cancel = () =>
    start(async () => {
      if (!window.confirm("Cancel this order and release the stock?")) return;
      await cancelUnpaidOrder(orderId);
      router.refresh();
    });

  return (
    <div className="border border-dashed border-gold bg-gold/10 p-6">
      <p className="font-serif text-2xl">Payment not completed</p>
      <p className="mt-2 text-sm text-ink/70">
        {expired
          ? "The payment window has closed and the stock was released."
          : left !== null
            ? `Your tins are held for ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")} more. Complete payment to confirm the order.`
            : "Complete payment to confirm the order."}
      </p>
      {!expired && (
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            onClick={pay}
            disabled={busy}
            className="bg-persimmon px-6 py-3 text-[11px] uppercase tracking-[0.25em] text-rice transition-colors hover:bg-ink disabled:opacity-50"
          >
            {busy ? "Working…" : "Complete payment"}
          </button>
          <button
            onClick={cancel}
            disabled={busy}
            className="border border-ink/20 px-6 py-3 text-[11px] uppercase tracking-[0.25em] text-stone hover:border-ink hover:text-ink"
          >
            Cancel order
          </button>
        </div>
      )}
      {error && <p className="mt-3 text-xs text-persimmon">{error}</p>}
    </div>
  );
}
