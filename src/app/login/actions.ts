"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { TIMEZONE_COOKIE, getAuth } from "@/lib/auth";
import { isTimeZone } from "@/lib/day";
import { safeNext } from "./safe-next";

export type SignInState = { failed: true } | undefined;

/** Off to Google. The first sign-in with an account also creates it. */
export async function signInWithGoogle(_prev: SignInState, form: FormData): Promise<SignInState> {
  const timeZone = form.get("timeZone");
  if (typeof timeZone === "string" && isTimeZone(timeZone)) {
    // Read when Google sends the person back (src/lib/auth.ts).
    (await cookies()).set(TIMEZONE_COOKIE, timeZone, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 15,
    });
  }
  let url: string | undefined;
  try {
    const result = await getAuth().api.signInSocial({
      body: { provider: "google", callbackURL: safeNext(form.get("next")), errorCallbackURL: "/login" },
      headers: await headers(),
    });
    url = result.url;
  } catch (error) {
    console.error("[auth] starting Google sign-in failed", error);
  }
  if (!url) return { failed: true };
  redirect(url);
}
