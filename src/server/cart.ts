import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/db";
import { cartItems, carts } from "@/db/schema";
import { getSession } from "./session";

export const CART_COOKIE = "ko_cart";
export const MAX_QTY = 20;

export type CartLine = { slug: string; plan: "once" | "subscription"; qty: number };

// Logged in: the user's cart (and the guest cart from the cookie gets merged in).
// Guest: the cart from the ko_cart cookie. create: true makes one if needed.
export async function resolveCart({ create }: { create: boolean }) {
  const session = await getSession();
  const jar = await cookies();
  const guestToken = jar.get(CART_COOKIE)?.value;

  if (session) {
    const userId = session.user.id;
    let cart = await db.query.carts.findFirst({ where: eq(carts.userId, userId) });
    if (!cart && (create || guestToken)) {
      [cart] = await db.insert(carts).values({ userId }).onConflictDoNothing().returning();
      cart ??= await db.query.carts.findFirst({ where: eq(carts.userId, userId) });
    }
    if (cart && guestToken) {
      await mergeGuestCart(guestToken, cart.id);
      jar.delete(CART_COOKIE);
    }
    return cart ?? null;
  }

  if (guestToken) {
    const cart = await db.query.carts.findFirst({ where: eq(carts.guestToken, guestToken) });
    if (cart || !create) return cart ?? null;
  }
  if (!create) return null;

  const token = crypto.randomUUID();
  const [cart] = await db.insert(carts).values({ guestToken: token }).returning();
  jar.set(CART_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return cart;
}

async function mergeGuestCart(guestToken: string, userCartId: string) {
  await db.transaction(async (tx) => {
    const guest = await tx.query.carts.findFirst({
      where: eq(carts.guestToken, guestToken),
      with: { items: true },
    });
    if (!guest) return;
    for (const item of guest.items) {
      await tx
        .insert(cartItems)
        .values({ cartId: userCartId, productSlug: item.productSlug, plan: item.plan, qty: item.qty })
        .onConflictDoUpdate({
          target: [cartItems.cartId, cartItems.productSlug, cartItems.plan],
          set: { qty: sql`least(${cartItems.qty} + ${item.qty}, ${MAX_QTY})` },
        });
    }
    await tx.delete(carts).where(eq(carts.id, guest.id));
  });
}

export async function readLines(cartId: string): Promise<CartLine[]> {
  const rows = await db
    .select({ slug: cartItems.productSlug, plan: cartItems.plan, qty: cartItems.qty })
    .from(cartItems)
    .where(eq(cartItems.cartId, cartId))
    .orderBy(cartItems.createdAt);
  return rows;
}

export async function upsertLine(cartId: string, line: CartLine, mode: "add" | "set") {
  if (mode === "set" && line.qty <= 0) {
    await db
      .delete(cartItems)
      .where(and(eq(cartItems.cartId, cartId), eq(cartItems.productSlug, line.slug), eq(cartItems.plan, line.plan)));
    return;
  }
  const qty = Math.min(line.qty, MAX_QTY);
  await db
    .insert(cartItems)
    .values({ cartId, productSlug: line.slug, plan: line.plan, qty })
    .onConflictDoUpdate({
      target: [cartItems.cartId, cartItems.productSlug, cartItems.plan],
      set: { qty: mode === "add" ? sql`least(${cartItems.qty} + ${qty}, ${MAX_QTY})` : qty },
    });
}

// read only, so it's fine to call from server components
export async function readUserLines(userId: string): Promise<CartLine[]> {
  const cart = await db.query.carts.findFirst({ where: eq(carts.userId, userId), columns: { id: true } });
  return cart ? readLines(cart.id) : [];
}
