"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { DemoLoginButtons } from "@/components/DemoLoginButtons";
import { authClient } from "@/lib/auth-client";
import { requestLoginCode, verifyLoginCode } from "@/server/auth-actions";

const field =
  "w-full border border-ink/20 bg-transparent px-4 py-3 text-sm outline-none transition-colors focus:border-ink";

export function LoginForm({ googleEnabled }: { googleEnabled: boolean }) {
  const params = useSearchParams();
  const raw = params.get("next");
  const next = raw && raw.startsWith("/") && !raw.startsWith("//") ? raw : undefined;

  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const sendCode = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    start(async () => {
      const res = await requestLoginCode(email);
      if (res.ok) setStep("code");
      else setError(res.error);
    });
  };

  const verify = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    start(async () => {
      const res = await verifyLoginCode(email, code.trim());
      if (res.ok) window.location.assign(next ?? "/account");
      else setError(res.error);
    });
  };

  return (
    <div className="space-y-10 bg-rice-deep p-6 md:p-10">
      <div>
        <p className="mb-4 text-[11px] uppercase tracking-[0.3em] text-stone">Quick demo access</p>
        <DemoLoginButtons variant="panel" next={next} />
      </div>

      <div className="flex items-center gap-4 text-[11px] uppercase tracking-[0.3em] text-stone">
        <span className="h-px flex-1 bg-ink/15" /> or with email <span className="h-px flex-1 bg-ink/15" />
      </div>

      {step === "email" ? (
        <form onSubmit={sendCode} className="space-y-3">
          <label htmlFor="email" className="sr-only">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={field}
          />
          <button
            disabled={pending}
            className="w-full bg-ink py-4 text-[11px] uppercase tracking-[0.3em] text-rice disabled:opacity-60"
          >
            {pending ? "Sending…" : "Email me a sign-in code"}
          </button>
          <p className="text-xs text-stone">
            Codes are delivered to the in-app demo inbox, not a real mailbox. Please don&rsquo;t use an address you
            care about.
          </p>
        </form>
      ) : (
        <form onSubmit={verify} className="space-y-3">
          <p className="text-sm">
            We sent a 6-digit code to <strong>{email}</strong>.{" "}
            <Link href="/demo/inbox" target="_blank" className="text-persimmon underline underline-offset-4">
              Open demo inbox ↗
            </Link>
          </p>
          <label htmlFor="code" className="sr-only">
            Sign-in code
          </label>
          <input
            id="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            required
            placeholder="123456"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            className={`${field} font-mono text-lg tracking-[0.5em]`}
          />
          <button
            disabled={pending || code.length !== 6}
            className="w-full bg-ink py-4 text-[11px] uppercase tracking-[0.3em] text-rice disabled:opacity-60"
          >
            {pending ? "Checking…" : "Sign in"}
          </button>
          <button type="button" onClick={() => setStep("email")} className="text-xs text-stone underline underline-offset-4">
            Use a different email
          </button>
        </form>
      )}

      {googleEnabled && (
        <button
          onClick={() => authClient.signIn.social({ provider: "google", callbackURL: next ?? "/account" })}
          className="w-full border border-ink/25 py-4 text-[11px] uppercase tracking-[0.3em] hover:border-ink"
        >
          Continue with Google
        </button>
      )}

      {error && <p className="text-sm text-persimmon">{error}</p>}
    </div>
  );
}
