import { Reveal } from "./motion";

/** Shared layout for text pages (About, FAQ, policies). */
export function ContentPage({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string;
  title: React.ReactNode;
  intro?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <article className="mx-auto max-w-3xl px-4 pb-28 pt-36 md:pt-48">
      <Reveal>
        <p className="text-[11px] uppercase tracking-[0.32em] text-stone">{eyebrow}</p>
        <h1 className="mt-6 font-serif text-5xl leading-[0.95] text-matcha-deep md:text-7xl">{title}</h1>
        {intro && <p className="mt-8 text-lg text-ink/75">{intro}</p>}
      </Reveal>
      <Reveal delay={0.1}>
        <div className="prose-ko mt-14">{children}</div>
      </Reveal>
    </article>
  );
}
