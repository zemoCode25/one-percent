// Runs on Vercel before `next build` (vercel.json → `npm run build:vercel`).
//
// Production only: apply pending Drizzle migrations to the production
// database, then seed it if (and only if) it is empty. Preview builds skip
// both: previews share production's DATABASE_URL (one value for Preview and
// Production in the Neon integration), so migrating a preview would apply
// unmerged schema to production. If migrations fail, the build fails and the
// previous deployment stays live.
//
// Staging is a second Vercel project whose production branch is `staging`, so
// it runs all of this too, against its own database. It has APP_ENV=staging and
// refuses to run against the live one.
//
// It logs a short fingerprint of each database host (sha256, 12 hex chars;
// never the URL) so build logs show which database a build talked to.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import path from "node:path";

const env = process.env.VERCEL_ENV ?? "local";
const isStaging = process.env.APP_ENV === "staging";
// The live database's hosts (pooled, direct), as fingerprint() prints them.
const LIVE_DB_FINGERPRINTS = ["d1d06b8d5548", "bcd1b3df05d7"];

function fingerprint(name: string): string {
  const value = process.env[name];
  if (!value) return "unset";
  try {
    return createHash("sha256").update(new URL(value).hostname).digest("hex").slice(0, 12);
  } catch {
    return "invalid-url";
  }
}

// Run a locally installed CLI with this Node binary: no shell, no npx lookup.
function run(label: string, bin: string, args: string[]): void {
  console.log(`[predeploy] $ ${label} ${args.join(" ")}`);
  const result = spawnSync(process.execPath, [path.join("node_modules", bin), ...args], {
    stdio: "inherit",
  });
  if (result.status !== 0) {
    console.error(`[predeploy] failed (exit ${result.status ?? "signal"}): ${label} ${args.join(" ")}`);
    process.exit(result.status ?? 1);
  }
}

console.log(
  `[predeploy] VERCEL_ENV=${env}${isStaging ? " (staging)" : ""} · db host fingerprints: ` +
    `DATABASE_URL=${fingerprint("DATABASE_URL")} DATABASE_URL_UNPOOLED=${fingerprint("DATABASE_URL_UNPOOLED")}`,
);

if (isStaging && ["DATABASE_URL", "DATABASE_URL_UNPOOLED"].some((name) => LIVE_DB_FINGERPRINTS.includes(fingerprint(name)))) {
  console.error("[predeploy] staging points at the live database; refusing to continue");
  process.exit(1);
}

if (env !== "production") {
  console.log("[predeploy] not a production build: skipping migrations and seed");
  process.exit(0);
}

// Fail fast: without these a deploy would ship an app nobody can sign in to.
const missing = ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "BETTER_AUTH_SECRET", "BETTER_AUTH_URL"].filter(
  (name) => !process.env[name],
);
if (missing.length > 0) {
  console.error(`[predeploy] production build without ${missing.join(", ")}; set in Vercel → Settings → Environment Variables`);
  process.exit(1);
}

// Same for APP_TIMEZONE: src/lib/day.ts throws without it, so every page
// that needs "today" would fail at runtime.
if (!process.env.APP_TIMEZONE) {
  console.error("[predeploy] production build without APP_TIMEZONE (an IANA name such as Asia/Manila)");
  process.exit(1);
}

// Whose account gets the data from before there were accounts.
if (!process.env.OWNER_EMAIL) {
  console.error("[predeploy] production build without OWNER_EMAIL");
  process.exit(1);
}

if (!process.env.DATABASE_URL_UNPOOLED && !process.env.DATABASE_URL) {
  console.error("[predeploy] production build without DATABASE_URL(_UNPOOLED); refusing to continue");
  process.exit(1);
}

run("tsx", "tsx/dist/cli.mjs", ["scripts/migrate-accounts.ts"]);
run("tsx", "tsx/dist/cli.mjs", ["src/db/seed.ts", "--if-empty"]);
console.log("[predeploy] database ready");
