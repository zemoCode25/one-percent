<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# AGENTS.md

Canonical guidance for every AI coding agent working in this repository
(Antigravity, Claude Code via `@AGENTS.md` in `CLAUDE.md`, Codex, Cursor).
Read this before writing code. It captures decisions already made so you build
against the spec rather than re-deriving intent.

## Session protocol

- **Start of every session:** read `PROGRESS.md` (short live handoff), then
  only the active phase's section of `docs/roadmap.md`. Don't load other
  phases or `docs/history.md` unless the task needs them. Check
  `docs/open-questions.md` when an item mentions a `Q#` and use its
  placeholder. Read `docs/schema.md` when touching the database, and
  `docs/decisions.md` before reversing an existing architectural choice.
- **One phase at a time.** Verify with real output (typecheck, lint, tests,
  production build, or running the app) before marking anything complete.
- **End of a phase, or when the user wraps up:** update `PROGRESS.md` (keep
  it concise: current status, branch, blockers, next step), move completed
  phase details into `docs/history.md`, and record new architectural choices
  or ruled-out approaches in `docs/decisions.md`.
- **Never mark a phase done without confirming with the user.**

## Git & commit practices

- **`docs/` and `design/` are local only** (in `.gitignore`, the owner's request
  on 2026-12-30): keep them up to date, but never commit them. A fresh clone or
  worktree doesn't have them. Branches and commits from before that still track
  them, so checking one out here overwrites the local files, and coming back
  deletes them: use a separate worktree for those.
- **Branch per phase:** work on a feature branch off `main` (e.g.
  `feat/sessions`, `feat/progress-charts`).
- **Staging before `main`:** merge the feature branch into `staging` and push;
  Vercel deploys it to https://one-percent-staging.vercel.app with its own
  database. After the owner has tried it there, merge the feature branch into
  `main`. Never merge `staging` itself into `main`: it can hold unfinished work.
- **Atomic commits per logical slice:** commit incrementally as each slice is
  built (e.g. data/helpers → reads & actions → UI view → integration), keeping
  every commit typecheck-clean and buildable.
- **Roadmap ticks:** tick `[x]` in `docs/roadmap.md` (not committed) when you
  commit each item; only add `✅ done (<hash>)` to a phase
  heading after the owner confirms on their phone.
- **Descriptive commit messages:** `Phase N: <concise summary>` subject line,
  with a brief body noting what changed, why, and how it was verified.
- **Design changes first:** per the owner's preference, visual/interaction
  design edits go into `design/prototype.html` first.

## What this is

A personal PWA combining a todo list (with trend charts, a
GitHub-style contribution grid, and streaks) and an upper/lower gym workout
tracker (machine and cable exercises). Mobile-first. Built for the owner and
one other person, each with their own private data (Phase 10), on a data model
that can open to more people later.

## Tech stack

- **Next.js** (App Router), TypeScript
- **Drizzle ORM** over the **Neon** serverless Postgres driver — never write
  raw SQL; use Drizzle query builder and migrations
- **shadcn/ui** for components; charts via shadcn's chart wrapper (Recharts)
- **Serwist** for the PWA/service-worker layer (not the older next-pwa)
- **Server Actions** for all writes
- Deployed on **Vercel**: `one-percent` (live, `main`) and
  `one-percent-staging` (`staging`). Both count as `VERCEL_ENV=production`; only
  staging has `APP_ENV=staging` (`src/lib/app-env.ts`). Previews aren't built

## Non-negotiable decisions

- **Every row belongs to a user.** Pages and Server Actions call
  `requireAuth()` (`src/lib/session.ts`), which returns the signed-in
  `AppUser`, and **every query filters by `user.id`**. An id sent by the client
  is never enough on its own; check exercise ids with `ownsExercises()`.
  "Today" uses `user.timeZone`. After changing a read or write, run
  `npm run test:isolation`.
