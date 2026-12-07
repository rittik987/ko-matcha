"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { signOut } from "@/lib/auth-client";

export function SignOutButton() {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() =>
        start(async () => {
          await signOut(); // also updates every useSession() on the page
          router.push("/");
          router.refresh();
        })
      }
      className="self-start border border-ink/25 px-6 py-3 text-[11px] uppercase tracking-[0.3em] hover:border-ink hover:bg-ink hover:text-rice disabled:opacity-60 md:self-auto"
    >
      {pending ? "Signing out…" : "Sign out"}
    </button>
  );
}
