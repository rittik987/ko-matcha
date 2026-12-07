"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import type { Product } from "@/lib/products";

export function Gallery({ images, accent }: { images: Product["gallery"]; accent: Product["accent"] }) {
  const [active, setActive] = useState(0);
  const current = images[active];

  return (
    <div className="flex flex-col gap-4 md:flex-row-reverse">
      <div className="relative aspect-[4/5] min-w-0 flex-1 overflow-hidden bg-rice-deep">
        <div
          className={`absolute inset-[20%] rounded-full blur-3xl ${accent === "gold" ? "bg-gold/20" : "bg-matcha-soft/25"}`}
        />
        <AnimatePresence mode="wait">
          <motion.div
            key={active}
            className="absolute inset-0"
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            <Image
              src={current.src}
              alt={current.alt}
              fill
              preload={active === 0}
              placeholder="blur"
              sizes="(min-width: 768px) 55vw, 100vw"
              className={
                current.cutout
                  ? "object-contain p-[12%] drop-shadow-[0_40px_40px_rgba(26,26,23,0.25)]"
                  : "object-cover"
              }
            />
          </motion.div>
        </AnimatePresence>
      </div>

      <ul className="flex gap-3 md:flex-col">
        {images.map((img, i) => (
          <li key={i}>
            <button
              onClick={() => setActive(i)}
              aria-label={`Show image ${i + 1}: ${img.alt}`}
              aria-current={i === active}
              className={`relative block h-20 w-16 overflow-hidden bg-rice-deep transition-opacity md:h-24 md:w-20 ${
                i === active ? "opacity-100 ring-1 ring-ink" : "opacity-50 hover:opacity-100"
              }`}
            >
              <Image
                src={img.src}
                alt=""
                fill
                sizes="80px"
                className={img.cutout ? "object-contain p-2" : "object-cover"}
              />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
