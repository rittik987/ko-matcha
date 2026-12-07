import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { db } from "@/db";
import { getDefaultAddress, quote } from "@/server/orders";
import { readUserLines } from "@/server/cart";
import { razorpayEnabled } from "@/server/razorpay";
import { requireUser } from "@/server/session";
import { CheckoutForm } from "./CheckoutForm";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function CheckoutPage() {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-28 pt-32 md:px-10 md:pt-40">
      <p className="text-[11px] uppercase tracking-[0.32em] text-stone">Checkout · test mode</p>
      <h1 className="mt-4 font-serif text-5xl leading-none text-matcha-deep md:text-6xl">
        Almost <em className="text-persimmon">yours.</em>
      </h1>
      <Suspense fallback={<div className="mt-12 h-[36rem] animate-pulse bg-rice-deep" />}>
        <Checkout />
      </Suspense>
    </section>
  );
}

async function Checkout() {
  const { user } = await requireUser("/checkout");
  const [lines, address] = await Promise.all([readUserLines(user.id), getDefaultAddress(user.id)]);

  if (!lines.length)
    return (
      <div className="mt-12 bg-rice-deep p-12 text-center">
        <p className="font-serif text-3xl">Your bag is empty.</p>
        <Link href="/#shop" className="mt-6 inline-block text-[11px] uppercase tracking-[0.3em] text-persimmon">
          Choose a matcha →
        </Link>
      </div>
    );

  const method = razorpayEnabled ? "razorpay" : "cod";
  const initial = await quote(db, lines, { method });

  return (
    <CheckoutForm
      initialQuote={initial}
      initialMethod={method}
      razorpayEnabled={razorpayEnabled}
      email={user.email}
      defaults={{
        fullName: address?.fullName ?? user.name ?? "",
        phone: address?.phone ?? "",
        line1: address?.line1 ?? "",
        line2: address?.line2 ?? "",
        city: address?.city ?? "",
        state: address?.state ?? "",
        pincode: address?.pincode ?? "",
      }}
    />
  );
}
