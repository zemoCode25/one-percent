// Server-only reads for the two progress pages. Each reads only what it shows:
// - Task progress: daily_activity rollup + goals + the last 30 days' finished tasks
// - Training progress: daily_activity + goals + every finished session with its sets
import "server-only";
import { and, asc, eq, gte } from "drizzle-orm";
import { getDb } from "@/db";
import { todos, workoutSessions, workoutSets } from "@/db/schema";
import { getActivity } from "./activity-reads";
import { addDays, localDate, startOfLocalDay } from "./day";
import { buildGrid, buildTrainingGrid, type Grid } from "./grid";
import {
  buildExerciseProgression,
  buildRecords,
  buildTaskBreakdown,
  buildTaskTrend,
  buildTrainingWeeks,
  buildWeekdayAverages,
  buildWeeklyGoals,
  buildWorkoutHistory,
  countActiveDays,
  TASK_TREND_DAYS,
  taskLevel,
  type FinishedSession,
  type GoalProgress,
  type PersonalRecord,
  type ProgressionSummary,
  type TaskBreakdown,
  type TaskTrend,
  type TaskTrendRange,
  type TrainingWeeks,
  type WeekdayAverages,
  type WeeklyGoalsSummary,
  type WorkoutHistoryItem,
} from "./progress";
import { durationMinutes } from "./session-reads";
import { getTrainingSetup } from "./training-reads";
import type { AppUser } from "./user";

export type TaskProgressData = {
  taskTrends: Record<TaskTrendRange, TaskTrend>;
  weeklyGoals: WeeklyGoalsSummary;
  /** Days in the last 30 with a task or a session. */
  activeDays: number;
  /** Shaded by finished tasks alone. */
  grid: Grid;
  weekdays: WeekdayAverages | null;
  /** The last 30 days. */
  breakdown: TaskBreakdown;
};

export async function getTaskProgress(user: AppUser, now: Date = new Date()): Promise<TaskProgressData> {
  const today = localDate(user.timeZone, now);
  const since = startOfLocalDay(addDays(today, -(TASK_TREND_DAYS - 1)), user.timeZone);
  const [activity, training, finished] = await Promise.all([
    getActivity(user, now),
    getTrainingSetup(user, now),
    getDb()
      .select({ category: todos.category, dueDate: todos.dueDate, completedAt: todos.completedAt })
      .from(todos)
      .where(and(eq(todos.userId, user.id), gte(todos.completedAt, since)))
      .orderBy(asc(todos.completedAt)),
  ]);
  const { rows, restDaysOfWeek } = activity;
  return {
    taskTrends: {
      week: buildTaskTrend(rows, today, "week"),
      month: buildTaskTrend(rows, today, "month"),
      quarter: buildTaskTrend(rows, today, "quarter"),
      year: buildTaskTrend(rows, today, "year"),
    },
    weeklyGoals: buildWeeklyGoals(rows, today, training.goals, restDaysOfWeek),
    activeDays: countActiveDays(rows, today),
    grid: buildGrid(
      rows.map((r) => ({ date: r.date, intensity: taskLevel(r.todosCompleted), isRestDay: r.isRestDay })),
      today,
      restDaysOfWeek,
    ),
    weekdays: buildWeekdayAverages(rows, today),
    breakdown: buildTaskBreakdown(
      finished.flatMap(({ category, dueDate, completedAt }) =>
        completedAt ? [{ category, dueDate, doneDate: localDate(user.timeZone, completedAt) }] : [],
      ),
    ),
  };
}

export type TrainingProgressData = {
  grid: Grid;
  /** Finished sessions within the grid's 12 months. */
  sessions: number;
  workouts: GoalProgress;
  lastDurationMinutes: number | null;
  weeks: TrainingWeeks;
  progression: ProgressionSummary;
  records: PersonalRecord[];
  history: WorkoutHistoryItem[];
};

export async function getTrainingProgress(user: AppUser, now: Date = new Date()): Promise<TrainingProgressData> {
  const db = getDb();
  const finished = and(eq(workoutSessions.userId, user.id), eq(workoutSessions.status, "done"));
  const [activity, training, [sessionRows, setRows]] = await Promise.all([
    getActivity(user, now),
    getTrainingSetup(user, now),
    db.batch([
      db
        .select({
          id: workoutSessions.id,
          date: workoutSessions.date,
          split: workoutSessions.split,
          startedAt: workoutSessions.startedAt,
          endedAt: workoutSessions.endedAt,
        })
        .from(workoutSessions)
        .where(finished)
        .orderBy(asc(workoutSessions.date), asc(workoutSessions.endedAt), asc(workoutSessions.id)),
      db
        .select({
          sessionId: workoutSets.sessionId,
          exerciseId: workoutSets.exerciseId,
          reps: workoutSets.reps,
          weightKg: workoutSets.weightKg,
        })
        .from(workoutSets)
        .innerJoin(workoutSessions, eq(workoutSets.sessionId, workoutSessions.id))
        .where(finished)
        .orderBy(asc(workoutSets.id)),
    ]),
  ]);

  const { today, rows, restDaysOfWeek } = activity;
  const { exercises, goals } = training;
  const unit = user.weightUnit;
  const byId = new Map<number, FinishedSession>(
    sessionRows.map(({ id, date, split, startedAt, endedAt }) => [
      id,
      { id, date, split, minutes: durationMinutes(startedAt, endedAt), sets: [] },
    ]),
  );
  for (const { sessionId, ...set } of setRows) byId.get(sessionId)?.sets.push(set);
  const sessions = [...byId.values()];
  const { records, countBySession } = buildRecords(sessions, exercises, unit, today);

  return {
    ...buildTrainingGrid(rows, today, restDaysOfWeek),
    workouts: buildWeeklyGoals(rows, today, goals, restDaysOfWeek).workouts,
    lastDurationMinutes: sessions.at(-1)?.minutes ?? null,
    weeks: buildTrainingWeeks(sessions, today, unit),
    progression: buildExerciseProgression(sessions, exercises, unit, today),
    records,
    history: buildWorkoutHistory(sessions, exercises, unit, today, countBySession),
  };
}
