import type { Metadata } from "next";
import { Suspense } from "react";
import { googleEnabled } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default function LoginPage() {
  return (
    <section className="mx-auto grid max-w-6xl gap-16 px-4 pb-28 pt-36 md:grid-cols-2 md:px-10 md:pt-48">
      <div>
        <p className="text-[11px] uppercase tracking-[0.32em] text-stone">Account</p>
        <h1 className="mt-6 font-serif text-5xl leading-[0.95] text-matcha-deep md:text-7xl">
          Welcome <em className="text-persimmon">back.</em>
        </h1>
        <p className="mt-8 max-w-sm text-ink/70">
          Recruiters and reviewers: use a one-click demo account. A fresh customer account is created just for you, so
          nothing you do is seen by anyone else.
        </p>
        <ul className="mt-8 space-y-2 text-sm text-ink/70">
          <li>— Customer: bag, checkout, orders, subscription</li>
          <li>— Admin: dashboard, orders, stock, coupons</li>
          <li>— Every email appears in the demo inbox</li>
        </ul>
      </div>
      <Suspense fallback={<div className="h-96 animate-pulse bg-rice-deep" />}>
        <LoginForm googleEnabled={googleEnabled} />
      </Suspense>
    </section>
  );
}
