import "server-only";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { appTimeZone, isTimeZone } from "./day";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  createSessionToken,
  sha256Hex,
  timingSafeEqual,
  verifySessionToken,
} from "./session-token";
import { ownerEmail, type AppUser } from "./user";

// Server-side helpers for the password gate. src/proxy.ts redirects
// signed-out requests, but Server Actions are POSTs a proxy matcher can miss,
// so every Server Action that reads or writes data calls requireAuth() too.

/** The password from the environment; unset means nobody can sign in. */
export function appPassword(): string | undefined {
  return process.env.APP_PASSWORD || undefined;
}

export async function checkPassword(input: string): Promise<boolean> {
  const expected = appPassword();
  if (!expected) return false;
  // Hash both sides so the comparison is constant-time and length-independent.
  return timingSafeEqual(await sha256Hex(input), await sha256Hex(expected));
}

export async function isAuthenticated(): Promise<boolean> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return verifySessionToken(token, appPassword());
}

/**
 * Who is signed in, or null. Read once per request. Until Google sign-in
 * replaces the password (Phase 10.3), a valid password cookie means the owner.
 */
export const getCurrentUser = cache(async (): Promise<AppUser | null> => {
  if (!(await isAuthenticated())) return null;
  const [row] = await getDb()
    .select({ id: users.id, timezone: users.timezone, weightUnit: users.weightUnit })
    .from(users)
    .where(eq(users.email, ownerEmail()));
  if (!row) throw new Error("No user has the OWNER_EMAIL address; run `npm run db:migrate`");
  return {
    id: row.id,
    timeZone: row.timezone && isTimeZone(row.timezone) ? row.timezone : appTimeZone(),
    weightUnit: row.weightUnit,
  };
});

/**
 * For Server Actions and pages: the signed-in user, or off to /login. Every
 * query filters by this user's id; an id sent by the client is never enough.
 */
export async function requireAuth(): Promise<AppUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function startSession(): Promise<void> {
  const secret = appPassword();
  if (!secret) throw new Error("APP_PASSWORD is not set");
  (await cookies()).set(SESSION_COOKIE, await createSessionToken(secret), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}
