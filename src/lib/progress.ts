// Pure aggregation helpers for the Task and Training progress pages:
// - 30-day tasks-completed trend (from daily_activity)
// - Weekly goals rollup + best 12-month streak (from daily_activity + goals)
// - Per-exercise weight progression (from finished workout_sets)
//
// Imports nothing server-only so both server reads and unit tests can use it.

import { isActiveDay } from "./activity";
import { addDays, dayOfWeek } from "./day";
import { computeStreak, type ActivityDay } from "./streak";
import { KG_PER_LB, type ExerciseInfo, type Goals, type WeightUnit } from "./training";

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

/** Format YYYY-MM-DD as "8 Aug" without timezone drift. */
export function formatShortDate(date: string): string {
  const [, m, d] = date.split("-").map(Number);
  return `${d} ${MONTHS_SHORT[m - 1] ?? ""}`;
}

export function toDisplayWeight(kg: number, unit: WeightUnit): number {
  const raw = unit === "kg" ? kg : kg / KG_PER_LB;
  return Math.round(raw * 10) / 10;
}

// ───────── 1. Tasks-completed trend (30 days) ─────────

export const TASK_TREND_DAYS = 30;

export type TaskTrendPoint = {
  date: string;
  label: string;
  completed: number;
};

export type TaskTrend = {
  points: TaskTrendPoint[];
  /** Total tasks completed across the 30-day window. */
  total: number;
  /** Total tasks completed in the preceding 30-day window. */
  prevTotal: number;
  /** Change vs. the previous 30 days, or null when no prior baseline exists. */
  delta: number | null;
  /** Number of days in the window with at least 1 completed task. */
  activeDays: number;
  /** Axis tick labels: [start, midpoint, "Today"]. */
  axisLabels: readonly [string, string, string];
};

export function buildTaskTrend(
  rows: readonly Pick<ActivityDay, "date" | "todosCompleted">[],
  today: string,
  windowDays: number = TASK_TREND_DAYS,
): TaskTrend {
  const byDate = new Map(rows.map((r) => [r.date, r.todosCompleted]));
  const start = addDays(today, -(windowDays - 1));
  const prevStart = addDays(today, -(windowDays * 2 - 1));
  const prevEnd = addDays(start, -1);

  const points: TaskTrendPoint[] = [];
  let total = 0;
  let activeDays = 0;

  for (let i = 0; i < windowDays; i++) {
    const date = addDays(start, i);
    const completed = Math.max(0, byDate.get(date) ?? 0);
    total += completed;
    if (completed > 0) activeDays += 1;
    points.push({
      date,
      label: date === today ? "Today" : formatShortDate(date),
      completed,
    });
  }

  let prevTotal = 0;
  for (const r of rows) {
    if (r.date >= prevStart && r.date <= prevEnd) {
      prevTotal += Math.max(0, r.todosCompleted);
    }
  }

  const midIndex = Math.floor((points.length - 1) / 2);
  const axisLabels: [string, string, string] = [
    formatShortDate(start),
    formatShortDate(points[midIndex]?.date ?? start),
    "Today",
  ];

  return {
    points,
    total,
    prevTotal,
    delta: prevTotal > 0 ? total - prevTotal : null,
    activeDays,
    axisLabels,
  };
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

// ───────── 3. Per-exercise weight progression ─────────

export const PROGRESSION_MAX_SESSIONS = 12;

export type LoggedSetRow = {
  sessionId: number;
  date: string;
  exerciseId: number;
  weightKg: number;
  reps: number;
  toFailure: boolean;
};

export type ProgressionPoint = {
  sessionId: number;
  date: string;
  label: string;
  weightKg: number;
  /** Weight in the active display unit (kg or lb). */
  weight: number;
  reps: number;
  setsCount: number;
  toFailure: boolean;
};

export type ExerciseProgressionSeries = {
  exerciseId: number;
  points: ProgressionPoint[];
  best: { weightKg: number; weight: number; reps: number; date: string } | null;
  /** Latest session display weight minus earliest plotted session, or null if <2 sessions. */
  delta: number | null;
};

export type ProgressionSummary = {
  unit: WeightUnit;
  exercises: ExerciseInfo[];
  seriesById: Record<number, ExerciseProgressionSeries>;
  /** First exercise with logged sessions, else first exercise in the list. */
  defaultExerciseId: number | null;
};

export function buildExerciseProgression(
  sets: readonly LoggedSetRow[],
  exercises: readonly ExerciseInfo[],
  unit: WeightUnit,
  maxSessions: number = PROGRESSION_MAX_SESSIONS,
): ProgressionSummary {
  // Group sets by exerciseId → sessionId, picking the heaviest set (tie-break: reps).
  type SessionBest = {
    sessionId: number;
    date: string;
    weightKg: number;
    reps: number;
    setsCount: number;
    toFailure: boolean;
  };
  const byExercise = new Map<number, Map<number, SessionBest>>();

  for (const s of sets) {
    if (!Number.isFinite(s.weightKg)) continue;
    let sessions = byExercise.get(s.exerciseId);
    if (!sessions) {
      sessions = new Map();
      byExercise.set(s.exerciseId, sessions);
    }
    const prev = sessions.get(s.sessionId);
    if (!prev) {
      sessions.set(s.sessionId, {
        sessionId: s.sessionId,
        date: s.date,
        weightKg: s.weightKg,
        reps: s.reps,
        setsCount: 1,
        toFailure: s.toFailure,
      });
    } else {
      prev.setsCount += 1;
      if (s.weightKg > prev.weightKg || (s.weightKg === prev.weightKg && s.reps > prev.reps)) {
        prev.weightKg = s.weightKg;
        prev.reps = s.reps;
        prev.toFailure = s.toFailure;
      }
    }
  }

  const seriesById: Record<number, ExerciseProgressionSeries> = {};
  let firstWithData: number | null = null;

  for (const ex of exercises) {
    const rawSessions = [...(byExercise.get(ex.id)?.values() ?? [])].sort(
      (a, b) => a.date.localeCompare(b.date) || a.sessionId - b.sessionId,
    );
    const trimmed = rawSessions.slice(-maxSessions);
    const points: ProgressionPoint[] = trimmed.map((s) => ({
      sessionId: s.sessionId,
      date: s.date,
      label: formatShortDate(s.date),
      weightKg: s.weightKg,
      weight: toDisplayWeight(s.weightKg, unit),
      reps: s.reps,
      setsCount: s.setsCount,
      toFailure: s.toFailure,
    }));

    let best: ExerciseProgressionSeries["best"] = null;
    for (const p of points) {
      if (!best || p.weightKg > best.weightKg || (p.weightKg === best.weightKg && p.reps > best.reps)) {
        best = { weightKg: p.weightKg, weight: p.weight, reps: p.reps, date: p.date };
      }
    }

    const delta =
      points.length >= 2
        ? Math.round((points[points.length - 1].weight - points[0].weight) * 10) / 10
        : null;

    if (points.length > 0 && firstWithData === null) firstWithData = ex.id;
    seriesById[ex.id] = { exerciseId: ex.id, points, best, delta };
  }

  return {
    unit,
    exercises: [...exercises],
    seriesById,
    defaultExerciseId: firstWithData ?? exercises[0]?.id ?? null,
  };
}
