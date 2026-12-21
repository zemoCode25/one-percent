# Progress

## Current phase

Phase 2 — App shell (see `docs/roadmap.md`): only the install check is
left (owner tested the live app on an **Android** phone on 2026-12-20; the
roadmap item names iPhone). **Phase 3 — Todos is done**, confirmed by the
owner on 2026-12-20 on that Android phone (add, check, delete work; tasks
are saved to Neon `main`). **Phase 4 — Daily activity, streak, grid is
done**, confirmed by the owner on 2026-12-21 on the same Android phone
(streak ticks once on the first todo, Progress shades today). **Phase 5 —
Schedule and settings is done**, confirmed by the owner on 2026-12-22 on
the same Android phone (changing the schedule changes Train and Today).
**The Phase 3 follow-up — Edit a task is done**, confirmed by the owner on
2026-12-22 on the same Android phone (the task details sheet edits and
saves every field). Next: **Phase 6 — Session logging**.

> **⏰ Reminder for the owner (from 2026-12-20): confirm the install check**
> (Add to Home Screen, opens full-screen, tab bar clear of the bottom edge)
> on Android, or on an iPhone if you have one, then confirm Phase 2 done.
> Raise this at the start of the next session.

## Status

**In progress, one item left: installing on the owner's iPhone.**
Everything else in Phase 2 is on `main` and live at
https://one-percent-cyan.vercel.app (first deploy from `main` at
`ba79ce8` on 2026-12-20, via `feat/offline-fallback` →
`feat/deploy-pipeline`). Not marked done until the owner confirms. Phase 1 — Data layer is
**done**, confirmed by the owner on 2026-12-18 (`523dd08`), and merged to
`main`.

- Neon `dev` branch (laptop, `.env.development.local`): migrated with
  `0000_init` and seeded.
- Neon `main` (production): migrated and seeded by the first production
  deploy on 2026-12-20 (9 tables, 1 migration, 16 exercises, 16 program
  rows, 7 schedule days, 2 goals; checked read-only).

Phase 0 — Foundation is **done** (`0cc3fff`, confirmed 2026-12-16).

## To-do carried into Phase 2

On top of the Phase 2 items in `docs/roadmap.md`:

- ~~Check which Neon branch Vercel previews use~~ **Done 2026-12-20:
  previews use production's `main`** (preview build fingerprints equal
  `main`'s). `docs/schema.md` and the roadmap corrected.
- ~~Production-only `db:migrate` in the Vercel build, then seed Neon
  `main` once~~ **Done 2026-12-20** (see Completed).
- **Optional `npm run db:status`:** lists which migrations the current
  database has run.
- **Owner, optional:** trim `.env.development.local` to the two
  `DATABASE_*` lines (see blockers below).

## Completed

### Phase 3 follow-up — Edit a task (done, confirmed 2026-12-22)

Work on `feat/todo-edit`, sub-branch `feat/todo-edit-sheet`.

