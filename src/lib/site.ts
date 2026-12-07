export const site = {
  name: "KŌ",
  title: "KŌ — Ceremonial Matcha",
  description:
    "A full-stack e-commerce portfolio demo: a fictional ceremonial matcha brand, built with Next.js, Postgres and Razorpay (test mode).",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  author: "Your Name", // TODO
  repoUrl: "https://github.com/your-username/ko-matcha", // TODO: your public repo
  portfolioUrl: "", // optional
  shipsFrom: "Bengaluru",
};

// all amounts in paise
export const commerce = {
  currency: "INR",
  gstRate: 0.05, // 5% on tea (HSN 0902), prices include it
  freeShippingThreshold: 149900, // ₹1,499
  shippingFee: 9900, // ₹99
  codFee: 4900, // ₹49
  subscriptionDiscount: 0.15,
};
