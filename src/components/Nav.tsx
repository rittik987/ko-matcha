"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useSession } from "@/lib/auth-client";
import { useCart } from "./cart/CartProvider";
import { DemoBanner } from "./DemoBanner";

const links = [
  { href: "/#shop", label: "Shop" },
  { href: "/#ritual", label: "Ritual" },
  { href: "/#origin", label: "Origin" },
  { href: "/about", label: "About" },
];

export function Nav() {
  const { count, open } = useCart();
  const { data: session, isPending } = useSession();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-[background-color,backdrop-filter,border-color] duration-500 ${
        scrolled || menuOpen
          ? "border-b border-ink/10 bg-rice/85 backdrop-blur-md"
          : "border-b border-transparent"
      }`}
    >
      <DemoBanner />
      <nav className="mx-auto grid h-16 max-w-7xl grid-cols-3 items-center px-4 md:h-20 md:px-10">
        <ul className="hidden gap-8 text-[11px] uppercase tracking-[0.28em] md:flex">
          {links.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="link-underline">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <button
          className="justify-self-start text-[11px] uppercase tracking-[0.28em] md:hidden"
          onClick={() => setMenuOpen((v) => !v)}
          aria-expanded={menuOpen}
        >
          {menuOpen ? "Close" : "Menu"}
        </button>

        <Link href="/" className="justify-self-center font-serif text-3xl leading-none md:text-4xl" aria-label="KŌ home">
          KŌ
        </Link>

        <div className="flex items-center gap-5 justify-self-end text-[11px] uppercase tracking-[0.28em] md:gap-8">
          {!isPending && (
            <Link
              href={session ? (session.user.role === "admin" ? "/admin" : "/account") : "/login"}
              className="link-underline"
            >
              {session ? (session.user.role === "admin" ? "Admin" : "Account") : "Login"}
            </Link>
          )}
          <button onClick={open} className="uppercase">
            Bag <span className="text-persimmon">({count})</span>
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {menuOpen && (
          <motion.ul
            className="flex flex-col gap-6 px-4 pb-10 pt-4 font-serif text-4xl md:hidden"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
          >
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} onClick={() => setMenuOpen(false)}>
                  {l.label}
                </Link>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </header>
  );
}
