// Site-wide settings. Edit `author` and `repoUrl` before deploying.
export const site = {
  name: "KŌ",
  title: "KŌ — Ceremonial Matcha",
  description:
    "A full-stack e-commerce portfolio demo: a fictional ceremonial matcha brand, built with Next.js, Postgres and Razorpay (test mode).",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  author: "Your Name", // TODO: your name, shown in the footer and About page
  repoUrl: "https://github.com/your-username/ko-matcha", // TODO: your public repo
  portfolioUrl: "", // optional: your portfolio / LinkedIn
  shipsFrom: "Bengaluru",
};

// Commerce rules (India). All money is stored in paise (₹1 = 100 paise).
export const commerce = {
  currency: "INR",
  gstRate: 0.05, // tea, HSN 0902 — prices are GST-inclusive, as is standard in India
  freeShippingThreshold: 149900, // ₹1,499
  shippingFee: 9900, // ₹99
  subscriptionDiscount: 0.15,
};
