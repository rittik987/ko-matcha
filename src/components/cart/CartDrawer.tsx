"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect } from "react";
import { useSession } from "@/lib/auth-client";
import { formatPrice, getProduct, gstIncluded, shippingFor } from "@/lib/products";
import { commerce } from "@/lib/site";
import { usePricing } from "@/components/CatalogProvider";
import { useCart } from "./CartProvider";

export function CartDrawer() {
  const { items, subtotal, isOpen, close, setQty, error, isSyncing } = useCart();
  const { data: session } = useSession();
  const priceOf = usePricing();
  const shipping = shippingFor(subtotal);
  const total = subtotal + shipping;

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, close]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            className="fixed inset-0 z-50 bg-ink/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
          />
          <motion.aside
            role="dialog"
            aria-label="Your bag"
            data-lenis-prevent
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-rice"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex items-center justify-between border-b border-ink/10 px-6 py-5">
              <p className="font-serif text-2xl">Your bag</p>
              <button onClick={close} className="text-xs uppercase tracking-[0.25em] text-stone hover:text-ink">
                Close
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6">
              {items.length === 0 ? (
                <p className="py-16 text-center text-stone">Your bag is empty.</p>
              ) : (
                <ul className="divide-y divide-ink/10">
                  {items.map((item) => {
                    const product = getProduct(item.slug);
                    if (!product) return null;
                    return (
                      <li key={`${item.slug}-${item.plan}`} className="flex gap-4 py-6">
                        <div className="relative h-24 w-20 shrink-0 bg-rice-deep">
                          <Image src={product.image} alt="" fill sizes="80px" className="object-contain p-2" />
                        </div>
                        <div className="flex flex-1 flex-col justify-between">
                          <div className="flex justify-between gap-4">
                            <div>
                              <p className="font-serif text-xl">{product.name}</p>
                              <p className="text-xs uppercase tracking-[0.2em] text-stone">
                                {item.plan === "subscription" ? "Every 4 weeks · −15%" : "One-time"} · {product.weight}
                              </p>
                            </div>
                            <p className="text-sm">{formatPrice(priceOf(item.slug, item.plan) * item.qty)}</p>
                          </div>
                          <div className="flex items-center gap-4 text-sm">
                            <button
                              aria-label="Decrease quantity"
                              className="size-7 border border-ink/20 hover:border-ink"
                              onClick={() => setQty(item.slug, item.plan, item.qty - 1)}
                            >
                              −
                            </button>
                            <span className="w-4 text-center">{item.qty}</span>
                            <button
                              aria-label="Increase quantity"
                              className="size-7 border border-ink/20 hover:border-ink"
                              onClick={() => setQty(item.slug, item.plan, item.qty + 1)}
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="space-y-4 border-t border-ink/10 px-6 py-6">
              {items.length > 0 && shipping > 0 && (
                <p className="bg-rice-deep px-4 py-3 text-center text-xs">
                  Add {formatPrice(commerce.freeShippingThreshold - subtotal)} more for free shipping
                </p>
              )}
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-stone">Subtotal</dt>
                  <dd>{formatPrice(subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-stone">Shipping</dt>
                  <dd>{items.length === 0 ? "—" : shipping === 0 ? "Free" : formatPrice(shipping)}</dd>
                </div>
                <div className="flex items-baseline justify-between border-t border-ink/10 pt-3">
                  <dt className="text-xs uppercase tracking-[0.25em] text-stone">Total</dt>
                  <dd className="font-serif text-2xl">{formatPrice(total)}</dd>
                </div>
                <p className="text-right text-xs text-stone">Includes {formatPrice(gstIncluded(total))} GST (5%)</p>
              </dl>
              {error && <p className="text-center text-xs text-persimmon">{error}</p>}
              {items.length > 0 ? (
                <Link
                  href="/checkout"
                  onClick={close}
                  className="block w-full bg-matcha py-4 text-center text-xs uppercase tracking-[0.3em] text-rice transition-colors hover:bg-ink"
                >
                  Checkout
                </Link>
              ) : (
                <button disabled className="w-full bg-matcha py-4 text-xs uppercase tracking-[0.3em] text-rice opacity-60">
                  Checkout
                </button>
              )}
              <p className="text-center text-[11px] text-stone">
                {isSyncing
                  ? "Saving…"
                  : session
                    ? "Your bag is saved to your account, on every device."
                    : "Saved on this browser — sign in and it moves to your account."}
              </p>
              <p className="text-center text-xs text-stone">Demo store — no real payment is ever taken.</p>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
