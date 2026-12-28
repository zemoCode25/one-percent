# Completed Phases Archive

Detailed implementation and verification records for completed phases. Current
live status lives in [PROGRESS.md](../PROGRESS.md); long-lived architectural
decisions live in [decisions.md](decisions.md).

---

### Phase 11 — Cancel session and rest timer (done, `5162782`, confirmed 2026-12-26)

Built on `feat/rest-timer`; no migration.

- `cancelSession` deletes the running session and its sets, after a
  confirmation sheet. `deleteSet` removes one logged set while the session
  runs (second tap confirms); finished workouts keep theirs.
- Settings → Rest times edits `exercises.default_rest_seconds`
  (`updateRestTimes`), for all exercises or one by one.
- `src/lib/rest-timer.ts` keeps the countdown in `localStorage`; `RestBar` shows
  it 8px above the tabs on Train, the mini session bar shows it elsewhere.
- Verified with tsc, eslint, 77 unit tests, `next build`, the two-user test and
  Chrome runs of the production build at 390, 360 and 320 px.

---

### Phase 10 — Accounts, Google sign-in (done, `eb88836`, confirmed 2026-12-27)

Built on `feat/multi-user`, deployed 2026-12-26.

- Google sign-in through Better Auth, Profile screen, starter data for new
  accounts, every row owned by a user and every query filtered by them.
  `APP_PASSWORD` is no longer used.
- Verified with unit tests, tsc, eslint, `next build`, the two-user test and a
  Chrome run of the production build with Google's token reply faked.
  Production data was identical before and after the migration.
- The owner signed in live from an Android phone, and confirmed the phase,
  including the second person's sign-in, on 2026-12-27.
- Cleanup left over is listed in [PROGRESS.md](../PROGRESS.md).

---

### Phase 9 — Task timeframes, bills, more repeats (done, `d6190b9`, confirmed 2026-12-27)

Built on `feat/bills-app`, deployed 2026-12-26. Migration
`0003_bills_and_repeats` (additive).

- Verified with 65 unit tests, tsc, eslint, `next build` and Chrome checks of
  the production build against Neon `dev` at 390, 360 and 320 px.

---

### Phase 8A — Calendar (done, `6df5932`, confirmed 2026-12-27)

Built on `feat/calendar`, merged 2026-12-25. 8B (push reminders) was skipped.

- Verified with 29 unit tests, tsc, eslint, `next build`, and Chrome checks
  against Neon `dev` at 390, 360 and 320 px and against the production build.
- Follow-up fixes from `fix/calendar-review` (`debfda2`, 39 unit tests):
  - Sheets no longer jump when the Android keyboard opens (`499977b`). iOS
    keeps vaul's own keyboard handling and is untested.
  - Overdue tasks stay in Up next, late-night events get a suggested time that
    hasn't passed, repeated calendar link parameters are read the same way
    everywhere, and the screen refreshes when the day changes.
- Corrections from `fix/calendar-review-followup` (`6df5932`): a task finished
  in its own sheet still shows as done past midnight, a 23:30 event gets its
  full hour back when moved, and a missing `APP_TIMEZONE` no longer breaks the
  build or hides the tab bar.

---

### Progress moved into Today and Train (merged 2026-12-24)

Built on `feat/progress-into-tabs`; no database change. Two tabs at the time,
new Today card, `/tasks/progress`, `/train/progress`, exercise dropdown. tsc,
eslint and build clean; Chrome checks pass at 390, 360 and 320 px.

---

### Design v2 — Impeccable prototype port (done, `ddd761e`, confirmed 2026-12-27)

Built on `feat/design-v2`, merged 2026-12-23.

- 4px spatial scale, 3-tier radii, WCAG AA text/ring/danger tokens, pastel
  priority borders and `Priority`/`Created` dropdown, colored category and
  priority pills, split checkbox and card edit, tidier Train, Active Session
  and Progress.
- Verified with tsc, eslint, unit tests, `next build` and Chrome at 390×844 and
  320×568, with no overflow or console errors.

---

### Phase 7 — Progress charts and goals (done, `70b5646`, confirmed 2026-12-27)

Built on `feat/progress-charts`, merged 2026-12-23.

- Activity, 30-day Tasks trend, Weekly goals bars with best streak, and the
  Upper/Lower Exercise progression chart.
