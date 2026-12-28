// Vercel's Ignored Build Step (vercel.json → ignoreCommand): exit 1 builds,
// exit 0 skips. Only production builds run: `main` in the live project,
// `staging` in the staging one. Previews would use the live database.
//
// A file, not a one-liner: with `[ "$VERCEL_ENV" != "production" ]` in
// vercel.json, Vercel cancelled pushes to `staging` without running it.
const env = process.env.VERCEL_ENV;
const build = env === "production";
console.log(`[skip-build] VERCEL_ENV=${env}: ${build ? "building" : "skipping"}`);
process.exit(build ? 1 : 0);
