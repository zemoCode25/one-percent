# CLAUDE.md

Guidance for Claude Code working in this repository. Read this before writing
code. It captures decisions already made so you build against the spec rather
than re-deriving intent.

## What this is

A personal, single-user PWA combining a todo list (with trend charts, a
GitHub-style contribution grid, and streaks) and an upper/lower gym workout
tracker (machine and cable exercises). Mobile-first. Built for one user — the owner — not multi-tenant.

## Tech stack

- **Next.js** (App Router), TypeScript
- **Drizzle ORM** over the **Neon** serverless Postgres driver — never write
  raw SQL; use Drizzle query builder and migrations
- **shadcn/ui** for components; charts via shadcn's chart wrapper (Recharts)
- **Serwist** for the PWA/service-worker layer (not the older next-pwa)
- **Server Actions** for all writes
- Deployed on **Vercel**

## Non-negotiable decisions

- **Single-user, no auth.** Do not add a `user_id` column anywhere or thread a
  user identity through the app. If auth is ever needed it's one migration
  away. Access is gated by a password check in `src/proxy.ts` (Next 16's
  name for middleware) against an env var — not Vercel deployment protection (which interferes with the service
  worker and install prompt).
- **Manual rest entry.** Rest between sets is a typed number (minutes), not a
  live timer. Keep the set-logging screen minimal.
- **Streak belongs to the day, not the module.** A day counts as active if the
  user completed at least one todo OR logged a workout session. This lets a
  strict daily streak coexist with rest days (rest days get filled by todo
  activity). Do not build a workout-only streak that breaks on rest days.
- **Rest days are explicit data**, driven by the weekly schedule, so the grid
  renders them as neutral cells rather than gaps that read as failure.

## Data model (7 tables, Drizzle)

No `user_id` on any table (see above).

- **`exercises`** — seed data, 16 rows. Rows are never added or removed at
  runtime; only the target and weight-step fields are edited.
  `id, name, slug, group ('upper'|'lower'), section ('push'|'pull'|null),
parent_id, tracks_weight, tracks_distance, tracks_feeling, is_unilateral,
distance_unit ('steps'|'cm'|null), default_rest_seconds, target_sets,
target_reps, target_weight_kg, weight_step_kg, sort_order`
- **`workout_schedule`** — 7 rows, upserted.
  `day_of_week (0-6, 0 = Sunday), split ('upper'|'lower'|null)` — null means
  rest day.
- **`workout_sessions`** — `id, split, started_at, ended_at, notes`
- **`workout_sets`** — `id, session_id, exercise_id, set_index, reps,
weight_kg, rest_seconds, distance, feeling (1-5), to_failure,
side ('left'|'right'|null), created_at`
- **`todos`** — `id, title, notes, category, priority, due_date, completed_at,
created_at`
- **`goals`** — `id, type ('todos_completed'|'workout_sessions'),
period ('week'|'month'), target, active`
- **`daily_activity`** — denormalized rollup for the grid and streak.
  `date, todos_completed, sets_logged, session_count, intensity (0-4),
is_rest_day, scheduled_split`. Write to this from the same server action that
  completes a todo or closes a session — never recompute the grid/streak from
  raw rows on load.

### Exercise seed

Every exercise is a machine or cable movement: `tracks_weight` true, and the
weight logged is the number the stack shows. Each has an editable target
(sets × reps · kg). Targets are written at runtime through a server action
when the user progresses.

**Upper**: 9 exercises, the same on every upper day. The session shows
them under Push and Pull headings (`section`).