- Verified with tsc, eslint, unit tests, `next build` and Chrome checks against
  Neon `dev`.

---

### Phase 6 — Session logging (done, `6df13a6`, confirmed 2026-12-27)

- **Pure workout logic & validation** (`src/lib/workout.ts`): Today's plan
  helpers (`planSectionHeading`, `isPlanMatchingProgram`, `activePlanIds`),
  set-draft pre-fill (`draftFromExercise`), rest min/sec conversion, elapsed
  timer formatting, Monday–Sunday `buildWeekRow`, and Server Action input
  validators (`parsePlanItems`, `parseLogSetInput`, `parsePositiveId`).
  `ExerciseInfo` now also carries `tracksWeight` and `defaultRestSeconds`
  so the set logger stays capability-driven.
- **Session reads & Server Actions** (`src/lib/session-reads.ts`,
  `src/app/(tabs)/train/session-actions.ts`, `src/lib/activity-writes.ts`,
  `src/app/(tabs)/train/settings-actions.ts`):
  - `updateTodayPlan`: lazily materializes a `planned` `workout_sessions`
    row + `session_exercises` only when today's plan diverges from the
    program (and deletes it if reverted back to the program, so untouched
    plans always pick up Settings → Program edits). `upsertSchedule` also
    clears any stale `planned` row when today's scheduled split changes.
  - `startSession`: promotes a matching `planned` session (running
    non-skipped rows in order) or starts a new `active` session from
    `program_exercises`; guards against duplicate active sessions.
  - `addSessionExercise`: appends an exercise mid-session (`added = true`),
    un-skipping if it had been skipped in Today's plan.
  - `logSet`: computes contiguous 1-based `set_index` in SQL (`max + 1`).
  - `closeSession`: deletes empty sessions (0 sets, never counted);
    otherwise marks `done` and runs `recountWorkoutsForDay(date)` in the
    same `db.batch` (updating `session_count`, `sets_logged`, and Postgres's
    generated `intensity`).
- **Train idle screen & Today's plan** (`src/app/(tabs)/train/train-idle.tsx`,
  `src/app/(tabs)/train/add-exercise-sheet.tsx`, `src/app/(tabs)/train/page.tsx`):
  scheduled, rest-day, and done-today states; Start Session / Train again /
  Train anyway + "Train something else" picker; Today's plan card with
  Push/Pull/Other/Added headings, tap-to-edit permanent target (`TargetView`),
  Edit mode (`↑`, `↓`, skip/restore today only), today-only Add exercise,
  and the Mon–Sun "This week" chip row.
- **Active session & Set logger** (`src/app/(tabs)/train/active-session.tsx`,
  `src/components/session-timer.tsx`, `src/app/globals.css`): deep-green
  rounded header with minimize link and live timer pill (`animate-breathe`),
  accordion exercise cards (one open at a time, Push/Pull/Other/Added
  headings), logged set rows (`animate-slide`), pre-filled reps + weight
  steppers (`weight_step_kg`, typeable weight), manual rest (min), per-set
  to-failure switch, one-tap **Repeat Last Set** + **Log Set**, Add exercise
  sheet, and dark **Finish Session** button.
- **Mini session bar & Today states** (`src/components/mini-session-bar.tsx`,
  `src/app/(tabs)/layout.tsx`, `src/app/(tabs)/split-card.tsx`,
  `src/app/(tabs)/add-todo-sheet.tsx`, `src/app/(tabs)/page.tsx`): floating
  deep-green resume pill above the tab bar on Today and Progress, Today's
  FAB raised above it, and `SplitCard` supporting Scheduled, In progress
  (live timer), Done today, and Rest states.
- **Bad gym signal (`experimental.useOffline`)** (`next.config.ts`,
  `src/app/(tabs)/train/active-session.tsx`): enabled `experimental.useOffline:
  true` and wired `useOffline()` from `next/offline`. `logSet` calls are
  serialized and shown optimistically with a "will sync" indicator and an
  offline header pill while offline, guarded from finishing until synced,
  and auto-retried by Next.js on reconnect.
