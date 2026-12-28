# Progress

Live session handoff. Keep this file short (current state, blockers, next
steps). Completed phase history lives in [docs/history.md](docs/history.md);
long-lived decisions and ruled-out ideas live in
[docs/decisions.md](docs/decisions.md); the phase checklist lives in
[docs/roadmap.md](docs/roadmap.md).

## Current status

- **Phases done & confirmed by the owner:** Phases 0 to 7, 8A, 9, 10 and 11,
  the edit-task follow-up and Design v2. Hashes and dates are in
  [docs/roadmap.md](docs/roadmap.md), details in
  [docs/history.md](docs/history.md).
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

- **Phase 13 — Staging:** asked for by the owner on 2026-12-28, on `feat/staging`,
  not merged to `main`. **Staging is live** on its own database: migrations run,
  the name and label show, signed-out calls are refused, and the build stops if
  pointed at the live database. Google accepts its sign-in address (the owner added the
  redirect address). After merging to `main`, check that the live deploy
  really ran: it's the first one with the build-skip check. Not checked: anything signed in, a real reminder.

## Active branch & environments

- **Branch:** `feat/reminders` (Phase 8B) is merged. `feat/create-exercise` (Phase 12) is merged. `feat/rest-timer` (Phase 11) is merged. `feat/bills-app` (Phase 9 app build) is merged.
  `feat/multi-user` (Phase 10) is merged. `feat/calendar`, `fix/calendar-review` and
  `fix/calendar-review-followup` are merged.
- **Production (`main`):** https://one-percent-cyan.vercel.app · Neon `main`
  (migrated through `0008_automatic_alerts` and seeded).
- **Local (`dev`):** `.env.development.local` points `DATABASE_URL` /
  `DATABASE_URL_UNPOOLED` at Neon `dev` (migrated through
  `0008_automatic_alerts` and seeded; temporary test users removed).
- **Staging (`staging`):** https://one-percent-staging.vercel.app · Neon `staging`
  (made from `dev`, migrated through `0008_automatic_alerts`).
- **Vercel previews:** skipped on branches that have Phase 13's `vercel.json`;
  older branches still build them against Neon `main`.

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

0. **Phase 13 (owner):**
   - [x] Neon `staging` branch and QStash values (2026-12-28).
   - [x] Google client: added (Google accepts it, 2026-12-28)
         `https://one-percent-staging.vercel.app/api/auth/callback/google`.
   - [ ] Sign in to staging on the phone and try it, then OK the merge to `main`.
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
