import type { Metadata } from "next";
import { ContentPage } from "@/components/ContentPage";
import { formatPrice } from "@/lib/products";
import { commerce } from "@/lib/site";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Answers about KŌ matcha, orders, shipping — and about this demo store.",
};

const groups: { title: string; items: [string, React.ReactNode][] }[] = [
  {
    title: "About this demo",
    items: [
      [
        "Can I actually buy something?",
        "No. KŌ is a fictional brand and this is a portfolio project. You can go through the whole checkout, but payments run in Razorpay test mode — no money moves and nothing ships.",
      ],
      [
        "How do I test a payment?",
        <>
          At checkout, choose UPI and enter <strong>success@razorpay</strong>, or use one of Razorpay&rsquo;s
          published test cards. To see a failure, use <strong>failure@razorpay</strong>.
        </>,
      ],
      [
        "Where do the emails go?",
        "Nowhere outside this site. Every email the store sends — login codes, order confirmations, shipping updates — is shown in the in-app demo inbox instead.",
      ],
    ],
  },
  {
    title: "Matcha",
    items: [
      [
        "What's the difference between Ceremonial and Reserve?",
        "Ceremonial is bright and smooth, made for every day — straight or in a latte. Reserve is shaded longer and milled in smaller batches; it is deeper and more savoury, best whisked with water only.",
      ],
      ["How much matcha per bowl?", "About 2g (two bamboo scoops) with 70ml of water at 80°C. A 30g tin makes roughly 15 bowls."],
      [
        "How should I store it?",
        "Keep the tin sealed, away from light and heat. Once opened, store it in the fridge and finish it within about six weeks for the best colour and flavour.",
      ],
    ],
  },
  {
    title: "Orders & shipping",
    items: [
      [
        "How much is shipping?",
        `Free on orders over ${formatPrice(commerce.freeShippingThreshold)}. Below that, a flat ${formatPrice(commerce.shippingFee)} anywhere in India.`,
      ],
      ["Are prices inclusive of GST?", "Yes. All prices include 5% GST, and every order comes with a GST invoice."],
      [
        "How does the subscription work?",
        `Subscribers save ${commerce.subscriptionDiscount * 100}% and receive a fresh tin every four weeks. You can pause, skip or cancel any time from your account.`,
      ],
    ],
  },
];

export default function FaqPage() {
  return (
    <ContentPage eyebrow="Help" title={<>Questions, <em className="text-persimmon">answered.</em></>}>
      {groups.map((g) => (
        <section key={g.title}>
          <h2>{g.title}</h2>
          <div className="mt-6 divide-y divide-ink/10 border-y border-ink/10">
            {g.items.map(([q, a]) => (
              <details key={q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-ink [&::-webkit-details-marker]:hidden">
                  <span className="font-serif text-xl">{q}</span>
                  <span className="text-xl text-persimmon transition-transform duration-300 group-open:rotate-45">+</span>
                </summary>
                <div className="mt-3 max-w-2xl text-ink/75">{a}</div>
              </details>
            ))}
          </div>
        </section>
      ))}
    </ContentPage>
  );
}
