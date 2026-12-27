import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

// Sends signed-out requests to /login?next=<where they were going> (Next 16's
// "proxy", formerly middleware). Only looks for a session cookie, which anyone
// can fake: pages and Server Actions check the session itself with
// requireAuth() (src/lib/session.ts).
export function proxy(request: NextRequest) {
  if (getSessionCookie(request)) return NextResponse.next();
  const login = request.nextUrl.clone();
  login.pathname = "/login";
  login.search = "";
  const next = request.nextUrl.pathname + request.nextUrl.search;
  if (next !== "/") login.searchParams.set("next", next);
  return NextResponse.redirect(login);
}

// Everything except what must load signed out: Next's static files, the
// PWA's manifest, service worker and icons (install and the service worker
// break if these redirect), the offline page the service worker precaches,
// the favicon, Better Auth's endpoints and the login page itself. The two
// reminder endpoints are called by QStash and Vercel's cron, and check their
// own proof.
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon\\.ico|manifest\\.webmanifest|serwist/|icons/|~offline|api/auth/|api/reminders/(?:send|plan)$|login(?:$|/|\\?)).*)",
  ],
};