- **Sign-in is Google only, through Better Auth** (`src/lib/auth.ts`).
  `src/proxy.ts` (Next 16's name for middleware) only looks for a session
  cookie; `requireAuth()` checks the session. The first sign-in creates the
  account and its starter data (`src/db/starter.ts`, no weights).
  `ALLOWED_EMAILS` limits who gets in; empty means anyone. Not Vercel
  deployment protection, which interferes with the service worker and install
  prompt.
- **Rest is a number per set, plus a countdown.** Each exercise has a rest time
  (`default_rest_seconds`, Settings → Rest times) that pre-fills the logger's
  Rest field (minutes, still editable). Logging a set starts a countdown of that
  rest (`src/lib/rest-timer.ts`, on the device). With notifications on, the
  server also learns when it ends, to push "Rest done" to a locked phone. Keep
  the set-logging screen minimal.
- **Streak belongs to the day, not the module.** A day counts as active if the
  user completed at least one todo OR logged a workout session. This lets a
  strict daily streak coexist with rest days (rest days get filled by todo
  activity). Do not build a workout-only streak that breaks on rest days.
- **Notifications are pushed by the server** (Phase 8B): QStash calls
  `/api/reminders/send` at the exact time, and a daily Vercel cron calls
  `/api/reminders/plan`. The item is looked up again before sending, so edits
  and deletes never clean up a queue. Queued only where
  `VERCEL_ENV=production` (live and staging). Without `NEXT_PUBLIC_VAPID_PUBLIC_KEY` the app
  hides reminders. Staging queues too, with its own keys and database. Bills due (9:00 the day before and on the day, until paid) and
  Streak at risk (20:00) come by themselves; each has a switch on the account.
  `/api/push/*` exists because a service worker can't call a
  Server Action; everything else stays a Server Action.
- **Rest days are explicit data**, driven by the weekly schedule, so the grid
  renders them as neutral cells rather than gaps that read as failure.

## Data model (18 tables, Drizzle)

Every table below has a required `user_id`, except `session_exercises` and
`workout_sets`, which belong to their session's user. Accounts live in `users`
(with `timezone`, `weight_unit`, `bill_alerts` and `streak_alerts`), `auth_sessions`, `auth_accounts` and
`auth_verifications`, which Better Auth uses. Full column types, constraints,
indexes and enums are in `docs/schema.md`; keep it and this summary in step.

- **`exercises`** — each user's exercise library: 16 seeded rows plus the ones
  they create (`createExercise`, up to 100 in all). Never removed at runtime;
  only the target, weight-step and rest fields are edited.
  `group` is the exercise's home split.
  `id, name, slug, group ('upper'|'lower'), section ('push'|'pull'|null),
  parent_id, tracks_weight, tracks_distance, tracks_feeling, is_unilateral,
  distance_unit ('steps'|'cm'|null), default_rest_seconds, target_sets,
  target_reps, target_weight_kg, weight_step_kg, sort_order`
- **`program_exercises`** — each split's permanent, ordered exercise list,
  edited in Settings → Program. Seeded from `exercises.group`.
  `id, split, exercise_id, position` — unique `(split, exercise_id)`.
- **`workout_schedule`** — 7 rows, upserted.
  `day_of_week (0-6, 0 = Sunday), split ('upper'|'lower'|null)` — null means
  rest day.
- **`workout_sessions`** — one per day's plan or session.
  `id, date, split, status ('planned'|'active'|'done'), started_at, ended_at,
  notes`. Today's plan is a `planned` row; Start makes it `active`, Finish
  `done`. An empty session is deleted; so is a cancelled one, with its sets.
- **`session_exercises`** — a session's ordered list, copied from the program;
  skips, reorders and additions here are today only.
  `id, session_id, exercise_id, position, skipped, added`
- **`workout_sets`** — `id, session_id, exercise_id, set_index, reps,
  weight_kg, rest_seconds, distance, feeling (1-5), to_failure,
  side ('left'|'right'|null), created_at`
- **`todos`** — `id, title, notes, category, priority, due_date, due_time,
  start_time, end_time, amount, series_id, reminders, completed_at, created_at` —
  times and reminders need a `due_date`; `amount` is for the Bills category
- **`todo_series`** — repeating tasks and bills, expanded in code. `id, title,
  notes, category, priority, amount, first_date, due_time, start_time, end_time,
  repeat, reminders, created_at`. Ticking a turn inserts a completed `todos` row with its
  `series_id` and due date; undoing deletes it
- **`events`** — calendar events; never count toward the streak or goals.
  `id, title, notes, date, start_time, end_time, repeat
  ('none'|'daily'|'weekly'|'biweekly'|'monthly'|'yearly'), color ('sage'|'stone'|'sand'|'mist'),
  reminders, created_at` — null times mean all day; edits affect every occurrence
- **`push_subscriptions`** — one per device with notifications on. `id, endpoint,
  p256dh, auth, created_at`
- **`reminder_deliveries`** — one notification at one time, queued up to 48 hours
  ahead and checked against the item again before it's sent. `id, kind
  ('event'|'task'|'series'|'streak'), item_id, date, fire_at, snoozed, sent_at, created_at`
- **`rest_timers`** — the running rest a phone wants a "Rest done" for.
  `user_id, session_id, subscription_id, ends_at`
- **`goals`** — `id, type ('todos_completed'|'workout_sessions'),
  period ('week'|'month'), target, active`
- **`daily_activity`** — denormalized rollup for the grid and streak.
  `date, todos_completed, sets_logged, session_count, intensity (0-4),
  is_rest_day, scheduled_split`. Write to this from the same server action
  that completes a todo or closes a session — never recompute the grid/streak
  from raw rows on load.

### Exercise seed

Every exercise is a machine or cable movement: `tracks_weight` true, and the
weight logged is the number the stack shows. Each has an editable target
(sets × reps · kg). Targets are written at runtime through a server action
when the user progresses.

These tables are the seed for each split's **program** (`program_exercises`),
which can then be edited in Settings → Program.

**Upper**: 9 exercises, the same on every upper day. The session shows them
under Push and Pull headings (`section`).

| Section | Exercise            | Target          |
| ------- | ------------------- | --------------- |
| Push    | Pec Dec             | 2 × 8 · 105 kg  |
| Push    | Shoulder Press      | 2 × 7 · 32 kg   |
| Push    | Incline Chest Press | 2 × 6 · 22.5 kg |
| Push    | Lateral Raises      | 2 × 7 · 34.5 kg |
| Push    | Ab Crunches         | 2 × 6 · 25 kg   |
| Push    | Incline Curls       | 2 × 7 · 32 kg   |
| Pull    | Lat Pulldown        | 2 × 6 · 54 kg   |
| Pull    | Wide Grip Row       | 2 × 8 · 32.5 kg |
| Pull    | Close Grip Row      | 2 × 6 · 32.5 kg |

**Lower**: 7 exercises, no section headings. Triceps are trained on lower days
on purpose.

| Exercise         | Target          |
| ---------------- | --------------- |
| Leg Press        | 2 × 8 · 40 kg   |
| Leg Curls        | 2 × 6 · 45 kg   |
| Adduction        | 2 × 6 · 65 kg   |
| Calf Raises      | 2 × 7 · 87.5 kg |
| Leg Extension    | 2 × 7 · 49.5 kg |
| Tricep Pushdowns | 2 × 7 · 21.5 kg |
| Overhead Triceps | 2 × 7 · 12.5 kg |

**Default schedule** (Monday start): Mon Upper · Tue Lower · Wed Upper · Thu
Rest · Fri Upper · Sat Lower · Sun Rest.

### Capability flags drive the set-logger UI

The set logger shows fields based on these flags, not a fixed layout. In the
current seed every exercise has `tracks_weight` and nothing else. The
`tracks_distance`, `tracks_feeling`, `is_unilateral` and `parent_id` columns
stay in the schema, all false/null, so calisthenics exercises can return later
without a migration. `to_failure` is a per-set switch, off by default.

- **Pre-fill:** the draft set copies the last logged set for that exercise
  (rest and to-failure only from the same session); if
  there is none, it uses the exercise's target. A new account has no target
  weights (`target_weight_kg` null): the weight starts empty and is asked for.
- **Weight stepper:** steps by the exercise's `weight_step_kg`, which matches
  that machine's stack. Any value can still be typed.
- The logger shows the target (e.g. "Target 2 × 8 · 105 kg") next to the
  logged sets.
- **Delete a set:** a trash button on each logged row, second tap confirms.
  Only while the session is running (`deleteSet`).

## Screens

Bottom tab bar, 3 tabs: **Today**, **Calendar**, **Train**. Progress has no
tab; Today and Train each open their own progress page.

- **Today** — a card with the % of today's tasks done, the streak and this
  week as activity squares (tap: Task progress); today's scheduled split as a
  line (reads as complete on rest days); an **Up next** card (next timed event
  or open task today, hidden when nothing is left); todo list, with due times.
  The date line opens the calendar on today; the photo top-right opens
  Profile. Floating add button opens the Add
  Todo bottom sheet.
- **Calendar** (`/calendar?view=&date=`): Day, 3 Day, Month and List views of
  events, dated tasks and workouts. State lives in the URL. Tap an empty slot
  or the add button for a new event or task; tasks open the same task sheet as
  Today; workouts offer Start, Resume or Open Train. Past days show logged
  sessions only, never a missed workout.
- **Train** — a 17-week training grid card on top (tap: Training progress;
  hidden during a session), then today's scheduled split with a Start button; "train
  something else" is a secondary link. Below it, **Today's plan** lists the
  day's exercises with their targets: tap a row to edit the target
  (permanent); Edit mode reorders and skips (today only); "Add exercise" adds
  for today only. Every add list (here, in a session, in the Program editor)
  also has **Create new exercise**: name, split, Push/Pull, sets, reps, weight,
  rest and weight step. Start runs the plan as edited. Gear icon (top-right) opens
  the settings sheet holding the weekly schedule, the **Program** editor
  (each split's permanent list: reorder, remove, add, edit targets, for any
  split regardless of today) and **Rest times** (all exercises or one by one).
  Active session = dark `#163300` header + scrollable exercise cards, each expanding
  into the set logger; a rest countdown sits above the tab bar after each set.
  Cancel session (header before the first set, and under Finish) asks first.
  Finish shows the **result** over the whole screen: minutes, sets and weight count up,
  then each exercise's best set and new records, with Share and Done. It plays once
  (`train/workout-result.tsx`, held by the `(overview)` layout so it outlives the session).
- **Profile** (`/profile`) — the person's name, photo and email; weekly goals,
  Customization (kg/lb, and light/system/dark with a color, kept on this phone);
  notifications for this phone (reminders and rest alerts, timer
  while training, default reminder, test) and for the account (bills due, streak at
  risk); sign out, which also clears the pages
  saved for offline and stops this phone's notifications.
- **Outside the app** — reminders with Snooze and Open, Mark done or Mark as paid
  (Android; on iPhones the sheet a tap opens has Snooze),
  and a quiet workout notification (Android): the rest counting down every second
  from the moment a set is logged, or the start time while the app is in the
  background. Web apps can't have Home Screen widgets.
- **Task progress** (`/tasks/progress`) — streak, best streak and active days;
  completion trend (7 days to 1 year); goal bars for tasks this week and streak to
  record; 12-month grid shaded by tasks; best weekdays; finished tasks by category
  and the share done on time.
- **Training progress** (`/train/progress`) — session stats; training grid
  (7×53, white→lime by sets logged); weekly workouts goal; volume, sets or workouts
  per week; per-exercise progression chart (weight, estimated 1RM or volume) with an
  exercise dropdown; the latest personal records and workouts, each with "See all".
- **Workout records** (`/train/records`, from Training progress; `?show=records`
  opens the second tab) — every finished workout by month (three months at a time,
  tap one for its sets) and every personal record, filtered by split. All of them are
  sent at once, since a record compares against every earlier set.
- **Share** — a PNG of a workout (best set per exercise) or of the personal records,
  as a Story (1080×1920) or Post (1080×1350), to download or send through the phone's
  share menu. Drawn on the phone (`src/lib/draw-picture.ts`), never uploaded. The name
  is off by default and the email is never shown (`publicName`). Opened from the result after
  Finish, from Train once today's workout is done, from an open workout, and from the personal records.

The **set logger** is the screen that decides whether the app gets used. One
tap to repeat the previous set's values ("Repeat Last Set"). Never require
typing four fields per set.

## Design language

Near-monochrome base, large typography carrying the hierarchy, in the spirit
of Wise's product design. Four color themes (green by default, purple, yellow,
red), each light and dark: all colors are tokens in `src/app/themes.css`, shared
with the prototype, so never write a hex color or a `dark:` class in a component.
The choice is kept on the phone (`src/lib/theme.ts`). Below, the default. Two brand colors, used only to signal state — never
as decoration:

