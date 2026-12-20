import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session-token";

// Password gate (Next 16's "proxy", formerly middleware). An optimistic,
// cookie-only check: signed-out requests go to /login?next=<where they were
// going>. Server Actions also call requireAuth() (src/lib/session.ts),
// because a matcher can miss Server Function POSTs.
export async function proxy(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (await verifySessionToken(token, process.env.APP_PASSWORD)) {
    return NextResponse.next();
  }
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
// the favicon, and the login page itself.
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon\\.ico|manifest\\.webmanifest|serwist/|icons/|~offline|login(?:$|/|\\?)).*)",
  ],
};
