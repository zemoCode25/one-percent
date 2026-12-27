# Open questions

Still being decided. Don't build against any of these until it's answered;
use the stated placeholder where one is given. Once a question is settled,
move the answer into the relevant section of `AGENTS.md` (or `docs/roadmap.md`)
and delete it here. Numbers are stable: a settled question's number is not
reused. Settled on 2026-12-16: Q8 (update the design files: done) and Q9
(delete the starter SVGs: done). Settled on 2026-12-24: Q5 (build the Calendar
tab) and Q6 (3 tabs: Today, Calendar, Train); see Phase 8 in `roadmap.md`.

### Workouts

1. **Weight step per machine.** Each exercise has a `weight_step_kg`, but
   the real stack increments aren't known yet. Weights like 34.5, 21.5 and
   49.5 kg suggest some machines use 1 kg steps or add-on plates.
   *Placeholder: 2.5 kg for every exercise.*
2. **Default rest time.** `default_rest_seconds` for every exercise.
   *Placeholder: 120 seconds.* Editable per exercise in Settings → Rest times.
3. **Incline Curls target.** Incline Curls replaced Preacher Curls and kept
   its 2 × 7 · 32 kg target. Confirm that's right for the new exercise.
4. **Calisthenics exercises.** Removed for now. Which ones come back, and
   when? Their columns are kept in the schema, unused.

### Scope and screens

7. **Goals: rings or bars.** `AGENTS.md` says rings; DESIGN.md and the canvas
   use bars.

### Data and rules

10. **Intensity formula.** `daily_activity.intensity` is 0–4, but nothing
    defines how todos and sets map to it. *Placeholder: 0 = nothing;
    1 = 1 todo; 2 = 2–3 todos; 3 = 4+ todos or a session; 4 = a session
    plus 2+ todos.* Implemented as a generated column
    (`daily_activity.intensity`); changing the formula is a migration plus
    `intensityFor()` in `src/lib/activity.ts`.
11. **Timezone.** Which timezone decides where a day starts and ends for the
    streak and grid? Server time on Vercel is UTC, which would split late
    evenings into the next day. *Placeholder: an `APP_TIMEZONE` env var
    (IANA name), required.* Implemented as
    `APP_TIMEZONE="Asia/Manila"` (the laptop's zone); change the env var in
    Vercel and `.env.development.local` if that's wrong.
12. **Where preferences live.** kg/lb, theme and similar settings have no
    table in the data model. Add a small `settings` table, or keep them in a
    cookie? *Placeholder: cookie.* Implemented in Phase 5 as the httpOnly
    `op_unit` cookie (`src/lib/prefs.ts`, one year). A second device
    starts on kg; a `settings` table would fix that if it matters.

### Calendar (Phase 8)

Reminders (8B) were built on 2026-12-27 with both placeholders. Q13 still needs
the owner's Upstash account.

13. **Reminder delivery service.** Reminders need something outside the app
    to trigger them at the right minute. Use Upstash QStash (free plan, one
    new account), or pay for Vercel Pro and check every minute, which also
    keeps the Neon database awake? *Placeholder: QStash.* Needed before 8B.3.
14. **All-day reminder time.** All-day events and tasks without a time have
    nothing to count back from. *Placeholder: 09:00, so "1 day before" arrives
    at 09:00 the day before.*
