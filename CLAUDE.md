# CLAUDE.md

Guidance for Claude Code working in this repository. Read this before writing
code. It captures decisions already made so you build against the spec rather
than re-deriving intent.

## What this is

A personal, single-user PWA combining a todo list (with trend charts, a
GitHub-style contribution grid, and streaks) and a push/pull/legs workout
tracker. Mobile-first. Built for one user — the owner — not multi-tenant.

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
  away. Access is gated by a password check in `middleware.ts` against an env
  var — not Vercel deployment protection (which interferes with the service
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

- **`exercises`** — seed data, ~11 rows, never written at runtime.
  `id, name, slug, group ('push'|'pull'|'legs'), parent_id, tracks_weight,
tracks_distance, tracks_feeling, is_unilateral,
distance_unit ('steps'|'cm'), default_rest_seconds, sort_order`
- **`workout_schedule`** — 7 rows, upserted.
  `day_of_week (0-6), split ('push'|'pull'|'legs'|null)` — null means rest day.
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

### Capability flags drive the set-logger UI

The exercise form shows fields conditionally off these flags, not a fixed
layout. Seed values:

- Plain reps/sets/rest: Push-ups, Diamond Push-ups, Chin-ups, regular Pull-ups
- `tracks_weight`: Lateral Raise, Goblet Squat, Bulgarian Squat
- `tracks_distance` (`steps`): Pike Push-ups
- `tracks_distance` (`cm`) + `tracks_feeling`: both Australian Pull-up variants
- `is_unilateral` (log per side): Pistol Squat, Bulgarian Squat
- `to_failure` default true: Negative Pull-ups

### Variants use parent_id

Sibling rows that group in the picker but chart independently:

- Pull-ups → regular + negative (negative carries `to_failure`)
- Australian Pull-ups → mid-back + lats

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

## Build order

1. Schema, Drizzle config, Neon connection, 11-row exercise seed
2. App shell — tab bar, type scale, color tokens, Serwist manifest, password
   middleware
3. Todos (simpler CRUD; proves the server-action pattern)
4. `daily_activity` writes + contribution grid + streak
5. Weekly schedule + settings sheet
6. Session logging (needs the most iteration)
7. Charts and goals last, once there's real data

## Conventions

- Writes go through Server Actions; keep `daily_activity` updated in the same
  action that mutates todos or sessions.
- Store weight in kg internally; display unit is a settings preference.
- Distance is unit-aware per exercise (`distance_unit`); don't hardcode cm.
- Prefer shadcn primitives over hand-rolled components so the design tokens
  stay consistent.