| Section | Exercise            | Target         |
| ------- | ------------------- | -------------- |
| Push    | Pec Dec             | 2 × 8 · 105 kg |
| Push    | Shoulder Press      | 2 × 7 · 32 kg  |
| Push    | Incline Chest Press | 2 × 6 · 22.5 kg|
| Push    | Lateral Raises      | 2 × 7 · 34.5 kg|
| Push    | Ab Crunches         | 2 × 6 · 25 kg  |
| Push    | Incline Curls       | 2 × 7 · 32 kg  |
| Pull    | Lat Pulldown        | 2 × 6 · 54 kg  |
| Pull    | Wide Grip Row       | 2 × 8 · 32.5 kg|
| Pull    | Close Grip Row      | 2 × 6 · 32.5 kg|

**Lower**: 7 exercises, no section headings. Triceps are trained on lower
days on purpose.

| Exercise          | Target         |
| ----------------- | -------------- |
| Leg Press         | 2 × 8 · 40 kg  |
| Leg Curls         | 2 × 6 · 45 kg  |
| Adduction         | 2 × 6 · 65 kg  |
| Calf Raises       | 2 × 7 · 87.5 kg|
| Leg Extension     | 2 × 7 · 49.5 kg|
| Tricep Pushdowns  | 2 × 7 · 21.5 kg|
| Overhead Triceps  | 2 × 7 · 12.5 kg|

**Default schedule** (Monday start): Mon Upper · Tue Lower · Wed Upper ·
Thu Rest · Fri Upper · Sat Lower · Sun Rest.

### Capability flags drive the set-logger UI

The set logger shows fields based on these flags, not a fixed layout. In the
current seed every exercise has `tracks_weight` and nothing else. The
`tracks_distance`, `tracks_feeling`, `is_unilateral` and `parent_id` columns
stay in the schema, all false/null, so calisthenics exercises can return
later without a migration. `to_failure` is a per-set switch, off by default.

- **Pre-fill:** the draft set copies the last logged set for that exercise;
  if there is none, it uses the exercise's target.
- **Weight stepper:** steps by the exercise's `weight_step_kg`, which matches
  that machine's stack. Any value can still be typed.
- The logger shows the target (e.g. "Target 2 × 8 · 105 kg") next to the
  logged sets.

## Screens

Bottom tab bar, 3 tabs: **Today**, **Train**, **Progress**.

- **Today** — todo list, streak count, today's scheduled split as a line
  (reads as complete on rest days). Floating add button opens the Add Todo
  bottom sheet.
- **Train** — opens on today's scheduled split with a Start button; "train
  something else" is a secondary link. Gear icon (top-right) opens the settings
  sheet holding the weekly schedule, kg/lb, goal targets, password/theme.
  Active session = dark `#163300` header + scrollable exercise cards, each
  expanding into the set logger.
- **Progress** — contribution grid (7×~52, white→lime intensity), completion
  trend line, goal rings, per-exercise progression chart with an exercise
  picker.

The **set logger** is the screen that decides whether the app gets used. One
tap to repeat the previous set's values ("Repeat Last Set"). Never require
typing four fields per set.

## Design language

Near-monochrome base, large typography carrying the hierarchy, in the spirit
of Wise's product design. Two brand colors, used only to signal state — never
as decoration:

- `#80E142` (lime) — active streak, completed grid cells, running/active
  state, primary button fills, selected schedule day
- `#163300` (deep green) — primary text color (not pure black) and dark solid
  surfaces (e.g. active session header)

Off-white/white background. White cards, hairline borders (not heavy shadows),
consistent radius (~16-20px cards, full-round pills and tab bar). Restrained
motion only: numbers ticking up on completion, a logged set sliding into the
list, a single streak pulse on increment. No bouncy or per-card entrance
animations. iOS safe-area padding on the tab bar.

## Roadmap

Work phases in order; each phase ends in something usable. Tick items off
(`[x]`) in the same commit that completes them, and add the commit hash to
finished phases. A phase is done when its **Done when** line is true, not
when every box is ticked. If an item depends on an open question (Q#, see
below), use the placeholder or skip it; don't guess.

### Phase 0 — Foundation ✅ mostly done

