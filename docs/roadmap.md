# Roadmap

Current status lives in [PROGRESS.md](../PROGRESS.md). Open questions
(Q#) live in [open-questions.md](open-questions.md).

Work phases in order; each phase ends in something usable. Tick items off
(`[x]`) in the same commit that completes them, and add the commit hash to
finished phases. A phase is done when its **Done when** line is true, not
when every box is ticked. If an item depends on an open question (Q#, see
`docs/open-questions.md`), use the placeholder or skip it; don't guess.

### Phase 0 — Foundation ✅ done (`0cc3fff`, confirmed 2026-12-16)

- [x] Create Next App scaffold, starter page cleaned out
- [x] Bare-bones PWA: Serwist via `@serwist/turbopack`, `app/manifest.ts`,
      placeholder icons, iOS metadata, service worker off in dev (`9a73040`)
- [x] Upgrade Next past 16.4.4 (16.3.5 has a critical advisory in
      `npm audit`), then re-run `npm run build` (16.5.1)
- [x] Add `.claude/settings.local.json` to `.gitignore`
- [x] Delete starter SVGs in `public/` (Q9)

### Phase 1 — Data layer ✅ done (`523dd08`, confirmed 2026-12-18)

- [x] Install `drizzle-orm`, `@neondatabase/serverless`, `drizzle-kit`
      (+ `server-only`)
- [x] `drizzle.config.ts`; `DATABASE_URL` in `.env.development.local`
      (pulled with `vercel env pull`; never committed)
- [x] `src/db/schema.ts`: the 9 tables, enums, constraints and indexes in
      `docs/schema.md`
- [x] `src/db/index.ts`: Neon client + Drizzle instance (server-only)
- [x] First migration generated (`drizzle/0000_init.sql`) and applied to
      the Neon `dev` branch (`main` gets it on the first production deploy)
- [x] Seed script (`npm run db:seed`): 16 exercises, 16 program rows (from
      `exercises.group`), 7 schedule rows, default goals. Insert-only: adds
      what's missing, never overwrites in-app edits; a re-run inserts
      nothing (see `docs/schema.md` → Seeding)

**Done when:** a fresh Neon database can be migrated and seeded with two
commands, and re-running the seed changes nothing.

### Phase 2 — App shell ✅ done (`ba79ce8`, confirmed 2026-12-27)

- [x] `shadcn` init; tokens from `design/DESIGN.md` §2 in `globals.css`
- [x] Plus Jakarta Sans via `next/font/google` mapped to `--font-sans`;
      type scale from DESIGN.md §3
- [x] Bottom tab bar with safe-area padding; route stubs `/`, `/train`,
      `/progress` (tab count: Q6)
- [x] Password gate in `src/proxy.ts` (Next 16 renamed `middleware.ts`) +
      a login page setting an httpOnly cookie. Must let through
      `/manifest.webmanifest`, `/serwist/*`, `/icons/*` and the login page
- [x] Offline fallback page wired into `sw.ts`
- [x] Production migrations on deploy: the Vercel build runs `db:migrate`
      only when `VERCEL_ENV=production`, then `next build`. Previews use
      `main` too (checked 2026-12-20 by host fingerprint), so an
      unconditional migrate would apply unmerged schema to production.
      Seed `main` once on first deploy (done 2026-12-20, `ba79ce8`)
- [x] First Vercel deploy with env vars; install to the Home Screen over HTTPS
      (deployed 2026-12-20, `ba79ce8`; install confirmed by the owner
      2026-12-27)

**Done when:** the deployed app asks for the password, installs to the
Home Screen and opens standalone with the tab bar clear of the home
indicator.

### Phase 3 — Todos ✅ done (`15ebeb2`, confirmed 2026-12-20 on the owner's Android phone)

- [x] Today screen: task list, "n of m" count, done rows struck through
- [x] Add Todo sheet (`Drawer`): title, category, priority, due date, notes
- [x] Server actions `createTodo`, `completeTodo`, `uncompleteTodo`,
      `deleteTodo`

**Done when:** todos can be added, checked, unchecked and deleted on the
phone, and they survive a reload.

### Phase 4 — Daily activity, streak, grid ✅ done (`ab7db22`, confirmed 2026-12-21 on the owner's Android phone)

- [x] Day boundaries in a single fixed timezone (Q11): `src/lib/day.ts`,
      `APP_TIMEZONE` (done early, 2026-12-20, during Phase 3)
- [x] `completeTodo` / `uncompleteTodo` update `daily_activity` in the same
      action (and transaction); `deleteTodo` too
- [x] Intensity 0–4 formula (Q10): generated column, `0001_intensity_generated`
- [x] Streak: consecutive active days ending today (or yesterday, if today
      isn't active yet). Rest days with no activity don't break it
- [x] Streak card on Today; contribution grid on Progress (7 × 53 so the
      last 12 months always fit; rest days outlined, today outlined in deep green)

**Done when:** completing the first todo of the day ticks the streak up
once, and the grid reads only from `daily_activity`.

### Phase 5 — Schedule and settings ✅ done (`fe3f9ac`, confirmed 2026-12-22 on the owner's Android phone)

- [x] Settings sheet from the Train gear icon
- [x] Weekly schedule editor (Upper / Lower / Rest per day); `upsertSchedule`
      also updates `is_rest_day` / `scheduled_split` on future
      `daily_activity` rows
- [x] Program editor (Settings → Program): each split's list in
      `program_exercises`; reorder, remove, add, for any split regardless of
      today
- [x] Per-exercise target and weight-step editing
- [x] Goal targets, kg/lb, theme (where preferences live: Q12). kg/lb is the
      `op_unit` cookie; the theme row only explains that dark comes later
      (the dark theme is a "Later" item, so there's nothing to switch yet)

**Done when:** changing the schedule changes what Train and Today show for
upcoming days.

### Phase 3 follow-up — Edit a task ✅ done (`959a0be`, confirmed 2026-12-22)

Phase 3 shipped add, check, uncheck and delete; a task can't be changed
after it's added. Added to the roadmap by the owner on 2026-12-21.

- [x] "Edit" in the press-and-hold task sheet, opening the Add Task form
      pre-filled (title, category, priority, due date, notes). Built as a
      details sheet that edits every field in place (2026-12-22, on
      `feat/todo-edit`): each row gains a details button (›);
      press-and-hold still opens it; a tap on the row still checks it off
- [x] Server action `updateTodo`: `requireAuth()`, the same validation as
      `createTodo` (`parseTodoInput`), revalidates `/`; no schema change
- [x] Editing never touches `completed_at`, so the streak and grid are
      unaffected

**Done when:** a task's title, category, priority, due date and notes can
be changed on the phone, and the change survives a reload.

### Phase 6 — Session logging ✅ done (`6df13a6`, confirmed 2026-12-27)

- [x] Train screen: today's split, Start Session, "train something else",
      rest-day and done states, this-week row
- [x] Today's plan on Train: a `planned` session with `session_exercises`
      copied from the program; skip, reorder and add (today only); tap a
      row to edit its target
- [x] `startSession`, `logSet`, `closeSession`; Start runs the plan's
      non-skipped exercises in order; an empty session is deleted, not
      counted
- [x] Active session: deep-green header, exercise cards under Push / Pull
      headings on upper days, one card open at a time
- [x] Set logger: pre-fill from last set or target, reps + weight steppers
      (`weight_step_kg`), typed rest, to-failure switch, target shown
- [x] Repeat Last Set logs in one tap; Log Set logs the draft
- [x] Mini session bar when minimized
- [x] `closeSession` updates `daily_activity` (sessions, sets, intensity)
- [x] Bad gym signal: try `experimental.useOffline` so `logSet` retries
      instead of failing; show an "offline, will sync" state

**Done when:** a full upper session can be logged on the phone with mostly
single taps, and finishing it counts toward the streak.

### Phase 7 — Progress charts and goals ✅ done (`70b5646`, confirmed 2026-12-27)

- [x] Tasks-completed trend (30 days)
- [x] Goals for this week (rings or bars: Q7)
- [x] Per-exercise progression chart with exercise picker

**Done when:** each chart reads real data from a few weeks of use.

### Phase 8 — Calendar, events and reminders

Added by the owner on 2026-12-24 (settles Q5: build it; Q6: 3 tabs,
**Today · Calendar · Train**). Branch: `feat/calendar`. Design:
`design/DESIGN.md` §09–12 and `design/prototype.html` (`design/calendar.js`),
except where this plan says otherwise.

**Goal:** see events, timed tasks and workouts on one timeline, and get a
phone notification before the ones that matter.

Two milestones, each merged and usable on its own. **8A** is the calendar and
needs no new accounts. **8B** adds reminders and needs the setup in 8B.0.

**Scope rules**

- Events never count toward the streak, grid or goals, and never write
  `daily_activity`. Completing a task from the calendar does, through the
  existing todo actions.
- Dates and times are local wall-clock values (`date` + `time`) in
  `APP_TIMEZONE`, so a daily 7:00 event stays at 7:00. Only `fire_at` is an
  instant.
- An event starts and ends on the same day (latest end 23:59).
- Repeat is None / Daily / Weekly with no end date. Edit and delete affect
  every occurrence.
- **Out of scope:** 7-day week view, multi-day events, editing one occurrence,
  drag to move or resize, Google/Apple calendar sync, inviting people,
  repeating tasks.

#### 8A — Calendar ✅ done (`6df5932`, confirmed 2026-12-27)

**8A.0 Design check**

- [x] Compare the prototype's calendar with Design v2 (4px spacing, 3-tier
      radii, AA tokens) and fix differences in `design/` first
- [x] Prototype what it lacks: loading, empty and save-failed states, and the
      calendar with the mini session bar showing
- [x] Owner tries it at phone size and approves before any app UI is built

**8A.1 Data** (migration `0002_calendar`, additive only)

- [x] `events` table:

      | Column | Type | Null | Default | Notes |
      | ------ | ---- | ---- | ------- | ----- |
      | `id` | integer identity | no | | PK |
      | `title` | text | no | | |
      | `notes` | text | yes | | |
      | `date` | date | no | | first (or only) day |
      | `start_time` | time | yes | | null = all day |
      | `end_time` | time | yes | | null = all day |
      | `repeat` | `event_repeat` | no | `'none'` | `none`, `daily`, `weekly` |
      | `color` | `event_color` | no | `'sage'` | `sage`, `stone`, `sand`, `mist` |
      | `created_at` | timestamptz | no | `now()` | |

      `CHECK`: both times null, or both set with `end_time > start_time`.
      Index on `(date)`
- [x] `todos.due_time` (`time`, nullable). `CHECK`: needs a `due_date`.
      Index on `(due_date)`
- [x] Update `docs/schema.md` and the `AGENTS.md` data model in the same
      commit; apply to Neon `dev` only

**8A.2 Pure logic** (`src/lib/calendar.ts`, `src/lib/event-input.ts`)

- [x] `npm test`: Node's built-in test runner through `tsx`, no new
      dependency. The repo has no committed tests, and this logic is easy to
      break without noticing
- [x] Expand repeating events over a date range; merge events, tasks and
      workouts into all-day and timed items per day
- [x] Overlap layout: group, take the first free column, stretch into free
      columns, 25-minute minimum height
- [x] Month grid (Monday start, 4–6 weeks), 14-day agenda, 30-minute slot
      snapping, "in 19 min" labels, view/date URL parsing
- [x] `parseEventInput`: title, real date, valid times, end after start,
      known repeat and color. Postgres returns `HH:MM:SS`; normalise to
      `HH:MM` in one place
- [x] Tests: month and year ends, 29 Feb, weekly repeats that start mid-week,
      3+ overlapping events, back-to-back events, 23:59 ends

**8A.3 Reads and actions**

- [x] `getCalendarRange(from, to)` (`src/lib/calendar-reads.ts`): events in
      range plus repeating ones that started earlier, tasks by `due_date`,
      done and active sessions, and the weekly schedule. Fixed number of
      queries, not one per day
- [x] `createEvent`, `updateEvent`, `deleteEvent`
      (`src/app/(tabs)/calendar/event-actions.ts`): `requireAuth()`,
      validation, failures returned as results like `todo-actions.ts`
- [x] `createTodo` / `updateTodo` accept `dueTime`; clearing the date clears
      the time. The existing task sheet must send `dueTime` too, or saving
      there would silently erase it
- [x] Todo, session and schedule actions also revalidate `/calendar`

**8A.4 Calendar screen** (`/calendar`)

- [x] Third tab between Today and Train. State lives in the URL
      (`?view=day&date=2026-12-24`), so back, reload and notification links
      work; bad values fall back to today
- [x] Load about six weeks around the selected date, so switching view or day
      is instant inside that window
- [x] Header: changing title, Today pill, ‹ ›, Day / 3 Day / Month / List;
      week strip in Day and 3 Day
- [x] Day and 3 Day: all-day strip, 52px-per-hour grid, now line, opens about
      1.5 h before now (7:30 on other days)
- [x] Month: two bars + "+N", workout dot, selected day's agenda below
- [x] List: 14 days; tasks can be checked off from the row
- [x] Workouts: scheduled split on today and future days, deep-green box for a
      logged session. Past days show logged sessions only, never "Missed"
      (a past day with no activity has no stored schedule, and gaps
      shouldn't read as failure)
- [x] Buttons with real labels for every event box and slot; usable at 320px
      with no sideways scrolling

**8A.5 Sheets**

- [x] New event / task sheet from the + button (next half hour) or an empty
      slot (that time). Event/Task toggle, date chips, all-day switch, times,
      repeat, color, notes. No reminder chips until 8B
- [x] Event details sheet with Edit and Delete; Delete takes two taps, and
      says "every occurrence" when the event repeats
- [x] Tasks open the existing task details sheet, which gains a due time,
      instead of a second task sheet
- [x] Workout sheet: Start, Resume or Open Train

**8A.6 Today and merge**

- [x] "Up next" card under the split card: next timed event or open task
      today, "Now" while it's happening, hidden when there's nothing left
- [x] The date line on Today opens the calendar on today; timed tasks show
      their time in the list
- [x] Update `AGENTS.md` (3 tabs, Calendar screen) and the `tab-bar.tsx`
      comment
- [x] Verify: tests, tsc, eslint, build; browser checks on Neon `dev` at 390,
      360 and 320px; streak unchanged after adding events. Owner approves the
      merge

**8A done when:** on the phone, the owner can add, edit and delete one-off and
repeating events, see them beside timed tasks and workouts in all four views,
and check a task off from the calendar with the streak updating.

#### 8B — Reminders and the workout notification

Asked for by the owner on 2026-12-27 (skipped until then). Reminders for events,
tasks and bills, and a workout timer outside the app. Installed web apps can't
have Home Screen widgets, on Android or iPhone, so the timer is a notification:
in the shade and on the lock screen. Design: `design/DESIGN.md` 12 and 18.

**How delivery works.** A web app can't schedule its own notification, so the
server sends each one:

1. Saving something with a reminder adds `reminder_deliveries` rows and asks
   QStash to call the app at those exact times.
2. QStash calls `POST /api/reminders/send`, which looks the item up again and
   pushes to the person's devices.
3. A daily Vercel cron calls `GET /api/reminders/plan` to queue the next 48
   hours, for repeating items. A missed run is covered by the next one.

Vercel's free plan only allows daily cron jobs, and checking every minute would
keep Neon awake all month (about 182 compute hours of the free 100). QStash's
free plan allows 1,000 messages a day. Limits checked 2026-12-24.

**8B.0 Owner setup** (needed before anything arrives; until
`NEXT_PUBLIC_VAPID_PUBLIC_KEY` is set the app hides reminders)

- [x] Create the free Upstash account (Q13; QStash, EU region) and copy its QStash keys
- [x] Add to Vercel **Production** only: `QSTASH_TOKEN`, `QSTASH_URL`,
      `QSTASH_CURRENT_SIGNING_KEY`, `QSTASH_NEXT_SIGNING_KEY`, `CRON_SECRET`,
      `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`. Replacing the VAPID
      keys later breaks every subscription
- [ ] iPhone only: notifications work only from the installed app (iOS 16.4+)

**8B.1 Design**

- [x] Prototype: reminder chips, permission sheets, Profile → Notifications, lock screen
- [x] Prototype: bill due, streak at risk, and Snooze in the sheet for iPhones
- [ ] Owner tries it at phone size

**8B.2 Data** (migration `0007_reminders`, additive only)

- [x] `reminders` (minutes before) on `events`, `todos` and `todo_series`
- [x] `push_subscriptions`, `reminder_deliveries`, `rest_timers`
- [x] Planning logic (`src/lib/reminders.ts`) with tests: month ends, clock
      changes, untimed items from 9:00 (Q14), repeats over 48 hours

- [x] `bill_alerts` and `streak_alerts` on `users` (migration `0008_automatic_alerts`)

**8B.3 Sending**

- [x] `POST /api/reminders/send`: checks the QStash signature, that the item is
      still there, still at that time and not done; claims the row, then pushes.
      A failed push gives the claim back and errors, so QStash retries
- [x] A subscription the push service answers 404 or 410 for is deleted
- [x] `GET /api/reminders/plan`: checks `CRON_SECRET`; daily in `vercel.json`
- [x] Only those two paths get past `src/proxy.ts`
- [x] Queue only in production, because previews share production's database
- [x] If queueing fails, the item is kept and the app says it may not arrive

**8B.4 Phone side**

- [x] Service worker: shows the notification; a tap opens the item; Android
      buttons for Snooze 10 min and Open or Mark done
- [x] Subscribe, unsubscribe, refresh a changed subscription, drop it on sign out
- [x] Workout notification on Android: start time or when the rest ends, shown
      while the app is in the background. "Rest done" is pushed when it ends

**8B.5 Reminder UI**

- [x] Reminder chips in the add task, task details and event forms
- [x] Permission asked after the first save with a reminder, from a button
- [x] Profile → Notifications: this phone on/off, timer while training, default
      reminder for new events, test notification
- [x] Reminder shown in the event sheet and the List view

**8B.5b Automatic notifications and iPhone** (owner, 2026-12-28)

- [x] Bills due: 9:00 the day before and on the day while unpaid, without
      picking a reminder; "Mark as paid" on the notification
- [x] Streak at risk: 20:00 if nothing counts yet that day. Not on rest days,
      without a streak, or during a workout
- [x] A switch for each in Profile → Notifications, for the whole account
- [x] Snooze 10 min in the sheet a notification opens, since iPhones show no buttons

**8B.5c Rest countdown in the notification** (owner, 2026-12-28)

- [x] Shown as soon as a set is logged, also with the app open, without a sound
- [x] Counts down every second, with the time the rest ends below it; swiped away,
      it stays away until the next rest
- [x] "Rest done" from the phone when the count ends; the server's copy is silent then

**8B.5d Set logger on narrow phones** (owner, 2026-12-28)

- [x] Labels, buttons and values fit from 320 px up; "kg" stays next to the number
- [x] After a set, or when another exercise opens, Repeat and Log Set stay above
      the rest bar

**8B.6 Verify and merge**

- [x] Tests, tsc, eslint, build, isolation test; unsigned calls refused; service
      worker checked in a production build
- [ ] After deploy, on the owner's phone: test notification; a reminder with the
      app closed; edited, deleted and done items don't notify; snooze; Mark done
      updates the streak; the rest countdown with the app open, in the background and
      with the phone locked, then "Rest done";
      a bill due tomorrow at 9:00; the streak nudge at 20:00
- [ ] On an iPhone: install from Safari, turn notifications on, snooze from the sheet
- [ ] The daily plan runs in production and queues tomorrow's repeating event

**8B done when:** with the app closed, reminders arrive on the owner's phone
within about a minute of the right time, and never for something deleted, moved
or already done.

**Main risks**

| Risk | Handling |
| ---- | -------- |
| Android battery saving delays notifications | Sent with high urgency; test with the phone idle |
| QStash is down or over its limit | Items still save; the daily plan queues what it can |
| Migration reaches production before the code | Additive, so the old code keeps working |

### Phase 9 — Task timeframes, bills and more repeats ✅ done (`d6190b9`, confirmed 2026-12-27)

Asked for by the owner on 2026-12-26. Design: `design/DESIGN.md` 11 and 15.

**9.0 Design**

- [x] Prototype: task time chips, repeating tasks, Bills category with an amount, new repeat options
- [x] Owner tries it at phone size and approves before any app UI is built

**9.1 Data** (one additive migration)

- [x] `todos.start_time`, `todos.end_time` (null = no timeframe). `CHECK`: both
      or neither, end after start, needs a `due_date`, `due_time` not before
      `end_time`
- [x] `todos.amount` (nullable), used by the Bills category
- [x] `event_repeat` gains `biweekly`, `monthly` and `yearly`
- [x] `todo_series` table for repeating tasks: title, category, priority, amount,
      first day, due time, timeframe, repeat, notes. Turns are expanded in
      code, like repeating events. One-off tasks stay plain `todos`
- [x] Ticking a turn inserts a completed `todos` row with
      `series_id`, its due date and amount (unique per series and due date), so
      streak, goals and trends need no changes; undoing deletes it. Both
      recount `daily_activity` in the same batch
- [x] Missed task turns are replaced by the next one; missed bills stay
- [x] Tests: month ends, 29 Feb, bi-weekly, two missed months, editing and
      deleting a bill with paid ones

**9.2 Task timeframes and repeats**

- [x] calendar sheet, task sheet, Today row, time grid, Up next

**9.3 Event repeats**

- [x] bi-weekly, monthly and yearly

**9.4 Bills category**

- [x] Category chips in the calendar sheet, amount field, Today rows, calendar views

**9.5 Verify**

- [x] Tests, tsc, eslint, build, Chrome checks at 390/360/320 px
- [x] Owner checks it on the phone

### Phase 10 — Accounts (Google sign-in) ✅ done (`eb88836`, confirmed 2026-12-27)

Added by the owner on 2026-12-26. Reverses "single-user, no auth". Branch:
`feat/multi-user`. Design: `design/DESIGN.md` §16.

**Goal:** the owner and one other person each sign in with Google and see only
their own data, on a data model that can open to more people later.

**Scope rules**

- Google only. No passwords, email links, roles, sharing or admin screens.
- Open to any Google account for now (owner, 2026-12-26). `ALLOWED_EMAILS` is
  optional: empty means everyone. When set, it's checked at sign-up **and** on
  every request, so removing an email locks that person out.
- `requireAuth()` returns the user, and every query filters by that user's id.
  An id sent by the client is never trusted on its own, including child ids
  (`exercise_id`, `session_id`).
- Existing data goes to the account in `OWNER_EMAIL`.

**10.0 Design**

- [x] Prototype sign-in, not invited, failed, account row and new-user targets
- [x] Prototype the photo button on Today and the Profile screen (owner,
      2026-12-26)
- [x] Owner tries it and approves before any app UI is built

**10.1 Auth tables and data ownership**

- [x] Better Auth's tables in our own schema (leave `neon_auth` alone).
      Connecting Better Auth to them is in 10.3
- [x] Migration A, additive: auth tables, `timezone` and `weight_unit` on the
      user, nullable `user_id` on every root table (`exercises`,
      `program_exercises`, `workout_schedule`, `workout_sessions`, `todos`,
      `events`, `goals`, `daily_activity`, and `todo_series` once Phase 9.1
      adds it).
      `session_exercises` and `workout_sets` inherit it from their session
- [x] Backfill script: create the `OWNER_EMAIL` user, assign every row, stop if
      any row is left without an owner
- [x] Migration B: `user_id` not null and indexed; unique keys become per user
      (exercise slug, program, one planned session per day); primary keys
      become `(user_id, day_of_week)` and `(user_id, date)`
- [x] Rehearse A → backfill → B on a Neon branch copied from production, and
      compare row counts before and after

**10.2 Scope every read and write**

- [x] `requireAuth()` returns the user; all reads, actions and rollups take it
- [x] "Today" uses the user's timezone (`APP_TIMEZONE` stays the fallback;
      reading it from the browser at first sign-in is in 10.3); kg/lb moves from cookie to user
- [x] Two-user test: user B can't read, edit or delete anything of user A's
      through any action or page

**10.3 Sign-in and first run**

- [x] `/login`, sign out, proxy check; remove `APP_PASSWORD`
- [x] Better Auth on the existing tables; first sign-in saves the browser's
      timezone
- [x] Photo button on Today opens `/profile`: account, goals, weight unit, theme,
      sign out. The Train gear keeps schedule and program only
- [x] First sign-in copies the starter program, schedule and goals, no weights
      (makes `target_weight_kg` nullable)
- [ ] Installed PWA on Android and iPhone returns to the app after Google
      (the owner signed in on Android; iPhone not checked separately)
- [x] Signing out and in as someone else shows nothing from the first account

**10.4 Release**

- [x] Google Cloud OAuth client (owner, 2026-12-26)
- [ ] Replace its client secret (it was shared in a chat). No record that this
      was done; still open after the phase was confirmed
- [x] Env vars in Vercel
      (including `OWNER_EMAIL`), Neon snapshot, then deploy. Saving fails in the
      old version from the migration until the new version is live (a minute or two). Previews can't use Google sign-in (changing URLs)

**Done when:** both people use it on their own phones, and the owner's history
and streak are unchanged.

**Before opening it to the public (not now):** replace the email list with open
sign-up, privacy policy and terms, delete account and data export, rate limits,
Google's app verification, separate preview database.

### Phase 11 — Cancel session and rest timer ✅ done (`5162782`, confirmed 2026-12-26 on the owner's phone)

- [x] Cancel an active session, with a confirmation
- [x] Rest times in Settings, for all exercises or one by one
- [x] Rest countdown after each logged set, also in the mini session bar
- [x] Delete a logged set during a session, with a second tap to confirm
- [x] Owner's phone check

### Phase 12 — Create your own exercises

- [x] Form in the prototype, then the app: name, split, Push/Pull, sets, reps,
      weight, rest and weight step
- [x] "Create new exercise" in all three add lists: today's plan, a running
      session, the Program editor
- [ ] Owner's phone check

### Phase 13 — Staging ✅ done (`a62ca96`, confirmed 2026-12-28 on the owner's phone)

Asked for by the owner on 2026-12-28. Branch: `feat/staging`.

- [x] Its own name on the phone, a "Staging" label, and a build that refuses the
      live database
- [x] Previews no longer built
- [x] Vercel project `one-percent-staging`, building `staging`, with its own
      sign-in secret and notification keys; only the owner can sign in
- [x] Neon `staging` branch from `dev`; its `DATABASE_URL` and
      `DATABASE_URL_UNPOOLED` in the staging project (owner)
- [x] QStash values in the staging project (owner)
- [x] Google redirect URI for the staging address (owner)
- [x] First staging deploy, checked signed out
- [x] Owner's phone check (2026-12-28)
- [x] Merge to `main` with the owner's OK

**Done when:** the owner signs in to staging on their phone, next to the live app.

### Phase 14 — Color themes

Asked for by the owner on 2026-12-28: light and dark, in purple, yellow and red next
to the green. Branch: `feat/themes`. No migration.

- [x] Shared colors in `src/app/themes.css`, tried out in the prototype
- [x] The app's screens use them, with text and dark surfaces as separate tokens
- [x] Light / System / Dark and the color under Profile → Customization, kept on the
      phone and applied before the first paint
- [x] Faster: one sign-in query, one wave of database requests per page, fewer trips
      in workout actions, tabs kept in memory for 30 seconds
- [x] Owner's check on staging
- [x] Merge to `main` with the owner's OK

**Done when:** the owner has picked a theme on their phone and it's still there after
closing the app.

### Phase 15 — Better progress pages

Asked for by the owner on 2026-12-29. Branch: `feat/progress-insights`. No migration.

- [x] Training progress: weekly volume, sets and workouts; estimated 1RM, volume and
      1 year on the progression chart; personal records; recent workouts
- [x] Task progress: 7 days to 1 year; 12-month grid; best days; categories and the
      share done on time
- [x] The same in `design/prototype.html`
- [x] Owner's check on staging (2026-12-30)
- [x] Merge to `main` with the owner's OK (2026-12-30)

**Done when:** the owner has looked at both pages with their own data.

### Later (not scheduled)

- Rename or delete an exercise

- Replacing the placeholder app icon
- Neon preview branches per Vercel preview deployment (each preview gets
  its own database copy). Not needed while staging does the job; previews are off
