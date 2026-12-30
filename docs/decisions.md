# Architectural Decisions & Ruled-Out Approaches

Long-lived technical and product decisions recorded across Phases 0–6. Consult
this before changing an established pattern. Live status lives in
[PROGRESS.md](../PROGRESS.md); completed phase notes live in
[history.md](history.md).

## Decisions made

### Domain & workouts

- **Upper/Lower split, Mon start** (Upper, Lower, Upper, Rest, Upper, Lower,
  Rest): the owner's actual routine.
- **Triceps on lower days; curls and abs on upper:** the owner's choice.
- **Exercises store an editable target (sets × reps · kg):** pre-fills the set
  logger and records progression.
- **Logged weight = the number on the stack:** every exercise is a machine or
  cable.
- **Weight step stored per exercise (`weight_step_kg`):** machine stacks have
  different increments.
- **Calisthenics columns kept but unused:** exercises can return without a
  migration.
- **To-failure is a per-set switch on every exercise, off by default:** no
  exercise needs it on by default any more.
- **Two layers for what a session runs:** the permanent program
  (`program_exercises`, Settings → Program) and today's plan
  (`session_exercises`, today only, Train screen).
- **Today's plan is a `planned` `workout_sessions` row:** lazily created when
  edited (skips, order, additions); reusing the sessions table avoids a
  separate plans table.
- **Editing a target from Today's plan is permanent:** targets belong to the
  exercise, not the day.
- **Program edits reach today's plan only if it is untouched:** never
  overwrite choices already made for today.

- **Live rest timer (owner, 2026-12-26):** reverses "manual rest entry, not a
  live timer". The countdown is kept in `localStorage`, not the database: it only
  matters on the phone in your hand, and must start without a connection. It
  can't alert a locked phone; that would need push notifications (added in 8B).
- **A new session's rest comes from Settings, not from last time's sets:**
  otherwise a changed rest time would never reach an exercise with history.
- **Cancelling a session deletes it and its sets:** nothing is kept as
  "cancelled", and `daily_activity` only ever counted finished sessions.

- **Creating an exercise is separate from adding it to a list (Phase 12):**
  `createExercise` only fills the library; the add list then adds it like any
  other. If that second step fails, the exercise is already in the list to tap.
- **No duplicate exercise names per person:** compared by slug, so "Leg  Press"
  and "leg-press" count as the same.

### Database & deployment

- **`docs/schema.md` is the detailed schema; `AGENTS.md` keeps a summary:**
  full types without bloating `AGENTS.md`.
- **Weights as `numeric(6,2)`:** exact for 2.5 / 1 kg steps; read as JS
  numbers via Drizzle's `mode: "number"`.
- **Neon HTTP driver (`drizzle-orm/neon-http`):** recommended for serverless.
  No interactive transactions; multi-statement atomic writes use
  `db.batch([...])`.
- **Env loaded with `@next/env` in development mode:** drizzle-kit reads the
  same `.env.development.local` Next uses, no extra dotenv setup.
- **Migrations use `DATABASE_URL_UNPOOLED`, the app uses `DATABASE_URL`
  (pooled):** schema changes over a direct connection, app traffic through the
  pooler.
- **Calendar days as `date` in string mode (`YYYY-MM-DD`):** avoids timezone
  shifts when converting to JS `Date`.
- **TS camelCase ↔ Postgres snake_case via `casing: "snake_case"`** in both
  the client and drizzle-kit config.
- **Neon `dev` branch for the laptop, `main` = production only** (2026-12-16):
  local experiments never touch real data; `dev` can be reset from `main` to
  test on a copy of real data.
- **Production migrations run on production deploys only** (2026-12-16):
  gated on `VERCEL_ENV=production` in `scripts/predeploy.ts` because previews
  also point at `main` (confirmed 2026-12-20 by build-log host fingerprints).
- **Staging is a second Vercel project on the same repo** (2026-12-28), with
  `staging` as its production branch and its own Neon branch. A preview can't do
  the job: Google needs a fixed address, and migrations, reminders and the daily
  cron only run in production. A second repo would drift from this one.
  Previews are no longer built, because they used the live database. The staging
  build stops if it finds the live database's fingerprint; update
  `LIVE_DB_FINGERPRINTS` in `scripts/predeploy.ts` if that database moves.
