# Progress

Live session handoff. Keep this file short (current state, blockers, next
steps). Completed phase history lives in [docs/history.md](docs/history.md);
long-lived decisions and ruled-out ideas live in
[docs/decisions.md](docs/decisions.md); the phase checklist lives in
[docs/roadmap.md](docs/roadmap.md).

## Current status

- **Phases done & confirmed by the owner:** Phases 0 to 7, 8A, 9, 10, 11, 13, 15 and 16,
  the edit-task follow-up and Design v2. Hashes and dates are in
  [docs/roadmap.md](docs/roadmap.md), details in
  [docs/history.md](docs/history.md).
- **Phase 17 — Workout records and sharing:** asked for by the owner on 2026-12-30.
  Workout records screen behind Training progress, and a picture of a workout (best set
  only, the owner's choice) or of the personal records to download or share. Since
  2026-12-31 also an animated result after Finish. **Merged to `main` to deploy** with the owner's
  OK (2026-12-31). Awaiting their phone check. No migration. tsc, eslint, 161 unit
  tests, `next build` and the two-user test pass; Chrome run of the production build
  against Neon `dev` passes (390 and 320 px, dark purple, empty account, offline,
  downloads). Not checked: the share menu on a real phone.
- **Phase 14 — Color themes:** asked for by the owner on 2026-12-28. Green, purple,
  yellow and red, each light, dark or following the phone, under Profile →
  Customization. The owner tried it on staging, asked for the app to be made faster,
  and OK'd the merge: **merged to `main`** (2026-12-28). No migration. Checked with the production build in Chrome: 14 screens in all
  8 themes with no low-contrast text, no flash on load, offline and sign-in pages
  themed. Not checked: the status bar on a real phone. The splash screen stays light
  (one per app, from the manifest).
  Speed, from a laptop against Neon `dev`: Today 1.14 s → 0.60 s, Train 1.12 s →
  0.58 s; back to a tab within 30 seconds about 10–40 ms. Awaiting the owner's
  phone check.
- **Phase 8B — Reminders and the workout notification:** asked for by the owner on
  2026-12-27, with bill alerts, a streak nudge and iPhone support added on
  2026-12-28; **merged to `main` and deployed** with the
  owner's OK (`423b2c1`, 2026-12-28). Awaiting the owner's phone check. 106 unit
  tests, tsc, eslint, `next build`, the two-user test (114 checks) and Chrome runs
  of the production build against Neon `dev` pass. In production: migrations
  applied, unsigned calls refused, the daily plan runs (0 to queue so far). Not
  checked: a queued reminder reaching a real phone.
- **Phase 8B — rest countdown in the notification:** asked for by the owner on
  2026-12-28 after seeing the notification on their phone. With it, the set logger
  fits narrow phones (320 px up) and its buttons stay above the rest bar. **Merged
  to `main` to deploy** with the owner's OK (2026-12-28). Awaiting their phone
  check. Checked in Chrome with the production
  build: up 57 ms after logging a set, 42 of 42 seconds counted, 37 with the app
  hidden. Not checked: how long Android keeps it counting on a locked phone.
- **Phase 12 — Create your own exercises:** **merged to `main` and deployed**
  from `feat/create-exercise` with the owner's OK (`10a7f8b`, 2026-12-26).
  Awaiting the owner's phone check. No migration. 83/83 unit tests, tsc,
  eslint, `next build` and the two-user test pass; Chrome run of the production
  build against Neon `dev` passes for all three add lists at 390 px, form also
  at 320 px.

## Active branch & environments

- **Branch:** none active. `feat/workout-records` (Phase 17) is merged. `feat/loading-screens` (Phase 16) is merged. `feat/progress-insights` (Phase 15) is merged. `feat/themes` (Phase 14) is merged. `feat/staging` (Phase 13) is merged. `feat/reminders` (Phase 8B) is merged. `feat/create-exercise` (Phase 12) is merged. `feat/rest-timer` (Phase 11) is merged. `feat/bills-app` (Phase 9 app build) is merged.
  `feat/multi-user` (Phase 10) is merged. `feat/calendar`, `fix/calendar-review` and
  `fix/calendar-review-followup` are merged.
- **Production (`main`):** https://one-percent-cyan.vercel.app · Neon `main`
  (migrated through `0008_automatic_alerts` and seeded).
- **Local (`dev`):** `.env.development.local` points `DATABASE_URL` /
  `DATABASE_URL_UNPOOLED` at Neon `dev` (migrated through
  `0008_automatic_alerts` and seeded; temporary test users removed).
- **Staging (`staging`):** https://one-percent-staging.vercel.app · Neon `staging`
  (made from `dev`, migrated through `0008_automatic_alerts`).
- **Vercel previews:** not built (`scripts/skip-build.mjs`). Branches from before
  Phase 13 still build them, against Neon `main`.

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

0. **Phase 17 (owner):** on the live app, finish a workout and share it from the phone, then confirm
   Phase 17 done.
0. **Phase 14 (owner):** on the live app, pick a theme, close the app and reopen it,
   then confirm Phase 14 done.
1. **Phase 8B (owner):**
   - [ ] Try the reminders in `design/prototype.html`.
   - [x] Upstash account made; all seven values are in Vercel **Production**
         (2026-12-28; token and signing keys checked against QStash). Live
         since the deploy.
   - [x] OK the merge; migrations `0007_reminders` and `0008_automatic_alerts`
         run with the deploy.
   - [ ] On the phone: roadmap 8B.6.
2. **Phase 12 phone check:** create an exercise from Train and log a set with it,
   then confirm Phase 12 done.
3. **Phase 10 cleanup (owner):**
   - [ ] Replace the Google client secret, which was shared in a chat (no record
         that this was done), then update it in Vercel (live and staging) and
         `.env.development.local`.
   - [ ] Approve removing the unused `APP_PASSWORD` from Vercel.
   - [ ] From about 2027-01-02, approve deleting Neon
         `backup-before-accounts-2026-12-26`.
