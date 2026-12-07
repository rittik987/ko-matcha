import { site } from "@/lib/site";

export const isDemo = process.env.NEXT_PUBLIC_DEMO_MODE !== "false";

/** Thin bar above the nav that makes it obvious this is a portfolio demo. */
export function DemoBanner() {
  if (!isDemo) return null;
  return (
    <div className="bg-matcha-deep text-rice">
      <div className="mx-auto flex h-8 max-w-7xl items-center justify-center gap-3 px-4 text-[10px] uppercase tracking-[0.22em] md:justify-between md:px-10">
        <p>
          <span className="mr-2 inline-block size-1.5 rounded-full bg-persimmon align-middle" />
          <span className="md:hidden">Portfolio demo · No real orders</span>
          <span className="hidden md:inline">
            Portfolio demo · Fictional brand · No real orders or payments
          </span>
        </p>
        <a
          href={site.repoUrl}
          target="_blank"
          rel="noreferrer"
          className="link-underline hidden text-rice/70 hover:text-rice md:inline"
        >
          View source on GitHub ↗
        </a>
      </div>
    </div>
  );
}
