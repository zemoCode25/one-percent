import type { Metadata } from "next";
import { RetryButton } from "./retry-button";

export const metadata: Metadata = { title: "Offline" };

// Offline fallback. Precached by the service worker (src/app/serwist route)
// and served for any page navigation that fails with no network and no
// cached copy. Static, reads no data, and is outside the sign-in check
// (src/proxy.ts), so the service worker can fetch it at install time.
export default function OfflinePage() {
  return (
    <main className="flex flex-1 flex-col justify-center px-gutter pt-[env(safe-area-inset-top)] pb-[calc(env(safe-area-inset-bottom)+48px)]">
      <p className="text-eyebrow text-muted-foreground uppercase">No connection</p>
      <h1 className="mt-2 text-title">You&rsquo;re offline</h1>
      <p className="mt-3 mb-8 text-meta text-muted-foreground">
        This page isn&rsquo;t saved on your phone yet. Pages you&rsquo;ve opened recently still work
        offline; this one will load once you&rsquo;re back online.
      </p>
      <RetryButton />
    </main>
  );
}
