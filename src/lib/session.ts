import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getAuth } from "./auth";
import { userTimeZone } from "./day";
import { isAllowedEmail, type AppUser } from "./user";

// Who is signed in. src/proxy.ts only checks that a session cookie exists; the
// session itself is checked here, in every page and Server Action.

/** The signed-in person, or null. Read once per request. */
export const getCurrentUser = cache(async (): Promise<AppUser | null> => {
  // First, so Next knows the page depends on the request and never prerenders
  // it: a build may have no database settings.
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  // Checked every time, so taking an email off the list locks that person out.
  if (!session || !isAllowedEmail(session.user.email)) return null;
  const { id, name, email, image, timezone, weightUnit, billAlerts, streakAlerts } = session.user;
  return {
    id,
    name: name || email,
    email,
    image: image ?? null,
    timeZone: userTimeZone(timezone),
    weightUnit: weightUnit === "lb" ? "lb" : "kg",
    alerts: { bills: billAlerts !== false, streak: streakAlerts !== false },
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
