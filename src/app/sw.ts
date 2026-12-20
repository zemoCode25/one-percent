import { defaultCache } from "@serwist/turbopack/worker";
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { Serwist } from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    // Filled in at build time with the list of static assets to precache.
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

// Must match the additionalPrecacheEntries URL in src/app/serwist/[path]/route.ts.
const OFFLINE_URL = "/~offline";

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  // defaultCache: static assets cache-first, pages and data network-first,
  // so the app never shows stale todos or a stale streak while online.
  runtimeCaching: defaultCache,
  // A page navigation that fails (no network, nothing cached) gets the
  // precached offline page instead of the browser's error screen.
  fallbacks: {
    entries: [
      {
        url: OFFLINE_URL,
        matcher: ({ request }) => request.destination === "document",
      },
    ],
  },
});

serwist.addEventListeners();