- [x] Create Next App scaffold, starter page cleaned out
- [x] Bare-bones PWA: Serwist via `@serwist/turbopack`, `app/manifest.ts`,
      placeholder icons, iOS metadata, service worker off in dev (`9a73040`)
- [ ] Upgrade Next past 16.4.4 (16.3.5 has a critical advisory in
      `npm audit`), then re-run `npm run build`
- [ ] Add `.claude/settings.local.json` to `.gitignore`
- [ ] Delete starter SVGs in `public/` (Q9)

### Phase 1 — Data layer

- [ ] Install `drizzle-orm`, `@neondatabase/serverless`, `drizzle-kit`
- [ ] `drizzle.config.ts`; `DATABASE_URL` in `.env.local` (never committed)
- [ ] `src/db/schema.ts`: the 7 tables in "Data model", with enums for
      group/section/split/side
- [ ] `src/db/index.ts`: Neon client + Drizzle instance (server-only)
- [ ] First migration generated and applied
- [ ] Seed script (`npm run db:seed`): 16 exercises, 7 schedule rows, default
      goals. Idempotent: upserts by `slug` / `day_of_week`, safe to re-run

**Done when:** a fresh Neon database can be migrated and seeded with two
commands, and re-running the seed changes nothing.

### Phase 2 — App shell

- [ ] `shadcn` init; tokens from `design/DESIGN.md` §2 in `globals.css`
- [ ] Plus Jakarta Sans via `next/font/google` mapped to `--font-sans`;
      type scale from DESIGN.md §3
- [ ] Bottom tab bar with safe-area padding; route stubs `/`, `/train`,
      `/progress` (tab count: Q6)
- [ ] Password gate in `src/proxy.ts` (Next 16 renamed `middleware.ts`) +
      a login page setting an httpOnly cookie. Must let through
      `/manifest.webmanifest`, `/serwist/*`, `/icons/*` and the login page
- [ ] Offline fallback page wired into `sw.ts`
- [ ] First Vercel deploy with env vars; install on iPhone over HTTPS

**Done when:** the deployed app asks for the password, installs to the
Home Screen and opens standalone with the tab bar clear of the home
indicator.

### Phase 3 — Todos

- [ ] Today screen: task list, "n of m" count, done rows struck through
- [ ] Add Todo sheet (`Drawer`): title, category, priority, due date, notes
- [ ] Server actions `createTodo`, `completeTodo`, `uncompleteTodo`,
      `deleteTodo`

**Done when:** todos can be added, checked, unchecked and deleted on the
phone, and they survive a reload.

### Phase 4 — Daily activity, streak, grid

- [ ] Day boundaries in a single fixed timezone (Q11)
- [ ] `completeTodo` / `uncompleteTodo` update `daily_activity` in the same
      action (and transaction)
