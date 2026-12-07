import "server-only";
import { cookies } from "next/headers";
import { db } from "@/db";
import { emails } from "@/db/schema";

export const INBOX_COOKIE = "ko_inbox";

// per-browser inbox id, so /demo/inbox only shows your own mail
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
    // can't set cookies outside actions/route handlers. fine, the mail still has userId
  }
  return id;
}

// fake mailer, saves to the db instead of sending. swap in Resend for real email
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
