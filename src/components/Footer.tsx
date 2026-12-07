import Link from "next/link";
import { site } from "@/lib/site";

const columns = [
  {
    title: "Shop",
    links: [
      { href: "/shop/ceremonial", label: "Ceremonial" },
      { href: "/shop/reserve", label: "Reserve" },
      { href: "/#gifting", label: "Gift box" },
    ],
  },
  {
    title: "Learn",
    links: [
      { href: "/about", label: "About" },
      { href: "/#ritual", label: "The ritual" },
      { href: "/faq", label: "FAQ" },
    ],
  },
  {
    title: "Policies",
    links: [
      { href: "/policies/shipping", label: "Shipping" },
      { href: "/policies/returns", label: "Returns & refunds" },
      { href: "/policies/privacy", label: "Privacy" },
      { href: "/policies/terms", label: "Terms" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="bg-matcha-deep text-rice">
      <div className="mx-auto grid max-w-7xl gap-14 px-4 py-20 md:grid-cols-[2fr_1fr_1fr_1fr] md:px-10">
        <div className="space-y-6">
          <p className="font-serif text-7xl leading-none">KŌ</p>
          <p className="max-w-xs text-sm text-rice/60">
            KŌ is a fictional brand. This site is a full-stack portfolio project — no real products are sold
            and no real payments are taken.
          </p>
          <p className="text-sm">
            Built by {site.author} ·{" "}
            <a href={site.repoUrl} target="_blank" rel="noreferrer" className="link-underline">
              Source on GitHub ↗
            </a>
          </p>
        </div>
        {columns.map((col) => (
          <div key={col.title} className="space-y-5">
            <p className="text-[11px] uppercase tracking-[0.28em] text-rice/50">{col.title}</p>
            <ul className="space-y-3 font-serif text-xl">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="link-underline">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-rice/10">
        <p className="mx-auto max-w-7xl px-4 py-6 text-[11px] uppercase tracking-[0.28em] text-rice/40 md:px-10">
          Portfolio demo · Prices in ₹, inclusive of GST · Payments in Razorpay test mode
        </p>
      </div>
    </footer>
  );
}