- **Seed is insert-only** (2026-12-16): never overwrites targets, program or
  schedule edited in the app. Programs seed only into an empty split so
  removed exercises don't return. `--if-empty` skips when `exercises` is
  non-empty.
- **Node 24.x pinned (`engines`):** same major locally and on Vercel.

### Accounts (Phase 10)

- **Multiple users with Google sign-in (owner, 2026-12-26):** reverses
  "single-user, no auth". For two people now, on a data model that can open up
  later.
- **Open to any Google account for now (owner, 2026-12-26):** the second email
  isn't known yet. `ALLOWED_EMAILS` stays as an optional list; no admin screen.
- **`exercises` is per user, not a shared library:** targets and weight steps
  live on the row, so two people need their own copies.
- **Exercise ownership is checked in code (`ownsExercises`):** the foreign key
  only proves an exercise exists.
- **Three-step migration in `scripts/migrate-accounts.ts`:** add optional
  `user_id` (0004), give existing rows to `OWNER_EMAIL`, then require it (0005).
  One plain migrate would fail on the ownerless rows. The primary-key names in
  0005 were filled in by hand, as drizzle-kit asks.
- **Deleting a user needs their workouts and programs deleted first:** those
  rows refer to exercises without a cascade, so an exercise can't take logged
  sets with it. A future "delete account" has to do this.
- **No onboarding screens:** new users get the starter program without weights;
  the owner's weights aren't safe defaults for someone else.
- **Better Auth, Google only:** 180-day sessions in the database, checked in
  `requireAuth()`; the proxy only looks for the cookie. The owner's existing
  account is linked by its verified email at their first Google sign-in.
- **Starter data is created before the session** (`prepareAccount`): if it
  fails, so does the sign-in, and trying again repeats it. Nobody lands on a
  half-made account.
- **Timezone comes from the browser at sign-in,** in a short-lived cookie, and
  only when the account has none.
- **Sign out clears the service worker's saved pages,** then does a full page
  load, so the next person on the device sees nothing from the last one.
- **Profile holds account settings; the Train gear holds schedule and program
  (owner, 2026-12-26).**

### PWA, security & Next.js 16

- **`@serwist/turbopack`, not `@serwist/next`:** Next 16 builds with
  Turbopack; the older plugin needs webpack.
- **Service worker served by a route handler at `/serwist/sw.js`:** how
  `@serwist/turbopack` works; the response allows scope `/`.
- **Service worker disabled in dev:** avoids debugging stale cached pages.
- **Sign-in redirect in `src/proxy.ts`:** Next 16 renamed `middleware.ts`.
  Replaced the `APP_PASSWORD` gate in Phase 10.
- **`requireAuth()` in Server Actions as well as the proxy:** Next 16's docs
  warn a proxy matcher can miss Server Function POSTs.
- **No Content-Security-Policy yet** (2026-12-20): Next's inline scripts would
  need per-request nonces, making every page dynamic. Other security headers
  cover clickjacking, sniffing and referrers.
- **Offline set retries via `experimental.useOffline` (Next 16.5.1):** keeps
  `logSet` queueing and retrying automatically in bad gym signal while
  exposing `useOffline()` from `next/offline`.
- **Placeholder app icon** (deep green, lime check): real icon deferred to
  "Later".

### Design system & UI

- **shadcn: Radix base, Nova preset:** DESIGN.md §4 maps sheets to `Drawer`
  (vaul, built on Radix); Nova brings Lucide icons; Geist replaced by Plus
  Jakarta Sans.
- **`cn` package instead of `clsx` + `tailwind-merge`:** shadcn 4.x default;
  extended in `src/lib/utils.ts` with our custom `text`, `spacing` and
  `radius` tokens. Keep those lists in step with `globals.css`. Gotcha:
  `shadcn add` generates `import { cn } from "cn"`; switch each new component
  to `@/lib/utils`.
- **Tokens: brand values once, shadcn's names mapped onto them:** `primary` =
  lime with deep green text (contrast rule), `muted` = field surface,
  `muted-foreground` = `--muted` text, `border`/`input` = hairline, `accent` =
  lime tint, `ring` = green-soft.
