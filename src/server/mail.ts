import "server-only";
import { cookies } from "next/headers";
import { db } from "@/db";
import { emails } from "@/db/schema";

export const INBOX_COOKIE = "ko_inbox";

/**
 * Anonymous per-browser inbox id. Every email "sent" while this browser is acting is
 * tagged with it, so /demo/inbox only shows that visitor's own mail.
 */
export async function getInboxId({ create = false } = {}) {
  const jar = await cookies();
  const existing = jar.get(INBOX_COOKIE)?.value;
  if (existing || !create) return existing ?? null;
  const id = crypto.randomUUID();
  try {
    jar.set(INBOX_COOKIE, id, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  } catch {
    // Not in a Server Action / Route Handler — cookie can't be set; mail is still tied to userId.
  }
  return id;
}

/**
 * Demo mailer: stores the message for the in-app inbox instead of delivering it.
 * (Swap the body for Resend's API to send real email.)
 */
export async function sendEmail(input: {
  to: string;
  subject: string;
  kind: string;
  html: string;
  userId?: string | null;
}) {
  const inboxId = await getInboxId({ create: true });
  await db.insert(emails).values({ ...input, userId: input.userId ?? null, inboxId });
}
