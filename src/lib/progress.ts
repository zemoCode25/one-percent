// Pure aggregation helpers for the Task and Training progress pages:
// - Tasks-completed trend, week to year, and best weekdays (from daily_activity)
// - Where finished tasks go, and how many were on time (from todos)
// - Weekly goals rollup + best 12-month streak (from daily_activity + goals)
// - Weekly training, progression, records and history (from finished sessions)
//
// Imports nothing server-only so both server reads and unit tests can use it.

import { isActiveDay } from "./activity";
import { addDays, dayOfWeek } from "./day";
import { computeStreak, type ActivityDay } from "./streak";
import { DAY_LABEL, KG_PER_LB, WEEK_ORDER, type ExerciseInfo, type Goals, type Split, type WeightUnit } from "./training";

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

/** Format YYYY-MM-DD as "8 Aug" without timezone drift. */
export function formatShortDate(date: string): string {
  const [, m, d] = date.split("-").map(Number);
  return `${d} ${MONTHS_SHORT[m - 1] ?? ""}`;
}

const MONTHS_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

/** The month of a YYYY-MM-DD: "August". */
export function monthName(date: string): string {
  return MONTHS_LONG[Number(date.slice(5, 7)) - 1] ?? "";
}

/** The same, with the year when it isn't this one: "8 Aug 2025". */
export function formatDateSince(date: string, today: string): string {
  const year = date.slice(0, 4);
  return year === today.slice(0, 4) ? formatShortDate(date) : `${formatShortDate(date)} ${year}`;
}

export function toDisplayWeight(kg: number, unit: WeightUnit): number {
  const raw = unit === "kg" ? kg : kg / KG_PER_LB;
  return Math.round(raw * 10) / 10;
}

// ───────── 1. Tasks-completed trend ─────────

export const TASK_TREND_DAYS = 30;

/** Longer ranges add days up into weeks, so the line stays readable on a phone. */
export const TASK_TREND_RANGES = {
  week: { label: "7 days", days: 7, bucketDays: 1 },
  month: { label: "30 days", days: 30, bucketDays: 1 },
  quarter: { label: "3 mo", days: 91, bucketDays: 7 },
  year: { label: "1 year", days: 364, bucketDays: 7 },
} as const;
export type TaskTrendRange = keyof typeof TASK_TREND_RANGES;

export type TaskTrendPoint = {
  /** First day of the point; the same as the day itself in daily ranges. */
  date: string;
  label: string;
  completed: number;
};

export type TaskTrend = {
  points: TaskTrendPoint[];
  /** Total tasks completed across the range. */
  total: number;
  /** Change vs. the same length of time before it, or null when there's nothing to compare with. */
  delta: number | null;
  /** Number of days in the range with at least 1 completed task. */
  activeDays: number;
  /** Axis tick labels: [start, midpoint, "Today"]. */
  axisLabels: readonly [string, string, string];
};

export function buildTaskTrend(
  rows: readonly Pick<ActivityDay, "date" | "todosCompleted">[],
  today: string,
  range: TaskTrendRange = "month",
): TaskTrend {
  const { days, bucketDays } = TASK_TREND_RANGES[range];
  const byDate = new Map(rows.map((r) => [r.date, Math.max(0, r.todosCompleted)]));
  const start = addDays(today, -(days - 1));

  const points: TaskTrendPoint[] = [];
  let total = 0;
  let activeDays = 0;
  for (let i = 0; i < days; i += bucketDays) {
    const date = addDays(start, i);
    let completed = 0;
    for (let d = 0; d < bucketDays; d++) {
      const n = byDate.get(addDays(date, d)) ?? 0;
      completed += n;
      if (n > 0) activeDays += 1;
    }
    total += completed;
    const last = addDays(date, bucketDays - 1);
    points.push({
      date,
      label:
        bucketDays > 1
          ? `${formatShortDate(date)} – ${last === today ? "today" : formatShortDate(last)}`
          : date === today
            ? "Today"
            : formatShortDate(date),
      completed,
    });
  }

  // Rows go back about a year, so a year has nothing before it to compare with.
  const prevStart = addDays(start, -days);
  let prevTotal = 0;
  if (range !== "year") {
    for (const [date, n] of byDate) if (date >= prevStart && date < start) prevTotal += n;
  }

  return {
    points,
    total,
    delta: prevTotal > 0 ? total - prevTotal : null,
    activeDays,
    axisLabels: [
      formatShortDate(start),
      formatShortDate(points[Math.floor((points.length - 1) / 2)].date),
      "Today",
    ],
  };
}

