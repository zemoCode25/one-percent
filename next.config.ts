import type { NextConfig } from "next";
import { withSerwist } from "@serwist/turbopack";

// Baseline hardening for a private, single-user app. HSTS comes from Vercel.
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
