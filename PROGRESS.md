# Progress

## Current phase

Phase 1 — Data layer (see `docs/roadmap.md`)

## Status

**In progress.** The Neon `dev` branch exists (created 2026-12-18, parent
`main`, auto-delete never) and `.env.development.local` points at it.
`0000_init` is applied to `dev` and `dev` is seeded; Neon `main` is
still empty. **All Phase 1 items are done; waiting for the owner to confirm
the phase.** Work is on branch `chore/neondb` (pushed).

Phase 0 — Foundation is **done**, confirmed by the owner on 2026-12-16
(`0cc3fff`). All work is on `main` and pushed; `chore/setup` points to the
same commit.

## To-do (prioritised, resume here)

1. ~~**Owner: create the Neon `dev` branch**~~ done 2026-12-18
   - Vercel → Storage → neondb → Open in Neon Console → Branches → New
     branch: name `dev`, parent `main`.
   - Connect → branch `dev`: pooled string → `DATABASE_URL`; pooling off →
     `DATABASE_URL_UNPOOLED`, both in `.env.development.local`. Never paste
     them into chat.
   - Delete `.env.local` (only `VERCEL_OIDC_TOKEN`). From now on never
     `vercel env pull` into `.env.development.local`.
2. ~~**Claude: confirm the swap without printing values.**~~ done: both
   URLs moved to a new host, pooled/direct on the same endpoint. Compare a sha256
   of each URL's hostname (first 12 hex) with the old `main` fingerprint;
   both must differ:
   - old `DATABASE_URL` host-sha `d1d06b8d5548`
   - old `DATABASE_URL_UNPOOLED` host-sha `bcd1b3df05d7`
3. ~~**Migrate `dev`:**~~ done 2026-12-18 (see Completed). `npm run db:migrate` applies `0000_init`; run it
   again → nothing applied. Check 9 tables + 8 enums (scratchpad query) and
   the owner sees them on `dev`, none on `main`. Tick the roadmap item;
   commit + push + PROGRESS.md.
4. ~~**Seed `dev`:**~~ done 2026-12-18 (see Completed). `npm run db:seed` → 16 exercises, 16 program rows (9
   upper, 7 lower), 7 schedule rows, 2 goals. Second run → 0 everywhere.
   Edit one target in `npm run db:studio`, re-seed, value stays. Tick the
   roadmap item; commit + push + PROGRESS.md.
5. **Phase 1 wrap-up:** ask the owner to confirm Phase 1 done; mark the
   roadmap and this file (next: Phase 2); fast-forward `main` to
   `chore/neondb` and push.
6. **Then Phase 2 (app shell).** Includes the production-only
   `db:migrate` in the Vercel build, seeding Neon `main` once on first
   deploy, and an optional `npm run db:status` script (lists which
   migrations the current database has run).

## Completed

### Phase 1 — Data layer (in progress)

- Installed `@neondatabase/serverless` 1.2.2, `drizzle-orm` 0.45.4 and
  `server-only` (dependencies), `drizzle-kit` 0.31.11 (dev). `npm audit`
  unchanged: only the known Serwist `semver` advisory (`aeacde5`).
- Env vars: `vercel env pull .env.development.local` (Development had to be
  enabled for the Neon integration in Vercel first). Verified by name only:
  `DATABASE_URL` and `DATABASE_URL_UNPOOLED` present; file is git-ignored.
- `drizzle.config.ts`, `src/db/schema.ts` (9 tables, 8 enums, checks,
  indexes, matching `docs/schema.md`), `src/db/index.ts` (server-only Neon
  HTTP client), `db:*` npm scripts, and the first migration
  `drizzle/0000_init.sql`. Verified: `tsc --noEmit` and lint clean;
  `drizzle-kit generate` reports 9 tables with the expected column counts;
  generated SQL reviewed against `docs/schema.md`; `drizzle-kit check`
  passes; no connection string in `drizzle/` (`acf802c`).
- Database workflow and insert-only seeding written up in `docs/schema.md`;
  Phase 2 production-migrate item and "Later" preview-branches item added
  to the roadmap (`ac846c1`).
- **Neon `dev` branch** created by the owner (parent `main`, auto-delete
  never); `.env.development.local` swapped to it, `.env.local` deleted.
  Verified by hostname fingerprint: both URLs changed, pooled and direct
  on the same endpoint. The other Vercel-pulled vars in that file
  (`PG*`, `POSTGRES_*`, `NEON_*`, `AWS_*`) still point at `main` or
  unused services; the code reads only `DATABASE_URL` and
  `DATABASE_URL_UNPOOLED`.
- **`0000_init` applied to `dev`** (2026-12-18). Verified with a
  read-only query: `dev` was empty before; after, 9 tables and 8 enums,
  all tables empty, 1 row in `drizzle.__drizzle_migrations`. A second
  `db:migrate` applied nothing (still 1 row).
- Seed script `src/db/seed.ts` + `npm run db:seed` (`tsx` added as a dev
  dependency). Typecheck and lint clean (`be28995`).
