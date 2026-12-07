import type { MetadataRoute } from "next";
import { products } from "@/lib/products";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "",
    "/about",
    "/faq",
    ...products.map((p) => `/shop/${p.slug}`),
    ...["shipping", "returns", "privacy", "terms"].map((s) => `/policies/${s}`),
  ];
  return paths.map((path) => ({ url: `${site.url}${path}` }));
}