/** Grid shade 0–4 for a day by its finished tasks alone. */
export function taskLevel(todosCompleted: number): 0 | 1 | 2 | 3 | 4 {
  if (todosCompleted >= 6) return 4;
  if (todosCompleted >= 4) return 3;
  if (todosCompleted >= 2) return 2;
  return todosCompleted >= 1 ? 1 : 0;
}

export const WEEKDAY_WINDOW_DAYS = 84;
/** Below two of each weekday, a "best day" is only luck. */
const WEEKDAY_MIN_DAYS = 14;

export type WeekdayAverages = {
  /** Monday first; tasks per day, one decimal. */
  days: { dow: number; label: string; average: number }[];
  /** The weekday (0 = Sunday) with the highest average; null when days tie for it. */
  bestDow: number | null;
};

/**
 * Tasks finished per weekday over the last 12 weeks, or since the first row if
 * that's later. Today is left out: it isn't over. Null until there are two weeks
 * to go on, or if nothing was finished in them.
 */
export function buildWeekdayAverages(
  rows: readonly Pick<ActivityDay, "date" | "todosCompleted">[],
  today: string,
): WeekdayAverages | null {
  const windowStart = addDays(today, -WEEKDAY_WINDOW_DAYS);
  const first = rows.reduce((min, r) => (r.date < min ? r.date : min), today);
  const start = first > windowStart ? first : windowStart;
  if (addDays(start, WEEKDAY_MIN_DAYS) > today) return null;

  const byDate = new Map(rows.map((r) => [r.date, Math.max(0, r.todosCompleted)]));
  const totals = Array<number>(7).fill(0);
  const counts = Array<number>(7).fill(0);
  for (let date = start; date < today; date = addDays(date, 1)) {
    const dow = dayOfWeek(date);
    totals[dow] += byDate.get(date) ?? 0;
    counts[dow] += 1;
  }

  const days = WEEK_ORDER.map((dow) => ({
    dow,
    label: DAY_LABEL[dow],
    average: Math.round((totals[dow] / counts[dow]) * 10) / 10,
  }));
  const top = Math.max(...days.map((d) => d.average));
  if (top === 0) return null;
  const best = days.filter((d) => d.average === top);
  return { days, bestDow: best.length === 1 ? best[0].dow : null };
}

export type FinishedTask = { category: string | null; dueDate: string | null; doneDate: string };

export type TaskBreakdown = {
  total: number;
  /** Most finished first. */
  categories: { name: string; count: number }[];
  /** Of the finished tasks with a due date, how many were done by that day. */
  withDueDate: number;
  onTime: number;
};

/** Categories shown by name; the rest share one row. */
const MAX_CATEGORIES = 5;