- **Task details sheet** (2026-12-22): every task row gains a details
  button (›, `aria-label="Details for …"`); press-and-hold still opens
  the sheet and a tap on the row still checks it off. The sheet edits in
  place: status pill (Open / Done today) and "Added today/yesterday/<date>",
  the title as an auto-growing field, a Mark done / Mark as not done
  button (works without saving; unsaved edits survive it), then one card
  of Priority (segment), Due date (pill showing Today / Tomorrow /
  Overdue · <date>, quick chips Today / Tomorrow / Next week, a date
  picker, Clear), Category (the Add sheet's chips + custom) and Notes. A
  fixed footer holds a two-step delete (first tap arms "Delete?" for 3 s)
  and Save changes, which stays "No changes" until a field differs and
  refuses a blank title. Saving closes the sheet.
- **`updateTodo`** in `todo-actions.ts`: `requireAuth()`, the same
  `parseTodoInput` as `createTodo`, `.returning()` to report a task
  deleted elsewhere ("This task no longer exists."), revalidates `/`.
  Never touches `completed_at`, so the streak and grid can't change.
- **Shared fields:** `todo-fields.tsx` (`CategoryPicker`,
  `PrioritySegment`, `Chip`) now backs both the Add and the details
  sheet. `src/lib/due.ts` (pure) holds the due/added labels and quick
  picks. `TodayTodo` gains `createdDate`.
- **Fix: no full reload when the signal returns.** The browser test showed
  Serwist's `SerwistProvider` reloads the page on every `online` event by
  default, which threw away an open sheet and anything typed in it (and
  would do the same to the set logger at the gym). `reloadOnOnline` is
  now off; `src/components/online-refresh.tsx` calls `router.refresh()`
  instead (fresh data, client state kept), and the offline fallback page
  reloads itself on reconnect.
- **Prototype** (2026-12-22, owner's request: design edits go in
  `design/prototype.html` first from now on): the sheet is in the clickable
  prototype too. Task rows gained the › button and press-and-hold;
  `taskSheetHTML` + `te*` actions in `design/app.js`, styles in
  `design/app.css`, canvas frame 13 "Task details", a "Task details sheet"
  jump link in the prototype's left panel, and DESIGN.md §01, new §13 and
  the actions table. Checked in headless Chrome: 25/25 (open from › and by
  press-and-hold without toggling, pre-filled fields, Save state without a
  re-render, edits saved to the row, Mark done / not done, Clear, custom
  category, blank title, two-step delete and its 3 s disarm, panel link,
  canvas frame).
- **Verified** against Neon `dev` on a production build: edit sheet 26/26
  (details button, pre-filled fields, Save state, all five fields saved
  and shown after reload, Mark done / not done from the sheet, Clear due,
  custom category, blank title refused, offline save error, two-step
  delete and its 3 s disarm); reconnect 3/3 (edit kept after the signal
  returns, Save again works, offline page reloads itself); due helpers
  9/9; regressions: Add sheet 12/12, streak 7/7, grid 8/8. tsc and eslint
  clean.

### Phase 5 — Schedule and settings (done, confirmed 2026-12-22)

Work on `feat/settings`, one sub-branch per step.

- **Training reads, Train's split and Today's split card** (2026-12-21,
  `feat/settings-reads`). `src/lib/training.ts` (pure, shared by server
  and client): split labels, Monday-first week order, kg/lb display
  (`formatWeight`, lb is display only), `formatTarget`, Push/Pull/Other
  headings, and input validation for the Phase 5 Server Actions
  (`parseSchedule`, `parseProgram`, `parseTarget` with weight steps
  0.5/1/1.25/2/2.5/5, `parseGoals`). `src/lib/training-reads.ts`
  (server-only): `getTrainingSetup()` reads the schedule, every exercise,
  both programs and the weekly goals in one `db.batch`. Train now shows
  "TODAY" and the split as a display word (or "Rest") with the program
  size; Start Session and Today's plan stay in Phase 6. Today gains the
  split card (empty ring + "Upper day · Scheduled · 9 exercises", or a
  lime check + "Rest day"), linking to Train. `Screen` takes an optional
  `action` beside the title (for Train's gear). Checked: 13 helper tests;
  Chrome against `dev` on a Monday shows "Upper day · 9 exercises" on
  Today and "Upper" on Train.
- **Settings sheet and weekly schedule** (2026-12-21,
  `feat/settings-schedule`). Train's gear (50px white circle, hairline)
  opens `src/app/(tabs)/train/settings-sheet.tsx`: "Weekly Schedule", 7
  rows Monday first, each an Upper / Lower / Rest segmented control
  (lime when selected), today's row tinted, and "Save schedule" disabled
  ("Schedule saved") until the draft differs from what's saved.
  `src/app/(tabs)/train/settings-actions.ts`: `upsertSchedule()` checks
  the session, validates all 7 days, and in one `db.batch` upserts each
  `workout_schedule` row and re-labels `daily_activity` rows from today
  on (`is_rest_day`, `scheduled_split`); past rows keep the schedule
  they were lived under. Revalidates `/train` and `/`. The sheet title
  needed `font-extrabold`: shadcn's `DrawerTitle` adds `font-medium`,
  which beat the type token's weight. Checked in Chrome against `dev`:
  17/17 (rows match the database, today tinted, Save enabled only by a
  real change, saving Monday as Rest updates the database, today's and
  next Monday's activity rows but not last Monday's, Train shows "Rest"
  and Today "Rest day"; restoring Upper puts both back; ✕ closes).
- **Program editor** (2026-12-21, `feat/settings-program`). The settings
  sheet is now one Drawer holding a stack of views (settings → program →
  add exercise): ✕ pops a view, swiping down closes the sheet and resets
  the stack. Settings gains a "Program" section with an Upper and a Lower
  row (count, "· today" on today's split). `program-editor.tsx`: the
  split's list in one card with Push / Pull headings (and "Other" for
  exercises from the other split), each row's target, an Edit / Done
  toggle giving ↑ ↓ and remove, "Edit Lower ›" to switch splits, and a
  dashed "Add to Upper" opening a list of every exercise not in the split,
  grouped by home split. Every change saves at once through
  `updateProgram(split, ids)`, which validates the list and replaces the
  split's `program_exercises` rows in one `db.batch` (unknown ids fail the
  foreign key and roll back). The editor keeps its own list so edit mode
  survives the revalidation after each save, and follows the saved list
  only when no save is pending. `CloseButton` moved to its own file.
  Checked in Chrome against `dev`: 14/14 (rows and counts, headings,
  targets, move up saved and edit mode kept, remove saved, add view lists
  the 8 missing exercises, adding Leg Curls appends it under "Other",
  switching to Lower, ✕ back to settings, Train's count follows, Lower
  untouched); `dev`'s programs were reset to the seed afterwards.
- **Target sheet** (2026-12-21, `feat/settings-target`). Tapping a
  program row pushes `target-view.tsx` onto the stack: eyebrow "Target",
  the exercise name, copy naming the weight step, Sets / Reps / Weight
  mini-steppers (weight steps by the exercise's `weight_step_kg`; the
  value can also be typed, and junk reverts), and a Weight step choice
  of 0.5 / 1 / 1.25 / 2 / 2.5 / 5 kg. "Save target" stays disabled until
  something changes. Save reads the typed text as well as the committed
  value, because a tap on Save can land before the field's blur (the
  first test run caught this). `updateExerciseTarget()` validates (sets
  1–10, reps 1–50, kg 0–500 with two decimals, a known step) and updates
  the exercise, returning "Unknown exercise" if no row matched. Weights
  show in the display unit; the database stays in kg. Checked in Chrome
  against `dev`: 14/14 (opens on the row with the saved values, Save only
  enabled by a real change, ± steps by 2.5 then by 1 after changing the
  step, typed and junk input, save updates the database, typing then
  saving without leaving the field saves the typed weight, the program
  row shows the new target); Lateral Raises reset afterwards.
