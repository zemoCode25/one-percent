import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  createSessionToken,
  sha256Hex,
  timingSafeEqual,
  verifySessionToken,
} from "./session-token";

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

/** For Server Actions and pages: send signed-out requests to /login. */
export async function requireAuth(): Promise<void> {
  if (!(await isAuthenticated())) redirect("/login");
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
