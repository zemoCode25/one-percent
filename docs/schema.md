# Database schema

The database schema. **Implemented in `src/db/schema.ts`**; the first
migration is `drizzle/0000_init.sql` (applied to the Neon `dev` branch
2026-12-18; `main` gets it on the first production deploy).
When the schema changes, update this file, `src/db/schema.ts` and a new
migration (`npm run db:generate`) in the same commit, and keep the summary
in `AGENTS.md` ("Data model") in step.

- Postgres on Neon, accessed only through Drizzle (no raw SQL).
- Our tables live in the `public` schema. Neon also created a `neon_auth`
  schema (9 tables, from the Neon Auth feature the Vercel integration
  turns on). It is not ours: unused, not in our migrations, leave it alone.
- Every root table has a required `user_id` → `users.id` (Phase 10, migrations
  `0004_accounts` and `0005_accounts_required`). `session_exercises` and
  `workout_sets` belong to their session's user. Unique keys are per user:
  `exercises (user_id, slug)`, `program_exercises (user_id, split, exercise_id)`,
  one planned session per `(user_id, date)`; `workout_schedule` and
  `daily_activity` have the primary keys `(user_id, day_of_week)` and
  `(user_id, date)`. The table sections below don't repeat this.
- 18 tables, 4 of them for accounts: `users` (`timezone`, null = `APP_TIMEZONE`;
  `weight_unit`, and `bill_alerts` / `streak_alerts`, both on by default), `auth_sessions`, `auth_accounts`, `auth_verifications`. Snake_case column names in the database.

## Conventions

| Thing | Choice | Why |
| ----- | ------ | --- |
| Primary keys | `integer`, generated always as identity | Small and ordered; `users` and `auth_*` use Better Auth's text ids |
| Timestamps | `timestamp with time zone`, default `now()` | Stored in UTC; day boundaries use the user's timezone (Q11) |
| Times of day | `time` | Events and due times are local wall-clock values; read back as `HH:MM:SS`, shortened by `toHM()` in `src/lib/calendar.ts` |
| Calendar days | `date` | The streak, grid and today's plan are about local days, not instants |
| Weights | `numeric(6,2)`, kg | Exact for 2.5 / 1 kg steps (no float drift); display unit is a preference |
| Rest | `integer` seconds | The UI types minutes; store seconds |
| Small ranges | `smallint` + `CHECK` | `feeling` 1–5, `intensity` 0–4 |
| Fixed choices | Postgres enums (below) | The database rejects bad values |
| Foreign keys | `ON DELETE CASCADE` from child to session | Deleting an empty session removes its plan rows |

## Enums

| Enum | Values | Used by |
| ---- | ------ | ------- |
| `split` | `upper`, `lower` | `exercises.group`, `workout_schedule.split`, `program_exercises.split`, `workout_sessions.split`, `daily_activity.scheduled_split` |
| `section` | `push`, `pull` | `exercises.section` |
| `distance_unit` | `steps`, `cm` | `exercises.distance_unit` |
| `side` | `left`, `right` | `workout_sets.side` |
| `session_status` | `planned`, `active`, `done` | `workout_sessions.status` |
| `priority` | `low`, `medium`, `high` | `todos.priority` |
| `goal_type` | `todos_completed`, `workout_sessions` | `goals.type` |
| `goal_period` | `week`, `month` | `goals.period` |
| `event_repeat` | `none`, `daily`, `weekly`, `biweekly`, `monthly`, `yearly` | `events.repeat`, `todo_series.repeat` |
| `event_color` | `sage`, `stone`, `sand`, `mist` | `events.color` |
| `reminder_kind` | `event`, `task`, `series`, `streak` | `reminder_deliveries.kind` |

## How the workout tables fit together

```
exercises ──< program_exercises      each split's permanent list (Settings → Program)
    │
    ├──< session_exercises >── workout_sessions    one session's list: today's plan,
    │                               │               with skips, order and additions
    └──< workout_sets >─────────────┘               sets logged in a session

workout_schedule   which split runs on each weekday (7 rows)
```

- **Program** (permanent): `program_exercises` holds the ordered list for each
  split. Edited in Settings → Program. Applies to every future session.
