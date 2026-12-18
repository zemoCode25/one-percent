"use server";

import { redirect } from "next/navigation";
import { appPassword, checkPassword, startSession } from "@/lib/session";
import { safeNext } from "./safe-next";

export type LoginState = { error: string } | undefined;

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  if (!appPassword()) {
    return { error: "Sign-in isn't set up: APP_PASSWORD is missing on the server." };
  }
  const password = formData.get("password");
  if (typeof password !== "string" || !(await checkPassword(password))) {
    // A short pause makes guessing slower. Not real rate limiting.
    await new Promise((resolve) => setTimeout(resolve, 800));
    return { error: "That password isn't right." };
  }
  await startSession();
  redirect(safeNext(formData.get("next")));
}
