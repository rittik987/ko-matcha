"use client";

import { useTransition, useState } from "react";
import { loginAsDemoAdmin, loginAsDemoCustomer } from "@/server/auth-actions";

/** One-click demo logins. Full page load afterwards so every part of the UI picks up the new session. */
export function DemoLoginButtons({
  next,
  variant = "banner",
}: {
  next?: string;
  variant?: "banner" | "panel";
}) {
  const [pending, start] = useTransition();
  const [which, setWhich] = useState<"customer" | "admin" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = (kind: "customer" | "admin") => {
    setWhich(kind);
    setError(null);
    start(async () => {
      const res = kind === "customer" ? await loginAsDemoCustomer(next) : await loginAsDemoAdmin(next);
      if (res.ok) window.location.assign(res.next);
      else setError(res.error);
    });
  };

  if (variant === "banner") {
    return (
      <span className="flex items-center gap-4 uppercase">
        {error && <span className="text-persimmon normal-case">{error}</span>}
        <button disabled={pending} onClick={() => run("customer")} className="link-underline uppercase disabled:opacity-50">
          {pending && which === "customer" ? "Signing in…" : "Login as customer"}
        </button>
        <button disabled={pending} onClick={() => run("admin")} className="link-underline uppercase disabled:opacity-50">
          {pending && which === "admin" ? "Signing in…" : "Login as admin"}
        </button>
      </span>
    );
  }

  return (
    <div className="space-y-3">
      <button
        disabled={pending}
        onClick={() => run("customer")}
        className="w-full bg-persimmon py-4 text-[11px] uppercase tracking-[0.3em] text-rice transition-colors duration-500 hover:bg-ink disabled:opacity-60"
      >
        {pending && which === "customer" ? "Creating your demo account…" : "Continue as demo customer"}
      </button>
      <button
        disabled={pending}
        onClick={() => run("admin")}
        className="w-full border border-ink/25 py-4 text-[11px] uppercase tracking-[0.3em] transition-colors duration-500 hover:border-ink hover:bg-ink hover:text-rice disabled:opacity-60"
      >
        {pending && which === "admin" ? "Signing in…" : "Continue as demo admin"}
      </button>
      {error && <p className="text-sm text-persimmon">{error}</p>}
    </div>
  );
}
