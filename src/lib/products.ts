import type { StaticImageData } from "next/image";
import { commerce } from "./site";
import tinCeremonial from "@/assets/images/tin-ceremonial-front.webp";
import tinCeremonialOpen from "@/assets/images/tin-ceremonial-open.webp";
import tinCeremonialAngle from "@/assets/images/tin-ceremonial-angle.webp";
import tinReserve from "@/assets/images/tin-reserve-front.webp";
import flatlay from "@/assets/images/flatlay.webp";
import packagingBox from "@/assets/images/packaging-box.webp";
import hero from "@/assets/images/hero.webp";

export type Product = {
  slug: "ceremonial" | "reserve";
  name: string;
  grade: string;
  tagline: string;
  description: string;
  price: number; // paise, GST-inclusive, one-time purchase
  weight: string;
  notes: string[];
  details: { label: string; value: string }[];
  image: StaticImageData; // isolated tin (transparent)
  gallery: { src: StaticImageData; alt: string; cutout?: boolean }[];
  accent: "persimmon" | "gold";
};

export const SUBSCRIPTION_DISCOUNT = commerce.subscriptionDiscount;

export const products: Product[] = [
  {
    slug: "ceremonial",
    name: "KŌ Ceremonial",
    grade: "Ceremonial",
    tagline: "Bright, sweet, endlessly smooth.",
    description:
      "First-flush tencha from the shaded hillsides of Uji, stone-milled to a powder finer than talc. A vivid, everyday ceremonial matcha: creamy umami up front, a soft vegetal sweetness, and no bitterness at all.",
    price: 189900,
    weight: "30g",
    notes: ["Fresh cream", "Sweet grass", "Toasted nori"],
    details: [
      { label: "Origin", value: "Uji, Kyoto" },
      { label: "Harvest", value: "First flush, May" },
      { label: "Shading", value: "21 days" },
      { label: "Cultivar", value: "Yabukita & Samidori" },
      { label: "Servings", value: "About 15 bowls" },
    ],
    image: tinCeremonial,
    gallery: [
      { src: tinCeremonial, alt: "KŌ Ceremonial matcha tin, front view", cutout: true },
      { src: tinCeremonialOpen, alt: "Open KŌ Ceremonial tin filled with bright green matcha", cutout: true },
      { src: tinCeremonialAngle, alt: "KŌ Ceremonial tin from a three-quarter angle", cutout: true },
      { src: hero, alt: "KŌ Ceremonial tin on limestone beside a bowl of whisked matcha" },
      { src: packagingBox, alt: "KŌ Ceremonial tin nested inside a washi-paper gift box" },
    ],
    accent: "persimmon",
  },
  {
    slug: "reserve",
    name: "KŌ Reserve",
    grade: "Reserve",
    tagline: "Deep, rare, made for the bowl.",
    description:
      "Our rarest lot: single-estate Samidori, shaded for four full weeks and milled in small batches on granite. Dense and velvety, with a long, savoury finish — best whisked as koicha or a slow usucha, never with milk.",
    price: 349900,
    weight: "30g",
    notes: ["Dark cacao", "Umami broth", "Sweet chestnut"],
    details: [
      { label: "Origin", value: "Single estate, Uji" },
      { label: "Harvest", value: "First flush, early May" },
      { label: "Shading", value: "28 days" },
      { label: "Cultivar", value: "Samidori" },
      { label: "Servings", value: "About 12 bowls" },
    ],
    image: tinReserve,
    gallery: [
      { src: tinReserve, alt: "KŌ Reserve matcha tin, front view", cutout: true },
      { src: flatlay, alt: "KŌ Ceremonial and Reserve tins side by side on linen" },
    ],
    accent: "gold",
  },
];

export function getProduct(slug: string) {
  return products.find((p) => p.slug === slug);
}

/** ₹1,899 / ₹1,23,456 — Indian digit grouping, paise shown only when non-zero. */
export function formatPrice(paise: number) {
  const whole = paise % 100 === 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: commerce.currency,
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(paise / 100);
}

/** GST already contained in a GST-inclusive amount (rounded to the paisa). */
export function gstIncluded(paise: number) {
  return Math.round(paise - paise / (1 + commerce.gstRate));
}

export function shippingFor(subtotal: number) {
  return subtotal === 0 || subtotal >= commerce.freeShippingThreshold ? 0 : commerce.shippingFee;
}
