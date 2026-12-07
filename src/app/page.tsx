import Image from "next/image";
import Link from "next/link";
import { Parallax, Reveal, SlowZoom } from "@/components/motion";
import { formatPrice, products } from "@/lib/products";

import hero from "@/assets/images/hero.webp";
import uji from "@/assets/images/uji-fields.webp";
import ritualHands from "@/assets/images/ritual-hands.webp";
import flatlay from "@/assets/images/flatlay.webp";
import icedLatte from "@/assets/images/iced-latte.webp";
import giftBox from "@/assets/images/packaging-box.webp";
import powder from "@/assets/images/matcha-powder-burst.webp";
import leaves from "@/assets/images/tea-leaves.webp";
import scoop from "@/assets/images/chashaku-scoop.webp";
import whisk from "@/assets/images/chasen-whisk.webp";
import bowl from "@/assets/images/chawan-bowl.webp";

function Eyebrow({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <p className={`text-[11px] uppercase tracking-[0.32em] text-stone ${className}`}>{children}</p>;
}

function Button({ href, children, variant = "solid" }: { href: string; children: React.ReactNode; variant?: "solid" | "ghost" }) {
  const base = "inline-flex items-center gap-3 px-8 py-4 text-[11px] uppercase tracking-[0.3em] transition-colors duration-500";
  const styles =
    variant === "solid"
      ? "bg-persimmon text-rice hover:bg-ink"
      : "border border-ink/25 text-ink hover:border-ink hover:bg-ink hover:text-rice";
  return (
    <Link href={href} className={`${base} ${styles}`}>
      {children}
    </Link>
  );
}

export default function Home() {
  return (
    <>
      {/* ───────── HERO ───────── */}
      {/* Phones: photo on top, text below. Desktop: full-bleed photo with text over the empty left side. */}
      <section className="relative overflow-hidden md:h-svh md:min-h-[640px]">
        <div className="relative aspect-[4/5] overflow-hidden md:absolute md:inset-0 md:aspect-auto">
          <SlowZoom className="absolute inset-0">
            <Image
              src={hero}
              alt="KŌ Ceremonial matcha tin on a limestone plinth beside a bowl of whisked matcha"
              fill
              preload
              placeholder="blur"
              sizes="100vw"
              className="object-cover object-[92%_center] md:object-[72%_center]"
            />
          </SlowZoom>
          <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-rice to-transparent md:hidden" />
          <div className="absolute inset-0 hidden bg-gradient-to-r from-rice via-rice/40 to-transparent md:block" />
        </div>

        <div className="relative mx-auto -mt-16 flex max-w-7xl flex-col px-4 pb-20 md:mt-0 md:h-full md:justify-center md:px-10 md:pb-0">
          <Reveal>
            <Eyebrow>First harvest · Uji, Kyoto</Eyebrow>
          </Reveal>
          <Reveal delay={0.15}>
            <h1 className="mt-6 font-serif text-[clamp(3.25rem,9vw,8.5rem)] leading-[0.9] tracking-tight text-matcha-deep">
              The quiet
              <br />
              ritual of
              <br />
              <em className="text-persimmon">first harvest.</em>
            </h1>
          </Reveal>
          <Reveal delay={0.3}>
            <p className="mt-8 max-w-sm text-ink/70">
              Shade-grown for 21 days. Stone-milled by hand. A single tin of ceremonial matcha, made to slow your
              morning down.
            </p>
          </Reveal>
          <Reveal delay={0.45} className="mt-10 flex flex-wrap gap-4">
            <Button href="/shop/ceremonial">Shop matcha</Button>
            <Button href="#ritual" variant="ghost">
              The ritual
            </Button>
          </Reveal>
        </div>
      </section>

      {/* ───────── MARQUEE ───────── */}
      <div className="overflow-hidden bg-matcha-deep py-5 text-rice">
        <div className="flex w-max animate-marquee">
          {[0, 1].map((n) => (
            <ul key={n} aria-hidden={n === 1} className="flex shrink-0 items-center">
              {["Shade-grown 21 days", "Stone-milled", "First flush only", "Single origin Uji", "Ships across India", "Free shipping over ₹1,499"].map(
                (t) => (
                  <li key={t} className="flex items-center gap-10 pr-10 text-[11px] uppercase tracking-[0.32em]">
                    {t}
                    <span className="size-1.5 rounded-full bg-persimmon" />
                  </li>
                ),
              )}
            </ul>
          ))}
        </div>
      </div>

      {/* ───────── STATEMENT ───────── */}
      <section className="relative overflow-hidden py-32 md:py-48">
        <Parallax speed={0.35} rotate={20} className="pointer-events-none absolute -left-24 top-10 w-56 opacity-90 md:-left-10 md:w-80">
          <Image src={leaves} alt="" sizes="320px" />
        </Parallax>
        <Parallax speed={0.6} rotate={-10} className="pointer-events-none absolute -right-28 bottom-0 w-72 md:-right-16 md:w-[30rem]">
          <Image src={powder} alt="" sizes="480px" />
        </Parallax>

        <div className="relative mx-auto max-w-5xl px-4 text-center md:px-10">
          <Reveal>
            <Eyebrow>Our philosophy</Eyebrow>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="mt-10 font-serif text-[clamp(2rem,4.6vw,4rem)] leading-[1.1] text-matcha-deep">
              We make one thing. A matcha so <em className="text-persimmon">smooth</em> it needs nothing added —
              grown in shade, milled on granite at thirty grams an hour, and sealed within days of the mill.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ───────── GRADES ───────── */}
      <section id="shop" className="scroll-mt-28 bg-rice-deep py-24 md:py-36">
        <div className="mx-auto max-w-7xl px-4 md:px-10">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <Reveal>
              <Eyebrow>The collection</Eyebrow>
              <h2 className="mt-5 font-serif text-5xl leading-none text-matcha-deep md:text-7xl">
                Two grades.
                <br />
                <em>One ritual.</em>
              </h2>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="max-w-sm text-ink/70">
                Ceremonial for every morning. Reserve for the slow ones. Both from the same hillside in Uji, both
                first flush.
              </p>
            </Reveal>
          </div>

          <div className="mt-16 grid gap-6 md:grid-cols-2">
            {products.map((p, i) => (
              <Reveal key={p.slug} delay={i * 0.12}>
                <Link
                  href={`/shop/${p.slug}`}
                  className="group relative flex h-full flex-col overflow-hidden bg-rice p-8 md:p-12"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-serif text-4xl">{p.grade}</p>
                      <p className="mt-2 text-sm text-stone">{p.tagline}</p>
                    </div>
                    <p className="font-serif text-2xl">{formatPrice(p.price)}</p>
                  </div>

                  <div className="relative mx-auto my-10 aspect-[3/4] w-3/5 max-w-[260px]">
                    <div
                      className={`absolute inset-x-[10%] bottom-0 top-[20%] rounded-full blur-3xl transition-opacity duration-700 group-hover:opacity-70 ${
                        p.accent === "gold" ? "bg-gold/25" : "bg-matcha-soft/30"
                      } opacity-40`}
                    />
                    <Image
                      src={p.image}
                      alt={`${p.name} tin`}
                      fill
                      placeholder="blur"
                      sizes="(min-width: 768px) 260px, 60vw"
                      className="object-contain drop-shadow-[0_30px_30px_rgba(26,26,23,0.25)] transition-transform duration-[1.2s] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-3 group-hover:scale-[1.03]"
                    />
                  </div>

                  <div className="mt-auto flex items-center justify-between border-t border-ink/10 pt-6">
                    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] uppercase tracking-[0.2em] text-stone">
                      {p.notes.map((n) => (
                        <li key={n}>{n}</li>
                      ))}
                    </ul>
                    <span className="shrink-0 text-[11px] uppercase tracking-[0.3em] text-persimmon">
                      Discover →
                    </span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>

          <Reveal className="relative mt-6 aspect-[16/9] overflow-hidden md:aspect-[21/9]">
            <Image
              src={flatlay}
              alt="KŌ Ceremonial and Reserve tins side by side on linen with a bamboo scoop"
              fill
              placeholder="blur"
              sizes="(min-width: 1280px) 1200px, 100vw"
              className="object-cover"
            />
          </Reveal>
        </div>
      </section>

      {/* ───────── RITUAL ───────── */}
      <section id="ritual" className="scroll-mt-28 py-24 md:py-36">
        <div className="mx-auto grid max-w-7xl items-center gap-16 px-4 md:grid-cols-2 md:px-10">
          <Reveal className="relative aspect-[4/5] overflow-hidden">
            <Parallax speed={0.08} className="absolute -inset-y-[10%] inset-x-0">
              <Image
                src={ritualHands}
                alt="Hands whisking matcha in a speckled ceramic bowl"
                fill
                placeholder="blur"
                sizes="(min-width: 768px) 50vw, 100vw"
                className="object-cover object-[45%_center]"
              />
            </Parallax>
          </Reveal>

          <div>
            <Reveal>
              <Eyebrow>The ritual · Three minutes</Eyebrow>
              <h2 className="mt-5 font-serif text-5xl leading-none text-matcha-deep md:text-7xl">
                Slow is <em className="text-persimmon">the point.</em>
              </h2>
            </Reveal>

            <ol className="mt-14 space-y-10">
              {[
                { img: scoop, n: "01", title: "Sift", text: "Two bamboo scoops — about 2g — through a fine sieve into a warm bowl." },
                { img: whisk, n: "02", title: "Whisk", text: "Add 70ml of water at 80°C. Whisk briskly in a W shape until a fine foam forms." },
                { img: bowl, n: "03", title: "Savour", text: "Drink straight from the bowl, in three or four slow sips. Nothing else to do." },
              ].map((step, i) => (
                <Reveal key={step.n} delay={i * 0.12}>
                  <li className="grid grid-cols-[4.5rem_1fr] items-center gap-6 border-t border-ink/10 pt-8">
                    <div className="relative h-20">
                      <Image src={step.img} alt="" fill sizes="72px" className="object-contain" />
                    </div>
                    <div>
                      <p className="flex items-baseline gap-4">
                        <span className="text-[11px] tracking-[0.3em] text-persimmon">{step.n}</span>
                        <span className="font-serif text-3xl">{step.title}</span>
                      </p>
                      <p className="mt-2 max-w-sm text-sm text-ink/70">{step.text}</p>
                    </div>
                  </li>
                </Reveal>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ───────── ORIGIN ───────── */}
      <section id="origin" className="relative flex min-h-[90svh] scroll-mt-28 items-end overflow-hidden text-rice">
        <Parallax speed={0.15} className="absolute -inset-y-[15%] inset-x-0">
          <Image
            src={uji}
            alt="Terraced tea fields under shade cloth in Uji at sunrise"
            fill
            placeholder="blur"
            sizes="100vw"
            className="object-cover"
          />
        </Parallax>
        <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/30 to-ink/10" />

        <div className="relative mx-auto w-full max-w-7xl px-4 pb-16 pt-40 md:px-10 md:pb-24">
          <Reveal>
            <Eyebrow className="text-rice/70">Origin</Eyebrow>
            <h2 className="mt-5 max-w-3xl font-serif text-5xl leading-[0.95] md:text-8xl">
              Uji, Kyoto.
              <br />
              <em>Eight centuries of shade.</em>
            </h2>
          </Reveal>
          <dl className="mt-16 grid grid-cols-2 gap-8 border-t border-rice/20 pt-8 md:grid-cols-4">
            {[
              ["21", "days under shade cloth"],
              ["30g", "milled per hour, on granite"],
              ["1st", "flush only, picked in May"],
              ["0", "additives, sugar or blends"],
            ].map(([k, v], i) => (
              <Reveal key={v} delay={i * 0.1}>
                <dt className="font-serif text-5xl md:text-6xl">{k}</dt>
                <dd className="mt-2 text-[11px] uppercase tracking-[0.25em] text-rice/70">{v}</dd>
              </Reveal>
            ))}
          </dl>
        </div>
      </section>

      {/* ───────── GIFTING ───────── */}
      <section id="gifting" className="scroll-mt-28 py-24 md:py-36">
        <div className="mx-auto grid max-w-7xl items-center gap-16 px-4 md:grid-cols-[5fr_7fr] md:px-10">
          <div className="md:order-1">
            <Reveal>
              <Eyebrow>Gifting</Eyebrow>
              <h2 className="mt-5 font-serif text-5xl leading-none text-matcha-deep md:text-7xl">
                The gift of
                <br />
                <em className="text-persimmon">slowing down.</em>
              </h2>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="mt-8 max-w-sm text-ink/70">
                Every tin can arrive in our washi-paper box, with a hand-folded card and your message written
                inside. Complimentary, always.
              </p>
            </Reveal>
            <Reveal delay={0.2} className="mt-10">
              <Button href="/shop/ceremonial" variant="ghost">
                Send a gift
              </Button>
            </Reveal>
          </div>
          <Reveal className="relative aspect-[3/2] overflow-hidden md:order-2">
            <Image
              src={giftBox}
              alt="KŌ tin in an open washi-paper gift box with a folded card"
              fill
              placeholder="blur"
              sizes="(min-width: 768px) 60vw, 100vw"
              className="object-cover transition-transform duration-[2s] hover:scale-[1.03]"
            />
          </Reveal>
        </div>
      </section>

      {/* ───────── RECIPE ───────── */}
      <section id="recipe" className="scroll-mt-28 bg-matcha text-rice">
        <div className="mx-auto grid max-w-7xl md:grid-cols-2">
          <div className="relative aspect-square md:aspect-auto">
            <Image
              src={icedLatte}
              alt="Layered iced matcha latte in a tall glass"
              fill
              placeholder="blur"
              sizes="(min-width: 768px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
          <div className="px-4 py-20 md:px-16 md:py-32">
            <Reveal>
              <Eyebrow className="text-rice/60">Recipe</Eyebrow>
              <h2 className="mt-5 font-serif text-5xl leading-none md:text-6xl">
                Iced latte,
                <br />
                <em>the KŌ way.</em>
              </h2>
            </Reveal>
            <Reveal delay={0.1}>
              <ul className="mt-12 divide-y divide-rice/15 border-y border-rice/15 text-sm">
                {[
                  ["2g", "KŌ Ceremonial, sifted"],
                  ["40ml", "water at 80°C, whisked to foam"],
                  ["150ml", "cold oat milk over ice"],
                  ["Pour", "the matcha slowly, over the back of a spoon"],
                ].map(([a, b]) => (
                  <li key={b} className="flex gap-6 py-4">
                    <span className="w-14 shrink-0 font-serif text-xl italic text-rice">{a}</span>
                    <span className="text-rice/80">{b}</span>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ───────── SUBSCRIBE ───────── */}
      <section className="py-28 text-center md:py-40">
        <div className="mx-auto max-w-3xl px-4">
          <Reveal>
            <Eyebrow>Subscribe &amp; save 15%</Eyebrow>
            <h2 className="mt-6 font-serif text-5xl leading-none text-matcha-deep md:text-7xl">
              A fresh tin, <em className="text-persimmon">every four weeks.</em>
            </h2>
            <p className="mx-auto mt-8 max-w-md text-ink/70">
              Matcha is at its best within weeks of milling. Subscribe and we send each tin just after it leaves the
              mill. Pause or cancel any time.
            </p>
            <div className="mt-10">
              <Button href="/shop/ceremonial">Start a subscription</Button>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