export function buildTaskBreakdown(tasks: readonly FinishedTask[]): TaskBreakdown {
  // "work" and "Work " are one category, under the first spelling seen.
  const byKey = new Map<string, { name: string; count: number }>();
  let withDueDate = 0;
  let onTime = 0;
  for (const { category, dueDate, doneDate } of tasks) {
    const name = category?.trim() || "No category";
    const key = name.toLowerCase();
    const entry = byKey.get(key);
    if (entry) entry.count += 1;
    else byKey.set(key, { name, count: 1 });
    if (dueDate !== null) {
      withDueDate += 1;
      if (doneDate <= dueDate) onTime += 1;
    }
  }
  const sorted = [...byKey.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  // Folding a single category would hide its name and save no space.
  const categories = sorted.length <= MAX_CATEGORIES + 1 ? sorted : sorted.slice(0, MAX_CATEGORIES);
  const rest = sorted.slice(categories.length).reduce((n, c) => n + c.count, 0);
  if (rest > 0) categories.push({ name: "Everything else", count: rest });
  return { total: tasks.length, categories, withDueDate, onTime };
}

/** Days in the last `windowDays` that count for the streak (a task or a session). */
export function countActiveDays(
  rows: readonly ActivityDay[],
  today: string,
  windowDays: number = TASK_TREND_DAYS,
): number {
  const start = addDays(today, -(windowDays - 1));
  return rows.filter((r) => r.date >= start && r.date <= today && isActiveDay(r)).length;
}

// ───────── 2. Weekly goals + Best streak ─────────

export type GoalProgress = {
  done: number;
  target: number;
  /** Clamped 0–100 for the bar fill. */
  pct: number;
};

export type WeeklyGoalsSummary = {
  weekStart: string;
  workouts: GoalProgress;
  tasks: GoalProgress;
  currentStreak: number;
  bestStreak: number;
};

/**
 * Longest unbroken active-day run across `rows` up through `today`.
 * Uses the exact same rest-day rule as computeStreak(): rest days with no
 * activity neither increment nor break the streak.
 */
export function computeBestStreak(
  rows: readonly ActivityDay[],
  today: string,
  restDaysOfWeek: ReadonlySet<number>,
): number {
  const relevant = rows.filter((r) => r.date <= today);
  if (relevant.length === 0) return 0;

  const byDate = new Map(relevant.map((r) => [r.date, r]));
  const earliest = relevant.reduce((min, r) => (r.date < min ? r.date : min), relevant[0].date);

  let run = 0;
  let best = 0;
  for (let date = earliest; date <= today; date = addDays(date, 1)) {
    const row = byDate.get(date);
    if (row && isActiveDay(row)) {
      run += 1;
      if (run > best) best = run;
      continue;
    }
    const isRest = row ? row.isRestDay : restDaysOfWeek.has(dayOfWeek(date));
    if (!isRest) run = 0;
  }
  return best;
}

function makeGoalProgress(done: number, target: number): GoalProgress {
  const safeTarget = Math.max(1, target);
  return {
    done,
    target: safeTarget,
    pct: Math.min(100, Math.round((done / safeTarget) * 100)),
  };
}

export function buildWeeklyGoals(
  rows: readonly ActivityDay[],
  today: string,
  goals: Goals,
  restDaysOfWeek: ReadonlySet<number>,
): WeeklyGoalsSummary {
  const weekStart = addDays(today, -((dayOfWeek(today) + 6) % 7));
  let workoutsDone = 0;
  let tasksDone = 0;

  for (const r of rows) {
    if (r.date >= weekStart && r.date <= today) {
      workoutsDone += Math.max(0, r.sessionCount);
      tasksDone += Math.max(0, r.todosCompleted);
    }
  }

  return {
    weekStart,
    workouts: makeGoalProgress(workoutsDone, goals.workouts),
    tasks: makeGoalProgress(tasksDone, goals.todos),
    currentStreak: computeStreak(rows, today, restDaysOfWeek).streak,
    bestStreak: computeBestStreak(rows, today, restDaysOfWeek),
  };
}

// ───────── 3. Finished workouts ─────────

export type SessionSet = {
  exerciseId: number;
  reps: number;
  /** Null for a set without a weight; it counts as a set but not as volume. */
  weightKg: number | null;
};

export type FinishedSession = {
  id: number;
  date: string;
  split: Split;
  minutes: number | null;
  /** In the order they were logged. */
  sets: SessionSet[];
};

const volumeKg = (sets: readonly SessionSet[]) => sets.reduce((kg, s) => kg + (s.weightKg ?? 0) * s.reps, 0);
const toDisplayVolume = (kg: number, unit: WeightUnit) => Math.round(unit === "kg" ? kg : kg / KG_PER_LB);

// ───────── 3a. Training per week ─────────

export const TRAINING_WEEKS = 12;

export const TRAINING_METRICS = { volume: "Volume", sets: "Sets", workouts: "Workouts" } as const;
export type TrainingMetric = keyof typeof TRAINING_METRICS;
export type TrainingTotals = Record<TrainingMetric, number>;

export type TrainingWeeks = {
  /** Oldest first; the last one is this week, so far. */
  weeks: (TrainingTotals & { start: string; label: string })[];
  /** Last week up to the same weekday, so a week that isn't over compares fairly. Null if it had no workout. */
  lastWeekByNow: TrainingTotals | null;
};

export function buildTrainingWeeks(
  sessions: readonly FinishedSession[],
  today: string,
  unit: WeightUnit,
): TrainingWeeks {
  const totals = (from: string, to: string): TrainingTotals => {
    const inRange = sessions.filter((s) => s.date >= from && s.date <= to);
    return {
      volume: toDisplayVolume(inRange.reduce((kg, s) => kg + volumeKg(s.sets), 0), unit),
      sets: inRange.reduce((n, s) => n + s.sets.length, 0),
      workouts: inRange.length,
    };
  };
  const monday = addDays(today, -((dayOfWeek(today) + 6) % 7));
  const weeks = Array.from({ length: TRAINING_WEEKS }, (_, i) => {
    const start = addDays(monday, -7 * (TRAINING_WEEKS - 1 - i));
    return { start, label: formatShortDate(start), ...totals(start, addDays(start, 6)) };
  });
  const byNow = totals(addDays(monday, -7), addDays(today, -7));
  return { weeks, lastWeekByNow: byNow.workouts > 0 ? byNow : null };
}

// ───────── 3b. Per-exercise progression ─────────

/** Sessions in the short range; the long one is a year. */
export const PROGRESSION_SESSIONS = 12;
const PROGRESSION_DAYS = 365;

export const PROGRESSION_METRICS = { weight: "Weight", oneRepMax: "Est. 1RM", volume: "Volume" } as const;
export type ProgressionMetric = keyof typeof PROGRESSION_METRICS;

/** One session of an exercise, in the display unit (kg or lb). */
export type ProgressionPoint = Record<ProgressionMetric, number> & {
  date: string;
  /** Reps of the heaviest set. */
  reps: number;
  sets: number;
};

export type ProgressionSummary = {
  unit: WeightUnit;
  exercises: ExerciseInfo[];
  /** Oldest first, up to a year back. */
  pointsById: Record<number, ProgressionPoint[]>;
  /** First exercise with logged sessions, else first exercise in the list. */
  defaultExerciseId: number | null;
};

/** The most you could lift once, estimated from a set (Epley). */
export function oneRepMaxKg(weightKg: number, reps: number): number {
  return reps <= 1 ? weightKg : weightKg * (1 + reps / 30);
}

type WeightedSet = SessionSet & { weightKg: number };
const isWeighted = (s: SessionSet): s is WeightedSet => s.weightKg !== null && Number.isFinite(s.weightKg);

/** Heavier wins; at the same weight, more reps. */
const beats = (a: WeightedSet, b: WeightedSet) =>
  a.weightKg > b.weightKg || (a.weightKg === b.weightKg && a.reps > b.reps);

/** A session's weighted sets by exercise, with the best of each. */
function bestSets(session: FinishedSession): Map<number, { best: WeightedSet; sets: WeightedSet[] }> {
  const byExercise = new Map<number, { best: WeightedSet; sets: WeightedSet[] }>();
  for (const set of session.sets) {
    if (!isWeighted(set)) continue;
    const entry = byExercise.get(set.exerciseId);
    if (!entry) byExercise.set(set.exerciseId, { best: set, sets: [set] });
    else {
      entry.sets.push(set);
      if (beats(set, entry.best)) entry.best = set;
    }
  }
  return byExercise;
}

/** `sessions` oldest first, here and below. */
export function buildExerciseProgression(
  sessions: readonly FinishedSession[],
  exercises: readonly ExerciseInfo[],
  unit: WeightUnit,
  today: string,
): ProgressionSummary {
  const from = addDays(today, -(PROGRESSION_DAYS - 1));
  const pointsById: ProgressionSummary["pointsById"] = Object.fromEntries(exercises.map((ex) => [ex.id, []]));
  for (const session of sessions) {
    if (session.date < from) continue;
    for (const [exerciseId, { best, sets }] of bestSets(session)) {
      pointsById[exerciseId]?.push({
        date: session.date,
        weight: toDisplayWeight(best.weightKg, unit),
        oneRepMax: toDisplayWeight(Math.max(...sets.map((s) => oneRepMaxKg(s.weightKg, s.reps))), unit),
        volume: toDisplayVolume(volumeKg(sets), unit),
        reps: best.reps,
        sets: sets.length,
      });
    }
  }
  return {
    unit,
    exercises: [...exercises],
    pointsById,
    defaultExerciseId: (exercises.find((ex) => pointsById[ex.id].length > 0) ?? exercises[0])?.id ?? null,
  };
}

/** The best point for a metric, and the change from the first point to the last (null with fewer than two). */
export function progressionStats(
  points: readonly ProgressionPoint[],
  metric: ProgressionMetric,
): { best: ProgressionPoint | null; delta: number | null } {
  let best: ProgressionPoint | null = null;
  for (const p of points) {
    if (!best || p[metric] > best[metric] || (metric === "weight" && p.weight === best.weight && p.reps > best.reps)) {
      best = p;
    }
  }
  const delta =
    points.length >= 2 ? Math.round((points[points.length - 1][metric] - points[0][metric]) * 10) / 10 : null;
  return { best, delta };
}

// ───────── 3c. Personal records ─────────

/** How long a record is marked as new. */
const NEW_RECORD_DAYS = 14;

export type PersonalRecord = {
  exerciseId: number;
  name: string;
  /** The exercise's home split. */
  split: Split;
  weight: number;
  reps: number;
  date: string;
  label: string;
  /** What it added to the record before it; null for an exercise's first session. */
  gain: { weight: number; reps: number } | null;
  isNew: boolean;
};

/**
 * Each exercise's heaviest set ever (more reps at the same weight counts), latest
 * first, and which exercises set one in each session. An exercise's first session
 * sets a mark but not a record: there was nothing to beat.
 */
export function buildRecords(
  sessions: readonly FinishedSession[],
  exercises: readonly ExerciseInfo[],
  unit: WeightUnit,
  today: string,
): { records: PersonalRecord[]; bySession: Map<number, Set<number>> } {
  const current = new Map<number, { set: WeightedSet; date: string; previous: WeightedSet | null }>();
  const bySession = new Map<number, Set<number>>();
  for (const session of sessions) {
    for (const [exerciseId, { best }] of bestSets(session)) {
      const held = current.get(exerciseId);
      if (held && !beats(best, held.set)) continue;
      current.set(exerciseId, { set: best, date: session.date, previous: held?.set ?? null });
      if (!held) continue;
      const set = bySession.get(session.id);
      if (set) set.add(exerciseId);
      else bySession.set(session.id, new Set([exerciseId]));
    }
  }

  const newFrom = addDays(today, -(NEW_RECORD_DAYS - 1));
  const records = exercises.flatMap((ex): PersonalRecord[] => {
    const held = current.get(ex.id);
    if (!held) return [];
    const { set, date, previous } = held;
    const weight = toDisplayWeight(set.weightKg, unit);
    return [
      {
        exerciseId: ex.id,
        name: ex.name,
        split: ex.group,
        weight,
        reps: set.reps,
        date,
        label: formatDateSince(date, today),
        gain: previous && {
          weight: Math.round((weight - toDisplayWeight(previous.weightKg, unit)) * 10) / 10,
          reps: set.reps - previous.reps,
        },
        isNew: previous !== null && date >= newFrom,
      },
    ];
  });
  return { records: records.sort((a, b) => b.date.localeCompare(a.date)), bySession };
}

// ───────── 3d. Workout history ─────────

export type WorkoutHistoryItem = {
  id: number;
  date: string;
  /** "Mon 22 Dec" */
  label: string;
  split: Split;
  minutes: number | null;
  setCount: number;
  volume: number;
  records: number;
  exercises: { id: number; name: string; record: boolean; sets: { reps: number; weight: number | null }[] }[];
};

/** Finished workouts, newest first. */
export function buildWorkoutHistory(
  sessions: readonly FinishedSession[],
  exercises: readonly ExerciseInfo[],
  unit: WeightUnit,
  today: string,
  recordsBySession: ReadonlyMap<number, ReadonlySet<number>>,
): WorkoutHistoryItem[] {
  const names = new Map(exercises.map((ex) => [ex.id, ex.name]));
  return sessions
    .map((session) => {
      const records = recordsBySession.get(session.id);
      const byExercise = new Map<number, WorkoutHistoryItem["exercises"][number]>();
      for (const { exerciseId, reps, weightKg } of session.sets) {
        let entry = byExercise.get(exerciseId);
        if (!entry) {
          entry = {
            id: exerciseId,
            name: names.get(exerciseId) ?? "Exercise",
            record: records?.has(exerciseId) ?? false,
            sets: [],
          };
          byExercise.set(exerciseId, entry);
        }
        entry.sets.push({ reps, weight: weightKg === null ? null : toDisplayWeight(weightKg, unit) });
      }
      return {
        id: session.id,
        date: session.date,
        label: `${DAY_LABEL[dayOfWeek(session.date)]} ${formatDateSince(session.date, today)}`,
        split: session.split,
        minutes: session.minutes,
        setCount: session.sets.length,
        volume: toDisplayVolume(volumeKg(session.sets), unit),
        records: records?.size ?? 0,
        exercises: [...byExercise.values()],
      };
    })
    .reverse();
}

/** Everything on the Workout records screen. */
export type WorkoutRecordsData = {
  today: string;
  /** Every finished workout, newest first. */
  workouts: WorkoutHistoryItem[];
  /** Every exercise's heaviest set, latest first. */
  records: PersonalRecord[];
};

export type WorkoutMonth = { key: string; label: string; workouts: WorkoutHistoryItem[] };

/** Workouts by calendar month, in the order given. The year shows when it isn't this one. */
export function groupByMonth(workouts: readonly WorkoutHistoryItem[], today: string): WorkoutMonth[] {
  const months: WorkoutMonth[] = [];
  for (const workout of workouts) {
    const key = workout.date.slice(0, 7);
    let month = months.at(-1);
    if (month?.key !== key) {
      const year = key.slice(0, 4);
      const name = monthName(workout.date);
      month = { key, label: year === today.slice(0, 4) ? name : `${name} ${year}`, workouts: [] };
      months.push(month);
    }
    month.workouts.push(workout);
  }
  return months;
}
