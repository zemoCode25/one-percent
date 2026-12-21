# Progress

Live session handoff. Keep this file short (current state, blockers, next
steps). Completed phase history lives in [docs/history.md](docs/history.md);
long-lived decisions and ruled-out ideas live in
[docs/decisions.md](docs/decisions.md); the phase checklist lives in
[docs/roadmap.md](docs/roadmap.md).

## Current status

- **Phases done & confirmed on phone:** Phase 0 (`0cc3fff`), Phase 1
  (`523dd08`), Phase 3 (`15ebeb2`), Phase 3 follow-up edit task (`959a0be`),
  Phase 4 (`ab7db22`), Phase 5 (`fe3f9ac`).
- **Phase 2 — App shell:** live at https://one-percent-cyan.vercel.app
  (`ba79ce8`); **1 item left**: Home Screen install check.
- **Phase 6 — Session logging:** **built & verified** on branch
  `feat/sessions` (2026-12-22, pushed to `origin/feat/sessions`; 0 tsc /
  0 eslint errors, 10/10 unit tests, `next build` green with
  `experimental.useOffline`, 11/11 interactive Chrome CDP checks against Neon
  `dev` including real offline sync). Awaiting merge/deploy to `main` and
  owner confirmation on the phone.
- **Next after Phase 6:** Phase 7 — Progress charts and goals.

> **⏰ Reminder for the owner (from 2026-12-20): confirm the install check**
> (Add to Home Screen, opens full-screen, tab bar clear of the bottom edge)
> on Android or iPhone, then confirm Phase 2 done.

## Active branch & environments

- **Branch:** `feat/sessions` (branched from `main` at `9c94fab`; Phase 6 +
  context-centralization commits pushed to `origin/feat/sessions`).
- **Production (`main`):** https://one-percent-cyan.vercel.app · Neon `main`
  (migrated through `0001_intensity_generated` and seeded).
- **Local (`dev`):** `.env.development.local` points `DATABASE_URL` /
  `DATABASE_URL_UNPOOLED` at Neon `dev` (migrated through
  `0001_intensity_generated` and seeded; clean after Phase 6 tests).
- **Vercel previews:** currently share Neon `main` and skip migrations.

## Open blockers & notes

- **Open questions:** Q1–Q7, Q10–Q12 in [docs/open-questions.md](docs/open-questions.md).
- **App password:** `APP_PASSWORD` is in `.env.development.local` and Vercel
  (Production, Preview). Changing it in both + redeploying signs out all
  devices.
- **`.env.development.local` hygiene (optional):** still contains extra
  Vercel-pulled vars (`PG*`, `POSTGRES_*`); app code reads only `DATABASE_URL`
  and `DATABASE_URL_UNPOOLED` (`dev`). Owner can trim to those two +
  `APP_PASSWORD` + `APP_TIMEZONE`.
- **`next start` locally:** Next only loads `.env.development.local` in dev;
  local production-mode testing needs `dev` URLs in env or
  `.env.production.local` (never `main`'s).
- **`neon_auth` schema:** 9 unused tables created by the Vercel/Neon
  integration on both branches; leave untouched.
- **Remaining `npm audit` advisory (moderate):** build-time `semver` inside
  `@serwist/turbopack` (no upstream fix yet).
- **Known minor UX notes:** code calls the app "onepercent" while `DESIGN.md`
  calls it "Daily"; moving an exercise across Push/Pull sections can split
  headings (accepted for now).

## Next steps

1. **Owner: Phase 2 install check** — Add to Home Screen on Android or iPhone,
   verify standalone launch and bottom tab-bar clearance, then confirm Phase 2
   done.
2. **Phase 6 wrap-up** — Commit `feat/sessions`, merge to `main` / deploy to
   Vercel, test logging a full Upper session on the phone (including Repeat
   Last Set, minimize/resume, and Finish Session ticking the streak), then
   confirm Phase 6 done.
3. **Phase 7 — Progress charts and goals** — 30-day tasks trend, weekly goals
   (resolve Q7: rings vs. bars), and per-exercise progression chart.