- **Type scale as named Tailwind text utilities** (`text-display` …
  `text-eyebrow`), each setting size, line height, tracking and weight. "Task
  input" is `text-task` so it doesn't clash with the `input` colour token.
- **Active tab is deep green, not lime:** lime is reserved for state.
- **Tab screens in a `(tabs)` route group:** `/login` sits outside it without
  a second root layout.
- **No Progress tab (owner, 2026-12-23):** the owner wants as few tabs as
  possible. Task progress opens from the Today card, training progress from
  the grid on Train; `/progress` redirects to `/train/progress`.
- **A record is the heaviest set, then the most reps at that weight (Phase 15):** an
  exercise's first session sets the mark but isn't counted as a record. Records are
  worked out from the finished sets on each load, so nothing extra is stored.
- **Estimated 1RM uses Epley, weight × (1 + reps / 30) (Phase 15):** the common formula,
  and it only has to be consistent with itself to show a trend.
- **This week is compared with last week up to the same weekday (Phase 15):** against a
  whole week, every Monday would look like a drop.
- **Calendar view and date live in the URL:** back, reload and (later)
  notification links work. The server loads about six weeks around the date;
  moving inside that window only rewrites the URL, with no request.
- **Repeating events are expanded in code, not stored per day:** one row per
  event, so editing or deleting affects every occurrence.
- **Repeating tasks live in `todo_series`; only finished turns are stored:**
  a finished turn is an ordinary completed todo, so the streak, goals and trends
  needed no changes. Deleting a series deletes its row and today's turn; turns done
  on earlier days stay as plain todos, so no "ended" flag is needed.
- **A missed task turn is replaced by the next; a missed bill stays:** a skipped
  reading day is gone, an unpaid bill is still owed.
- **Bills are a task category, not a type or tab (owner, 2026-12-26):** Bills
  shows an optional amount and suggests a monthly repeat. Amounts are in ₱.
- **Monthly and yearly repeats keep the first date's day number:** shorter months
  use their last day (31 Jan → 28 Feb → 31 Mar).
- **Only a task's current turn can be ticked; a bill can be paid any time.** Early
  bills count toward today's percentage only once paid.
- **Past days never show a missed workout:** only logged sessions appear.
- **One `DayRefresh` in the tabs layout refetches when the local day changes:**
  a hook in each clock user would send one request each. It compares the day the
  layout was rendered with today in `APP_TIMEZONE`, and skips while hidden or
  offline (`OnlineRefresh` covers reconnecting).
- **Up next order:** an event on now, then what starts next, then the oldest
  overdue task. The task list below still shows the others.
- **Reminders after all (owner, 2026-12-27):** reverses "no reminders" from
  2026-12-25. QStash calls the app at the exact time (Q13); things without a time
  count from 9:00 (Q14).
- **Reminders are an array on the item**, not an `event_reminders` table: there
  are at most six fixed choices, always read and saved with the item, and three
  tables have them.
- **Queued reminders are checked when they're due, not kept in step:** the item is
  looked up again and must still have that reminder at that time. An edit only
  adds the new times, so there's no queue to clean up and nothing to get wrong.
- **The workout timer outside the app is a notification, not a widget:** installed
  web apps can't add Home Screen widgets on Android or iPhone; that needs a native
  app.
- **The rest counts down every second in that notification (owner, 2026-12-28):**
  reverses naming only the time it ends. The service worker redraws it, because it
  runs for longer in the background than a page does, and one place decides what
  shows. Android can still pause it on a locked phone, so the end time is there too.
- **"Rest done" comes from the phone and the server, whichever is first:** a paused
  app can't time it, and the server's copy takes a moment. The second one is silent.
- **Notification settings live on the phone** (localStorage), because permission
  and the push address belong to the phone, not the account.
- **Bills due and Streak at risk are the exception (owner, 2026-12-28):** the
  server decides whether to send them, so their switches are columns on `users`.
