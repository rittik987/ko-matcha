"use server";

import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { products } from "@/db/schema";
import { MAX_QTY, readLines, resolveCart, upsertLine, type CartLine } from "./cart";

const lineSchema = z.object({
  slug: z.string().min(1).max(64),
  plan: z.enum(["once", "subscription"]),
  qty: z.number().int().min(0).max(MAX_QTY),
});

export async function getCart(): Promise<CartLine[]> {
  const cart = await resolveCart({ create: false });
  return cart ? readLines(cart.id) : [];
}

async function assertSellable(slug: string) {
  const product = await db.query.products.findFirst({
    where: and(eq(products.slug, slug), eq(products.active, true)),
  });
  if (!product) throw new Error("This product is not available.");
  if (product.stock <= 0) throw new Error("This product is sold out.");
}

export async function addToCart(input: CartLine): Promise<CartLine[]> {
  const line = lineSchema.parse(input);
  if (line.qty === 0) return getCart();
  await assertSellable(line.slug);
  const cart = (await resolveCart({ create: true }))!;
  await upsertLine(cart.id, line, "add");
  return readLines(cart.id);
}

export async function setCartQty(input: CartLine): Promise<CartLine[]> {
  const line = lineSchema.parse(input);
  const cart = await resolveCart({ create: false });
  if (!cart) return [];
  await upsertLine(cart.id, line, "set");
  return readLines(cart.id);
}
