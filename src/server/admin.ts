import "server-only";
import { and, asc, count, desc, eq, ilike, inArray, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { coupons, orderEvents, orderItems, orders, payments, products, subscriptions, user } from "@/db/schema";
import { ORDER_FILTERS, REVENUE_STATUSES, type OrderFilter } from "@/lib/orders";

// callers need to run requireAdmin() first

const revenue = inArray(orders.status, REVENUE_STATUSES);
const DAY = 86_400_000;

export async function getOverview() {
  const now = Date.now();
  const last30 = new Date(now - 30 * DAY);
  const prev30 = new Date(now - 60 * DAY);

  const window = (from: Date, to?: Date) =>
    db
      .select({ revenue: sql<number>`coalesce(sum(${orders.total}), 0)::int`, orders: count() })
      .from(orders)
      .where(and(revenue, sql`${orders.createdAt} >= ${from}`, to ? sql`${orders.createdAt} < ${to}` : undefined));

  const [[current], [previous], [toShip], [subs], monthly, recent, stock, mix] = await Promise.all([
    window(last30),
    window(prev30, last30),
    db.select({ n: count() }).from(orders).where(inArray(orders.status, ["paid", "packed"])),
    db.select({ n: count() }).from(subscriptions).where(eq(subscriptions.status, "active")),
    // last 7 months incl. this one, grouped in IST
    db.execute<{ month: string; revenue: number; orders: number }>(sql`
      with months as (
        select generate_series(
          date_trunc('month', (now() at time zone 'Asia/Kolkata')) - interval '6 months',
          date_trunc('month', (now() at time zone 'Asia/Kolkata')),
          interval '1 month') as m
      )
      select to_char(months.m, 'YYYY-MM') as month,
             coalesce(sum(o.total), 0)::int as revenue,
             count(o.id)::int as orders
      from months
      left join ${orders} o
        on date_trunc('month', o.created_at at time zone 'Asia/Kolkata') = months.m
       and o.status in ('paid', 'packed', 'shipped', 'delivered')
      group by months.m order by months.m`),
    db
      .select({
        id: orders.id,
        number: orders.number,
        status: orders.status,
        total: orders.total,
        createdAt: orders.createdAt,
        name: user.name,
      })
      .from(orders)
      .innerJoin(user, eq(user.id, orders.userId))
      .orderBy(desc(orders.createdAt))
      .limit(6),
    db.select().from(products).orderBy(asc(products.price)),
    db
      .select({ slug: orderItems.productSlug, units: sql<number>`sum(${orderItems.qty})::int` })
      .from(orderItems)
      .innerJoin(orders, eq(orders.id, orderItems.orderId))
      .where(and(revenue, sql`${orders.createdAt} >= ${last30}`))
      .groupBy(orderItems.productSlug),
  ]);

  return {
    current,
    previous,
    toShip: toShip.n,
    activeSubscriptions: subs.n,
    monthly: monthly.rows.map((r) => ({ month: r.month, revenue: Number(r.revenue), orders: Number(r.orders) })),
    recent,
    stock,
    unitsByProduct: Object.fromEntries(mix.map((m) => [m.slug, Number(m.units)])) as Record<string, number>,
  };
}

export const ORDERS_PER_PAGE = 20;

export async function listOrders({ filter, q, page }: { filter: OrderFilter; q: string; page: number }) {
  const statuses = ORDER_FILTERS[filter].statuses;
  const term = q.trim();
  const search = term
    ? or(ilike(orders.number, `%${term}%`), ilike(user.email, `%${term}%`), ilike(user.name, `%${term}%`))
    : undefined;
  const where = and(statuses ? inArray(orders.status, [...statuses]) : undefined, search);

  const [rows, [{ total }], counts] = await Promise.all([
    db
      .select({
        id: orders.id,
        number: orders.number,
        status: orders.status,
        paymentMethod: orders.paymentMethod,
        total: orders.total,
        createdAt: orders.createdAt,
        name: user.name,
        email: user.email,
        city: sql<string>`${orders.shippingAddress}->>'city'`,
        items: sql<number>`(select coalesce(sum(qty), 0)::int from ${orderItems} where ${orderItems.orderId} = ${orders.id})`,
      })
      .from(orders)
      .innerJoin(user, eq(user.id, orders.userId))
      .where(where)
      .orderBy(desc(orders.createdAt))
      .limit(ORDERS_PER_PAGE)
      .offset((page - 1) * ORDERS_PER_PAGE),
    db.select({ total: count() }).from(orders).innerJoin(user, eq(user.id, orders.userId)).where(where),
    db
      .select({ status: orders.status, n: count() })
      .from(orders)
      .innerJoin(user, eq(user.id, orders.userId))
      .where(search)
      .groupBy(orders.status),
  ]);

  const byStatus = Object.fromEntries(counts.map((c) => [c.status, c.n]));
  const filterCounts = Object.fromEntries(
    Object.entries(ORDER_FILTERS).map(([key, f]) => [
      key,
      f.statuses ? f.statuses.reduce((n, s) => n + (byStatus[s] ?? 0), 0) : counts.reduce((n, c) => n + c.n, 0),
    ]),
  ) as Record<OrderFilter, number>;

  return { rows, total, pages: Math.max(1, Math.ceil(total / ORDERS_PER_PAGE)), filterCounts };
}

export async function getOrder(id: string) {
  const order = await db.query.orders.findFirst({ where: eq(orders.id, id) });
  if (!order) return null;
  const [customer, items, events, paymentRows, [history]] = await Promise.all([
    db.query.user.findFirst({ where: eq(user.id, order.userId) }),
    db.select().from(orderItems).where(eq(orderItems.orderId, id)),
    db.select().from(orderEvents).where(eq(orderEvents.orderId, id)).orderBy(desc(orderEvents.createdAt)),
    db.select().from(payments).where(eq(payments.orderId, id)).orderBy(desc(payments.createdAt)),
    db
      .select({ n: count(), spent: sql<number>`coalesce(sum(${orders.total}) filter (where ${revenue}), 0)::int` })
      .from(orders)
      .where(eq(orders.userId, order.userId)),
  ]);
  return { order, customer, items, events, payments: paymentRows, history };
}

export async function listCustomers(q: string) {
  const term = q.trim();
  const where: SQL | undefined = and(
    eq(user.role, "customer"),
    term ? or(ilike(user.name, `%${term}%`), ilike(user.email, `%${term}%`)) : undefined,
  );
  return db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      isDemo: user.isDemo,
      createdAt: user.createdAt,
      orders: sql<number>`count(${orders.id})::int`,
      spent: sql<number>`coalesce(sum(${orders.total}) filter (where ${revenue}), 0)::int`,
      lastOrder: sql<Date | null>`max(${orders.createdAt})`,
      city: sql<string | null>`(array_agg(${orders.shippingAddress}->>'city' order by ${orders.createdAt} desc))[1]`,
      subscriptions: sql<number>`(select count(*)::int from ${subscriptions} s where s.user_id = ${user.id} and s.status = 'active')`,
    })
    .from(user)
    .leftJoin(orders, eq(orders.userId, user.id))
    .where(where)
    .groupBy(user.id)
    .orderBy(sql`max(${orders.createdAt}) desc nulls last`, desc(user.createdAt))
    .limit(100);
}

export async function listCoupons() {
  return db.select().from(coupons).orderBy(desc(coupons.active), asc(coupons.code));
}

export async function getProductsAdmin() {
  const since = new Date(Date.now() - 30 * DAY);
  const [rows, sold] = await Promise.all([
    db.select().from(products).orderBy(asc(products.price)),
    db
      .select({ slug: orderItems.productSlug, units: sql<number>`sum(${orderItems.qty})::int` })
      .from(orderItems)
      .innerJoin(orders, eq(orders.id, orderItems.orderId))
      .where(and(revenue, sql`${orders.createdAt} >= ${since}`))
      .groupBy(orderItems.productSlug),
  ]);
  const units = Object.fromEntries(sold.map((s) => [s.slug, Number(s.units)]));
  return rows.map((p) => ({ ...p, sold30: units[p.slug] ?? 0 }));
}
