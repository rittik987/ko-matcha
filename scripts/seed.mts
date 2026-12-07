// Products, coupons, the demo admin and ~6 months of fake orders so the dashboard
// isn't empty. Safe to re-run: npm run db:seed
import { Pool } from "@neondatabase/serverless";
import { hashPassword } from "better-auth/crypto";
import { eq, inArray, like, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-serverless";
import * as schema from "../src/db/schema.ts";

const { products, coupons, user, account, orders, orderItems, orderEvents, payments, subscriptions } = schema;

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

// seeded random so every reset looks the same
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20260607);
const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)];
const between = (a: number, b: number) => a + rand() * (b - a);
const weighted = <T extends string>(table: [T, number][]): T => {
  let r = rand() * table.reduce((s, [, w]) => s + w, 0);
  for (const [v, w] of table) if ((r -= w) <= 0) return v;
  return table[0][0];
};
function poisson(lambda: number) {
  let k = 0;
  for (let p = Math.exp(-lambda), s = p, u = rand(); u > s; k++) s += p *= lambda / (k + 1);
  return k;
}

const SEED_DOMAIN = "customers.ko-matcha.example";
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

const FIRST = ["Aarav", "Ananya", "Vihaan", "Diya", "Arjun", "Ishita", "Kabir", "Meera", "Rohan", "Saanvi", "Aditya", "Kavya", "Nikhil", "Riya", "Siddharth", "Tara", "Dev", "Nisha", "Varun", "Pooja", "Kunal", "Aisha", "Rahul", "Sneha", "Farhan", "Lakshmi", "Harsh", "Zara", "Pranav", "Neha"];
const LAST = ["Sharma", "Iyer", "Reddy", "Nair", "Mehta", "Banerjee", "Kapoor", "Menon", "Gupta", "Rao", "Singh", "Das", "Joshi", "Pillai", "Khan", "Chatterjee", "Desai", "Bose", "Verma", "Kulkarni"];
const CITIES = [
  { city: "Mumbai", state: "Maharashtra", pincode: "400050" },
  { city: "Bengaluru", state: "Karnataka", pincode: "560038" },
  { city: "New Delhi", state: "Delhi", pincode: "110016" },
  { city: "Hyderabad", state: "Telangana", pincode: "500033" },
  { city: "Chennai", state: "Tamil Nadu", pincode: "600018" },
  { city: "Pune", state: "Maharashtra", pincode: "411001" },
  { city: "Kolkata", state: "West Bengal", pincode: "700019" },
  { city: "Gurugram", state: "Haryana", pincode: "122002" },
  { city: "Kochi", state: "Kerala", pincode: "682020" },
  { city: "Ahmedabad", state: "Gujarat", pincode: "380015" },
  { city: "Jaipur", state: "Rajasthan", pincode: "302001" },
  { city: "Goa", state: "Goa", pincode: "403001" },
];
const STREETS = ["Linking Road", "Indiranagar 100 Ft Rd", "Hauz Khas Village", "Jubilee Hills Rd 36", "Besant Nagar 2nd Ave", "Koregaon Park Ln 5", "Park Street", "Golf Course Rd", "Panampilly Nagar", "CG Road", "C-Scheme", "Campal"];
const COURIERS = ["Delhivery", "Blue Dart", "Shiprocket · Xpressbees", "DTDC"];
const CATALOG = {
  ceremonial: { name: "KŌ Ceremonial", price: 189900 },
  reserve: { name: "KŌ Reserve", price: 349900 },
} as const;
type Slug = keyof typeof CATALOG;
type Status = (typeof schema.orderStatusEnum.enumValues)[number];

const inr = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
const rid = (prefix: string) => prefix + Array.from({ length: 14 }, () => pick([..."ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz0123456789"])).join("");

function statusFor(ageDays: number): Status {
  if (ageDays >= 9)
    return weighted<Status>([["delivered", 88], ["refunded", 4], ["cancelled", 5], ["payment_failed", 3]]);
  if (ageDays >= 4) return weighted<Status>([["shipped", 50], ["delivered", 40], ["cancelled", 5], ["payment_failed", 5]]);
  if (ageDays >= 1) return weighted<Status>([["paid", 45], ["packed", 35], ["shipped", 20]]);
  return weighted<Status>([["paid", 75], ["pending_payment", 10], ["packed", 15]]);
}

