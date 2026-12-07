import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

// All money columns are integers in paise (₹1 = 100 paise). Never floats.

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

/* ───────────────────────── Auth (Better Auth core tables) ───────────────────────── */

export const roleEnum = pgEnum("role", ["customer", "admin"]);

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  role: roleEnum("role").notNull().default("customer"),
  /** Throwaway account created by "Login as demo customer"; removed by the nightly reset. */
  isDemo: boolean("is_demo").notNull().default(false),
  ...timestamps,
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    ...timestamps,
  },
  (t) => [index("session_user_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    ...timestamps,
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ...timestamps,
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
);

/* ───────────────────────── Catalogue ───────────────────────── */

/** Commerce data only. Copy and images live in src/lib/products.ts, keyed by slug. */
export const products = pgTable(
  "products",
  {
    slug: text("slug").primaryKey(),
    name: text("name").notNull(),
    price: integer("price").notNull(), // paise, GST-inclusive
    stock: integer("stock").notNull().default(0),
    active: boolean("active").notNull().default(true),
    ...timestamps,
  },
  (t) => [check("price_positive", sql`${t.price} > 0`), check("stock_non_negative", sql`${t.stock} >= 0`)],
);

export const planEnum = pgEnum("plan", ["once", "subscription"]);

/* ───────────────────────── Cart ───────────────────────── */

/** A cart belongs to a signed-in user OR to an anonymous guest cookie. */
export const carts = pgTable("carts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  guestToken: text("guest_token").unique(),
  ...timestamps,
});

export const cartItems = pgTable(
  "cart_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    cartId: uuid("cart_id")
      .notNull()
      .references(() => carts.id, { onDelete: "cascade" }),
    productSlug: text("product_slug")
      .notNull()
      .references(() => products.slug),
    plan: planEnum("plan").notNull(),
    qty: integer("qty").notNull(),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("cart_item_unique").on(t.cartId, t.productSlug, t.plan),
    check("qty_range", sql`${t.qty} between 1 and 20`),
  ],
);

/* ───────────────────────── Customers ───────────────────────── */

export const addresses = pgTable(
  "addresses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    fullName: text("full_name").notNull(),
    phone: text("phone").notNull(),
    line1: text("line1").notNull(),
    line2: text("line2"),
    city: text("city").notNull(),
    state: text("state").notNull(),
    pincode: text("pincode").notNull(),
    isDefault: boolean("is_default").notNull().default(false),
    ...timestamps,
  },
  (t) => [index("address_user_idx").on(t.userId)],
);

/* ───────────────────────── Orders & payments ───────────────────────── */

export const orderStatusEnum = pgEnum("order_status", [
  "pending_payment",
  "payment_failed",
  "paid",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
]);

export const paymentMethodEnum = pgEnum("payment_method", ["razorpay", "cod"]);

export type ShippingAddress = {
  fullName: string;
  phone: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  pincode: string;
};

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    number: text("number").notNull().unique(), // human-friendly, e.g. KO-10042
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    status: orderStatusEnum("status").notNull().default("pending_payment"),
    paymentMethod: paymentMethodEnum("payment_method").notNull(),
    subtotal: integer("subtotal").notNull(),
    discount: integer("discount").notNull().default(0),
    shipping: integer("shipping").notNull().default(0),
    codFee: integer("cod_fee").notNull().default(0),
    total: integer("total").notNull(),
    gst: integer("gst").notNull(), // GST contained in total
    couponCode: text("coupon_code"),
    shippingAddress: jsonb("shipping_address").$type<ShippingAddress>().notNull(),
    razorpayOrderId: text("razorpay_order_id").unique(),
    /** Stock is held until this time while the customer pays. */
    reservedUntil: timestamp("reserved_until", { withTimezone: true }),
    /** Generated history for the admin dashboard (not placed by a visitor). */
    isSeed: boolean("is_seed").notNull().default(false),
    ...timestamps,
  },
  (t) => [index("order_user_idx").on(t.userId), index("order_status_idx").on(t.status), index("order_created_idx").on(t.createdAt)],
);

export const orderItems = pgTable("order_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  productSlug: text("product_slug")
    .notNull()
    .references(() => products.slug),
  name: text("name").notNull(), // snapshot at purchase time
  plan: planEnum("plan").notNull(),
  unitPrice: integer("unit_price").notNull(),
  qty: integer("qty").notNull(),
  lineTotal: integer("line_total").notNull(),
});