- **Preferences and goals** (2026-12-21, `feat/settings-prefs`).
  `preferences.tsx` at the foot of the settings view: Weight unit (kg /
  lb, "Stored in kg"), Goals (Workouts per week ±1, 1–14; Tasks per week
  ±5, 5–200), Theme (explains dark comes later) and App password
  (explains the env var). Each control saves on tap and undoes itself if
  the save fails. `src/lib/prefs.ts` (server-only): kg/lb is the
  httpOnly `op_unit` cookie for a year (Q12 placeholder); Train reads it
  and passes it down, so targets show in lb with the database still in
  kg. Actions: `setWeightUnit()` and `updateGoals()` (both weekly goal
  rows in one `db.batch`). Checked in Chrome against `dev`: 9/9 (shown
  with kg and 5 / 35; lb sets the httpOnly cookie, the program shows
  "231.5 lb" and it survives a reload; goals save as 6 / 30; ten quick
  taps cap workouts at 14 in the UI and the database; back to kg). Goals
  reset to 5 / 35 afterwards.
- **Environment badge** (2026-12-21, `feat/env-badge`, asked for by the
  owner). `src/components/env-badge.tsx`, rendered once in the root
  layout: a small deep-green pill at the top of every screen (login
  included) reading "Dev data" on the laptop (no `VERCEL_ENV`: Neon
  `dev`) and "Preview · live data" on Vercel previews (which share
  production's database); nothing on the live site. Fixed, below the
  safe-area inset, no pointer events, so it never shifts or blocks the
  layout. Checked with three production builds (no `VERCEL_ENV`,
  `preview`, `production`) on `/login` (static) and `/`, `/train`
  (dynamic): the right label, and none in production; screenshot shows
  it clear of the date eyebrow.

### Phase 4 — Daily activity, streak, grid (done, confirmed 2026-12-21)

Work on `feat/activity`, one sub-branch per step.

- **Intensity as a generated column (Q10 placeholder)** (2026-12-20,
  `feat/activity-intensity`). `daily_activity.intensity` is now
  `GENERATED ALWAYS AS (case … end) STORED` from `todos_completed` and
  `session_count`, so it can't disagree with them and no action has to
  compute it. Migration `0001_intensity_generated` drops and re-adds the
  column (the table is empty everywhere) and restores the 0–4 CHECK,
  which drizzle-kit didn't re-create after the drop (edited before it was
  applied anywhere). `src/lib/activity.ts`: `intensityFor()` mirrors the
  SQL; `isActiveDay()`. Applied to `dev`; checked: 2 migrations recorded,
  column generated, CHECK present, all 21 combinations (0–6 todos × 0–2
  sessions) match `intensityFor()`, direct writes refused; `db:check`
  clean and `db:generate` finds no changes. Production gets it on the
  next deploy.
- **daily_activity written with every todo change** (2026-12-20,
  `feat/activity-writes`). `src/lib/activity-writes.ts`:
  `recountTodosForDay(date, tz)` is an upsert whose `todos_completed` is a
  subquery counting todos completed in that local day; a new row takes
  `is_rest_day` / `scheduled_split` from `workout_schedule`, an existing
  row keeps its own. `completeTodo` batches it with the update (one
  transaction, statements in order, so the count sees the write);
  `uncompleteTodo` and `deleteTodo` first read the todo's completion day
  and recount that day, so an un-check or delete fixes the right day.
  Recounting instead of ±1 means double taps or no-op updates can't drift
  the count. `src/lib/day.ts` gains `addDays()` and `dayOfWeek()`.
  Verified in Chrome against `dev`: 8 checks (no row before; first
  complete creates it with 2 — both today's done todos — and intensity 2;
  rest day and split copied from the schedule; 3; uncheck → 2; delete a
  done todo → 1; delete an open one → unchanged; last uncheck → 0, row
  kept); date helpers 14/14.
- **Streak calculation and activity reads** (2026-12-20,
  `feat/activity-streak`). `src/lib/streak.ts` (pure): `computeStreak()`
  walks back from today counting active days; today counts only once
  it's active (it never breaks the run); a rest day with no activity
  neither counts nor breaks (strict daily streak: a todo fills it); any
  other inactive day ends the run; rest comes from the row, else the
  schedule; the walk stops at the earliest row. `weekDots()` gives the
  Mon–Sun dots. `src/lib/activity-reads.ts` (server-only):
  `getActivity()` reads the last 371 days of `daily_activity` and the
  schedule in one `db.batch`. 12 streak checks pass. Limit: a streak
  longer than 371 days would be capped (revisit if that ever happens).
