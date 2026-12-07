import type { Metadata } from "next";
import Image from "next/image";
import { ContentPage } from "@/components/ContentPage";
import { site } from "@/lib/site";
import uji from "@/assets/images/uji-fields.webp";

export const metadata: Metadata = {
  title: "About",
  description: "The story behind KŌ — and the full-stack portfolio project that powers it.",
};

const stack = [
  ["Framework", "Next.js 16 (App Router, Server Components, Server Actions), React 19, TypeScript"],
  ["Styling & motion", "Tailwind CSS 4, Motion, Lenis smooth scroll"],
  ["Database", "PostgreSQL on Neon, Drizzle ORM"],
  ["Auth", "Better Auth — Google sign-in and email OTP"],
  ["Payments", "Razorpay (test mode) — UPI, cards, cash on delivery, webhooks"],
  ["Email", "Resend + React Email, mirrored to an in-app demo inbox"],
  ["Quality", "Zod validation, Vitest, Playwright end-to-end tests, GitHub Actions CI"],
  ["Hosting", "Vercel"],
];

export default function AboutPage() {
  return (
    <ContentPage
      eyebrow="About"
      title={
        <>
          A fictional brand.
          <br />
          <em className="text-persimmon">A real codebase.</em>
        </>
      }
      intro="KŌ is an imagined luxury matcha label, created to show what a complete, production-style direct-to-consumer store looks like — from the first scroll to the admin dashboard."
    >
      <div className="relative -mx-4 aspect-[16/9] overflow-hidden md:mx-0">
        <Image src={uji} alt="Tea terraces in Uji at sunrise" fill placeholder="blur" sizes="(min-width: 768px) 768px, 100vw" className="object-cover" />
      </div>

      <h2>The brand</h2>
      <p>
        The story is simple: one ceremonial matcha, in two grades, shaded and stone-milled in Uji and shipped
        across India from {site.shipsFrom}. The tins, photography and claims on this site are invented for the
        demo — every product image was generated with AI and composited by hand.
      </p>

      <h2>The project</h2>
      <p>
        Behind the storefront is a full-stack application: accounts, a server-side cart, GST-inclusive pricing,
        pincode lookup, Razorpay checkout with verified webhooks, order tracking, GST invoices, subscriptions and
        a role-protected admin panel. Because nothing here is real, every step is made visible — sent emails
        appear in a demo inbox, and admin &ldquo;simulate&rdquo; buttons move orders forward in seconds.
      </p>
      <p>
        <strong>Try it:</strong> add a tin to your bag and check out with Razorpay&rsquo;s test UPI ID. No money
        moves, ever.
      </p>

      <h2>Built with</h2>
      <dl className="divide-y divide-ink/10 border-y border-ink/10 text-sm">
        {stack.map(([k, v]) => (
          <div key={k} className="grid gap-1 py-4 md:grid-cols-[10rem_1fr]">
            <dt className="text-stone">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <p>
        Designed and built by {site.author}.{" "}
        <a href={site.repoUrl} target="_blank" rel="noreferrer">
          Read the source on GitHub
        </a>
        .
      </p>
    </ContentPage>
  );
}