/** Append-only timeline shown on the order page ("webhook received → signature verified ✓ → paid"). */
export const orderEvents = pgTable(
  "order_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    message: text("message").notNull(),
    meta: jsonb("meta").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("order_event_order_idx").on(t.orderId, t.createdAt)],
);

export const paymentStatusEnum = pgEnum("payment_status", ["created", "captured", "failed", "refunded"]);

export const payments = pgTable("payments", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  provider: text("provider").notNull(), // "razorpay" | "cod"
  providerPaymentId: text("provider_payment_id").unique(),
  method: text("method"), // upi, card, netbanking…
  amount: integer("amount").notNull(),
  status: paymentStatusEnum("status").notNull(),
  ...timestamps,
});

/** Every processed webhook, keyed by the provider's event id — makes webhook handling idempotent. */
export const webhookEvents = pgTable("webhook_events", {
  id: text("id").primaryKey(),
  provider: text("provider").notNull(),
  type: text("type").notNull(),
  payload: jsonb("payload").notNull(),
  processedAt: timestamp("processed_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ───────────────────────── Promotions & subscriptions ───────────────────────── */

export const couponTypeEnum = pgEnum("coupon_type", ["percent", "flat"]);

export const coupons = pgTable("coupons", {
  code: text("code").primaryKey(),
  type: couponTypeEnum("type").notNull(),
  value: integer("value").notNull(), // percent (e.g. 10) or paise
  minSubtotal: integer("min_subtotal").notNull().default(0),
  maxRedemptions: integer("max_redemptions"),
  redemptions: integer("redemptions").notNull().default(0),
  active: boolean("active").notNull().default(true),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  ...timestamps,
});

export const subscriptionStatusEnum = pgEnum("subscription_status", ["active", "paused", "cancelled"]);

export const subscriptions = pgTable("subscriptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  productSlug: text("product_slug")
    .notNull()
    .references(() => products.slug),
  qty: integer("qty").notNull().default(1),
  status: subscriptionStatusEnum("status").notNull().default("active"),
  intervalWeeks: integer("interval_weeks").notNull().default(4),
  nextChargeAt: timestamp("next_charge_at", { withTimezone: true }).notNull(),
  sourceOrderId: uuid("source_order_id").references(() => orders.id, { onDelete: "set null" }),
  ...timestamps,
});

export const reviews = pgTable(
  "reviews",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    productSlug: text("product_slug")
      .notNull()
      .references(() => products.slug),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    rating: integer("rating").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    ...timestamps,
  },
  (t) => [uniqueIndex("review_once_per_order").on(t.orderId, t.productSlug), check("rating_range", sql`${t.rating} between 1 and 5`)],
);

/* ───────────────────────── Demo inbox ───────────────────────── */

/**
 * Every email the store "sends" is stored here and shown at /demo/inbox instead of being delivered.
 * `inboxId` is an anonymous per-browser cookie, so visitors only see their own mail.
 */
export const emails = pgTable(
  "emails",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    inboxId: text("inbox_id"),
    userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
    to: text("to").notNull(),
    subject: text("subject").notNull(),
    kind: text("kind").notNull(), // otp, order-confirmation, shipped…
    html: text("html").notNull(),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("email_inbox_idx").on(t.inboxId, t.createdAt), index("email_user_idx").on(t.userId, t.createdAt)],
);

/* ───────────────────────── Relations (for db.query) ───────────────────────── */

export const userRelations = relations(user, ({ many }) => ({
  orders: many(orders),
  addresses: many(addresses),
  subscriptions: many(subscriptions),
}));

export const cartRelations = relations(carts, ({ many }) => ({ items: many(cartItems) }));
export const cartItemRelations = relations(cartItems, ({ one }) => ({
  cart: one(carts, { fields: [cartItems.cartId], references: [carts.id] }),
  product: one(products, { fields: [cartItems.productSlug], references: [products.slug] }),
}));

export const orderRelations = relations(orders, ({ one, many }) => ({
  user: one(user, { fields: [orders.userId], references: [user.id] }),
  items: many(orderItems),
  events: many(orderEvents),
  payments: many(payments),
}));
export const orderItemRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
}));
export const orderEventRelations = relations(orderEvents, ({ one }) => ({
  order: one(orders, { fields: [orderEvents.orderId], references: [orders.id] }),
}));
export const paymentRelations = relations(payments, ({ one }) => ({
  order: one(orders, { fields: [payments.orderId], references: [orders.id] }),
}));