- **Streak card on Today** (2026-12-21, `feat/activity-streak`).
  `src/app/(tabs)/streak-card.tsx`: deep green card with the streak in
  lime hero type, a live dot (filled once today counts, outlined until
  then), "day streak", and the Mon–Sun dots. It pulses once, via the Web
  Animations API, only when the number goes up (skipped with reduced
  motion); the screen reader label says whether today counts yet. The
  Today page reads `getActivity()` alongside the todos and passes
  `computeStreak()` / `weekDots()` into it. Verified in Chrome against
  `dev` with 6 days of seeded history on a Monday: 7/7 (shows 4 before
  today counts; first todo → 5 and today's dot lit; one pulse; second
  todo leaves it at 5, no pulse; unchecking both → back to 4).
- **Contribution grid on Progress** (2026-12-21, `feat/activity-grid`).
  `src/lib/grid.ts` (pure): `buildGrid()` lays out 53 week columns,
  Monday at the top, the current week on the right (53 so a full 12
  months fits whatever weekday today is). Each cell takes its level from
  `daily_activity.intensity`; a day with no activity is outlined as rest
  if its own row says rest, else if the schedule does; days after today
  are empty. `src/app/(tabs)/progress/activity-grid.tsx`: the Activity
  card (10px cells, 3px gap, `--i0…--i4`, today outlined deep green,
  Less → More + Rest legend), scrolled to the latest week on open, with
  an accessible "N active days" summary. The Progress page reads the
  same `getActivity()` as the streak card, so the grid reads only
  `daily_activity`. Checked: 14 grid unit tests; 8 Chrome checks against
  `dev` (371 cells, rest outlines, today outline colour, opens scrolled
  to today, 10px cells, and completing a todo on Today lights today's
  cell).

### Phase 3 — Todos (done, confirmed 2026-12-20)

Work on `feat/todos`, one sub-branch per step merged back into it.

