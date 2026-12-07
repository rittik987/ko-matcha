"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useSession } from "@/lib/auth-client";
import { usePricing } from "@/components/CatalogProvider";
import { addToCart, getCart, setCartQty } from "@/server/cart-actions";

export type Plan = "once" | "subscription";
export type CartItem = { slug: string; plan: Plan; qty: number };

type CartState = {
  items: CartItem[];
  count: number;
  subtotal: number; // paise
  isOpen: boolean;
  isSyncing: boolean;
  error: string | null;
  open: () => void;
  close: () => void;
  add: (slug: string, plan: Plan, qty?: number) => void;
  setQty: (slug: string, plan: Plan, qty: number) => void;
  reload: () => void;
};

const CartContext = createContext<CartState | null>(null);


const same = (a: CartItem, slug: string, plan: Plan) => a.slug === slug && a.plan === plan;

// Cart lives in postgres (guest cookie or user). UI updates straight away,
// then gets replaced with whatever the server returns.
export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSyncing, startSync] = useTransition();
  const { data: session, isPending } = useSession();
  const userId = session?.user.id ?? null;
  const version = useRef(0);
  const priceOf = usePricing();

  // reload when the user changes (login also merges the guest cart)
  useEffect(() => {
    if (isPending) return;
    const v = ++version.current;
    getCart()
      .then((lines) => v === version.current && setItems(lines))
      .catch(() => {});
  }, [userId, isPending]);

  const sync = useCallback((run: () => Promise<CartItem[]>, optimistic: (prev: CartItem[]) => CartItem[]) => {
    setError(null);
    setItems(optimistic);
    const v = ++version.current;
    startSync(async () => {
      try {
        const fresh = await run();
        if (v === version.current) setItems(fresh);
      } catch {
        setError("Couldn't update your bag. Please try again.");
        const fresh = await getCart().catch(() => null);
        if (fresh && v === version.current) setItems(fresh);
      }
    });
  }, []);

  const add = useCallback(
    (slug: string, plan: Plan, qty = 1) => {
      sync(
        () => addToCart({ slug, plan, qty }),
        (prev) =>
          prev.some((i) => same(i, slug, plan))
            ? prev.map((i) => (same(i, slug, plan) ? { ...i, qty: Math.min(i.qty + qty, 20) } : i))
            : [...prev, { slug, plan, qty }],
      );
      setOpen(true);
    },
    [sync],
  );

  const setQty = useCallback(
    (slug: string, plan: Plan, qty: number) => {
      const next = Math.max(0, Math.min(qty, 20));
      sync(
        () => setCartQty({ slug, plan, qty: next }),
        (prev) =>
          next === 0 ? prev.filter((i) => !same(i, slug, plan)) : prev.map((i) => (same(i, slug, plan) ? { ...i, qty: next } : i)),
      );
    },
    [sync],
  );

  const reload = useCallback(() => {
    const v = ++version.current;
    getCart()
      .then((lines) => v === version.current && setItems(lines))
      .catch(() => {});
  }, []);

  const value = useMemo<CartState>(
    () => ({
      items,
      count: items.reduce((n, i) => n + i.qty, 0),
      subtotal: items.reduce((sum, i) => sum + priceOf(i.slug, i.plan) * i.qty, 0),
      isOpen,
      isSyncing,
      error,
      open: () => setOpen(true),
      close: () => setOpen(false),
      add,
      setQty,
      reload,
    }),
    [items, isOpen, isSyncing, error, add, setQty, reload, priceOf],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
