# KŌ Matcha

A full-stack e-commerce store for a matcha brand that doesn't exist.

I wanted a portfolio project that goes past "product grid + cart in localStorage", so I built a real one-product store the way an Indian D2C brand would actually run it: prices in rupees with GST included, Razorpay payments, cash on delivery, an order pipeline, emails and an admin panel to run the whole thing.

**It's a demo.** The brand is made up, payments run in Razorpay test mode and nothing ever gets shipped. Feel free to click everything.

**Live:** https://ko-matcha.vercel.app · **Code:** https://github.com/rittik987/ko-matcha

Built by Rittik Hossen.

## Try it

You don't need to sign up. On the login page there are two buttons:

- **Continue as demo customer** creates a fresh throwaway account just for you, so you won't see anyone else's orders.
- **Continue as demo admin** signs you into the shared admin account.

Some things worth trying:

1. Add a tin to the bag, go to checkout and type a PIN code like `560038`. The city and state fill in from India Post.
2. Use coupon `WELCOME10`. There's also `RITUAL200` for orders above ₹2,499.
3. Pay with Razorpay's test card `4100 2800 0000 1007`, any future expiry, any CVV, and any 4-digit OTP on the mock bank page. Or pick cash on delivery.
4. Open the order page and watch the timeline. The confirmation email shows up in the **Inbox** link at the top. No real emails are sent, they're stored and shown there.
5. Sign in as admin and move an order through packed, shipped and delivered. Each step adds to the timeline and emails the customer.
6. In the admin, change a price or set stock to 0, then open the product page. It updates straight away and shows "Sold out".

## What's in it

**Storefront**
- Home page, two product pages, about, FAQ and policy pages
- Bag stored in Postgres. It works as a guest and merges into your account when you sign in.
- Subscribe & save (15% off, every 4 weeks)
- Prices are GST-inclusive with Indian number formatting (₹1,23,456). Free shipping over ₹1,499.

**Checkout and payments**
- Address form with Indian states and PIN code lookup
- Coupons validated on the server (expiry, minimum order, usage limits)
- Razorpay Standard Checkout in test mode, plus cash on delivery with a ₹49 fee
- Stock is held for 15 minutes while you pay, so two people can't buy the last tin. If you don't pay, it goes back.
- Payment is confirmed two ways: the checkout handler verifies the signature and then fetches the payment from Razorpay, and a webhook does the same in case you close the tab. Both go through the same function, so whichever lands second does nothing.
- Failed payments can be retried from the order page until the hold runs out

**Admin** (`/admin`)
- Overview: 30-day revenue, orders and average order value vs the previous 30 days, a monthly revenue chart, recent orders and stock levels
- Orders: filters, search, pagination and a detail page with the full timeline. Status changes are locked in a transaction, and refunds on real test orders go through Razorpay's refund API.
- Products: edit price, stock and visibility. The storefront updates immediately.
- Coupons: create, switch on/off, delete
- Customers: search, order count, lifetime spend, subscriptions

**Accounts**
- Better Auth with email one-time codes (and optional Google). Password sign-up is off. Only the demo accounts have passwords.
- A real 403 page for customers who try to open `/admin`

## Stack

- **Next.js 16** (App Router, Server Actions, Cache Components, Turbopack) and **React 19**
- **TypeScript**, **Tailwind CSS 4**
- **Postgres on Neon** with **Drizzle ORM** and migrations
- **Better Auth** for sessions and email OTP
- **Razorpay** (REST API + checkout.js, test mode)
- **Zod** for validating everything that comes from the client
- **Motion** and **Lenis** for the animations and smooth scrolling
- **sharp** for preparing the product images

## Some decisions

- **Money is integer paise everywhere.** No floats. ₹1,899 is stored as `189900`.
- **Prices never come from the browser.** Checkout re-prices the bag from the database inside the same transaction that reserves the stock.
- **Product copy lives in code, price and stock live in the database.** The words and images rarely change, but price and stock need to be editable from the admin. The storefront reads them through a cached function, and admin edits expire that cache with `updateTag`, so pages stay static and still update instantly.
- **No Razorpay SDK.** I only needed three endpoints, so it's a small `fetch` wrapper plus HMAC checks with `node:crypto` and a timing-safe compare.
- **The webhook is idempotent.** Razorpay can send the same event more than once, so processed event IDs are stored and skipped.
- **Seeded history.** An admin dashboard with zero orders isn't much to look at, so the seed script makes about 6 months of fake orders, customers and subscriptions, including a Diwali bump. They're flagged `is_seed` and the admin labels them.

## Running it locally

You'll need Node 22.18 or newer (the seed script is TypeScript run directly by Node) and a Postgres database (I used a free [Neon](https://neon.tech) project).

```bash
git clone https://github.com/rittik987/ko-matcha.git
cd ko-matcha
npm install
cp .env.example .env.local
```

Fill in `.env.local`:

| Variable | What it is |
| --- | --- |
| `DATABASE_URL` / `DATABASE_URL_UNPOOLED` | Neon pooled and direct connection strings |
| `BETTER_AUTH_SECRET` | any random string, e.g. `openssl rand -base64 32` |
| `DEMO_ADMIN_PASSWORD` | password for the seeded admin (only used by the demo button) |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | **test mode** keys from the Razorpay dashboard (`rzp_test_...`) |
| `RAZORPAY_WEBHOOK_SECRET` | any random string. Use the same one when you add the webhook in Razorpay. |
| `CRON_SECRET` | random string that protects `/api/cron/release-holds` |

Then:

```bash
npm run db:migrate   # create the tables
npm run db:seed      # products, coupons, demo admin and the fake order history
npm run dev
```

Without Razorpay keys the store still works, you just get cash on delivery only.

Running `npm run db:seed` again resets products, coupons and the generated orders, which is handy after people have played with the admin.

### Webhooks

Razorpay can't reach localhost, so set this up after deploying. In the Razorpay dashboard (test mode), add a webhook pointing at `https://<your-domain>/api/webhooks/razorpay` with `payment.captured`, `payment.failed` and `order.paid` enabled, and use your `RAZORPAY_WEBHOOK_SECRET`.

Locally the checkout handler confirms payments on its own, so you don't need the webhook to test.

## Project layout

```
src/
  app/               routes (storefront, checkout, account, admin, api)
  components/        UI, cart, admin and checkout pieces
  db/                Drizzle schema + client
  lib/               shared helpers (pricing, order statuses, Indian address rules)
  server/            server-only code: auth, cart, orders, Razorpay, mail, admin queries
scripts/
  seed.mts           seed data
  assets.mjs         image clean-up and WebP conversion
drizzle/             SQL migrations
```

## What I'd add next

- Charging subscriptions automatically (Razorpay Subscriptions)
- A nightly reset job for the live demo
- Proper tests: Vitest for pricing/coupons, Playwright for checkout
- GST invoice PDFs

## Credits

The brand, copy and product photos are made up for this project. The images were generated with AI and cleaned up with the script in `scripts/assets.mjs`.
