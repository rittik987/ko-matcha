import Link from "next/link";

export default function NotFound() {
  return (
    <section className="flex min-h-[80svh] flex-col items-center justify-center px-4 pt-24 text-center">
      <p className="text-[11px] uppercase tracking-[0.32em] text-stone">404</p>
      <h1 className="mt-6 font-serif text-6xl leading-none text-matcha-deep md:text-8xl">
        Lost in <em className="text-persimmon">the mist.</em>
      </h1>
      <p className="mt-6 max-w-sm text-ink/70">This page doesn&rsquo;t exist. The matcha, fortunately, does.</p>
      <Link
        href="/"
        className="mt-10 bg-persimmon px-8 py-4 text-[11px] uppercase tracking-[0.3em] text-rice transition-colors duration-500 hover:bg-ink"
      >
        Back to the shop
      </Link>
    </section>
  );
}