- **`dev` seeded** (2026-12-18). First run: 16 exercises, 9 upper + 7
  lower program rows, 7 schedule rows, 2 goals. Second run: 0 everywhere.
  Values checked against the CLAUDE.md seed tables (targets, sections,
  0-based program order, Mon Upper … Sun rest, goals 5 and 35; step 2.5,
  rest 120 s). Edit-survival check: raised Pec Dec's target and removed
  Ab Crunches from the upper program, re-seeded: 0 inserted, both edits
  kept. Then restored to the seed values.

### Phase 0 — Foundation (done)

- Create Next App scaffold; starter page cleaned out (`516ff91`)
- Bare-bones PWA: Serwist via `@serwist/turbopack`, manifest, placeholder
  icons, iOS metadata (`9a73040`). Verified 2026-12-15: `tsc --noEmit`
  clean, `npm run build` passes, production server serves the manifest,
  `/serwist/sw.js` and all icons; lint clean in `src/`. Not yet tested in a
  real browser or on a phone.
- CLAUDE.md updated for the upper/lower gym seed (`eaba003`, `570f0c6`)
- Design canvas, prototype and DESIGN.md switched to the upper/lower gym
  seed (`570f0c6`). Verified: scripts parse, all 12 canvas frames and the
  prototype render headless with the new data.
- Context system: roadmap moved to `docs/roadmap.md`, open questions to
  `docs/open-questions.md`, this file created, session protocol added to
  CLAUDE.md (`dcd5993`)
- Prototype: **Today's plan** on Train (view the day's exercises; skip,
  reorder, add for today only; tap to edit a target) and a **Program**
  editor in the gear settings (edit either split's permanent list on any
  day). Verified headless: rendered all states; sheet stacking, program
  edits leaving today's plan alone, and an Upper session picking up a
  program addition all checked by script.
- Schema redesigned to 9 tables and written up in `docs/schema.md`
  (design only; no code yet). CLAUDE.md, roadmap and DESIGN.md updated to
  match (`c604584`).
- **Next upgraded 16.3.5 → 16.5.1** (with `eslint-config-next`), plus a
  non-breaking `npm audit fix`. Verified 2026-12-16: `tsc --noEmit` clean,
  lint clean in `src/`, `npm run build` passes (service worker bundled, 21
  precache entries), production server returns 200 for `/`, the manifest,
  `/serwist/sw.js` and icons. `npm audit --omit=dev`: the critical Next
  and high `sharp` / `source-map-js` advisories are gone (`be4b7f8`).
- `.claude/settings.local.json` added to `.gitignore`. Verified with
  `git check-ignore`: the local file is ignored, the shared
  `.claude/settings.json` is not (`d0a185d`).
- Deleted the 5 unused Create Next App SVGs from `public/` (Q9 settled).
  Verified: nothing referenced them; `npm run build` passes, precache
  drops from 21 to 16 entries.

## Decisions made

- **Upper/Lower split, Mon start** (Upper, Lower, Upper, Rest, Upper, Lower,
  Rest): the owner's actual routine.
- **Triceps on lower days; curls and abs on upper:** the owner's choice.
- **Exercises store an editable target (sets × reps · kg):** it pre-fills
  the set logger and records progression.
- **Logged weight = the number on the stack:** every exercise is a machine
  or cable.
- **Weight step stored per exercise (`weight_step_kg`):** machine stacks
  have different increments.
- **Calisthenics columns kept but unused:** exercises can return without a
  migration.
- **To-failure is a per-set switch on every exercise, off by default:** no
  exercise needs it on by default any more.
- **`@serwist/turbopack`, not `@serwist/next`:** Next 16 builds with
  Turbopack; the older plugin needs webpack.
- **Service worker served by a route handler at `/serwist/sw.js`:** that's
  how `@serwist/turbopack` works; the response allows scope `/`.
- **Service worker disabled in dev:** avoids debugging stale cached pages.
- **Password gate goes in `src/proxy.ts`:** Next 16 renamed `middleware.ts`.
- **Placeholder app icon** (deep green, lime check): no real icon yet.
- **One roadmap file (`docs/roadmap.md`):** phases are short; the owner
  chose a single file.
- **Two layers for what a session runs:** the program (`program_exercises`,
  permanent, Settings → Program) and today's plan (`session_exercises`,
  today only, Train screen). The owner wants to change today without
  touching the program, and the program on any day.
- **Today's plan is a `planned` `workout_sessions` row:** skips, order and
  additions need storing before a session starts; reusing the sessions table
  avoids a separate plans table.
- **Editing a target from Today's plan is permanent:** targets belong to the
  exercise, not the day.
- **Program edits reach today's plan only if it is untouched:** never
  overwrite choices already made for today.
- **`docs/schema.md` is the detailed schema; CLAUDE.md keeps a summary:**
  full types without bloating CLAUDE.md.
- **Weights as `numeric(6,2)`:** exact for 2.5 / 1 kg steps; read as JS
  numbers via Drizzle's `mode: "number"`.
