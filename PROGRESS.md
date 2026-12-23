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
- **Phase 6 — Session logging:** **built, verified & merged to `main`**
  from `feat/sessions` (2026-12-22; 0 tsc / 0 eslint errors, 10/10 unit
  tests, `next build` green with `experimental.useOffline`, 11/11 interactive
  Chrome CDP checks against Neon `dev` including real offline sync). Awaiting
  owner confirmation on the phone before marking Phase 6 `✅ done`.
- **Phase 7 — Progress charts and goals:** **built, verified & merged to
  `main`** (`70b5646`, 2026-12-23; 0 tsc / 0 eslint errors, all unit tests
  green, `next build` green, live Chrome CDP verification against Neon `dev`
  passing for Activity, 30-day Tasks trend, Weekly goals bars + best streak,
  and Upper/Lower Exercise progression chart). Awaiting owner confirmation on
  the phone before marking Phase 7 `✅ done`.
- **Design v2 (Impeccable prototype port):** **ported, verified & merged to
  `main`** from `feat/design-v2` (2026-12-23; 4px spatial scale, 3-tier radii,
  WCAG AA text/ring/danger tokens, pastel priority borders & `Priority`/`Created`
  dropdown, colored category/priority pills, split checkbox-vs-card-edit,
  Streamlined Train/Active Session/Progress polish; 0 tsc / 0 eslint errors,
  unit tests + `next build` green, live Chrome CDP against Neon `dev` verified
  at `390×844` and `320×568` with 0 overflow and 0 console errors).

- **Progress moved into Today and Train:** built on
  `feat/progress-into-tabs`, **merged to `main`** with the owner's OK
  (2026-12-24). 2 tabs, new Today card, `/tasks/progress`,
  `/train/progress`, exercise dropdown; no database change. tsc, eslint and
  build clean; Chrome checks against Neon `dev` pass at 390, 360 and 320 px.

- **Phase 8 — Calendar, events and reminders:** **planned** (2026-12-24) on
  `feat/calendar`; nothing built yet. 8A = calendar, 8B = push reminders.
  Plan in [docs/roadmap.md](docs/roadmap.md).

> **⏰ Reminder for the owner (from 2026-12-20): confirm the install check**
> (Add to Home Screen, opens full-screen, tab bar clear of the bottom edge)
> on Android or iPhone, then confirm Phase 2 done.

## Active branch & environments

- **Branch:** `feat/calendar` (Phase 8 plan only), off `main` (Phase 7,
  Design v2 and the Progress move merged).
- **Production (`main`):** https://one-percent-cyan.vercel.app · Neon `main`
  (migrated through `0001_intensity_generated` and seeded).
- **Local (`dev`):** `.env.development.local` points `DATABASE_URL` /
  `DATABASE_URL_UNPOOLED` at Neon `dev` (migrated through
  `0001_intensity_generated` and seeded; clean after Phase 6 tests).
- **Vercel previews:** currently share Neon `main` and skip migrations.

## Open blockers & notes

- **Open questions:** Q1–Q4, Q7, Q10–Q14 in [docs/open-questions.md](docs/open-questions.md).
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
2. **Phase 6, Phase 7 & Design v2 phone check** — Test logging a session,
   viewing the progress pages (30-day Tasks trend, Weekly goals bars, Per-exercise
   progression), and checking the Design v2 UI (Today pastel priority groups,
   sort dropdown, split tap-to-edit, Train & Active Session) on the phone at
   https://one-percent-cyan.vercel.app, then confirm Phases 6 & 7 done.
3. **Phase 8** — Owner reviews the plan and answers Q13 (QStash). Then start
   8A.0: check the calendar prototype against Design v2.
