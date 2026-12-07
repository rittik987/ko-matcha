import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminTabs } from "@/components/admin/AdminTabs";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin · KŌ" },
  robots: { index: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-7xl px-4 pb-28 pt-28 md:px-10 md:pt-36">
      <Suspense fallback={<AdminSkeleton />}>
        <AdminFrame>{children}</AdminFrame>
      </Suspense>
    </section>
  );
}

async function AdminFrame({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin("/admin");
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-[11px] uppercase tracking-[0.32em] text-stone">Admin · {session.user.email}</p>
          <h1 className="mt-4 font-serif text-5xl leading-none text-matcha-deep md:text-6xl">
            Store <em className="text-persimmon">studio.</em>
          </h1>
        </div>
        <p className="max-w-sm text-xs text-stone md:text-right">
          Shared demo account — every visitor sees the same data. Order emails you trigger here land in your{" "}
          <Link href="/demo/inbox" className="link-underline text-ink">
            demo inbox
          </Link>
          .
        </p>
      </div>
      <AdminTabs />
      <div className="mt-10">{children}</div>
    </>
  );
}

function AdminSkeleton() {
  return (
    <div className="space-y-8">
      <div className="h-16 w-72 animate-pulse bg-rice-deep" />
      <div className="h-10 animate-pulse bg-rice-deep" />
      <div className="h-96 animate-pulse bg-rice-deep" />
    </div>
  );
}
