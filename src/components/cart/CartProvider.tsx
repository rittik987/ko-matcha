"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { SUBSCRIPTION_DISCOUNT, getProduct } from "@/lib/products";

export type Plan = "once" | "subscription";
export type CartItem = { slug: string; plan: Plan; qty: number };

type CartState = {
  items: CartItem[];
  count: number;
  subtotal: number; // cents
  isOpen: boolean;
  open: () => void;
  close: () => void;
  add: (slug: string, plan: Plan, qty?: number) => void;
  setQty: (slug: string, plan: Plan, qty: number) => void;
};

const CartContext = createContext<CartState | null>(null);
const STORAGE_KEY = "ko-cart";

export function unitPrice(slug: string, plan: Plan) {
  const product = getProduct(slug);
  if (!product) return 0;
  // Subscription price is rounded to the nearest whole rupee (₹1,614, not ₹1,614.15).
  return plan === "subscription"
    ? Math.round((product.price * (1 - SUBSCRIPTION_DISCOUNT)) / 100) * 100
    : product.price;
}

// Client-side cart for now. Phase 2 moves it to the database + Stripe checkout.
export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from storage
      if (saved) setItems(JSON.parse(saved));
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {}
  }, [items, loaded]);

  const setQty = useCallback((slug: string, plan: Plan, qty: number) => {
    setItems((prev) =>
      qty <= 0
        ? prev.filter((i) => !(i.slug === slug && i.plan === plan))
        : prev.map((i) => (i.slug === slug && i.plan === plan ? { ...i, qty } : i)),
    );
  }, []);

  const add = useCallback((slug: string, plan: Plan, qty = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.slug === slug && i.plan === plan);
      if (existing) {
        return prev.map((i) => (i === existing ? { ...i, qty: i.qty + qty } : i));
      }
      return [...prev, { slug, plan, qty }];
    });
    setOpen(true);
  }, []);

  const value = useMemo<CartState>(
    () => ({
      items,
      count: items.reduce((n, i) => n + i.qty, 0),
      subtotal: items.reduce((sum, i) => sum + unitPrice(i.slug, i.plan) * i.qty, 0),
      isOpen,
      open: () => setOpen(true),
      close: () => setOpen(false),
      add,
      setQty,
    }),
    [items, isOpen, add, setQty],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
