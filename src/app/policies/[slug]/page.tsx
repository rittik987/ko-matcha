import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ContentPage } from "@/components/ContentPage";
import { formatPrice } from "@/lib/products";
import { commerce, site } from "@/lib/site";

const DEMO_NOTE = (
  <p>
    <strong>Demo notice:</strong> KŌ is a fictional brand built as a portfolio project. This policy shows what a
    real store would publish; no real orders, payments or deliveries take place.
  </p>
);

const policies: Record<string, { title: string; body: React.ReactNode }> = {
  shipping: {
    title: "Shipping",
    body: (
      <>
        {DEMO_NOTE}
        <h2>Where we ship</h2>
        <p>Anywhere in India with a serviceable pincode — checked automatically at checkout.</p>
        <h2>Cost & timing</h2>
        <ul>
          <li>Free shipping on orders over {formatPrice(commerce.freeShippingThreshold)}.</li>
          <li>A flat {formatPrice(commerce.shippingFee)} on smaller orders.</li>
          <li>Orders are packed in {site.shipsFrom} within 1 business day and arrive in 2–4 days in metro cities, 4–7 days elsewhere.</li>
        </ul>
        <h2>Tracking</h2>
        <p>Every order has a live timeline in your account, and you are emailed when it ships and when it is delivered.</p>
      </>
    ),
  },
  returns: {
    title: "Returns & refunds",
    body: (
      <>
        {DEMO_NOTE}
        <h2>Cancellations</h2>
        <p>You can cancel an order from your account any time before it ships. Prepaid orders are refunded to the original payment method.</p>
        <h2>Returns</h2>
        <p>
          As matcha is a food product, opened tins cannot be returned. If a tin arrives damaged or unsealed, contact
          us within 7 days of delivery with a photo and we will replace it or refund you in full.
        </p>
        <h2>Refund timing</h2>
        <p>Refunds are issued immediately on our side; banks typically take 5–7 business days to show them.</p>
      </>
    ),
  },
  privacy: {
    title: "Privacy",
    body: (
      <>
        {DEMO_NOTE}
        <h2>What we store</h2>
        <ul>
          <li>Your name, email and delivery addresses, so we can fulfil orders.</li>
          <li>Order history and subscription status.</li>
          <li>Payment references from Razorpay — never your card or UPI details, which we never see.</li>
        </ul>
        <h2>What we don&rsquo;t do</h2>
        <p>We don&rsquo;t sell or share your data, and we don&rsquo;t use third-party advertising trackers.</p>
        <h2>Demo data</h2>
        <p>Because this is a demo, the database is reset regularly. Please don&rsquo;t enter real personal details you want kept.</p>
      </>
    ),
  },
  terms: {
    title: "Terms",
    body: (
      <>
        {DEMO_NOTE}
        <h2>Using this site</h2>
        <p>This site is provided as a technical demonstration. Products, prices and stock levels are illustrative.</p>
        <h2>Prices</h2>
        <p>All prices are in Indian rupees and include 5% GST.</p>
        <h2>Payments</h2>
        <p>Payments are processed by Razorpay in test mode. No real transaction is ever created.</p>
      </>
    ),
  },
};

export function generateStaticParams() {
  return Object.keys(policies).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/policies/[slug]">): Promise<Metadata> {
  const policy = policies[(await params).slug];
  return policy ? { title: policy.title } : {};
}

// Param read happens inside <Suspense> so policy links share one prefetched shell.
export default function PolicyPage({ params }: PageProps<"/policies/[slug]">) {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <Policy params={params} />
    </Suspense>
  );
}

async function Policy({ params }: { params: PageProps<"/policies/[slug]">["params"] }) {
  const policy = policies[(await params).slug];
  if (!policy) notFound();
  return (
    <ContentPage eyebrow="Policies" title={policy.title}>
      {policy.body}
    </ContentPage>
  );
}