- **Neon HTTP driver (`drizzle-orm/neon-http`):** recommended for
  serverless. It has no interactive transactions, so writes that must
  succeed together use `db.batch([...])`.
- **Env loaded with `@next/env` in development mode:** drizzle-kit reads the
  same `.env.development.local` Next uses, no extra dotenv setup.
- **Migrations use `DATABASE_URL_UNPOOLED`, the app uses `DATABASE_URL`
  (pooled):** schema changes over a direct connection, app traffic through
  the pooler.
- **Calendar days as `date` in string mode (`YYYY-MM-DD`):** avoids
  timezone shifts when converting to JS `Date`.
- **TS camelCase ↔ Postgres snake_case via `casing: "snake_case"`** in both
  the client and drizzle-kit config.
- **Neon `dev` branch for the laptop, `main` = production only** (owner,
  2026-12-16): local experiments never touch real data; `dev` can be reset
  from `main` to test on a copy of real data.
- **Production migrations run on production deploys only** (owner,
  2026-12-16; wired up in Phase 2): can't ship code that expects a missing
  column; gated on `VERCEL_ENV=production` because previews also point at
  `main`.
- **Seed is insert-only** (owner, 2026-12-16): never overwrites targets,
  program or schedule edited in the app. Programs seed only into an empty
  split so removed exercises don't return. Workflow written up in
  `docs/schema.md` → Seeding / Database workflow.

## Files touched

- `next.config.ts`, `tsconfig.json` (adds `webworker` lib), `package.json`,
  `package-lock.json`, `.gitignore`
- `public/` (starter SVGs removed; only `icons/` remains)
- `src/app/layout.tsx`, `src/app/manifest.ts`, `src/app/sw.ts`,
  `src/app/serwist/[path]/route.ts`
- `public/icons/*`
- `design/app.js`, `design/app.css`, `design/canvas.html`,
  `design/prototype.html`, `design/DESIGN.md`
- `CLAUDE.md`, `docs/roadmap.md`, `docs/open-questions.md`,
  `docs/schema.md`, `PROGRESS.md`
- `drizzle.config.ts`, `src/db/schema.ts`, `src/db/index.ts`,
  `drizzle/0000_init.sql`, `drizzle/meta/*`, `src/db/seed.ts` (Phase 1)

## Ruled out / didn't work

- `@serwist/next`: webpack plugin; fails or forces `--webpack` under Next 16.
- Vercel/Neon quickstart steps 4–5 (`CREATE TABLE` in the Neon SQL Editor,
  raw `sql(...)` in a server action, a `comments` demo table): break the
  "no raw SQL, Drizzle migrations only" rule. Tables come from
  `drizzle-kit` migrations built from `docs/schema.md`.
- next-pwa: superseded by Serwist (CLAUDE.md).
- Vercel deployment protection for the password: breaks the service worker
  and install prompt (CLAUDE.md).
- Caching pages aggressively in the service worker: the app would show a
  stale streak and todo list.
- Program editing only from Today's plan: you couldn't change Upper on a
  Lower day. Moved permanent edits to Settings → Program.
- A fixed exercise list per split via `exercises.group` alone: can't
  reorder, remove or share an exercise between splits.

## Open questions / blockers

- Q1–Q7, Q10–Q12 in `docs/open-questions.md`
- **Remaining `npm audit` advisory (moderate):** `semver` inside
  `@serwist/turbopack`, no fix available yet. Build-time only; re-check
  when Serwist updates
- **Neon `main` is still empty** until the first production deploy
  (Phase 2), which migrates it and seeds it once
- **Vercel preview deployments get their own Neon branch automatically**
  (the Neon console says so, seen 2026-12-18). The docs assumed previews
  point at `main`; verify in Phase 2 and correct `docs/schema.md` /
  roadmap. The production-only migrate gate stays as a safeguard
- **`next start` locally won't see the database:** `.env.development.local`
  is only loaded in dev; local production-mode testing will need the `dev`
  branch URLs in `.env.production.local` (never `main`'s)
- **`.env.development.local` still has ~24 Vercel-pulled vars for `main`**
  (`POSTGRES_URL`, `PGHOST`, …) and unused services. Our code reads only
  `DATABASE_URL`/`DATABASE_URL_UNPOOLED` (`dev`). Recommended: owner trims
  the file to those two lines so nothing local can reach `main`
- **`neon_auth` schema** (9 tables) exists on `main` and `dev`, from Neon
  Auth enabled by the Vercel integration. Not ours, unused; noted in
  `docs/schema.md`
- **App name:** the code uses "onepercent"; DESIGN.md calls it "Daily"
- **Default weekly workout goal:** the prototype uses 5 (matches the
  schedule); not confirmed for the seed
- **Moving an exercise across a section** (e.g. Lat Pulldown above Incline
  Curls) makes headings read Push, Pull, Push. Accepted for now; drag
  between headings was left out to keep it simple

## Next step

To-do step 5: the owner confirms Phase 1 is done; then mark it in the
roadmap and here, fast-forward `main` to `chore/neondb` and push.
