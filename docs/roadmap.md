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

### Phase 2 — App shell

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
- [ ] First Vercel deploy with env vars; install on iPhone over HTTPS
      (deploy + env vars done 2026-12-20, `ba79ce8`; iPhone install left
      for the owner)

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

### Phase 3 follow-up — Edit a task (after Phase 5 is confirmed, before Phase 6)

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

### Phase 6 — Session logging

- [ ] Train screen: today's split, Start Session, "train something else",
      rest-day and done states, this-week row
- [ ] Today's plan on Train: a `planned` session with `session_exercises`
      copied from the program; skip, reorder and add (today only); tap a
      row to edit its target
- [ ] `startSession`, `logSet`, `closeSession`; Start runs the plan's
      non-skipped exercises in order; an empty session is deleted, not
      counted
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
- Neon preview branches per Vercel preview deployment (each preview gets
  its own database copy; then previews can run migrations safely). Today
  every preview shares production's `main` (checked 2026-12-20)
