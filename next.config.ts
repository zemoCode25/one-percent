import type { NextConfig } from "next";
import { withSerwist } from "@serwist/turbopack";

// Baseline hardening for a private app. HSTS comes from Vercel.
// No Content-Security-Policy yet: Next's inline scripts need nonces, which
// would make every page dynamic; revisit if third-party scripts ever appear.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
  // Private app: keep every URL out of search engines.
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    // Retry failed Server Actions (e.g. logSet in bad gym signal) and expose
    // useOffline() from next/offline for an "offline, will sync" status state.
    useOffline: true,
    // Going back to a tab within 30 seconds shows it from memory instead of
    // asking the server again. Every write and router.refresh() clears it.
    staleTimes: { dynamic: 30 },
  },
  async redirects() {
    // The Progress tab was split into /tasks/progress and /train/progress.
    return [{ source: "/progress", destination: "/train/progress", permanent: false }];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default withSerwist(nextConfig);
