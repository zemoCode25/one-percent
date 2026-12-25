# Progress

Live session handoff. Keep this file short (current state, blockers, next
steps). Completed phase history lives in [docs/history.md](docs/history.md);
long-lived decisions and ruled-out ideas live in
[docs/decisions.md](docs/decisions.md); the phase checklist lives in
[docs/roadmap.md](docs/roadmap.md).

## Current status

- **Phases done & confirmed on phone:** Phase 0 (`0cc3fff`), Phase 1
  (`523dd08`), Phase 3 (`15ebeb2`), Phase 3 follow-up edit task (`959a0be`),
  Phase 4 (`ab7db22`), Phase 5 (`fe3f9ac`), Phase 11
  (`5162782`).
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

- **Phase 8A — Calendar:** **built, verified and merged to `main`** from
  `feat/calendar` with the owner's OK (2026-12-25). Awaiting the owner's phone
  check before marking it done. 29/29 unit tests,
  tsc, eslint and `next build` clean; Chrome checks against Neon `dev` pass at
  390, 360 and 320 px, plus a run against the production build.
- **Phase 8A follow-up fixes:** merged to `main` from `fix/calendar-review`
  and deployed (`debfda2`, 2026-12-25; 39/39 unit tests, tsc, eslint and
  `next build` clean).
  - Sheets no longer jump when the Android keyboard opens (`499977b`):
    **confirmed by the owner on their phone.** iOS keeps vaul's own keyboard
    handling and is untested.
  - Overdue tasks stay in Up next, late-night events get a suggested time that
    hasn't passed, repeated calendar link parameters are read the same way
    everywhere, and the screen refreshes when the day changes. Awaiting the
    owner's phone check.
  - Three corrections from `fix/calendar-review-followup`, also merged and
    deployed (`6df5932`): a task finished in its own sheet still shows as done
    past midnight, a 23:30 event gets its full hour back when moved, and a
    missing `APP_TIMEZONE` no longer breaks the build or hides the tab bar.
- **Phase 10 — Accounts (Google sign-in):** 10.1 to 10.3 built on
  `feat/multi-user`, **merged to `main` and deployed** (`eb88836`, 2026-12-26). Google sign-in,
  Profile, starter data for new accounts, no more `APP_PASSWORD`. Unit tests,
  tsc, eslint, `next build` and the two-user test pass; so does a Chrome run of
  the production build with Google's token reply faked. The owner's
  real Google sign-in worked locally. Production data is identical before and
  after. The owner
  has signed in live from an Android phone. **Still to do:** the second
  person's first sign-in (no account yet on 2026-12-26), then ask the owner to
  confirm the phase. Neon `multi-user` is deleted; `APP_PASSWORD` is unused but still in Vercel (the owner has to approve removing it).
  Delete Neon `backup-before-accounts-2026-12-26` after about a week,
  with the owner's OK.
- **Phase 8B — Push reminders:** **skipped** by the owner (2026-12-25). The plan
  stays in [docs/roadmap.md](docs/roadmap.md); don't start it without asking.

- **Phase 9 — Task timeframes, bills, more repeats:** **built, verified,
  merged to `main` and deployed** from `feat/bills-app` with the owner's OK
  (`d6190b9`, 2026-12-26). Awaiting the owner's phone check. 65/65 unit tests, tsc,
  eslint and `next build` clean; Chrome checks of the production build against
  Neon `dev` pass at 390, 360 and 320 px. Migration `0003_bills_and_repeats`
  (additive) is on Neon `dev` and production.

- **Phase 12 — Create your own exercises:** **merged to `main` and deployed**
  from `feat/create-exercise` with the owner's OK (`10a7f8b`, 2026-12-26).
  Awaiting the owner's phone check. No migration. 83/83 unit tests, tsc,
  eslint, `next build` and the two-user test pass; Chrome run of the production
  build against Neon `dev` passes for all three add lists at 390 px, form also
  at 320 px.

> **⏰ Reminder for the owner (from 2026-12-20): confirm the install check**
> (Add to Home Screen, opens full-screen, tab bar clear of the bottom edge)
> on Android or iPhone, then confirm Phase 2 done.

## Active branch & environments

- **Branch:** `feat/create-exercise` (Phase 12) is merged. `feat/rest-timer` (Phase 11) is merged. `feat/bills-app` (Phase 9 app build) is merged.
  `feat/multi-user` (Phase 10) is merged. `feat/calendar`, `fix/calendar-review` and
  `fix/calendar-review-followup` are merged.
- **Production (`main`):** https://one-percent-cyan.vercel.app · Neon `main`
  (migrated through `0006_optional_target_weight` and seeded).
- **Local (`dev`):** `.env.development.local` points `DATABASE_URL` /
  `DATABASE_URL_UNPOOLED` at Neon `dev` (migrated through
  `0006_optional_target_weight` and seeded; test rows removed after the Phase 9 checks).
- **Vercel previews:** currently share Neon `main` and skip migrations.

## Open blockers & notes

- **Open questions:** Q1–Q4, Q7, Q10–Q14 in [docs/open-questions.md](docs/open-questions.md).
- **`.env.development.local` hygiene (optional):** still contains extra
  Vercel-pulled vars (`PG*`, `POSTGRES_*`); app code reads only `DATABASE_URL`
  and `DATABASE_URL_UNPOOLED` (`dev`). Owner can trim to those two +
  `APP_TIMEZONE` and the names in `.env.example`.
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

- **Phase 12 phone check:** create an exercise from Train and log a set with it,
  then confirm Phase 12 done.

0. **Phase 9 phone check:** add a bill, pay it, try a timeframe and a daily task,
   then confirm Phase 9 done. Phase 10 should merge `main` before writing
   its own migration, or both create `0003`.
1. **Owner: Phase 2 install check** — Add to Home Screen on Android or iPhone,
   verify standalone launch and bottom tab-bar clearance, then confirm Phase 2
   done.
2. **Phase 6, Phase 7 & Design v2 phone check** — Test logging a session,
   viewing the progress pages (30-day Tasks trend, Weekly goals bars, Per-exercise
   progression), and checking the Design v2 UI (Today pastel priority groups,
   sort dropdown, split tap-to-edit, Train & Active Session) on the phone at
   https://one-percent-cyan.vercel.app, then confirm Phases 6 & 7 done.
3. **Phase 8A phone check** — Add, edit and delete one-off and repeating events,
   look at all four views, check a task off from the calendar, and look at the
   follow-up fixes above (the keyboard fix is already confirmed). Then confirm
   Phase 8A done. Checks for the fixes:
   - [ ] Let a timed task go past its due time with nothing else left today: Up
         next shows it as "Overdue".
   - [ ] Tap + on the calendar after 23:30: it suggests tomorrow at 0:00.
   - [ ] Leave the app open overnight: in the morning it shows the new day
         without a manual reload.