- **Today's plan** (today only): when the Train screen first needs today's
  plan, a `workout_sessions` row is created with `status = 'planned'`, and
  its `session_exercises` are copied from the program. Skipping, reordering
  and adding change only these rows.
- **Session**: Start sets `status = 'active'` and `started_at`. Finish sets
  `status = 'done'` and `ended_at`. A session with no sets is deleted, not
  kept as done.
- **Program edits flow into today's plan** only while that plan is
  untouched (no skips, reorders or additions yet). Otherwise today's plan
  keeps what you chose.

## Tables

### `exercises`

Each user's exercise library: 16 seeded rows plus the ones they create
(`createExercise`, at most 100 per user). Rows are never deleted at runtime;
only `target_*`, `weight_step_kg` and `default_rest_seconds` are edited.

| Column | Type | Null | Default | Notes |
| ------ | ---- | ---- | ------- | ----- |
| `id` | integer identity | no | | PK |
| `name` | text | no | | e.g. "Pec Dec" |
| `slug` | text | no | | unique per user; the seed inserts by it, and it stops a created exercise repeating a name |
| `group` | `split` | no | | home split; the default program for that split |
| `section` | `section` | yes | | Push / Pull heading on upper days; null for lower |
| `parent_id` | integer → `exercises.id` | yes | | variants; unused in the gym seed |
| `tracks_weight` | boolean | no | `true` | all current exercises |
| `tracks_distance` | boolean | no | `false` | kept for calisthenics |
| `tracks_feeling` | boolean | no | `false` | kept for calisthenics |
| `is_unilateral` | boolean | no | `false` | kept for calisthenics |
| `distance_unit` | `distance_unit` | yes | | only when `tracks_distance` |
| `default_rest_seconds` | integer | no | `120` | Q2 placeholder; edited in Settings → Rest times (15–600, steps of 15) |
| `target_sets` | smallint | no | | e.g. 2 |
| `target_reps` | smallint | no | | e.g. 8 |
| `target_weight_kg` | numeric(6,2) | yes | | e.g. 105.00; null = no weight yet (new accounts) |
| `weight_step_kg` | numeric(5,2) | no | `2.5` | stepper increment; Q1 placeholder |
| `sort_order` | smallint | no | | order in the library and pickers |

### `program_exercises`

Each split's permanent, ordered exercise list. Seeded from `exercises.group`
(9 upper rows, 7 lower rows). Edited in Settings → Program.

| Column | Type | Null | Default | Notes |
| ------ | ---- | ---- | ------- | ----- |
| `id` | integer identity | no | | PK |
| `split` | `split` | no | | |
| `exercise_id` | integer → `exercises.id` | no | | |
| `position` | smallint | no | | 0-based order within the split |

- Unique `(split, exercise_id)`: an exercise appears once per split.
- An exercise may be in both splits (e.g. Leg Curls added to Upper). Its
  heading is its `section` in its home split, otherwise "Other".

### `workout_schedule`

Which split runs on each weekday. 7 rows, upserted by the schedule editor.

| Column | Type | Null | Default | Notes |
| ------ | ---- | ---- | ------- | ----- |
| `day_of_week` | smallint | no | | PK; 0 = Sunday … 6 = Saturday |
| `split` | `split` | yes | | null = rest day |

Seed: Sun rest, Mon upper, Tue lower, Wed upper, Thu rest, Fri upper,
Sat lower.

### `workout_sessions`

One row per day's plan or session.

| Column | Type | Null | Default | Notes |
| ------ | ---- | ---- | ------- | ----- |
| `id` | integer identity | no | | PK |
| `date` | date | no | | local day (Q11) the plan/session belongs to |
| `split` | `split` | no | | |
| `status` | `session_status` | no | `'planned'` | planned → active → done |
| `started_at` | timestamptz | yes | | set on Start |
| `ended_at` | timestamptz | yes | | set on Finish |
| `notes` | text | yes | | |

- Partial unique index on `(date)` where `status = 'planned'`: at most one
  unstarted plan per day.
- Index on `(date)` for the Train week row and Progress.

### `session_exercises`

The ordered exercise list for one session: today's plan before Start, the
session's cards after.

