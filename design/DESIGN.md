# Daily: Design Blueprint

The visual source of truth is [canvas.html](canvas.html). Open it in a browser:
every frame works, and each one is its own copy of the app. This file records
the rules behind it so the build matches. It sits alongside
[CLAUDE.md](../CLAUDE.md), which covers the data model and architecture.

## 1. Principles

1. **Type carries the hierarchy.** Each screen gets one display word (Today,
   Upper). Everything else steps down sharply in size.
2. **Lime means "on".** `#80E142` marks state only: active streak, completed
   cells, a running session, primary fills, a selected option. If removing the
   lime wouldn't hide a state change, it's decoration, so use a neutral color.
3. **Deep green, never black.** `#163300` is the color of all primary text
   and of dark solid surfaces.
4. **Hairlines over shadows.** Cards use 1px `--hair`. Only the FAB carries a
   shadow.
5. **Rest is neutral, not empty.** Rest days show as outlined grid cells and
   "—" chips, so they never read as failure.
6. **One tap per set.** Repeat Last Set logs immediately, and the draft comes
   pre-filled from the previous set.
7. **Restrained motion.** Allowed: numbers ticking, a logged set sliding in,
   one streak pulse when it goes up, sheets rising, the live dot breathing
   during a session. Nothing else.

## 2. Tokens

| Token          | Value     | Use                                                        |
| -------------- | --------- | ---------------------------------------------------------- |
| `--lime`       | `#80E142` | State: active, done, primary fill, selected                |
| `--lime-tint`  | `#EAF7DD` | Quiet done: week chips, today's schedule row, chart fill   |
| `--lime-line`  | `#CFEAB6` | Border of open/selected surfaces (expanded exercise card)  |
| `--green`      | `#163300` | Primary text; session header, streak card, Finish button   |
| `--green-soft` | `#3E5A2A` | Text links on light surfaces                               |
| `--bg`         | `#FAFBF5` | App background                                             |
| `--card`       | `#FFFFFF` | Cards, sheets, tab bar                                     |
| `--hair`       | `#E6E8DF` | 1px borders, dividers                                      |
| `--field`      | `#F3F4EF` | Input wells, steppers, segmented tracks                    |
| `--chip`       | `#F1F2EC` | Neutral pills (category tags, set index)                   |
| `--muted`      | `#8C9088` | Secondary text, eyebrows                                   |
| `--muted-2`    | `#B3B6AE` | Disabled / done-task text, inactive tabs                   |
| `--i0…--i4`    | `#ECEDE6 → #DDF3CB → #BCE89A → #9DE06C → #80E142` | Grid intensity 0–4 |
| Event tints    | sage `#E3EBD9` · stone `#ECEBE4` · sand `#F2EAD8` · mist `#E1E8EA` | Calendar event fills. Kept low-saturation on purpose so they never compete with lime. List bars use deeper versions (`#A9C28F`, `#C4C1B2`, `#D9C497`, `#A3BCC3`). |

### Themes

Four colors (green, purple, yellow, red), each light and dark, asked for by the
owner on 2026-12-28. The values are in [themes.css](../src/app/themes.css), which
the app and the prototype both load; the table above is light green, the default.
The names come from it and keep their meaning in every theme:

| Token | In every theme |
| ----- | -------------- |
| `--lime` | The accent. Principle 2 holds: it only marks state |
| `--on-lime` | Text and icons on the accent. Dark in both modes |
| `--green` | Primary text, so light in dark mode. Never a background |
| `--deep` / `--on-deep` | Solid dark surfaces (Today card, session header, selected day) and quiet text on them |
| `--thumb` | Selected part of a neutral segmented control |
| `--danger` / `--danger-solid` | Red text / a red fill under white text |

- Dark cards are lighter than the page; hairlines still do the separating.
- Category, priority and event colors carry meaning, so they only change between
  light and dark, not with the color.
- Text is at least 4.5:1 in all eight (`src/lib/theme.test.ts`).

Dark backdrop for sheets: `rgba(22,51,0,.34)`, a green-tinted dim and not grey.

**Contrast rule:** lime text appears only on deep green, never on white.
Primary buttons put deep green text on a lime fill.