- **Verified:** `tsc --noEmit` (0 errors), `npm run lint` (0 errors),
  `drizzle-kit check` clean, 10/10 unit tests (`src/lib/workout.ts`),
  `npm run build` (`useOffline` enabled, Serwist 29 precache entries),
  SSR/DB E2E checks, and 11/11 interactive headless Chrome CDP checks at
  390×844 against Neon `dev` (login, Today's plan skip + reload persistence,
  empty session discard, Upper start via picker, Set 1 + Repeat Last Set +
  modified to-failure Set 3, real offline queuing + reconnect auto-sync for
  Set 4 with 4/4 sets in DB, mid-session Add exercise, minimize → Today
  SplitCard + Mini Session Bar → Resume, Finish Session updating
  `daily_activity` and Today's Done state, 0 console errors; `dev` restored).

---

### Phase 3 follow-up — Edit a task (done, `959a0be`, confirmed 2026-12-22)

Work on `feat/todo-edit`, sub-branch `feat/todo-edit-sheet`.

- **Task details sheet** (2026-12-22): every task row gains a details button
  (›, `aria-label="Details for …"`); press-and-hold still opens the sheet and
  a tap on the row still checks it off. Edits every field in place (status
  pill, added date, auto-growing title, Mark done / Mark as not done without
  saving, Priority, Due date with quick chips/picker/Clear, Category + custom,
  Notes, fixed footer with 2-step 3 s armed delete + Save changes).
- **`updateTodo`** (`todo-actions.ts`): `requireAuth()`, `parseTodoInput`,
  `.returning()` missing-task guard, revalidates `/`; never touches
  `completed_at`.
- **Shared fields:** `todo-fields.tsx` backs both Add and details sheets;
  `src/lib/due.ts` holds due/added labels & quick picks.
- **Reconnect fix (`6469fc9`):** Serwist `reloadOnOnline={false}` +
  `OnlineRefresh` (`router.refresh()`) so reconnecting never wipes open sheets
  or typed edits; `/~offline` reloads itself on reconnect.
- **Prototype (`e56c6c8`):** mirrored into `design/prototype.html`,
  `design/app.js`, `design/app.css`, `design/canvas.html` (frame 13), and
  `design/DESIGN.md` §13 (25/25 headless Chrome checks).
- **Verified:** edit sheet 26/26, reconnect 3/3, due helpers 9/9, Add sheet
  12/12, streak 7/7, grid 8/8 on Neon `dev`; deployed to `main` (`959a0be`).

---

### Phase 5 — Schedule and settings (done, `fe3f9ac`, confirmed 2026-12-22)

Work on `feat/settings`, one sub-branch per step.

- **Training reads & Today's split card (`cf31ffd`):** `src/lib/training.ts`,
  `src/lib/training-reads.ts` (`getTrainingSetup()` in one `db.batch`), Train
  display word, Today `SplitCard`, `Screen` `action` slot.
- **Settings sheet & weekly schedule (`da60211`):** Train gear opens
  `settings-sheet.tsx`; `upsertSchedule()` saves 7 weekday rows and re-labels
  future `daily_activity` rows in one `db.batch` (17/17 Chrome checks).
- **Program editor (`f0591cd`):** Drawer view stack (settings → program →
  add/target); `program-editor.tsx` + `updateProgram()` replacing split rows
  atomically (14/14 Chrome checks).
- **Target sheet (`bcec3d5`):** `target-view.tsx` (Sets/Reps/Weight steppers,
  typeable weight, weight-step picker 0.5–5 kg) + `updateExerciseTarget()`
  (14/14 Chrome checks).
- **Preferences & goals (`fe3f9ac`):** `preferences.tsx`, `src/lib/prefs.ts`
  (`op_unit` httpOnly cookie, Q12 placeholder), `setWeightUnit()`,
  `updateGoals()` (9/9 Chrome checks).
- **Environment badge (`a2ce3ea`):** `src/components/env-badge.tsx` showing
  "Dev data" locally and "Preview · live data" on Vercel previews; hidden in
  production.

---

### Phase 4 — Daily activity, streak, grid (done, `ab7db22`, confirmed 2026-12-21)

Work on `feat/activity`, one sub-branch per step.

- **Generated `intensity` column (`0bb9a3c`):** migration
  `0001_intensity_generated` makes `daily_activity.intensity`
  `GENERATED ALWAYS AS (...) STORED` with `CHECK (0..4)`; mirrored in
  `src/lib/activity.ts` (`intensityFor()`).
- **Transactional rollups (`a2ac233`):** `src/lib/activity-writes.ts`
  (`recountTodosForDay`) batched with `completeTodo`, `uncompleteTodo`, and
  `deleteTodo` (8 Chrome checks + 14 date helper tests).
- **Streak & Today streak card (`9f9fbb9`, `edc8edd`):** `src/lib/streak.ts`
  (`computeStreak`, `weekDots`), `src/lib/activity-reads.ts` (371-day window),
  `src/app/(tabs)/streak-card.tsx` with single increment pulse (12 unit + 7
  Chrome checks).
- **Contribution grid (`ab7db22`):** `src/lib/grid.ts` (7×53 grid),
  `src/app/(tabs)/progress/activity-grid.tsx` scrolled to latest week with
  rest outlines and deep-green today outline (14 unit + 8 Chrome checks).

---

### Phase 3 — Todos (done, `15ebeb2`, confirmed 2026-12-20)

Work on `feat/todos`: `src/lib/day.ts` (`APP_TIMEZONE="Asia/Manila"`, Q11),
`src/lib/todo-input.ts`, `src/lib/todos.ts`, `todo-actions.ts` (`createTodo`,
`completeTodo`, `uncompleteTodo`, `deleteTodo`), lazy `getDb()` (`2d03d7b`),
Today `task-list.tsx` with optimistic toggle/delete, `add-todo-sheet.tsx`
(`Drawer`), press-and-hold `task-sheet.tsx`, and `(tabs)/error.tsx`.

---

### Phase 2 — App shell (done, `ba79ce8`, confirmed 2026-12-27)

- shadcn init (Radix + Nova) & DESIGN.md tokens in `globals.css` (`c36f8bb`),
  Plus Jakarta Sans + type scale (`d48dc9e`), extended `cn` (`567a8d5`).
- Route stubs (`99261c1`) & bottom tab bar (`24259ab`) in `(tabs)` group.
- Password gate: stateless HMAC token (`2fdb019`), `/login` (`6c5b152`),
  `src/proxy.ts` (`cdafc24`).
- Offline fallback `/~offline` precached via Serwist (`9c2a1cf`).
- Production deploy pipeline (`53976f5`, `ba79ce8`): `scripts/predeploy.ts`
  runs `drizzle-kit migrate` + `seed --if-empty` (`855cd34`) only when
  `VERCEL_ENV=production`, checks `APP_PASSWORD`/`APP_TIMEZONE`/`DATABASE_URL`,
  plus security headers + `noindex`. Verified live on `main` (2026-12-20).

---

### Phase 1 — Data layer (done, `523dd08`, confirmed 2026-12-18)

Installed `@neondatabase/serverless`, `drizzle-orm`, `drizzle-kit`,
`server-only`, `tsx`; wrote `drizzle.config.ts`, `src/db/schema.ts` (9 tables,
8 enums), `src/db/index.ts`, `drizzle/0000_init.sql` (`acf802c`), and
insert-only `src/db/seed.ts` (`be28995`). Created Neon `dev` branch and
applied migration + seed cleanly.

---

### Phase 0 — Foundation (done, `0cc3fff`, confirmed 2026-12-16)

Next.js 16.5.1 scaffold (`516ff91`, `be4b7f8`), bare-bones Serwist PWA
(`9a73040`), upper/lower gym seed + prototype (`570f0c6`), 9-table schema spec
(`c604584`), starter SVGs removed (`Q9`), context docs created (`dcd5993`).

## Phase 13 — Staging (2026-12-28)

Work on `feat/staging`, merged at `a62ca96`.

- Second Vercel project `one-percent-staging` on the same repo, building
  `staging`, with its own Neon branch (from `dev`), sign-in secret and
  notification keys. It shares the Google client and the Upstash account.
- `APP_ENV=staging` gives it the name "Staging" and a label; its build refuses the
  live database (tested with a made-up host).
- Previews are no longer built. The first version of that check, inline in
  `vercel.json`, made Vercel cancel pushes to `staging`; as a script it works.
- Checked: 110 unit tests, tsc, eslint, `next build`, both deployed sites signed
  out, and the owner's phone for the rest.