- [ ] Intensity 0–4 formula (Q10)
- [ ] Streak: consecutive active days ending today (or yesterday, if today
      isn't active yet). Rest days with no activity don't break it
- [ ] Streak card on Today; contribution grid on Progress (7 × 52, rest days
      outlined, today outlined in deep green)

**Done when:** completing the first todo of the day ticks the streak up
once, and the grid reads only from `daily_activity`.

### Phase 5 — Schedule and settings

- [ ] Settings sheet from the Train gear icon
- [ ] Weekly schedule editor (Upper / Lower / Rest per day); `upsertSchedule`
      also updates `is_rest_day` / `scheduled_split` on future
      `daily_activity` rows
- [ ] Per-exercise target and weight-step editing
- [ ] Goal targets, kg/lb, theme (where preferences live: Q12)

**Done when:** changing the schedule changes what Train and Today show for
upcoming days.

### Phase 6 — Session logging

- [ ] Train screen: today's split, Start Session, "train something else",
      rest-day and done states, this-week row
- [ ] `startSession`, `logSet`, `closeSession`; an empty session is deleted,
      not counted
- [ ] Active session: deep-green header, exercise cards under Push / Pull
      headings on upper days, one card open at a time
- [ ] Set logger: pre-fill from last set or target, reps + weight steppers
      (`weight_step_kg`), typed rest, to-failure switch, target shown
- [ ] Repeat Last Set logs in one tap; Log Set logs the draft
- [ ] Mini session bar when minimized
- [ ] `closeSession` updates `daily_activity` (sessions, sets, intensity)
- [ ] Bad gym signal: try `experimental.useOffline` so `logSet` retries
      instead of failing; show an "offline, will sync" state

**Done when:** a full upper session can be logged on the phone with mostly
single taps, and finishing it counts toward the streak.

### Phase 7 — Progress charts and goals

- [ ] Tasks-completed trend (30 days)
- [ ] Goals for this week (rings or bars: Q7)
- [ ] Per-exercise progression chart with exercise picker

**Done when:** each chart reads real data from a few weeks of use.

### Later (not scheduled)

- Calendar tab, events, reminders and web push (Q5)
- Calisthenics exercises returning (Q4)
- Dark theme
- Replacing the placeholder app icon

## Conventions

- Writes go through Server Actions; keep `daily_activity` updated in the same
  action that mutates todos or sessions.
- Store weight in kg internally; display unit is a settings preference.
- Distance is unit-aware per exercise (`distance_unit`); don't hardcode cm.
- Prefer shadcn primitives over hand-rolled components so the design tokens
  stay consistent.

## Open questions

Still being decided. Don't build against any of these until it's answered;
use the stated placeholder where one is given. Once a question is settled,
move the answer into the relevant section above and delete it here.

### Workouts

1. **Weight step per machine.** Each exercise has a `weight_step_kg`, but
   the real stack increments aren't known yet. Weights like 34.5, 21.5 and
   49.5 kg suggest some machines use 1 kg steps or add-on plates.
   *Placeholder: 2.5 kg for every exercise.*
2. **Default rest time.** `default_rest_seconds` for every exercise.
   *Placeholder: 120 seconds.*
3. **Incline Curls target.** Incline Curls replaced Preacher Curls and kept
   its 2 × 7 · 32 kg target. Confirm that's right for the new exercise.
4. **Calisthenics exercises.** Removed for now. Which ones come back, and
   when? Their columns are kept in the schema, unused.

### Scope and screens

5. **Calendar tab.** `design/DESIGN.md` adds a fourth Calendar tab with
   events, reminders and web push. That needs `events`, `event_reminders`
   and `push_subscriptions` tables and a `todos.due_time` column, none of
   which are in the data model above. Build it now, later, or not at all?
6. **Tab count.** This file says 3 tabs; DESIGN.md says 4 (with Calendar).
   Depends on question 5.
7. **Goals: rings or bars.** This file says rings; DESIGN.md and the canvas
   use bars.

### Data and rules

10. **Intensity formula.** `daily_activity.intensity` is 0–4, but nothing
    defines how todos and sets map to it. *Placeholder: 0 = nothing;
    1 = 1 todo; 2 = 2–3 todos; 3 = 4+ todos or a session; 4 = a session
    plus 2+ todos.*
11. **Timezone.** Which timezone decides where a day starts and ends for the
    streak and grid? Server time on Vercel is UTC, which would split late
    evenings into the next day. *Placeholder: an `APP_TIMEZONE` env var
    (IANA name), required.*
12. **Where preferences live.** kg/lb, theme and similar settings have no
    table in the data model. Add a small `settings` table, or keep them in a
    cookie? *Placeholder: cookie.*

### Housekeeping

8. **Design files out of date.** `design/DESIGN.md` and `design/canvas.html`
   still show the calisthenics exercises and the push/pull/legs split.
   Update them to the upper/lower gym setup, or leave them as an old visual
   reference?
9. **Unused starter assets.** `public/` still has the Create Next App SVGs
   (`next.svg`, `vercel.svg`, `file.svg`, `globe.svg`, `window.svg`).
   Delete them?