| Column | Type | Null | Default | Notes |
| ------ | ---- | ---- | ------- | ----- |
| `id` | integer identity | no | | PK |
| `session_id` | integer → `workout_sessions.id` | no | | cascade delete |
| `exercise_id` | integer → `exercises.id` | no | | |
| `position` | smallint | no | | order shown and run |
| `skipped` | boolean | no | `false` | skipped today only |
| `added` | boolean | no | `false` | added today only (not from the program) |

- Unique `(session_id, exercise_id)`.
- Starting a session runs the non-skipped rows in `position` order.
- Adding an exercise during a session also inserts a row here (`added`).

### `workout_sets`

One logged set.

| Column | Type | Null | Default | Notes |
| ------ | ---- | ---- | ------- | ----- |
| `id` | integer identity | no | | PK |
| `session_id` | integer → `workout_sessions.id` | no | | cascade delete |
| `exercise_id` | integer → `exercises.id` | no | | |
| `set_index` | smallint | no | | 1-based within the exercise in this session |
| `reps` | smallint | no | | |
| `weight_kg` | numeric(6,2) | yes | | null if the exercise doesn't track weight |
| `rest_seconds` | integer | yes | | typed as minutes in the UI |
| `distance` | numeric(6,1) | yes | | unit from `exercises.distance_unit` |
| `feeling` | smallint | yes | | `CHECK` 1–5 |
| `to_failure` | boolean | no | `false` | per-set switch |
| `side` | `side` | yes | | only for unilateral exercises |
| `created_at` | timestamptz | no | `now()` | |

- Index on `(session_id)`.
- Index on `(exercise_id, created_at)`: last set for pre-fill, and the
  progression chart.

### `todo_series`

Repeating tasks and bills, one row each. Turns are worked out in code
(`src/lib/series.ts`); only a finished turn is stored, as a completed `todos` row.

| Column | Type | Null | Default | Notes |
| ------ | ---- | ---- | ------- | ----- |
| `id` | integer identity | no | | PK |
| `title` | text | no | | |
| `notes` | text | yes | | |
| `category` | text | yes | | `Bills` makes it a bill |
| `priority` | `priority` | no | `'medium'` | |
| `amount` | numeric(10,2) | yes | | bills only; null = it varies |
| `first_date` | date | no | | turns count from here |
| `due_time` | time | yes | | |
| `start_time` | time | yes | | timeframe |
| `end_time` | time | yes | | timeframe |
| `repeat` | `event_repeat` | no | | |
| `reminders` | smallint[] | no | `{}` | see `events` |
| `created_at` | timestamptz | no | `now()` | |

- `CHECK`: `repeat` isn't `none`.
- `CHECK`: the timeframe rule under `todos`.

### `todos`

| Column | Type | Null | Default | Notes |
| ------ | ---- | ---- | ------- | ----- |
| `id` | integer identity | no | | PK |
| `title` | text | no | | |
| `notes` | text | yes | | |
| `category` | text | yes | | free text (Work, Personal, …) |
| `priority` | `priority` | no | `'medium'` | |
| `due_date` | date | yes | | |
| `due_time` | time | yes | | local time; null = any time that day |
| `start_time` | time | yes | | timeframe; both or neither |
| `end_time` | time | yes | | timeframe |
| `amount` | numeric(10,2) | yes | | bills only; a paid bill keeps what it cost |
| `series_id` | integer → `todo_series` | yes | | set on a finished turn; `ON DELETE SET NULL` |
| `reminders` | smallint[] | no | `{}` | see `events`; needs a due date |
| `completed_at` | timestamptz | yes | | null = open |
| `created_at` | timestamptz | no | `now()` | |

- `CHECK`: `due_time` needs a `due_date`, and so does a timeframe.
- `CHECK`: `start_time` and `end_time` both null, or `end_time > start_time` and
  `due_time` not before `end_time`.
- Unique `(series_id, due_date)`: a turn is done once.
- Index on `(completed_at)` for the trend chart.
- Index on `(due_date)` for the calendar.

### `events`

Calendar events. They never count toward the streak, grid or goals. An edit or
delete applies to every occurrence of a repeating event.

