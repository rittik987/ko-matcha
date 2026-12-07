"use server";

import { hashPassword } from "better-auth/crypto";
import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { z } from "zod";
import { db } from "@/db";
import { account, user } from "@/db/schema";
import { auth } from "@/lib/auth";
import { welcomeEmail } from "./email-templates";
import { sendEmail } from "./mail";

export type ActionResult = { ok: true } | { ok: false; error: string };

const safeNext = (next: unknown, fallback: string) =>
  typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : fallback;

/**
 * "Login as demo customer": every visitor gets their own throwaway account,
 * so recruiters never see each other's carts or orders.
 */
export async function loginAsDemoCustomer(next?: string): Promise<{ ok: true; next: string } | { ok: false; error: string }> {
  const id = crypto.randomUUID();
  const email = `guest-${id.slice(0, 8)}@ko-matcha.example`;
  const password = crypto.randomUUID(); // never stored or shown; used once to open the session
  const name = "Demo Customer";

  await db.transaction(async (tx) => {
    await tx.insert(user).values({ id, name, email, emailVerified: true, isDemo: true });
    await tx.insert(account).values({
      id: crypto.randomUUID(),
      accountId: id,
      providerId: "credential",
      userId: id,
      password: await hashPassword(password),
    });
  });

  await auth.api.signInEmail({ body: { email, password }, headers: await headers() });
  const { subject, html } = welcomeEmail(name);
  await sendEmail({ to: email, subject, html, kind: "welcome", userId: id });
  return { ok: true, next: safeNext(next, "/account") };
}

/** "Login as demo admin": the shared, seeded admin account. */
export async function loginAsDemoAdmin(next?: string): Promise<{ ok: true; next: string } | { ok: false; error: string }> {
  const email = process.env.DEMO_ADMIN_EMAIL;
  const password = process.env.DEMO_ADMIN_PASSWORD;
  if (!email || !password) return { ok: false, error: "Demo admin is not configured." };
  try {
    await auth.api.signInEmail({ body: { email, password }, headers: await headers() });
  } catch {
    return { ok: false, error: "Demo admin login failed — run `npm run db:seed`." };
  }
  return { ok: true, next: safeNext(next, "/admin") };
}

const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address.");

export async function requestLoginCode(rawEmail: string): Promise<ActionResult> {
  const parsed = emailSchema.safeParse(rawEmail);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  try {
    await auth.api.sendVerificationOTP({ body: { email: parsed.data, type: "sign-in" }, headers: await headers() });
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof APIError ? e.message : "Could not send the code. Try again." };
  }
}

export async function verifyLoginCode(rawEmail: string, otp: string): Promise<ActionResult> {
  const parsed = emailSchema.safeParse(rawEmail);
  if (!parsed.success || !/^\d{6}$/.test(otp)) return { ok: false, error: "Enter the 6-digit code." };
  try {
    await auth.api.signInEmailOTP({ body: { email: parsed.data, otp }, headers: await headers() });
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof APIError ? e.message : "That code didn't work." };
  }
}