- **Day boundaries in one timezone (Q11 placeholder)** (2026-12-20,
  `feat/todos-data`). `src/lib/day.ts`: `appTimeZone()` reads the
  required `APP_TIMEZONE` (IANA; throws if unset or invalid),
  `localDate()`, `startOfLocalDay()` (DST-safe) and
  `formatEyebrowDate()`. `APP_TIMEZONE="Asia/Manila"` (the laptop's zone)
  set in Vercel (Production, Preview; Config) and `.env.development.local`;
  `.env.example` lists it; `scripts/predeploy.ts` fails a production build
  without it. 12 checks pass (late-evening Manila stays on the same day,
  New York DST days, Kolkata half-hour offset, unset/invalid throws). This
  is a Phase 4 roadmap item, done early because Today needs "today".
- **Todo reads, validation and server actions** (2026-12-20,
  `feat/todos-data`). `src/lib/todo-input.ts` (pure): `parseTodoInput`
  trims and checks title (1–200), category (≤ 40, free text), priority
  (low/medium/high, default medium), a real YYYY-MM-DD due date, notes
  (≤ 2000); `parseTodoId`. `src/lib/todos.ts` (server-only):
  `getTodayTodos()` = every open todo plus those completed since local
  midnight, oldest first so rows don't jump.
  `src/app/(tabs)/todo-actions.ts`: `createTodo` (useActionState shape),
  `completeTodo` (only open todos, so a double tap keeps the first time),
  `uncompleteTodo`, `deleteTodo`; each calls `requireAuth()`, validates,
  then `revalidatePath("/")`. 13 validation checks pass; the actions are
  exercised end to end with the UI in the next step. Phase 4 adds the
  `daily_activity` write to complete / uncomplete in the same `db.batch`.
- **Lazy DB client** (2026-12-20, `2d03d7b`). `src/db/index.ts` exports
  `getDb()`, which creates the client on first use. Before, it threw at
  import when `DATABASE_URL` was unset, so `next build` failed as soon as
  a page read the database (Next imports routes to collect page data).
  Build now passes with no database variables.
- **Today screen: task list** (2026-12-20, `feat/todos-ui`).
  `src/app/(tabs)/page.tsx` (dynamic; calls `requireAuth()`, then
  `getTodayTodos()`): eyebrow date in `APP_TIMEZONE` ("Sunday 20
  December"), "Today", then `task-list.tsx` (client): "Tasks" header with
  an "n of m" count that ticks on change (`animate-tick`, off for reduced
  motion), rows with a round check, title, high-priority dot and category
  tag, done rows struck through in muted-2, dashed empty state. Checking
  is optimistic (`useOptimistic` + transition) and calls
  `completeTodo`/`uncompleteTodo`. Each row is a `button role=checkbox`
  with `aria-checked` (a whole-row target; a nested shadcn `Checkbox`
  would be a button inside a button). Verified at 390px against the
  `dev` branch with seeded test todos: 11 checks (eyebrow date; open +
  done-today shown, yesterday's done hidden; oldest first; counts 1 of 4
  → 2 of 4; one priority dot; optimistic flip; complete, uncomplete and
  reload all persist in the database).
- **Failure handling for todos** (2026-12-20). The actions return
  `{ ok, error }` instead of throwing on a database error (logged
  server-side; "Couldn't save. Check your connection and try again.").
  The task list also catches a request that never reaches the server
  (offline): the row flips back and "No connection. The change wasn't
  saved." shows. `src/app/(tabs)/error.tsx` catches a screen that can't
  load (database unreachable) with "Couldn't load this" and Try again,
  keeping the tab bar. Found when the network dropped mid-test: the
  insert error reached the error boundary. Verified in Chrome: offline
  toggle (no error screen, row reverts, message) and a server with an
  unreachable database (error screen, tab bar kept).
- **Add Todo sheet + FAB** (2026-12-20). shadcn `Drawer` (vaul 1.1.2)
  restyled in `src/components/ui/drawer.tsx`: green-tinted backdrop, white
  sheet with 32px top corners, 44 × 5 grab handle, up to 88% height.
  `src/app/(tabs)/add-todo-sheet.tsx`: lime FAB above the tab bar opens
  "NEW TASK" with close; big borderless title input (auto-focused, Enter
  submits); category chips Work / Personal / Health / Admin plus a dashed
  "+" for a custom category (free text, shown as a selected chip);
  Low / Medium / High segmented control with a white thumb; "Add due
  date" and "Add notes" expand inline; "Add Task" disabled until the
  title has text. Posts through `createTodo` with `useActionState`;
  closes and resets on success; shows the error and keeps the text on
  failure or offline. Verified in Chrome at 390px against `dev`: 12
  checks (open, focus, disabled/enabled, every field saved, sheet closes,
  row appears, reopened sheet is empty, custom category + Enter submits)
  plus offline add (sheet stays open with the text and a message).
- **Task sheet + delete** (2026-12-20). Press and hold a row (500 ms), or
  right-click / the context-menu key, to open `task-sheet.tsx`: "TASK",
  the title, category · priority · due date · "Done today", notes, and
  "Delete task". A plain tap still checks the row (the design's whole-row
  toggle), so deleting always takes a deliberate second step. Delete is
  optimistic (`useOptimistic` now takes done/remove changes) and reverts
  with "No connection…" if it can't be sent. Rows suppress the iOS
  callout and text selection so the hold doesn't select text; an
  `sr-only` line tells screen readers about the hold. Verified in Chrome
  with touch events: 11 checks (hold opens the sheet with all fields and
  doesn't toggle; delete removes the row at once and in the database;
  count updates; a short tap still checks; context menu opens it; an
  offline delete brings the row back and leaves the database alone).

### Phase 2 — App shell (in progress)

- **shadcn initialised and DESIGN.md §2 tokens in `globals.css`**
  (2026-12-18). `shadcn@4.24.1 init`: Radix base, Nova preset (Lucide
  icons), CSS variables; added `components.json`, `src/lib/utils.ts`,
  `src/components/ui/button.tsx`. Tokens: brand values once in `:root`
  (`--lime`, `--green`, `--hair`, `--i0`–`--i4` …), shadcn's semantic
  tokens mapped onto them, brand utilities (`bg-lime`, `text-green`,
  `border-hair`, `bg-i3`, event tints), named radii (`rounded-field/
  card/streak/sheet`) and spacing (`px-gutter`, `gap-cards`, `p-card`,
  `h-primary`, `h-logger`). Verified: compiled `globals.css` with
  `@tailwindcss/postcss` against a sample of every new class (all
  generate, e.g. `.rounded-card { border-radius: 20px }`); `tsc`, lint
  and `next build` pass; `npm audit` unchanged (only the Serwist
  `semver` advisory). (`c36f8bb`)
- **Plus Jakarta Sans + DESIGN.md §3 type scale** (2026-12-18). Font via
  `next/font/google` (variable font, self-hosted, `--font-jakarta` on
  `<html>`) mapped to `--font-sans`; Geist removed. One utility per type
  role: `text-display` 104, `text-hero` 78, `text-session` 56,
  `text-stat` 50, `text-title` 40, `text-task` 32, `text-sheet` 28,
  `text-section` 22, `text-row` 18, `text-meta` 14.5, `text-eyebrow` 12,
  each with DESIGN.md's tracking and weight. Verified: every utility
  compiles with the right size/line-height/tracking/weight; `tsc`, lint,
  `next build` pass; `next start`: `<html>` carries the font class,
  `--font-jakarta` resolves to "Plus Jakarta Sans", `--font-sans` uses
  it, and the woff2 files are served (200, `font/woff2`). (`d48dc9e`)
- **Route stubs** (2026-12-18, `feat/app-shell-tabs`). `/` Today, `/train`,
  `/progress` in a `(tabs)` route group (so `/login` can sit outside the
  tab bar), sharing a `Screen` frame: top safe-area inset, 24px gutter,
  `text-title` heading. Page titles use a template ("Train · onepercent").
  Verified: `next build` lists the three routes; `next start` serves each
  with 200, the right `<title>` and `<h1>`; `tsc` and lint pass.
  (`99261c1`)
- **Bottom tab bar** (2026-12-18, `feat/app-shell-tabs`). Today · Train ·
  Progress (3 tabs per CLAUDE.md; Calendar waits on Q5/Q6), Lucide icons,
  fixed to the bottom: white, hairline top border, 70px bar plus
  `env(safe-area-inset-bottom)` (100px on iPhone, per DESIGN.md). Active
  tab deep green with `aria-current="page"`, others `muted-2`. The tabs
  layout pads content clear of it. Verified: build, `tsc`, lint pass;
  served HTML marks only the current tab; screenshots of all three tabs in
  390px frames show the bar, labels and active state as designed.
  (`24259ab`, merged into `feat/app-shell`)
- **Session code for the password gate** (2026-12-18,
  `feat/app-shell-gate`). `src/lib/session-token.ts`: stateless token
  `<expiry>.<HMAC-SHA256(APP_PASSWORD, payload)>`, 180-day expiry,
  constant-time compare; Web Crypto only, so the proxy can use it.
  `src/lib/session.ts` (server-only): `checkPassword`, `isAuthenticated`,
  `requireAuth` (for Server Actions), `startSession` (httpOnly,
  SameSite=Lax, Secure in production). Verified: 13 scripted checks pass
  (fresh, near-expiry, expired, wrong secret, extended expiry, tampered
  signature, missing/garbage/extra-segment tokens, compare helper); `tsc`
  and lint pass. (`2fdb019`)
- **Login page** (2026-12-18, `feat/app-shell-gate`). `/login` outside the
  tab group: title, password field (shadcn `Input`, field style), lime
  Sign in button, error line. Server Action `login` checks the password,
  pauses 800 ms on a wrong one, sets the session cookie and redirects to
  `next`, which `safeNext` limits to same-site paths. Already signed in →
  straight to `next`. Verified: 11 `safeNext` cases pass; against
  `next start` with a throwaway `APP_PASSWORD`, 13 checks pass by
  submitting the form as a no-JS browser: page renders without tab bar,
  off-site `next` becomes `/`, wrong password shows the error and sets no
  cookie, right password 303s to `/train` with `op_session` (HttpOnly,
  SameSite=Lax, Path=/, Max-Age 180 days, Secure), signed-in `/login`
  redirects to `next`. (`6c5b152`)
- **`cn` taught our design tokens** (2026-12-18). Found from a login
  screenshot: "Sign in" rendered at shadcn's 14px, not `text-row`. `cn`
  didn't know `text-row` is a font size, `h-primary` a height or
  `rounded-card` a radius, so shadcn's defaults survived and CSS order
  decided. `src/lib/utils.ts` now builds `cn` with `createCn` extending
  the `text`, `spacing` and `radius` theme scales; `button.tsx` and
  `input.tsx` import it. Verified: 7 merge cases pass; screenshot shows
  the button at 18px bold; build, `tsc`, lint pass. (`567a8d5`)
- **Password gate on** (2026-12-18). `src/proxy.ts` redirects any request
  without a valid `op_session` cookie to `/login?next=<path>`; the matcher
  leaves out `_next/static`, `_next/image`, `favicon.ico`,
  `manifest.webmanifest`, `serwist/`, `icons/` and `/login`. `.env.example`
  lists `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `APP_PASSWORD`
  (`.gitignore` now lets it through). Verified against `next start`: 19
  checks pass. Signed out, `/`, `/train`, `/progress?x=1`, `/loginx` and
  unknown paths 307 to `/login` with the right `next`; `/login`, the
  manifest, `/serwist/sw.js`, icons, favicon and CSS stay 200; signing in
  through the form gives a cookie that opens all three tabs; tampered and
  malformed cookies are redirected. With `APP_PASSWORD` unset, pages
  redirect to `/login`, which still renders (fails closed). (`cdafc24`)
- **Offline fallback** (2026-12-20, `feat/offline-fallback`). Static
  `/~offline` page ("You're offline" + Try again), precached through
  `additionalPrecacheEntries` (revision = Vercel commit SHA) and served by
  Serwist's `fallbacks` for any failed document navigation. Left out of
  the proxy matcher so the service worker can fetch it signed out.
  Verified for real over the Chrome DevTools Protocol against `next start`:
  signed in, service worker activated and controlling, `/~offline` in the
  precache; then **stopped the server**: an unvisited page showed the
  offline page with Try again, and a visited page (`/`) came from the
  runtime cache. Build, `tsc`, lint pass. (`9c2a1cf`)
- **Seed `--if-empty` mode** (2026-12-20, `feat/deploy-pipeline`): does
  nothing unless `exercises` is empty, so the production deploy seeds a
  fresh database once and never re-seeds a program the owner emptied.
  Verified against `dev`: `--if-empty` skips (16 exercises present); plain
  seed still inserts 0. (`855cd34`)
- **Production migrate + seed on deploy** (2026-12-20). `vercel.json` runs
  `npm run build:vercel` = `scripts/predeploy.ts` then `next build`.
  predeploy logs `VERCEL_ENV` and a sha256 fingerprint of each DB host
  (never the URL); only when `VERCEL_ENV=production` it runs `drizzle-kit
  migrate` then `seed --if-empty`, calling the local CLIs with Node
  directly (no shell, no npx lookup); any failure fails the build, so the
  previous deployment stays live. `engines.node` pinned to 24.x (local
  dev runs 24; Vercel defaulted to 26). Verified locally: preview → skips;
  production without a DB URL → refuses (exit 1); production against the
  `dev` branch → migrate no-op, seed skipped, exit 0; full
  `build:vercel` as a preview build passes. On Vercel, a preview build
  (Node 24, Ready) logged the `main` fingerprints and skipped. (`53976f5`)
- **First production deploy** (2026-12-20, `ba79ce8`, 45 s, Node 24).
  Build log: predeploy saw production's host fingerprints
  (`d1d06b8d5548` / `bcd1b3df05d7`), applied `0000_init`, then "seed
  (--if-empty): empty database, seeding" inserted 16 / 9 / 7 / 7 / 2.
  Neon `main` checked read-only afterwards: 9 public tables, 1 recorded
  migration, the seed rows. Live site: `/login`, `/~offline`,
  `/serwist/sw.js`, manifest and icons 200; every security header present
  and HSTS from Vercel; gate 19/19 and login 13/13 against production with
  the real password (signing in works).
- **`APP_PASSWORD` set and guarded** (2026-12-20). A random 32-character
  value is set in Vercel (Production, Preview; Secret) and in
  `.env.development.local` (the owner reads it there; never printed).
  `scripts/predeploy.ts` now fails a production build if `APP_PASSWORD` is
  missing, since the gate fails closed and the deploy would be unusable.
  Verified: production without it → exit 1; preview → skips; production
  against `dev` → migrate no-op, seed skipped, exit 0.
- **Security headers + noindex** (2026-12-20). `next.config.ts`:
  `poweredByHeader: false`; on every path `X-Content-Type-Options:
  nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy:
  strict-origin-when-cross-origin`, a `Permissions-Policy` that turns off
  camera, microphone, geolocation and topics, and `X-Robots-Tag: noindex,
  nofollow`; `layout.tsx` adds `robots: noindex, nofollow`. Verified on a
  production server: headers on `/login`, `/serwist/sw.js`, the manifest
  and `/~offline`; `Service-Worker-Allowed` kept; gate 19/19; real
  offline test passes.

### Phase 1 — Data layer (done, confirmed 2026-12-18)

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
  `main` (confirmed 2026-12-20 by build-log host fingerprints).
- **No Content-Security-Policy yet** (2026-12-20): Next's inline scripts
  would need per-request nonces, which makes every page dynamic. The other
  headers cover clickjacking, sniffing and referrers; revisit if the app
  ever renders untrusted HTML.
- **Seed is insert-only** (owner, 2026-12-16): never overwrites targets,
  program or schedule edited in the app. Programs seed only into an empty
  split so removed exercises don't return. Workflow written up in
  `docs/schema.md` → Seeding / Database workflow.

## Files touched

- Phase 2: `components.json`, `src/app/globals.css`, `src/lib/utils.ts`,
  `src/components/ui/button.tsx`, `src/app/layout.tsx`,
  `src/app/(tabs)/{page,train/page,progress/page}.tsx`,
  `src/app/(tabs)/layout.tsx`, `src/components/screen.tsx`,
  `src/components/tab-bar.tsx`, `src/lib/session-token.ts`,
  `src/lib/session.ts`, `src/app/login/{page,login-form,actions,safe-next}`,
  `src/components/ui/input.tsx`, `src/proxy.ts`, `.env.example`,
  `src/app/~offline/{page,retry-button}.tsx`, `src/app/sw.ts`,
  `src/app/serwist/[path]/route.ts`, `scripts/predeploy.ts`, `vercel.json`,
  `.gitignore`, `package.json`,
  `package-lock.json`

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

- **shadcn: Radix base, Nova preset:** DESIGN.md §4 maps sheets to
  `Drawer` (vaul, built on Radix); Nova brings Lucide icons. The CLI's
  default font (Geist) is replaced by Plus Jakarta Sans.
- **`cn` package instead of `clsx` + `tailwind-merge`:** what
  shadcn 4.x installs; maintained by shadcn (`shadcn-ui/cn`), checked.
- **Tokens: brand values once, shadcn's names mapped onto them:**
  `primary` = lime with deep green text (contrast rule), `muted` =
  field surface and `muted-foreground` = DESIGN.md's `--muted` text
  (shadcn uses "muted" for the surface), `border`/`input` = hairline,
  `accent` = lime tint, `ring` = green-soft. Destructive keeps shadcn's
  red (DESIGN.md has none).
- **Type scale as named Tailwind text utilities** (`text-display` …
  `text-eyebrow`), each setting size, line height, tracking and weight:
  one class per DESIGN.md role. Ranges use the midpoint (Big stat 50,
  Row 18 / 650, Meta 14.5); override with `font-*` where needed.
  "Task input" is `text-task`, because `text-input` would clash with the
  `input` colour token. No mono font (DESIGN.md has none); Tailwind's
  default stack stays.
- **Active tab is deep green, not lime:** DESIGN.md's tab bar uses green
  for the current tab; lime is reserved for state.
- **Tab screens in a `(tabs)` route group:** `/login` sits outside it, so
  it gets no tab bar, without a second root layout.
- **Password gate session: signed stateless cookie, one env var.** The
  cookie is `<expiry>.<HMAC>` keyed by `APP_PASSWORD`: no session table,
  no extra secret to manage, and changing the password signs every
  device out. The password is never stored in the cookie. Unset
  `APP_PASSWORD` fails closed (nobody can sign in).
- **`requireAuth()` in Server Actions as well as the proxy:** Next 16's
  docs warn a proxy matcher can miss Server Function POSTs.
- **`cn` extended with our token names** (`src/lib/utils.ts`). Keep its
  lists in step with `globals.css`. Gotcha: `shadcn add` generates
  `import { cn } from "cn"`; switch each new component to
  `@/lib/utils`.
- **Migrations run in the Vercel production build, gated on
  `VERCEL_ENV=production`:** can't ship code ahead of its schema; a failed
  migration fails the deploy. Previews skip it because they share
  production's `DATABASE_URL`.
- **Node 24.x pinned (`engines`):** same major locally and on Vercel; 24 is
  the LTS line.
- **Light theme only:** shadcn's `.dark` block removed; dark theme is a
  roadmap "Later" item.

## Ruled out / didn't work

- Serwist's default `reloadOnOnline`: a full page reload on reconnect
  wipes open sheets and unsaved input; refresh data in place instead
  (`OnlineRefresh`).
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

- **The app password** is in `.env.development.local` (`APP_PASSWORD`)
  and in Vercel (Production, Preview). To change it, change both and
  redeploy; changing it signs out every device
- Q1–Q7, Q10–Q12 in `docs/open-questions.md`
- **Remaining `npm audit` advisory (moderate):** `semver` inside
  `@serwist/turbopack`, no fix available yet. Build-time only; re-check
  when Serwist updates
- **Neon `main` is still empty** until the first production deploy
  (Phase 2), which migrates it and seeds it once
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

1. **Owner: install check (reminder, carried from 2026-12-20).** On
   Android: Chrome → ⋮ → Add to Home screen / Install app. On iPhone:
   Safari → https://one-percent-cyan.vercel.app → sign in (password:
   `APP_PASSWORD` in `.env.development.local`) → Share → Add to Home
   Screen; open it from the Home Screen and check it runs full-screen with
   the tab bar clear of the home indicator. Then confirm Phase 2 done.
2. ~~Try the Today screen on the phone~~ **Done:** Phase 3 confirmed by
   the owner on Android, 2026-12-20.
3. ~~Owner: Phase 4 check on the phone~~ **Done:** confirmed by the
   owner on Android, 2026-12-21. Deployed 2026-12-21 (`main` at
   `ab7db22`; production build ran `0001_intensity_generated`, seed
   skipped; read-only check: 2 migrations, `intensity` generated with its
   CHECK; Today shows the streak card, Progress the grid, gate still
   redirects). Check: the first todo of the day ticks the streak up once,
   a second doesn't; Progress shades today. Then confirm Phase 4 done.
   Production had 2 open todos and none completed, so no backfill was
   needed.
4. ~~Phase 5 — Schedule and settings~~ **Done:** confirmed by the owner on
   Android, 2026-12-22. Was:
   every item is built and **deployed 2026-12-21** (`main` at `fe3f9ac`;
   the production build had nothing to migrate and skipped the seed; live
   check: Today shows "Upper day", Train has the gear, Progress the grid,
   signed-out `/train` redirects). Before deploying: tsc, eslint,
   `db:check`, `db:generate` (no changes), build, 66 unit tests, and the
   streak (7/7) and grid (8/8) browser tests re-run. **Owner:** check the
   "Done when" on the phone (Train → gear → set today to Rest → Save:
   Train shows "Rest", Today "Rest day"; set it back), then confirm
   Phase 5 done.
5. ~~Phase 3 follow-up — Edit a task~~ **Done:** confirmed by the owner on
   Android, 2026-12-22. Was: (added to the roadmap by the owner
   on 2026-12-21; **built** 2026-12-22 on `feat/todo-edit`, every item
   ticked, browser-tested on `dev`). **Deployed 2026-12-22** (`main` at
   `959a0be`; nothing to migrate, seed skipped; live check: signed-out `/`
   redirects to login, no env badge, Today shows a details button per
   task, the sheet opens; nothing saved). Next: the owner checks "Done when" on the phone: tap a
   task's › button, change title, category, priority, due date and notes,
   Save, reload; the changes stay. Then Phase 6.
6. **Phase 6 — Session logging** (next): Train's today's plan, start /
   log / close a session, the set logger with Repeat Last Set, the mini
   session bar. Per the owner's standing preference, design changes go
   into `design/prototype.html` first.

The Neon `dev` branch holds test todos from today's checks; clear them
any time.