| Column | Type | Null | Default | Notes |
| ------ | ---- | ---- | ------- | ----- |
| `id` | integer identity | no | | PK |
| `title` | text | no | | |
| `notes` | text | yes | | |
| `date` | date | no | | first (or only) day |
| `start_time` | time | yes | | null = all day |
| `end_time` | time | yes | | null = all day |
| `repeat` | `event_repeat` | no | `'none'` | no end date |
| `color` | `event_color` | no | `'sage'` | |
| `reminders` | smallint[] | no | `{}` | minutes before the start: 0, 5, 10, 30, 60, 1440. Without a time, 0 and 1440 count from 9:00 |
| `created_at` | timestamptz | no | `now()` | |

- `CHECK`: both times null, or both set with `end_time > start_time`.
- Index on `(date)`.

### `push_subscriptions`

One row per phone or browser that notifications are on for (Phase 8B). A device
that signs in as someone else moves to that person.

| Column | Type | Null | Default | Notes |
| ------ | ---- | ---- | ------- | ----- |
| `id` | integer identity | no | | PK |
| `endpoint` | text | no | | unique; the push service's address for the device |
| `p256dh`, `auth` | text | no | | keys the message is encrypted with |
| `created_at` | timestamptz | no | `now()` | |

### `reminder_deliveries`

One notification at one time, queued up to 48 hours ahead (`src/lib/reminder-plan.ts`).
Edits and deletes leave their old rows alone: the item is looked up again when
the time comes (`src/lib/reminder-send.ts`), so `item_id` has no foreign key.
The daily plan deletes rows older than 30 days.

| Column | Type | Null | Default | Notes |
| ------ | ---- | ---- | ------- | ----- |
| `id` | integer identity | no | | PK; all that the queue is told |
| `kind` | `reminder_kind` | no | | which table `item_id` is in |
| `item_id` | integer | no | | 0 for `streak`, which isn't a row |
| `date` | date | no | | the day of the event or turn |
| `fire_at` | timestamptz | no | | |
| `snoozed` | boolean | no | `false` | asked for with Snooze, so it needn't match the item's times |
| `sent_at` | timestamptz | yes | | claimed just before sending |
| `created_at` | timestamptz | no | `now()` | |

- Unique `(user_id, kind, item_id, date, fire_at)`: planning twice queues nothing new.
- Index on `(fire_at)`.

### `rest_timers`

The rest a phone wants to hear about when it ends, one per user (`user_id` is the
PK). A queued "Rest done" whose time no longer matches `ends_at` is dropped.

| Column | Type | Null | Default | Notes |
| ------ | ---- | ---- | ------- | ----- |
| `session_id` | integer → `workout_sessions.id` | no | | cascade delete |
| `subscription_id` | integer → `push_subscriptions.id` | no | | the phone that logged the set; cascade delete |
| `ends_at` | timestamptz | no | | |

### `goals`

| Column | Type | Null | Default | Notes |
| ------ | ---- | ---- | ------- | ----- |
| `id` | integer identity | no | | PK |
| `type` | `goal_type` | no | | |
| `period` | `goal_period` | no | | |
| `target` | smallint | no | | |
| `active` | boolean | no | `true` | |

Seed (placeholders, unconfirmed): 5 workout sessions / week (matches the
default schedule), 35 todos / week.

### `daily_activity`

Denormalised rollup for the streak and contribution grid. Written by the
same server action that completes/uncompletes a todo or closes a session;
the grid and streak never recompute from raw rows on load.

| Column | Type | Null | Default | Notes |
| ------ | ---- | ---- | ------- | ----- |
| `date` | date | no | | PK; local day (Q11) |
| `todos_completed` | smallint | no | `0` | |
| `sets_logged` | smallint | no | `0` | |
| `session_count` | smallint | no | `0` | done sessions only |
| `intensity` | smallint | no | generated | `GENERATED ALWAYS AS (…) STORED` from `todos_completed` and `session_count` (Q10 placeholder: 0 nothing · 1 one todo · 2 two–three · 3 four+ or a session · 4 a session + two+ todos); `CHECK` 0–4. Never written by the app; mirrored by `intensityFor()` in `src/lib/activity.ts` |
| `is_rest_day` | boolean | no | `false` | from the schedule |
| `scheduled_split` | `split` | yes | | from the schedule |

