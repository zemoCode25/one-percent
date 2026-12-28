import "server-only";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { and, eq, isNull } from "drizzle-orm";
import { cookies } from "next/headers";
import { getDb } from "@/db";
import * as schema from "@/db/schema";
import { createStarter } from "@/db/starter";
import { isTimeZone } from "./day";
import { isAllowedEmail } from "./user";

/** The browser's timezone, kept while the person is away at Google. */
export const TIMEZONE_COOKIE = "op_tz";

function createAuth() {
  return betterAuth({
    // Secret and address come from BETTER_AUTH_SECRET and BETTER_AUTH_URL.
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema: {
        user: schema.users,
        session: schema.authSessions,
        account: schema.authAccounts,
        verification: schema.authVerifications,
      },
    }),
    socialProviders: {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID ?? "",
        clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
        prompt: "select_account", // lets someone switch accounts after signing out
      },
    },
    user: {
      additionalFields: {
        timezone: { type: "string", required: false, input: false },
        weightUnit: { type: "string", required: false, input: false },
        billAlerts: { type: "boolean", required: false, input: false },
        streakAlerts: { type: "boolean", required: false, input: false },
      },
      validateUserInfo: ({ user }) => (isAllowedEmail(user.email) ? undefined : { error: "not_invited" }),
    },
    // The owner's account exists before their first Google sign-in (scripts/
    // migrate-accounts.ts); linking fills in their name and photo.
    account: { accountLinking: { updateUserInfoOnLink: true } },
    session: { expiresIn: 60 * 60 * 24 * 180 }, // 180 days: an installed PWA
    // One query for the session and its user instead of two, on every page and action.
    advanced: { database: { joins: true } },
    databaseHooks: {
      session: {
        create: {
          // Before the session exists, so nobody lands on a half-made account:
          // if this fails, sign-in fails and trying again repeats it.
          before: async (session) => {
            try {
              await prepareAccount(session.userId);
            } catch (error) {
              console.error("[auth] preparing the account failed", error);
              throw new APIError("INTERNAL_SERVER_ERROR", { code: "setup_failed", message: "Setup failed" });
            }
          },
        },
      },
    },
    onAPIError: { errorURL: "/login" },
    telemetry: { enabled: false },
    plugins: [nextCookies()], // must be last
  });
}

async function prepareAccount(userId: string): Promise<void> {
  const db = getDb();
  const timezone = (await cookies()).get(TIMEZONE_COOKIE)?.value;
  if (timezone && isTimeZone(timezone)) {
    await db
      .update(schema.users)
      .set({ timezone })
      .where(and(eq(schema.users.id, userId), isNull(schema.users.timezone)));
  }
  await createStarter(db, userId);
}

let instance: ReturnType<typeof createAuth> | undefined;

/** Created on first use, like getDb(): a build may have no settings. */
export function getAuth() {
  instance ??= createAuth();
  return instance;
}