- `#80E142` (`--lime`, the accent; `--on-lime` is text on it) — active streak, completed grid cells, running/active
  state, primary button fills, selected schedule day
- `#163300` (deep green) — primary text (`--green`, light in dark mode) and dark
  solid surfaces (`--deep`, e.g. active session header)

Off-white/white background. White cards, hairline borders (not heavy shadows),
consistent radius (~16–20px cards, full-round pills and tab bar). Restrained
motion only: numbers ticking up on completion, a logged set sliding into the
list, a single streak pulse on increment, the result after a workout. No bouncy or per-card entrance
animations. iOS safe-area padding on the tab bar.

## Conventions

- Writes go through Server Actions; keep `daily_activity` updated in the same
  action (`db.batch`) that mutates todos or closes sessions.
- Store weight in kg internally; display unit is a settings preference.
- Distance is unit-aware per exercise (`distance_unit`); don't hardcode cm.
- Every tab page has a `loading.tsx`, so a tap reacts at once. Keep its blocks the
  size of what replaces them. Where other routes sit below the page, both files go
  in a route group (`(today)`, `train/(overview)`), or it covers those routes too.
- Prefer shadcn primitives over hand-rolled components so the design tokens
  stay consistent.

## Commands

- `npm run dev`: dev server (service worker is disabled in dev)
- `npm run build` / `npm start`: production build and server; test PWA
  behaviour (install, service worker) here, not in dev
- `npm run build:vercel`: what Vercel runs (`vercel.json`):
  `scripts/predeploy.ts` (live and staging: migrate, then seed if empty), then
  `next build`
- `npx tsc --noEmit`: typecheck
- `npm test`: unit tests (`src/**/*.test.ts`, Node's runner through `tsx`)
- `npm run lint`: ESLint (warnings from `design/*.js` are the prototype, not
  app code)
- `npm run db:generate -- --name <name>`: new migration in `drizzle/` from
  `src/db/schema.ts` (never hand-write SQL)
- `npm run test:isolation`: two temporary users against the database in
  `.env.development.local`; the second tries to read and change the first's data
- `npm run db:migrate`: apply pending migrations to the database in
  `.env.development.local` (uses `DATABASE_URL_UNPOOLED`). Runs
  `scripts/migrate-accounts.ts`, which also gives ownerless rows to `OWNER_EMAIL`
- `npm run db:seed`: insert-only seed (exercises, programs, schedule, goals);
  never overwrites in-app edits, safe to re-run
- `npm run db:check` / `npm run db:studio`: migration consistency check /
  browse the data