### Radius & spacing

- Field 16 · Card 20 · Streak card 22 · Sheet 32 (top corners) · Pill full
- 24px screen gutter · 14px between cards · 22px card padding
- Primary button 62px tall; logger buttons 58px
- Tab bar 100px including the 30px iOS safe area (`env(safe-area-inset-bottom)`)

## 3. Type: Plus Jakarta Sans

| Role          | Size / weight / tracking | Example                  |
| ------------- | ------------------------ | ------------------------ |
| Display       | 104 / 800 / −6%          | "Upper" on Train         |
| Hero number   | 78 / 800 / −6%, lime     | Streak "12"              |
| Session title | 56 / 800 / −5.5%, white  | Session header           |
| Big stat      | 46–54 / 800 / −5%        | "84%", best set          |
| Screen title  | 40 / 800 / −4.5%         | Today / Train / Task progress |
| Sheet title   | 28 / 800 / −4%           | Weekly Schedule          |
| Task input    | 32 / 800 / −4%           | "What needs doing?"      |
| Section       | 22 / 800 / −3%           | Tasks                    |
| Row title     | 17–19 / 600–700 / −2%    | Todo, exercise name      |
| Meta          | 14–15 / 500, muted       | "Scheduled · 5 exercises"|
| Eyebrow       | 12 / 700 / +9%, caps     | SATURDAY 6 SEPTEMBER     |

Numbers that change (timer, steppers, counts) use `font-variant-numeric: tabular-nums`.
Load the font with `next/font/google` and map it to `--font-sans`.

## 4. Components → shadcn mapping

| Canvas component              | Build with                                    |
| ----------------------------- | --------------------------------------------- |
| Primary / dark / tint buttons | `Button` with `primary`, `dark`, `tint` variants |
| Bottom sheets                 | `Drawer` (vaul), with a grab handle           |
| Segmented controls            | `Tabs`/`ToggleGroup`, pill styling            |
| Category chips                | `ToggleGroup` type=single                     |
| Todo checkbox                 | `Checkbox`, round, lime when checked          |
| To-failure switch             | `Switch`                                      |
| Goal bars                     | `Progress`                                    |
| Trend + progression charts    | `ChartContainer` (Recharts `Area` / `Line`)   |
| Cards                         | `Card` (hairline, radius 20, no shadow)       |
| Reps stepper, feeling dots    | Small custom components built on `Button`     |
| Contribution grid             | Custom CSS grid (7 rows × 52 cols)            |

## 5. Screens

Bottom tab bar, **3 tabs: Today · Calendar · Train**. Calendar sits next to
Today because both are about planning ("now" and "when"), and push
notifications need a stable route to open on (`/calendar?event=…`). Calendar
is Phase 8 (`docs/roadmap.md`): 8A is the calendar itself; 8B is reminders
and the workout notification (12, 18).

**There is no Progress tab** (owner, 2026-12-23: keep the tabs as few as
possible). Progress lives inside the tab it belongs to:
- the **streak card** on Today opens **Task progress** (14);
- the **activity grid** at the top of Train opens **Training progress** (05).

These, and **Profile** (17) from the photo on Today, are pushed pages: a "‹ Today" / "‹ Train" back link above the title, the
tab bar stays visible with the parent tab highlighted, and the mini session bar
still shows while a session runs.

### 01 · Today
- Eyebrow date, then the "Today" title. The person's Google photo sits
  top-right (44px, round; their initial on deep green without one) and opens
  **Profile** (17).
- **Today card** (deep green; owner, 2026-12-23):
  - Hero: the **% of today's tasks done** in lime (e.g. "40 %"), with
    "2 of 5 tasks done" under it; "–" and "No tasks today" when the list
    is empty.
  - **Streak pill**: flame + the number only ("🔥 12"), sitting on top of the
    week squares. Lime when today already counts,
    muted when it doesn't yet; one pulse when the first activity of the day
    raises it. (The streak rule is unchanged: ≥1 task or a workout.)
  - **This week** as 7 small squares, shaded like the activity grid (brighter
    green = busier day), rest days outlined, today ringed in white, future days
    faint. Labels are two letters (Mo Tu We Th Fr Sa Su) so Tue/Thu and
    Sat/Sun read apart.
  - Layout: one compact row: hero on the left; streak pill above the week
    squares on the right (the right column stacks under the hero below
    340 px). The whole card is a button with a quiet "Progress ›" hint
    top-right; it opens **Task progress** (14).
  - Surface: a slight lime glow rising from the lower-left corner and fading
    toward the upper right, over faint dotted lines masked the same way. This
    is the one decorative use of lime, at the owner's request.
