import type { Metadata } from "next";
import { desc, eq, or } from "drizzle-orm";
import { Suspense } from "react";
import { db } from "@/db";
import { emails } from "@/db/schema";
import { getInboxId } from "@/server/mail";
import { getSession } from "@/server/session";
import { InboxView } from "./InboxView";

export const metadata: Metadata = { title: "Demo inbox", robots: { index: false } };

export default function InboxPage() {
  return (
    <section className="mx-auto max-w-7xl px-4 pb-28 pt-32 md:px-10 md:pt-40">
      <p className="text-[11px] uppercase tracking-[0.32em] text-stone">Demo inbox</p>
      <h1 className="mt-6 font-serif text-5xl leading-none text-matcha-deep md:text-7xl">
        Mail we <em className="text-persimmon">would have sent.</em>
      </h1>
      <p className="mt-6 max-w-xl text-ink/70">
        Nothing here leaves the site. Every email the store sends — sign-in codes, receipts, shipping updates — is stored
        and shown here instead, so you can see the whole flow. You only see mail sent from this browser or to your
        account.
      </p>
      <Suspense fallback={<div className="mt-12 h-96 animate-pulse bg-rice-deep" />}>
        <Inbox />
      </Suspense>
    </section>
  );
}

async function Inbox() {
  const [session, inboxId] = await Promise.all([getSession(), getInboxId()]);
  const filters = [
    inboxId ? eq(emails.inboxId, inboxId) : undefined,
    session ? eq(emails.userId, session.user.id) : undefined,
  ].filter(Boolean);

  const messages = filters.length
    ? await db
        .select({
          id: emails.id,
          to: emails.to,
          subject: emails.subject,
          kind: emails.kind,
          html: emails.html,
          createdAt: emails.createdAt,
        })
        .from(emails)
        .where(or(...filters))
        .orderBy(desc(emails.createdAt))
        .limit(50)
    : [];

  return <InboxView messages={messages.map((m) => ({ ...m, createdAt: m.createdAt.toISOString() }))} />;
}