async function seedHistory() {
  // clear old generated data (cascades)
  await db.delete(user).where(like(user.email, `%@${SEED_DOMAIN}`));
  await db.delete(orders).where(eq(orders.isSeed, true));

  const now = Date.now();
  const start = now - 182 * DAY;

  const customers = Array.from({ length: 64 }, (_, i) => {
    const first = FIRST[i % FIRST.length];
    const last = pick(LAST);
    const place = pick(CITIES);
    return {
      id: crypto.randomUUID(),
      name: `${first} ${last}`,
      email: `${first}.${last}${i}@${SEED_DOMAIN}`.toLowerCase(),
      phone: `9${Math.floor(between(100000000, 999999999))}`,
      place,
      street: `${Math.floor(between(2, 240))}, ${STREETS[CITIES.indexOf(place)]}`,
      createdAt: new Date(start + between(-30, 170) * DAY),
      orders: 0,
    };
  });

  // orders grow over time, plus a bump around Diwali
  const diwali = new Date("2026-11-08T00:00:00+05:30").getTime();
  type Draft = { createdAt: Date; customer: (typeof customers)[number] };
  const drafts: Draft[] = [];
  for (let t = start; t < now; t += DAY) {
    const progress = (t - start) / (now - start);
    const festive = (t > diwali - 14 * DAY && t < diwali + 2 * DAY ? 1.4 : 0) + (now - t < 5 * DAY ? 0.9 : 0);
    const n = poisson(0.45 + 0.85 * progress + festive);
    for (let k = 0; k < n; k++) {
      const createdAt = new Date(Math.min(now - 20 * 60_000, t + between(8, 23.5) * HOUR - 5.5 * HOUR));
      const pool = customers.filter((c) => c.createdAt.getTime() < createdAt.getTime());
      if (!pool.length) continue;
      // repeat customers order more
      const customer = rand() < 0.45 ? pick(pool.filter((c) => c.orders > 0).concat(pool)) : pick(pool);
      customer.orders++;
      drafts.push({ createdAt, customer });
    }
  }
  drafts.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

  const numbers = await db.execute<{ n: number }>(
    sql`select nextval('order_number_seq')::int as n from generate_series(1, ${drafts.length})`,
  );
  const nums = numbers.rows.map((r) => Number(r.n)).sort((a, b) => a - b);

  const orderRows: (typeof orders.$inferInsert)[] = [];
  const itemRows: (typeof orderItems.$inferInsert)[] = [];
  const eventRows: (typeof orderEvents.$inferInsert)[] = [];
  const paymentRows: (typeof payments.$inferInsert)[] = [];
  const subs = new Map<string, typeof subscriptions.$inferInsert>();
  const redemptions: Record<string, number> = {};
  const seenCustomer = new Set<string>();

  drafts.forEach(({ createdAt, customer }, i) => {
    const id = crypto.randomUUID();
    const t0 = createdAt.getTime();
    const ageDays = (now - t0) / DAY;
    const status = statusFor(ageDays);
    const method = weighted([["upi", 62], ["card", 25], ["netbanking", 13], ["cod", 16]]);
    const isCod = method === "cod";

    const lines: { slug: Slug; plan: "once" | "subscription"; qty: number }[] = [];
    const first: Slug = rand() < 0.72 ? "ceremonial" : "reserve";
    lines.push({ slug: first, plan: rand() < 0.38 ? "subscription" : "once", qty: rand() < 0.78 ? 1 : rand() < 0.8 ? 2 : 3 });
    if (rand() < 0.16) lines.push({ slug: first === "ceremonial" ? "reserve" : "ceremonial", plan: "once", qty: 1 });

    let subtotal = 0;
    for (const l of lines) {
      const base = CATALOG[l.slug].price;
      const unit = l.plan === "subscription" ? Math.round((base * 0.85) / 100) * 100 : base;
      subtotal += unit * l.qty;
      itemRows.push({ orderId: id, productSlug: l.slug, name: CATALOG[l.slug].name, plan: l.plan, unitPrice: unit, qty: l.qty, lineTotal: unit * l.qty });
    }

    let couponCode: string | null = null;
    let discount = 0;
    if (!seenCustomer.has(customer.id) && rand() < 0.3) {
      couponCode = "WELCOME10";
      discount = Math.round((subtotal * 0.1) / 100) * 100;
    } else if (subtotal >= 249900 && rand() < 0.25) {
      couponCode = "RITUAL200";
      discount = 20000;
    }
    seenCustomer.add(customer.id);
    const afterDiscount = subtotal - discount;
    const shipping = afterDiscount >= 149900 ? 0 : 9900;
    const codFee = isCod ? 4900 : 0;
    const total = afterDiscount + shipping + codFee;
    const gst = Math.round((total * 5) / 105);
    if (couponCode && status !== "payment_failed" && status !== "pending_payment")
      redemptions[couponCode] = (redemptions[couponCode] ?? 0) + 1;

    const events: { type: string; message: string; at: number; meta?: Record<string, unknown> }[] = [];
    const items = lines.reduce((n, l) => n + l.qty, 0);
    events.push({ type: "placed", message: `Order placed · ${items} item${items > 1 ? "s" : ""} · ${inr(total)}`, at: t0 });
    const paymentId = isCod ? null : rid("pay_");
    let t = t0 + between(0.5, 3) * 60_000;
    if (status === "pending_payment") {
      events.push({ type: "payment.pending", message: "Waiting for payment · stock reserved for 15 minutes", at: t });
    } else if (status === "payment_failed") {
      events.push({ type: "payment.failed", message: `Payment failed · ${pick(["Declined by issuing bank", "UPI request expired", "Authentication failed"])}`, at: t, meta: { paymentId } });
    } else if (isCod) {
      events.push({ type: "cod.confirmed", message: "Cash on delivery confirmed by phone OTP", at: t });
    } else {
      events.push({ type: "payment.captured", message: `Webhook payment.captured · ${method.toUpperCase()} · signature verified`, at: t, meta: { paymentId } });
    }
    const reached = (s: Status) => {
      const order: Status[] = ["paid", "packed", "shipped", "delivered"];
      return order.indexOf(status === "refunded" ? "delivered" : status) >= order.indexOf(s);
    };
    if (reached("packed")) events.push({ type: "packed", message: "Packed at Bengaluru warehouse", at: (t += between(5, 20) * HOUR) });
    const courier = pick(COURIERS);
    const awb = String(Math.floor(between(1e11, 9e11)));
    if (reached("shipped"))
      events.push({ type: "shipped", message: `Shipped with ${courier} · AWB ${awb}`, at: (t += between(10, 30) * HOUR), meta: { courier, awb } });
    if (reached("delivered"))
      events.push({ type: "delivered", message: `Delivered to ${customer.place.city} ${customer.place.pincode}`, at: (t += between(1.5, 4) * DAY) });
    if (status === "refunded")
      events.push({ type: "refunded", message: `Refund of ${inr(total)} issued · ${rid("rfnd_")}`, at: (t += between(1, 5) * DAY) });
    if (status === "cancelled")
      events.push({ type: "cancelled", message: "Cancelled at customer's request · stock restored", at: (t += between(1, 8) * HOUR) });
    for (const e of events) {
      e.at = Math.min(e.at, now - 60_000);
      eventRows.push({ orderId: id, type: e.type, message: e.message, meta: e.meta ?? null, createdAt: new Date(e.at) });
    }
    const updatedAt = new Date(events.at(-1)!.at);

    if (!isCod) {
      paymentRows.push({
        orderId: id,
        provider: "razorpay",
        providerPaymentId: paymentId,
        method,
        amount: total,
        status: status === "payment_failed" ? "failed" : status === "pending_payment" ? "created" : status === "refunded" || status === "cancelled" ? "refunded" : "captured",
        createdAt,
        updatedAt,
      });
    } else if (status !== "payment_failed") {
      paymentRows.push({ orderId: id, provider: "cod", method: "cod", amount: total, status: status === "delivered" ? "captured" : status === "refunded" ? "refunded" : "created", createdAt, updatedAt });
    }

    orderRows.push({
      id,
      number: `KO-${nums[i]}`,
      userId: customer.id,
      status,
      paymentMethod: isCod ? "cod" : "razorpay",
      subtotal,
      discount,
      shipping,
      codFee,
      total,
      gst,
      couponCode,
      shippingAddress: { fullName: customer.name, phone: customer.phone, line1: customer.street, city: customer.place.city, state: customer.place.state, pincode: customer.place.pincode },
      razorpayOrderId: isCod ? null : rid("order_"),
      isSeed: true,
      createdAt,
      updatedAt,
    });

    for (const l of lines) {
      if (l.plan !== "subscription" || ["payment_failed", "pending_payment", "cancelled"].includes(status)) continue;
      let next = t0 + 28 * DAY;
      while (next < now) next += 28 * DAY;
      subs.set(`${customer.id}:${l.slug}`, {
        userId: customer.id,
        productSlug: l.slug,
        qty: l.qty,
        status: status === "refunded" ? "cancelled" : weighted<"active" | "paused" | "cancelled">([["active", 84], ["paused", 10], ["cancelled", 6]]),
        nextChargeAt: new Date(next),
        sourceOrderId: id,
        createdAt,
        updatedAt: createdAt,
      });
    }
  });

  const active = customers.filter((c) => c.orders > 0 || rand() < 0.3);
  const chunk = async <T,>(rows: T[], insert: (part: T[]) => Promise<unknown>) => {
    for (let i = 0; i < rows.length; i += 250) await insert(rows.slice(i, i + 250));
  };
  await chunk(
    active.map((c) => ({ id: c.id, name: c.name, email: c.email, emailVerified: true, createdAt: c.createdAt, updatedAt: c.createdAt })),
    (part) => db.insert(user).values(part),
  );
  await chunk(orderRows, (part) => db.insert(orders).values(part));
  await chunk(itemRows, (part) => db.insert(orderItems).values(part));
  await chunk(eventRows, (part) => db.insert(orderEvents).values(part));
  await chunk(paymentRows, (part) => db.insert(payments).values(part));
  await chunk([...subs.values()], (part) => db.insert(subscriptions).values(part));
  for (const code of ["WELCOME10", "RITUAL200"]) {
    await db.update(coupons).set({ redemptions: redemptions[code] ?? 0 }).where(inArray(coupons.code, [code]));
  }
  console.log(`✓ history: ${active.length} customers, ${orderRows.length} orders, ${subs.size} subscriptions`);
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
    // better auth keeps the password hash on a "credential" account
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
await seedHistory();
await pool.end();