- **Split card**: ring states are empty (scheduled), breathing lime dot
  (session running), lime check (done, or a rest day). Tapping it opens Train.
- **Tasks**: a plain "Tasks" header (no n/m count: the Today card already
  shows it; owner, 2026-12-23); rows with a round check,
  title and category tag. Done rows get a strikethrough in `--muted-2`.
  High priority shows as a small deep-green dot. A tap on the row checks it
  off; a **›** button on its right edge (or press-and-hold) opens the task
  details sheet (13).
- **Up next** card under the split card: the next timed event or task today,
  with a tint bar and "in 19 min". An event happening now comes first, with a
  lime "Now" pill; then whatever starts next; then, once nothing else is left,
  the oldest unfinished task with a red "Overdue" pill, until it's done or the
  day ends. Tapping it opens Calendar.
- The date eyebrow is tappable and opens Calendar on today.
- **FAB** (lime, bottom-right) opens Add Todo. It moves up above the mini
  session bar when a session is running.
- Completing a task ticks the % up; the first activity of the day also
  increments the streak pill, with one pulse.

### 02 · Train
- "Train" title + gear icon button (opens the settings sheet).
- **Activity grid card** directly under the title: the last 17 weeks of
  training as small squares that fill the card width, brighter green for more
  sets logged. Rest days are outlined; a missed training day stays empty;
  today is outlined in deep green. Header: "Activity" and "N sessions · 4 mo ›".
  The whole card opens **Training progress** (05).
- Eyebrow "TODAY" → display word for today's split (Upper / Lower) → lede
  ("9 exercises queued. Last session ran 42 minutes.").
- **Start Session** (primary) + "Train something else instead" link, which
  opens a picker sheet.
- States: *rest day* (display "Rest" plus a ghost "Train anyway" button) and
  *done* (ghost "Train again" button).
