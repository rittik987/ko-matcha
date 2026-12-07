import "server-only";
import { io } from "next/cache";
import { headers } from "next/headers";
import { forbidden, redirect } from "next/navigation";
import { auth } from "@/lib/auth";

export async function getSession() {
  const h = await headers();
  // getSession checks expiry with the clock, cache components wants io() before that
  await io();
  return auth.api.getSession({ headers: h });
}

export async function requireUser(next: string) {
  const session = await getSession();
  if (!session) redirect(`/login?next=${encodeURIComponent(next)}`);
  return session;
}

export async function requireAdmin(next = "/admin") {
  const session = await requireUser(next);
  if (session.user.role !== "admin") forbidden();
  return session;
}
