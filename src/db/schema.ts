// Database schema. The written spec is docs/schema.md: keep the two in step.
// Column keys are camelCase here and snake_case in Postgres (casing: 'snake_case'
// in both the Drizzle client and drizzle.config.ts).
import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  boolean,
  check,
  date,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  smallint,
  text,
  time,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// ───────── Enums ─────────

export const splitEnum = pgEnum("split", ["upper", "lower"]);
export const sectionEnum = pgEnum("section", ["push", "pull"]);
export const distanceUnitEnum = pgEnum("distance_unit", ["steps", "cm"]);
export const sideEnum = pgEnum("side", ["left", "right"]);
export const sessionStatusEnum = pgEnum("session_status", ["planned", "active", "done"]);
export const priorityEnum = pgEnum("priority", ["low", "medium", "high"]);
export const goalTypeEnum = pgEnum("goal_type", ["todos_completed", "workout_sessions"]);
export const goalPeriodEnum = pgEnum("goal_period", ["week", "month"]);
export const eventRepeatEnum = pgEnum("event_repeat", ["none", "daily", "weekly", "biweekly", "monthly", "yearly"]);
export const eventColorEnum = pgEnum("event_color", ["sage", "stone", "sand", "mist"]);

// Shared column helpers
const id = () => integer().primaryKey().generatedAlwaysAsIdentity();
const kg = (precision = 6) => numeric({ precision, scale: 2, mode: "number" });
const money = () => numeric({ precision: 10, scale: 2, mode: "number" });
const timestamptz = () => timestamp({ withTimezone: true });

// ───────── Workouts ─────────

/** Exercise library. Seeded; only target_* and weight_step_kg change at runtime. */
export const exercises = pgTable("exercises", {
  id: id(),
  name: text().notNull(),
  slug: text().notNull().unique(),
  group: splitEnum().notNull(), // home split; seeds that split's program
  section: sectionEnum(), // Push / Pull heading on upper days
  parentId: integer().references((): AnyPgColumn => exercises.id),
  tracksWeight: boolean().notNull().default(true),
  tracksDistance: boolean().notNull().default(false),
  tracksFeeling: boolean().notNull().default(false),
  isUnilateral: boolean().notNull().default(false),
  distanceUnit: distanceUnitEnum(),
  defaultRestSeconds: integer().notNull().default(120), // Q2 placeholder
  targetSets: smallint().notNull(),
  targetReps: smallint().notNull(),
  targetWeightKg: kg().notNull(),
  weightStepKg: kg(5).notNull().default(2.5), // Q1 placeholder
  sortOrder: smallint().notNull(),
});

/** Each split's permanent, ordered list (Settings → Program). */
export const programExercises = pgTable(
  "program_exercises",
  {
    id: id(),
    split: splitEnum().notNull(),
    exerciseId: integer()
      .notNull()
      .references(() => exercises.id),
    position: smallint().notNull(),
  },
  (t) => [uniqueIndex("program_exercises_split_exercise_uq").on(t.split, t.exerciseId)],
);

/** Which split runs on each weekday. 0 = Sunday … 6 = Saturday; null split = rest day. */
export const workoutSchedule = pgTable(
  "workout_schedule",
  {
    dayOfWeek: smallint().primaryKey(),
    split: splitEnum(),
  },
  (t) => [check("workout_schedule_day_of_week_ck", sql`${t.dayOfWeek} between 0 and 6`)],
);

/** One row per day's plan or session: planned → active → done. */
export const workoutSessions = pgTable(
  "workout_sessions",
  {
    id: id(),
    date: date({ mode: "string" }).notNull(), // local day (Q11)
    split: splitEnum().notNull(),
    status: sessionStatusEnum().notNull().default("planned"),
    startedAt: timestamptz(),
    endedAt: timestamptz(),
    notes: text(),
  },
  (t) => [
    // At most one unstarted plan per day.
    uniqueIndex("workout_sessions_one_planned_per_day_uq")
      .on(t.date)
      .where(sql`${t.status} = 'planned'`),
    index("workout_sessions_date_idx").on(t.date),
  ],
);

/** A session's ordered list: today's plan before Start, the cards after. */
export const sessionExercises = pgTable(
  "session_exercises",
  {
    id: id(),
    sessionId: integer()
      .notNull()
      .references(() => workoutSessions.id, { onDelete: "cascade" }),
    exerciseId: integer()
      .notNull()
      .references(() => exercises.id),
    position: smallint().notNull(),
    skipped: boolean().notNull().default(false), // today only
    added: boolean().notNull().default(false), // today only, not from the program
  },
  (t) => [uniqueIndex("session_exercises_session_exercise_uq").on(t.sessionId, t.exerciseId)],
);

/** One logged set. */
export const workoutSets = pgTable(
  "workout_sets",
  {
    id: id(),
    sessionId: integer()
      .notNull()
      .references(() => workoutSessions.id, { onDelete: "cascade" }),
    exerciseId: integer()
      .notNull()
      .references(() => exercises.id),
    setIndex: smallint().notNull(), // 1-based within the exercise in this session
    reps: smallint().notNull(),
    weightKg: kg(),
    restSeconds: integer(),
    distance: numeric({ precision: 6, scale: 1, mode: "number" }),
    feeling: smallint(),
    toFailure: boolean().notNull().default(false),
    side: sideEnum(),
    createdAt: timestamptz().notNull().defaultNow(),
  },
  (t) => [
    check("workout_sets_feeling_ck", sql`${t.feeling} between 1 and 5`),
    index("workout_sets_session_idx").on(t.sessionId),
    // Last set for pre-fill, and the progression chart.
    index("workout_sets_exercise_created_idx").on(t.exerciseId, t.createdAt),
  ],
);