- **Today's plan** (scheduled and done states, not rest): eyebrow "TODAY'S
  PLAN" with an Edit / Done text button, then one card listing the day's
  exercises (name + "Target 2 × 8 · 105 kg"), with Push / Pull headings on
  upper days, "Other" for exercises from the other split's library, and
  "Added" for today-only additions.
  - Tap a row → **Target sheet**: Sets, Reps and Weight steppers (weight
    steps by `weight_step_kg`). It changes the target for every future
    session; "Save target" stays disabled until something changes.
  - Edit mode: each row gets ↑ ↓ and skip (−) buttons. Reorder and skip are
    today only. Skipped rows are struck through in `--muted-2` with
    "Skipped today"; the button turns to + to restore.
  - Dashed **Add exercise** below the card adds for today only ("· today
    only" on the row).
  - **New exercise** form, from "Create new exercise" at the top of every add
    list: name, Split, Section (Push / Pull, upper only), Sets, Reps, Weight
    (may stay empty), Rest (15-second steps) and Weight step. Starts on the
    split it was opened from, at 2 × 8 and 2:00. "Create and add" saves it and
    adds it to that list; ✕ goes back to the list.
  - The lede counts what will run: "6 exercises queued · 1 skipped".
    Start Session runs the plan in its order, without skipped rows.
- **This week** row: tint = done, dashed = missed, deep green = today,
  "—" = rest.

### 03 / 04 / 08 · Active session
- Deep-green header with rounded bottom corners. It has a minimize chevron
  (returns to Today and shows a **mini session bar** above the tab bar), a
  live timer pill and the split name.
- Exercise cards are accordion style: one open at a time, and the open card
  gets a `--lime-line` border and a tinted chevron. On upper days the cards
  sit under **Push** and **Pull** eyebrow headings; lower days have no
  headings. An exercise added from the other split goes under **Added**.
- Card subtitle: "Target 2 × 8 · 105 kg" before any sets, then "1 of 2 sets
  logged".
- **Set logger** (every exercise is machine or cable, so reps + weight + rest):
  - Logged sets: index badge · main value (`8 reps · 105 kg`) · muted meta
    (`to failure · 2 min rest`). New rows slide in.
    A trash button on each row deletes that set: the first tap turns it into
    "Delete?" for 3 seconds, the second deletes. Deleting the newest set also
    stops its rest timer.
  - "Set N" eyebrow with the target on the right ("Target 2 × 8 · 105 kg").
  - Reps stepper and weight stepper. Weight shows in the display unit, is
    stored in kg, and steps by the exercise's `weight_step_kg`. Under 380px wide
    the logger drops its field icons and tightens, so nothing overlaps.
  - Rest (min) typed field, always shown, pre-filled from Settings → Rest times.
  - **Rest timer**: logging or repeating a set starts a countdown pill above the
    tab bar (−15, +15, Skip; the fill shrinks). At zero it turns lime, says
    "Rest done", buzzes on Android and hides after a minute. After a set, or when
    another exercise opens, the page scrolls just enough to keep Repeat and
    Log Set above it. When minimised, the
    mini session bar shows the rest instead of the session time.
  - To-failure switch on every exercise, off by default.
  - The draft pre-fills from the last logged set, or from the target if the
    exercise has never been logged.
  - **Repeat Last Set** (tint) logs a copy straight away. **Log Set**
    (primary) logs the draft. The draft always keeps the last values.
  - The per-side, distance and feeling fields (`is_unilateral`,
    `tracks_distance`, `tracks_feeling`) stay in the code but no current
    exercise uses them; they return with calisthenics.
- Dashed "Add exercise" button → a sheet listing the remaining exercises,
  grouped by split (Upper / Lower) and showing each target.
- **Finish Session** (dark) closes the session. An empty session is thrown
  away and never counted.
- **Cancel session**: a red text button under Finish, and "Cancel" in the header
  until the first set. Opens a sheet saying how many sets will be deleted.

### 05 · Training progress (from the Train activity grid)
- "‹ Train" back link, then the title.
- **Stats row**: sessions in the last 12 months · this week (done / scheduled)
  · last session length.
- **Activity grid**: 7 × 52 of *training* days, shaded by sets logged; scrolls
  horizontally and opens on the latest week. Today's cell is outlined in deep
  green, rest days are outlined. Legend: Less → More, plus Rest.
- Month names run above the grid.
- **Goal bar**: workouts this week.
- **Weekly training**: 12 bars, one per week, switched between Volume, Sets and
  Workouts. This week's bar is deep green. The pill compares with last week *up to
  the same weekday*, so a week that isn't over is compared fairly.
- **Exercise progression**: an exercise **dropdown** (native select, so phones
  open their own picker) covering every exercise, grouped Upper · Push /
  Upper · Pull / Lower; then a switch between Weight, Est. 1RM and Volume, the
  best, and a line over the last 12 sessions or 1 year. The dropdown replaced
  a sideways chip scroller that cut names off (owner, 2026-12-23).
- **Personal records**: each exercise's heaviest set ever, latest first, with what
  it added. Lime "New" for 14 days. Five rows, then "Show all".
- **Recent workouts**: the last 20, five at a time: day, split, minutes, sets,
  volume, records set. A tap opens the sets.
- Weekly training, records and workouts are hidden until a workout is finished.
- Switches that only change the view are the neutral segmented control
  (`ViewSwitch`, as on Calendar); lime is for choices that are saved.

### 14 · Task progress (from the streak card)
- "‹ Today" back link, then the title.
- **Stats row**: current streak · best streak · active days in the last 30.
- **Tasks completed**: 7 days / 30 days / 3 mo / 1 year; the total, a tinted pill
  against the time before it, and a lime area chart. The two long ranges show weeks.
- **Goal bars**: tasks this week, streak to record.
- **Activity**: the same 12-month grid as on Training progress, shaded by tasks
  finished (1, 2–3, 4–5, 6 or more).
- **Best days**: average tasks per weekday over 12 weeks, today left out. The best
  day is lime. Needs two weeks of use.
- **By category**: tasks finished in 30 days, top five and "Everything else", then
  the share done by their due date. Hidden while there are none.

### 06 · Settings sheet (from the Train gear)
- Weekly Schedule: 7 rows, each an Upper/Lower/Rest segmented control.
  Today's row is tinted. "Save schedule" stays disabled until something
  changes.
- **Rest times**: a row showing the current range; opens a list with a stepper
  for all exercises and one for each (15-second steps, 0:15 to 10:00).
- **Program**: an Upper row and a Lower row (exercise count, "· today" on
  today's split). Each opens the **program editor** sheet on top of
  settings, for any split regardless of today:
  - Title = the split, with "Edit Lower ›" / "Edit Upper ›" to switch.
    Copy: every future day of that split uses this list; to change just
    today, use Today's plan on Train.
  - The same list card as Today's plan. Tap a row → Target sheet. Edit mode
    gives ↑ ↓ and remove (×). Changes are permanent.
  - Dashed "Add to Upper" opens the add sheet listing every exercise not
    already in the split, grouped by home split.
  - Sheets stack: closing the Target or add sheet returns to the program
    editor, and closing that returns to settings.
  - A program edit reaches today's plan only if today's plan hasn't been
    changed by hand.
- Only training lives here. Weight unit, goals, theme and the account are on
  **Profile** (17).

### 17 · Profile (from the photo on Today)
- A pushed page like Task progress: "‹ Today" back link, title, tab bar with
  Today highlighted (owner, 2026-12-26: profile settings on their own screen).
- Photo, name and Google email. They come from Google and aren't edited here.
- **Goals** card (workouts and tasks per week), then a **Customization** card with
  **Weight unit** and **Color scheme**: Light / System / Dark, and four color
  swatches. Changes save on tap; the color scheme stays on this phone.
- "Sign out" at the bottom, as a plain button.

### 16 · Sign in (`/login`)
- One button, "Continue with Google", for sign-up and sign-in: the first
  sign-in creates the account. No tab bar. The logo sits beside the app name. White button with Google's own
  logo, not lime, to follow Google's branding rules.
- **Not invited:** names the email that was refused, and the button becomes
  "Use another account".
- **Failed** (cancelled, offline, Google error): says so, same button.
- No setup screens. A new user gets the starter schedule and program with
  sets and reps but no weights ("2 × 8 · no weight yet"). The first logged set
  fills the next one; a target can be set by tapping the exercise.

### 07 · Add Todo sheet
- Eyebrow "NEW TASK" + close button; a large borderless title input (it
  auto-focuses and Enter submits); category chips + a dashed "+"; priority
  segmented control (white thumb, because priority is an attribute, not a
  state); "Add due date" and "Add notes" rows that expand inline; "Add Task"
  stays disabled until the title has text.

### 13 · Task details sheet (from a task's ›)
- Header: a status pill (**Open** in `--field`, or **Done today** in
  `--lime-tint` with a check), "Added today / yesterday / Thu 4 Sep", close.
- The title edits in place: large and borderless, gets a `--field` well
  while focused; Enter finishes. Struck through when done.
- **Mark done / Mark as not done**: a full-width tint button that works
  without saving; edits that aren't saved yet stay.
- One hairline card with four rows, each an icon + label:
  **Priority** (white-thumb segment, as in Add Todo), **Due date** (a pill
  reading Today / Tomorrow / the date, or red "Overdue · Mon 1 Sep"; quick
  chips Today · Tomorrow · Next week, a date picker, Clear), **Category**
  (the Add Todo chips + custom), **Notes**.
- Fixed footer: a round red-tint delete button (the first tap widens it to a
  solid red "Delete?" for 3 s; the second tap deletes) and **Save changes**,
  which reads "No changes" and stays disabled until a field differs, and
  refuses a blank title. Saving closes the sheet.
- Built: `src/app/(tabs)/task-sheet.tsx` (live since 2026-12-22).

### 09 / 10 · Calendar
- **Header** (fixed): eyebrow + display title that changes with the view
  ("Sat 6", "6–8 Sep", "September", "Schedule"), a "Today" pill when you're
  away from today, ‹ › step buttons, and a view switcher with a white thumb:
  **Day · 3 Day · Month · List**. There's no 7-day week view, because the
  columns would be too narrow to read at 390pt.
- **Week strip** (Day/3 Day): the selected day(s) get a deep-green circle.
  Under each day there's a lime dot for today and a muted dot if the day has
  events.
- **All-day strip** (sticks above the grid): the scheduled workout as a chip
  (white = scheduled, lime tint = done, dashed "Rest"), plus all-day events
  and tasks without a time. Past days have no workout chip: a logged session
  shows as its box, and nothing is ever marked "missed".
- **Time grid**: 52px per hour, scrolled on open so the current time is about
  1.5h from the top (or to 7:30 on other days). Tap an empty slot to create
  an event there, snapped to 30 minutes.
- **Event boxes**:
  - events use their tint;
  - tasks are white boxes with a round checkbox (lime when done);
  - logged workouts are deep-green boxes;
  - an event happening now gets a 3px lime left edge;
  - past events turn neutral (`--field` fill, muted text);
  - the "now" line is lime with a dot and runs behind the boxes, so it never
    crosses a title.
- **Overlap rule**: events that overlap are grouped. Each gets the first
  column that's free at its start time, and stretches right into columns that
  stay free for its whole duration. Minimum box height is 25 min so titles
  stay readable. This is the same approach Google Calendar uses.
- **Month**: a 7-column grid with up to 2 tinted bars per day plus "+N". A
  small dot by the date shows the workout (lime = done, ring = scheduled);
  workouts don't also take a bar.
  Today is a lime circle and the selected day is deep green. The selected
  day's agenda is listed under the grid.
- **List**: 14 days, grouped by day: time, a colored bar, title, then meta
  (end time · reminder · repeat). Tasks can be checked off straight from the
  row.
- **Event detail sheet**: color swatch + type eyebrow, title, then rows for
  time, reminders, repeat and notes, with a red-tint delete button (two taps;
  "Delete every occurrence?" when it repeats) and Edit (primary). Tasks open
  the task details sheet (13), which has an optional due time. Workout chips
  open a sheet with Start, Resume or Open Train.
- **States**: loading keeps the header and shows breathing placeholder blocks;
  an empty day says "Nothing planned. Tap a time to add something." on the
  grid; with a session running, the grid scrolls clear of the mini bar.

### 11 · New event / task sheet
- Large title input. Event/Task toggle (white thumb). Tasks
  show the category chips (Work, Personal, Health, Admin, Bills, custom). Date chips (Today,
  Tomorrow, a date picker). Events: an "All day" switch, then start and end
  time wells. Tasks: see **Task time** below. Reminder chips that can be combined (At start, 5 min,
  10 min, 30 min, 1 hr, 1 day; without a time: On the day, 9:00 and Day before,
  9:00). Tasks and bills have them once they have a due date. Repeat chips (None/Daily/Weekly/
  Bi-weekly/Monthly/Yearly; events and tasks). Color swatches,
  where the selected one gets a deep-green ring. Notes. A primary save button
  in a fixed footer, disabled until there's a title and the end is after the
  start. If saving fails, the sheet stays open with the message above the
  button. Moving the start keeps the event's length.
- **+** suggests the next half hour today (at 23:30 or later, tomorrow at
  0:00), or 9:00 on any other day, for one hour but never past 23:59.
- A task created here is saved as a `todo` with `due_date` (+ `due_time`), so
  it also appears in the Today list.
- **Task time**: two chips that switch on independently, **Due at** (one time)
  and **Timeframe** (from, to). Both, either or neither ("Any time that
  day"). Both are on the task's own day. Turning one on fills it from the
  other: due when the timeframe ends, or an hour that ends when it's due.
  A due time before the end of the timeframe is refused.
- **Repeating tasks**: a daily task at a set time is Repeat "Daily" plus Due
  at or Timeframe. Each turn has its own checkbox and counts once for its day.
  Today shows one row per task, the latest turn; a missed turn is replaced by
  the next one, never piled up (bills do pile up). The calendar shows done
  turns on past days and the turns to come, which can't be ticked early.
  Edits apply to every turn still to do; deleting keeps the done ones.
- With a timeframe the calendar box has its real length; with only a due time
  it's drawn as 30 minutes. With both there's one box: "11:30–12:15 · due
  18:00". Up next reads "Now" inside the timeframe, then counts down to the
  due time; "Overdue" only once both have passed.
- Editing a repeating event changes **all** occurrences. Google's choice of
  this one / this and following / all is deferred.

### 15 · Bills
- A **task category**, not a type of its own (owner, 2026-12-26). Picking
  **Bills** in any task sheet reveals an optional **Amount** under the chips.
  It also suggests a monthly repeat, today as the due date and no set time;
  picking another category takes those back unless they were changed.
- **Today**: bills sit in the task list with the amount beside the title. A
  repeating bill appears 3 days early and stays as "Overdue · Thu 4 Sep" until
  paid. Unlike other repeating tasks, each missed due date keeps its own row.
- Paying counts as a completed task (streak, goals). Repeating bills due today
  or overdue count in today's percentage; early ones only once paid.
- **Calendar**: every due date, with a receipt icon in Month and List; red
  when overdue. A bill can be ticked before its due date.
- **Details** (the task sheet): amount under the title, the due date, what was
  last paid, Mark as paid. Edits never change paid ones, and deleting keeps
  them on earlier days.
- Monthly and yearly repeats on the 29th–31st use the last day of shorter
  months.

### 12 · Notifications
- **Permission**: the first time you save something with a reminder on a
  phone without notifications, a sheet offers to turn them on. The phone's own
  prompt appears only after tapping **Turn on notifications**. The sheet shows
  once per phone; after that Profile has the switch. It says what to do instead
  when the phone is blocking them, or on an iPhone when the app isn't on the
  Home Screen yet.
- **Banner**: app icon (deep green with a lime check), "DAILY · now", title,
  "In 10 min · 9:15–10:30", and two actions: **Snooze 10 min** plus
  **Open** (events), **Mark done** (tasks) or **Mark as paid** (bills). iPhones
  show no buttons, so the sheet a tap opens has **Snooze 10 min** too, above
  Edit or under Mark done. After a tap it reads "Snoozed until 9:10". The sheet
  only has it when opened from a notification.
- **Automatic**: *Bills due*, at 9:00 the day before and on the day while a bill
  is unpaid ("Water", "Due today"), whatever chips it has. *Streak at risk*, at
  20:00 ("Keep your 11-day streak", "Finish a task or a workout before
  midnight."), only if there is a streak to lose: not on a rest day, not once
  something is done, not during a workout.
- **Profile → Notifications**, for this phone: a switch for reminders and rest
  alerts, one for the timer while training (Android), a default reminder for new
  events (None/5/10/30 min), and "Send test notification". Between them,
  **Automatic, on all your phones**: a switch each for Bills due and Streak at
  risk, saved to the account and on by default.
- **Delivery**: a web app can't schedule a notification on the phone, so the
  server sends each one at its time (`docs/roadmap.md`, 8B). iPhones show no
  buttons, and need the app on the Home Screen (iOS 16.4+).

### 18 · Workout notification
- Web apps can't have a Home Screen widget, so the timer is a notification in
  the shade and on the lock screen. While resting it's there from the moment a set
  is logged, also with the app open, without a sound. Otherwise it appears when the
  app leaves the screen during a session and goes away when it's back.
- **Session**: "Upper session", "Started 15:10". **Resting**: "Rest 1:42", counting
  down every second, and "Upper · next set at 15:42". A phone may pause the app
  while locked and the count with it; the time in the second line stays right.
  Swiped away, it stays away until the next rest. Android keeps the small time in
  the header up to date by itself ("12m", "in 2m").
- **Rest done** replaces the timer and vibrates. The phone shows it if the count is
  still running; the server sends it too, so it arrives on a paused one. With the app on screen the rest bar shows it
  instead.

## 6. Interaction → server action

| Interaction            | Action                | Also writes                               |
| ---------------------- | --------------------- | ----------------------------------------- |
| Check / uncheck task   | `completeTodo` / `uncompleteTodo` | `daily_activity.todos_completed`, intensity |
| Add task               | `createTodo`          | —                                         |
| Edit task (details sheet) | `updateTodo`     | — (never touches `completed_at`)         |
| Delete task            | `deleteTodo`          | `daily_activity` of the day it was completed, if done |
| Open Train (first time today) | `ensureTodayPlan` | `workout_sessions` (planned) + `session_exercises` from the program |
| Skip / reorder / add in Today's plan | `updateTodayPlan` | `session_exercises` (today only) |
| Edit a target          | `updateExerciseTarget` | `exercises.target_*`                     |
| Continue with Google   | `signIn`              | first time: user + starter program        |
| Sign out               | `signOut`             | that device's login session               |
| Create an exercise     | `createExercise`      | `exercises`, then the list it was opened from |
| Edit a program         | `updateProgram`       | `program_exercises`                       |
| Start session          | `startSession`        | `workout_sessions.status` → active        |
| Log / repeat set       | `logSet`              | `daily_activity.sets_logged`              |
| Delete a logged set    | `deleteSet`           | running session only                      |
| Finish session         | `closeSession`        | `daily_activity.session_count`, intensity |
| Cancel session         | `cancelSession`       | deletes the session and its sets          |
| Save rest times        | `updateRestTimes`     | `exercises.default_rest_seconds`          |
| Save schedule          | `upsertSchedule`      | future `daily_activity.is_rest_day` rows  |
| Goal steppers          | `updateGoal`          | —                                         |
| Create / edit event    | `createEvent` / `updateEvent` | `events.reminders`, `reminder_deliveries` |
| Delete event           | `deleteEvent`         | —                                         |
| Task with due time     | `createTodo` / `updateTodo` | `todos.due_date`, `todos.due_time`  |
| Allow notifications    | `subscribePush`       | `push_subscriptions` (one per device)         |
| Snooze from banner     | `POST /api/push/action` | new `reminder_deliveries` row (+10 min) |
| Reminder due           | `POST /api/reminders/send` | `reminder_deliveries.sent_at`        |
| Rest starts, moves or is skipped | `POST /api/push/rest` | `rest_timers`                    |

Events do **not** count toward the streak. It stays "≥1 todo completed OR a
workout logged". Events are plans, not finished work.

## 7. Deviations from the PDF / open decisions

These are places where the PDF and CLAUDE.md disagree, or where the PDF had
a flaw. The canvas makes the call shown; change it here if you disagree.

1. **Exercise seed replaced.** The PDF was built on a push/pull/legs
   calisthenics seed. The canvas now follows the 16-exercise upper/lower gym
   seed in CLAUDE.md, which settles the earlier Pistol Squat feeling and
   Nordic Curl mismatches. Week chips use full words (Upper / Lower) at 11px.
2. **Default goal.** The canvas sets the weekly workout goal to 5 to match
   the default schedule (3 upper + 2 lower). Not yet confirmed.
3. **To-failure on every exercise.** The calisthenics seed only offered it
   on Negative Pull-ups. It is now a per-set switch on every exercise, off
   by default.
4. **Goal rings vs bars.** CLAUDE.md says rings; the PDF shows bars. The
   canvas uses bars (they read better at this width).
5. **Exercise count copy.** The PDF said "Four exercises queued" on Train but
   "5 exercises" on Today. The canvas works the count out from the seed.
6. **Settings contents.** The PDF shows only the schedule. The canvas adds
   the unit, goals, theme and password rows that CLAUDE.md puts in this sheet.
   Superseded by Profile (§17): unit, goals and theme moved, the password went.
7. **Rest-day grid cells.** CLAUDE.md asks for neutral cells. The canvas uses
   an outlined empty cell, with its own legend entry.
8. **Calendar tab.** Settled 2026-12-24: 3 tabs, Today · Calendar · Train.
   To be built in Phase 8 (`docs/roadmap.md`).
