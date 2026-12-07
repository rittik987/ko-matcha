// Seeds catalogue, coupons and the shared demo admin. Safe to run repeatedly.
//   npm run db:seed
import { Pool } from "@neondatabase/serverless";
import { hashPassword } from "better-auth/crypto";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-serverless";
import * as schema from "../src/db/schema.ts";

const { products, coupons, user, account } = schema;

const pool = new Pool({ connectionString: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL });
const db = drizzle({ client: pool, schema });

async function seedProducts() {
  const rows = [
    { slug: "ceremonial", name: "KŌ Ceremonial", price: 189900, stock: 120 },
    { slug: "reserve", name: "KŌ Reserve", price: 349900, stock: 40 },
  ];
  for (const row of rows) {
    await db
      .insert(products)
      .values(row)
      .onConflictDoUpdate({ target: products.slug, set: { name: row.name, price: row.price, stock: row.stock, active: true } });
  }
  console.log(`✓ products: ${rows.map((r) => r.slug).join(", ")}`);
}

async function seedCoupons() {
  const rows = [
    { code: "WELCOME10", type: "percent" as const, value: 10, minSubtotal: 0 },
    { code: "RITUAL200", type: "flat" as const, value: 20000, minSubtotal: 249900 },
  ];
  for (const row of rows) {
    await db.insert(coupons).values(row).onConflictDoUpdate({ target: coupons.code, set: { ...row, active: true } });
  }
  console.log(`✓ coupons: ${rows.map((r) => r.code).join(", ")}`);
}

async function seedAdmin() {
  const email = process.env.DEMO_ADMIN_EMAIL;
  const password = process.env.DEMO_ADMIN_PASSWORD;
  if (!email || !password) throw new Error("DEMO_ADMIN_EMAIL / DEMO_ADMIN_PASSWORD missing in .env.local");

  const existing = await db.query.user.findFirst({ where: eq(user.email, email) });
  const userId = existing?.id ?? crypto.randomUUID();
  const hash = await hashPassword(password);

  await db.transaction(async (tx) => {
    if (!existing) {
      await tx.insert(user).values({ id: userId, name: "Demo Admin", email, emailVerified: true, role: "admin" });
    } else {
      await tx.update(user).set({ role: "admin" }).where(eq(user.id, userId));
    }
    // Credential account holds the password hash (Better Auth's "credential" provider).
    await tx.delete(account).where(eq(account.userId, userId));
    await tx.insert(account).values({
      id: crypto.randomUUID(),
      accountId: userId,
      providerId: "credential",
      userId,
      password: hash,
    });
  });
  console.log(`✓ demo admin: ${email}`);
}

await seedProducts();
await seedCoupons();
await seedAdmin();
await pool.end();