- **The streak nudge is only sent when a streak would really end:** not on a rest
  day (it doesn't break the streak), with no streak, or while a workout runs. It's
  queued every evening and decided at 20:00, so nothing has to cancel it.
- **Scripts that run between migrations describe the table as it is then**
  (`usersThen` in `scripts/migrate-accounts.ts`): a Drizzle insert names every
  column in `schema.ts`, including ones a later migration adds.
- **Training grid shades by sets logged** (0 / 1–4 / 5–8 / 9–13 / 14+), not
  the stored `intensity`, which mixes in todos. A full Lower day (14 sets)
  and a full Upper day (18) are both brightest.
- **The Today card's lime glow is a deliberate exception** to "lime only
  signals state", at the owner's request. Don't repeat it elsewhere.
- **Four colors, each light and dark (owner, 2026-12-28):** reverses "light theme
  only". Light green stays the default, so nothing changes until someone picks.
- **Token names stay `lime` and `green` in every theme:** they name the job
  (accent, primary text), listed at the top of `themes.css`. What was one color with two
  jobs is now two tokens: `--green` is text, `--deep` is a dark surface.
- **The theme lives on the phone** (localStorage), not the account: a script in
  `<head>` can apply it before the first paint, also offline and on the sign-in page.
  Reading an account or a cookie on the server would make every page dynamic.
- **No `themeColor` in Next's `viewport`:** that script owns the status bar color; two
  tags would disagree.
- **A tab is kept in memory for 30 seconds** (`staleTimes.dynamic` in
  `next.config.ts`): going back to it is instant. Every Server Action that writes, and
  `router.refresh()`, clears it, so a new write must call `revalidatePath`. This is the
  open app's memory, not the service worker's cache, which stays network-first.
- **Better Auth reads with joins** (`src/lib/auth.ts`): one query instead of two on every
  page. It follows the relations in `src/db/schema.ts` by name; without the account ones,
  Google sign-in crashes. `npm run test:isolation` runs those lookups.
- **Pages read the database in one wave:** find rows by what's known up front (status,
  day), not by an id from an earlier answer.
- **No `dark:` classes:** the tokens change instead. A `dark:` class beats the
  `className` a caller passes, which hid the outline of shadcn's buttons.
- **One roadmap file (`docs/roadmap.md`):** phases are short; kept in one
  file.
- **Centralized agent context (`AGENTS.md`):** canonical rules live in
  `AGENTS.md`; `CLAUDE.md` is a 1-line `@AGENTS.md` shim; `.claude/` is
  gitignored.
- **Sheets focus a field with `data-sheet-autofocus`, not `autoFocus`:** on
  Android the keyboard has to wait until the sheet has finished sliding up, or
  Chrome scrolls the page to reach a field that is still off screen.
  `DrawerContent` pads the sheet by the keyboard's height; vaul's
  `repositionInputs` is on for iOS only, because it sizes the sheet mid-animation.

## Ruled out / didn't work

- **The build-skip check written inline in `vercel.json`**
  (`[ "$VERCEL_ENV" != "production" ]`): Vercel cancelled two pushes to
  `staging` without running it. `scripts/skip-build.mjs` does the same check.
- **Notification Triggers (`showTrigger`)**, to schedule reminders without a
  server: Chrome never shipped it.
- **`import webpush from "web-push"`:** version 4 has no default export, but its
  types (3.x) say it does, so only running it shows the error. Use named imports.
- **Serwist's default `reloadOnOnline`:** a full page reload on reconnect
  wipes open sheets and unsaved input (and would wipe gym set logging);
  refresh data in place instead (`OnlineRefresh`).
- **`@serwist/next`:** webpack plugin; fails or forces `--webpack` under
  Next 16.
- **Vercel/Neon quickstart raw SQL steps:** break the "no raw SQL, Drizzle
  migrations only" rule.
- **`next-pwa`:** superseded by Serwist.
- **Vercel deployment protection for the password:** breaks the service worker
  and install prompt.
- **Aggressive page caching in the service worker:** would show a stale streak
  and todo list.
- **Program editing only from Today's plan:** couldn't edit Upper on a Lower
  day; moved permanent edits to Settings → Program.
- **A fixed exercise list per split via `exercises.group` alone:** couldn't
  reorder, remove or share exercises between splits.
