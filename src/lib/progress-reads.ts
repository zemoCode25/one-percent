// Server-only Drizzle read for the Progress tab (Phase 7):
// - 12-month daily_activity rollup (grid, 30-day tasks trend, weekly goals, streaks)
// - Active weekly goals + exercise catalog from training setup
// - Finished workout sets joined with workout_sessions for per-exercise progression
import "server-only";
import { and, asc, eq, isNotNull } from "drizzle-orm";
import { getDb } from "@/db";
import { workoutSessions, workoutSets } from "@/db/schema";
import { getActivity } from "./activity-reads";
import { buildGrid, type Grid } from "./grid";
import { getWeightUnit } from "./prefs";
import {
  buildExerciseProgression,
  buildTaskTrend,
  buildWeeklyGoals,
  type LoggedSetRow,
  type ProgressionSummary,
  type TaskTrend,
  type WeeklyGoalsSummary,
} from "./progress";
import { getTrainingSetup } from "./training-reads";

export type ProgressPageData = {
  grid: Grid;
  taskTrend: TaskTrend;
  weeklyGoals: WeeklyGoalsSummary;
  progression: ProgressionSummary;
};

export async function getProgressData(now: Date = new Date()): Promise<ProgressPageData> {
  const db = getDb();
  const [activity, training, unit, rawSets] = await Promise.all([
    getActivity(now),
    getTrainingSetup(now),
    getWeightUnit(),
    db
      .select({
        sessionId: workoutSets.sessionId,
        date: workoutSessions.date,
        exerciseId: workoutSets.exerciseId,
        weightKg: workoutSets.weightKg,
        reps: workoutSets.reps,
        toFailure: workoutSets.toFailure,
      })
      .from(workoutSets)
      .innerJoin(workoutSessions, eq(workoutSets.sessionId, workoutSessions.id))
      .where(and(eq(workoutSessions.status, "done"), isNotNull(workoutSets.weightKg)))
      .orderBy(asc(workoutSessions.date), asc(workoutSets.sessionId), asc(workoutSets.setIndex)),
  ]);

  const loggedSets: LoggedSetRow[] = rawSets
    .filter((r): r is typeof r & { weightKg: number } => r.weightKg !== null)
    .map((r) => ({
      sessionId: r.sessionId,
      date: r.date,
      exerciseId: r.exerciseId,
      weightKg: r.weightKg,
      reps: r.reps,
      toFailure: r.toFailure,
    }));

  return {
    grid: buildGrid(activity.rows, activity.today, activity.restDaysOfWeek),
    taskTrend: buildTaskTrend(activity.rows, activity.today),
    weeklyGoals: buildWeeklyGoals(activity.rows, activity.today, training.goals, activity.restDaysOfWeek),
    progression: buildExerciseProgression(loggedSets, training.exercises, unit),
  };
}