A day is active (counts for the streak) when `todos_completed > 0` or
`session_count > 0`.

## Seeding

`npm run db:seed` (`src/db/seed.ts`) is **insert-only**: it adds what's
missing and never overwrites a row, so anything edited in the app survives a
re-run, and a second run inserts nothing.

- `exercises`: by `slug`.
- `program_exercises`: a split is seeded only while it has no rows, so
  exercises removed in Settings → Program don't come back.
- `workout_schedule`: by `day_of_week`.
- `goals`: only into an empty table.

Changing a value in the seed file does not change a row that already exists;
change it in the app or with a one-off script.

## Database workflow

**Neon branches.** `main` is production (the Vercel deployment); `dev` is
the laptop (`.env.development.local`); `staging` is the staging app (the
`one-percent-staging` project), copied from `dev` so it holds nobody's real
data. The live project's Preview setting still names `main` (the Neon
integration sets one `DATABASE_URL` for Preview and Production), so previews are
not built (`scripts/skip-build.mjs`). A branch is an instant copy-on-write
copy with its own connection string. Reset `dev` from `main` in the Neon
console to test against a fresh copy of real data. Never point local tools
at `main`, and never `vercel env pull` into `.env.development.local` (it
would overwrite the dev URLs with production's).

**Changing the schema.**
1. Edit `src/db/schema.ts` and this file.
2. `npm run db:generate -- --name <what_changed>`.
3. Read the generated SQL: a rename can come out as drop + add, which loses
   data.
4. `npm run db:migrate` (applies to `dev`), then test the app.
5. Commit the schema, this file and the migration together.
6. Production is migrated by the production deploy, never by hand from the
   laptop: `vercel.json` runs `npm run build:vercel`, and
   `scripts/predeploy.ts` runs `drizzle-kit migrate` then
   `seed --if-empty` only when `VERCEL_ENV=production`, which is the live
   app and staging, each on its own database. A failure fails the build, so
   the previous deployment stays live. Pushing to `staging` first tries the
   migration there. If a migration changes after staging ran it, reset the
   Neon `staging` branch from `dev`.

**Rules.**
- Never edit a migration that has been applied; fix forward with a new one.
- Never `drizzle-kit push` against `main`: it skips the migration history.
- Removing or renaming a column: expand/contract. Add the new one and deploy,
  then remove the old one in a later deploy, so running code always matches
  the database.
- Drizzle records applied migrations per branch in
  `drizzle.__drizzle_migrations`; re-running `db:migrate` is a no-op.

## Not in the schema yet

| Would add | Waiting on |
| --------- | ---------- |
| `settings` table (kg/lb, theme) | Q12; kg/lb is `users.weight_unit`, the theme stays on the phone (`src/lib/theme.ts`) |

## Change log

- **2026-12-28:** `users.bill_alerts` and `users.streak_alerts`, `streak` in
  `reminder_kind`, and `user_id` in the unique index of `reminder_deliveries`
  (migration `0008_automatic_alerts`).

- **2026-12-27:** added `push_subscriptions`, `reminder_deliveries`,
  `rest_timers`, and `reminders` on `events`, `todos` and `todo_series`
  (migration `0007_reminders`, additive only). 15 → 18 tables.

- **2026-12-26:** added `todo_series`, and `start_time`, `end_time`, `amount` and
  `series_id` on `todos`; `event_repeat` gained three values (migration
  `0003_bills_and_repeats`, additive only). 10 → 11 tables.

- **2026-12-25:** added `events` and `todos.due_time` for the calendar
  (migration `0002_calendar`, additive only). 9 → 10 tables.

- **2026-12-20:** `daily_activity.intensity` became a generated column
  (migration `0001_intensity_generated`: drop + re-add, then the CHECK
  restored, since dropping the column dropped it). Safe because the table
  was empty everywhere.

- **2026-12-16:** 7 → 9 tables. Added `program_exercises` (editable split
  programs, from Settings → Program) and `session_exercises` (today's plan:
  skip, reorder, add before starting). `workout_sessions` gained `date` and
  `status`; `started_at` became nullable. `exercises` is now a library;
  `group` means home split.
