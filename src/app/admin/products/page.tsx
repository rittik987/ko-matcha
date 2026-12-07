import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ProductEditor } from "@/components/admin/ProductEditor";
import { formatDateTime } from "@/components/admin/ui";
import { formatPrice, getProduct, unitPriceFor } from "@/lib/products";
import { getProductsAdmin } from "@/server/admin";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = { title: "Products" };

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="h-[32rem] animate-pulse bg-rice-deep" />}>
      <Products />
    </Suspense>
  );
}

async function Products() {
  await requireAdmin("/admin/products");
  const rows = await getProductsAdmin();

  return (
    <div className="space-y-8">
      <p className="max-w-2xl text-sm text-ink/70">
        Price, stock and visibility live in Postgres. Saving expires the storefront&apos;s cached catalogue (
        <code className="text-xs">updateTag(&quot;catalog&quot;)</code>), so the shop shows the change on the very next request — try
        it, then open the product page.
      </p>
      <div className="grid gap-8 lg:grid-cols-2">
        {rows.map((p) => {
          const content = getProduct(p.slug);
          return (
            <section key={p.slug} className="border border-ink/10 bg-rice p-6 md:p-8">
              <div className="flex gap-6">
                {content && (
                  <div className="relative h-32 w-24 shrink-0 bg-rice-deep">
                    <Image src={content.image} alt="" fill sizes="96px" className="object-contain p-2" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="font-serif text-3xl">{p.name}</h2>
                    <Link href={`/shop/${p.slug}`} target="_blank" className="link-underline text-xs text-stone">
                      View in store ↗
                    </Link>
                  </div>
                  <p className="mt-1 text-xs text-stone">
                    {p.active ? "Live" : "Hidden"} · {p.stock} in stock · {p.sold30} sold in 30 days
                  </p>
                  <p className="mt-1 text-xs text-stone">
                    Subscription price {formatPrice(unitPriceFor(p.price, "subscription"))} · updated {formatDateTime(p.updatedAt)}
                  </p>
                  {p.stock <= 10 && (
                    <p className="mt-2 text-xs text-persimmon">{p.stock === 0 ? "Sold out — shoppers can't add it to the bag." : "Low stock."}</p>
                  )}
                </div>
              </div>
              <div className="mt-8 border-t border-ink/10 pt-6">
                <ProductEditor slug={p.slug} price={p.price} stock={p.stock} active={p.active} />
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
