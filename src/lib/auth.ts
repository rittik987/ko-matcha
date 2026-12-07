import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { emailOTP } from "better-auth/plugins";
import { db } from "@/db";
import { account, session, user, verification } from "@/db/schema";
import { otpEmail, welcomeEmail } from "@/server/email-templates";
import { sendEmail } from "@/server/mail";

/** "priya.sharma@x.com" → "Priya Sharma" */
export function nameFromEmail(email: string) {
  const local = email.split("@")[0].replace(/[._-]+/g, " ").replace(/\d+/g, "").trim();
  return local ? local.replace(/\b\w/g, (c) => c.toUpperCase()) : "Friend";
}

const google =
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? { clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET }
    : undefined;

export const googleEnabled = Boolean(google);

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, { provider: "pg", schema: { user, session, account, verification } }),

  user: {
    additionalFields: {
      role: { type: "string", input: false, defaultValue: "customer" },
      isDemo: { type: "boolean", input: false, defaultValue: false },
    },
  },

  // Passwords exist only for seeded/demo accounts (used by the one-click demo logins).
  // Public password sign-up is off; real visitors use an email code or Google.
  emailAndPassword: { enabled: true, disableSignUp: true },

  socialProviders: google ? { google } : {},

  session: {
    expiresIn: 60 * 60 * 24 * 7,
    cookieCache: { enabled: true, maxAge: 60 * 5 },
  },

  rateLimit: { enabled: true, window: 60, max: 30 },

  databaseHooks: {
    user: {
      create: {
        // Email-code sign-ups arrive without a name: derive one from the address.
        before: async (u) => ({ data: { ...u, name: u.name?.trim() || nameFromEmail(u.email) } }),
        after: async (u) => {
          const { subject, html } = welcomeEmail(u.name);
          await sendEmail({ to: u.email, subject, html, kind: "welcome", userId: u.id });
        },
      },
    },
  },

  plugins: [
    emailOTP({
      otpLength: 6,
      expiresIn: 600,
      allowedAttempts: 5,
      async sendVerificationOTP({ email, otp }) {
        const { subject, html } = otpEmail(otp);
        await sendEmail({ to: email, subject, html, kind: "otp" });
      },
    }),
    nextCookies(), // must stay last: lets Server Actions set auth cookies
  ],
});

export type Session = typeof auth.$Infer.Session;
