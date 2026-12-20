import { randomUUID } from "node:crypto";
import { createSerwistRoute } from "@serwist/turbopack";

// The offline page isn't a static asset, so it's added to the precache by
// hand. Its revision changes with every deploy (the commit on Vercel), so a
// new service worker re-fetches it.
const revision = process.env.VERCEL_GIT_COMMIT_SHA ?? randomUUID();

// Builds src/app/sw.ts with esbuild and serves it at /serwist/sw.js.
export const { dynamic, dynamicParams, revalidate, generateStaticParams, GET } =
  createSerwistRoute({
    swSrc: "src/app/sw.ts",
    useNativeEsbuild: true,
    additionalPrecacheEntries: [{ url: "/~offline", revision }],
  });
