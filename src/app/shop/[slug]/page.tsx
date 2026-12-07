import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Reveal } from "@/components/motion";
import { Price } from "@/components/Price";
import { getProduct, products } from "@/lib/products";
import { getCatalog } from "@/server/catalog";
import { commerce, site } from "@/lib/site";
import { Gallery } from "./Gallery";
import { PurchasePanel } from "./PurchasePanel";

export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/shop/[slug]">): Promise<Metadata> {
  const product = getProduct((await params).slug);
  return product ? { title: product.name, description: product.description } : {};
}

// reading params inside Suspense lets every product link share one prefetched shell
export default function ProductPage({ params }: PageProps<"/shop/[slug]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductView params={params} />
    </Suspense>
  );
}

function ProductSkeleton() {
  return (
    <section className="mx-auto grid max-w-7xl gap-12 px-4 pb-24 pt-32 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:px-10 md:pt-40">
      <div className="aspect-[4/5] animate-pulse bg-rice-deep" />
      <div className="space-y-6">
        <div className="h-3 w-32 bg-rice-deep" />
        <div className="h-16 w-3/4 bg-rice-deep" />
        <div className="h-24 bg-rice-deep" />
      </div>
    </section>
  );
}

async function ProductView({ params }: { params: PageProps<"/shop/[slug]">["params"] }) {
  const product = getProduct((await params).slug);
  if (!product) notFound();
  const other = products.find((p) => p.slug !== product.slug)!;
  const live = (await getCatalog())[product.slug];

  // JSON-LD so google can show price + stock
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: new URL(product.image.src, site.url).toString(),
    brand: { "@type": "Brand", name: "KŌ" },
    offers: {
      "@type": "Offer",
      price: ((live?.price ?? 0) / 100).toFixed(2),
      priceCurrency: commerce.currency,
      availability: live?.active && live.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: `${site.url}/shop/${product.slug}`,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <section className="mx-auto grid max-w-7xl gap-12 px-4 pb-24 pt-32 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:gap-12 lg:gap-20 md:px-10 md:pt-40">
        <Gallery images={product.gallery} accent={product.accent} />

        <div className="md:sticky md:top-28 md:self-start">
          <Reveal>
            <nav className="text-[11px] uppercase tracking-[0.3em] text-stone">
              <Link href="/#shop" className="link-underline">
                Shop
              </Link>{" "}
              / {product.grade}
            </nav>
            <h1 className="mt-6 font-serif text-6xl leading-none text-matcha-deep md:text-7xl">{product.name}</h1>
            <p className="mt-3 font-serif text-2xl italic text-persimmon">{product.tagline}</p>
            <p className="mt-8 text-ink/75">{product.description}</p>
          </Reveal>

          <Reveal delay={0.1}>
            <PurchasePanel slug={product.slug} weight={product.weight} />
          </Reveal>

          <Reveal delay={0.2}>
            <div className="mt-12">
              <p className="text-[11px] uppercase tracking-[0.3em] text-stone">Tasting notes</p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {product.notes.map((n) => (
                  <li key={n} className="rounded-full border border-ink/15 px-4 py-2 text-sm">
                    {n}
                  </li>
                ))}
              </ul>
            </div>
            <dl className="mt-10 divide-y divide-ink/10 border-y border-ink/10">
              {product.details.map((d) => (
                <div key={d.label} className="flex justify-between py-3 text-sm">
                  <dt className="text-stone">{d.label}</dt>
                  <dd>{d.value}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>
      </section>

      <section className="bg-rice-deep">
        <Link
          href={`/shop/${other.slug}`}
          className="group mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-16 md:px-10"
        >
          <div>
            <p className="text-[11px] uppercase tracking-[0.3em] text-stone">Also from Uji</p>
            <p className="mt-3 font-serif text-5xl text-matcha-deep md:text-6xl">
              {other.name} <span className="text-persimmon transition-transform">→</span>
            </p>
            <p className="mt-2 text-stone">
              {other.tagline} <Price slug={other.slug} />
            </p>
          </div>
          <div className="relative h-40 w-28 shrink-0 md:h-56 md:w-40">
            <Image
              src={other.image}
              alt={`${other.name} tin`}
              fill
              sizes="160px"
              className="object-contain transition-transform duration-700 group-hover:-translate-y-2"
            />
          </div>
        </Link>
      </section>
    </>
  );
}
