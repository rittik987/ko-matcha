"use client";

import Link from "next/link";
import { useState } from "react";

type Message = { id: string; to: string; subject: string; kind: string; html: string; createdAt: string };

const time = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(
    new Date(iso),
  );

export function InboxView({ messages }: { messages: Message[] }) {
  const [activeId, setActiveId] = useState(messages[0]?.id);
  const active = messages.find((m) => m.id === activeId);

  if (messages.length === 0) {
    return (
      <div className="mt-12 bg-rice-deep px-6 py-20 text-center">
        <p className="font-serif text-3xl">Nothing yet.</p>
        <p className="mt-3 text-sm text-stone">
          <Link href="/login" className="text-persimmon underline underline-offset-4">
            Sign in
          </Link>{" "}
          or place an order and the emails will land here.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-12 grid min-h-[600px] border border-ink/10 md:grid-cols-[320px_1fr]">
      <ul className="max-h-[70vh] divide-y divide-ink/10 overflow-y-auto border-b border-ink/10 md:border-b-0 md:border-r" data-lenis-prevent>
        {messages.map((m) => (
          <li key={m.id}>
            <button
              onClick={() => setActiveId(m.id)}
              className={`block w-full px-5 py-4 text-left transition-colors ${m.id === activeId ? "bg-rice-deep" : "hover:bg-rice-deep/50"}`}
            >
              <span className="flex justify-between gap-3 text-[10px] uppercase tracking-[0.2em] text-stone">
                <span>{m.kind.replace(/-/g, " ")}</span>
                <span>{time(m.createdAt)}</span>
              </span>
              <span className="mt-1 block truncate text-sm">{m.subject}</span>
              <span className="block truncate text-xs text-stone">to {m.to}</span>
            </button>
          </li>
        ))}
      </ul>
      {active && (
        <iframe
          key={active.id}
          title={active.subject}
          srcDoc={active.html}
          sandbox=""
          className="h-[70vh] w-full bg-rice"
        />
      )}
    </div>
  );
}