// ───────── Todos, goals, activity ─────────

/** Both ends or neither, in order, and not past the due time. */
const timeframeOk = (t: { dueTime: AnyPgColumn; startTime: AnyPgColumn; endTime: AnyPgColumn }) =>
  sql`(${t.startTime} is null and ${t.endTime} is null) or (${t.startTime} is not null and ${t.endTime} is not null and ${t.endTime} > ${t.startTime} and (${t.dueTime} is null or ${t.dueTime} >= ${t.endTime}))`;

/**
 * Repeating tasks and bills. One row per task; its turns are expanded in code
 * (src/lib/series.ts). Only a finished turn is stored, as a completed todo with
 * this series_id, so the streak, goals and trends count it like any other.
 */
export const todoSeries = pgTable(
  "todo_series",
  {
    id: id(),
    title: text().notNull(),
    notes: text(),
    category: text(),
    priority: priorityEnum().notNull().default("medium"),
    amount: money(), // bills only
    firstDate: date({ mode: "string" }).notNull(),
    dueTime: time(),
    startTime: time(), // timeframe; both or neither
    endTime: time(),
    repeat: eventRepeatEnum().notNull(),
    createdAt: timestamptz().notNull().defaultNow(),
  },
  (t) => [
    check("todo_series_repeat_ck", sql`${t.repeat} <> 'none'`),
    check("todo_series_times_ck", timeframeOk(t)),
  ],
);

export const todos = pgTable(
  "todos",
  {
    id: id(),
    title: text().notNull(),
    notes: text(),
    category: text(),
    priority: priorityEnum().notNull().default("medium"),
    dueDate: date({ mode: "string" }),
    dueTime: time(), // local wall-clock time; null = any time that day
    startTime: time(), // timeframe; both or neither
    endTime: time(),
    amount: money(), // bills only
    // Set on a finished turn. Deleting the series leaves its turns as plain todos.
    seriesId: integer().references(() => todoSeries.id, { onDelete: "set null" }),
    completedAt: timestamptz(),
    createdAt: timestamptz().notNull().defaultNow(),
  },
  (t) => [
    check("todos_due_time_needs_date_ck", sql`${t.dueTime} is null or ${t.dueDate} is not null`),
    check("todos_timeframe_ck", timeframeOk(t)),
    check("todos_timeframe_needs_date_ck", sql`${t.startTime} is null or ${t.dueDate} is not null`),
    uniqueIndex("todos_series_due_date_uq").on(t.seriesId, t.dueDate), // a turn is done once
    index("todos_completed_at_idx").on(t.completedAt),
    index("todos_due_date_idx").on(t.dueDate), // calendar range
  ],
);

/**
 * Calendar events (Phase 8). Dates and times are local wall-clock values, so a
 * daily 7:00 event stays at 7:00. Never counted in daily_activity.
 */
export const events = pgTable(
  "events",
  {
    id: id(),
    title: text().notNull(),
    notes: text(),
    date: date({ mode: "string" }).notNull(), // first (or only) day
    startTime: time(), // null = all day
    endTime: time(), // null = all day
    repeat: eventRepeatEnum().notNull().default("none"),
    color: eventColorEnum().notNull().default("sage"),
    createdAt: timestamptz().notNull().defaultNow(),
  },
  (t) => [
    // Both null, or both set with the end later the same day. Written out in
    // full because a CHECK passes when its result is null.
    check(
      "events_times_ck",
      sql`(${t.startTime} is null and ${t.endTime} is null) or (${t.startTime} is not null and ${t.endTime} is not null and ${t.endTime} > ${t.startTime})`,
    ),
    index("events_date_idx").on(t.date),
  ],
);

export const goals = pgTable("goals", {
  id: id(),
  type: goalTypeEnum().notNull(),
  period: goalPeriodEnum().notNull(),
  target: smallint().notNull(),
  active: boolean().notNull().default(true),
});

/**
 * Rollup for the streak and grid. Written by the same server action that
 * completes a todo or closes a session; never recomputed from raw rows on load.
 */
export const dailyActivity = pgTable(
  "daily_activity",
  {
    date: date({ mode: "string" }).primaryKey(), // local day (Q11)
    todosCompleted: smallint().notNull().default(0),
    setsLogged: smallint().notNull().default(0),
    sessionCount: smallint().notNull().default(0),
    // Derived by Postgres from the counts (formula: Q10 placeholder), so it can
    // never disagree with them. Keep in step with intensityFor() in
    // src/lib/activity.ts and docs/schema.md.
    intensity: smallint()
      .notNull()
      .generatedAlwaysAs(
        sql`case
          when session_count > 0 and todos_completed >= 2 then 4
          when session_count > 0 or todos_completed >= 4 then 3
          when todos_completed >= 2 then 2
          when todos_completed >= 1 then 1
          else 0
        end`,
      ),
    isRestDay: boolean().notNull().default(false),
    scheduledSplit: splitEnum(),
  },
  (t) => [check("daily_activity_intensity_ck", sql`${t.intensity} between 0 and 4`)],
);
