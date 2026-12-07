"use client";

import Link from "next/link";
import { useSession } from "@/lib/auth-client";
import { DemoLoginButtons } from "./DemoLoginButtons";

export const isDemo = process.env.NEXT_PUBLIC_DEMO_MODE !== "false";

/** Thin bar above the nav: says this is a demo and offers one-click logins. */
export function DemoBanner() {
  const { data: session, isPending } = useSession();
  if (!isDemo) return null;

  return (
    <div className="bg-matcha-deep text-rice">
      <div className="mx-auto flex h-8 max-w-7xl items-center justify-between gap-3 px-4 text-[10px] uppercase tracking-[0.22em] md:px-10">
        <p className="truncate">
          <span className="mr-2 inline-block size-1.5 rounded-full bg-persimmon align-middle" />
          <span className="md:hidden">Demo · No real orders</span>
          <span className="hidden md:inline">Portfolio demo · Fictional brand · No real orders or payments</span>
        </p>
        <div className="flex shrink-0 items-center gap-4 text-rice/80">
          <Link href="/demo/inbox" className="link-underline hover:text-rice">
            Inbox
          </Link>
          {!isPending && !session && (
            <span className="hidden sm:inline">
              <DemoLoginButtons />
            </span>
          )}
          {session && (
            <span className="hidden text-rice/60 sm:inline">
              Signed in as {session.user.role === "admin" ? "admin" : session.user.name || session.user.email}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
