// Server-only reads for the two progress pages. Each reads only what it shows:
// - Task progress: daily_activity rollup + goals
// - Training progress: the same, plus finished sets and the latest session
import "server-only";
import { and, asc, desc, eq, isNotNull } from "drizzle-orm";
import { getDb } from "@/db";
import { workoutSessions, workoutSets } from "@/db/schema";
import { getActivity } from "./activity-reads";
import { buildTrainingGrid, type Grid } from "./grid";
import {
  buildExerciseProgression,
  buildTaskTrend,
  buildWeeklyGoals,
  countActiveDays,
  type GoalProgress,
  type LoggedSetRow,
  type ProgressionSummary,
  type TaskTrend,
  type WeeklyGoalsSummary,
} from "./progress";
import { durationMinutes } from "./session-reads";
import { getTrainingSetup } from "./training-reads";
import type { AppUser } from "./user";

export type TaskProgressData = {
  taskTrend: TaskTrend;
  weeklyGoals: WeeklyGoalsSummary;
  /** Days in the last 30 with a task or a session. */
  activeDays: number;
};

export async function getTaskProgress(user: AppUser, now: Date = new Date()): Promise<TaskProgressData> {
  const [activity, training] = await Promise.all([getActivity(user, now), getTrainingSetup(user, now)]);
  return {
    taskTrend: buildTaskTrend(activity.rows, activity.today),
    weeklyGoals: buildWeeklyGoals(activity.rows, activity.today, training.goals, activity.restDaysOfWeek),
    activeDays: countActiveDays(activity.rows, activity.today),
  };
}

export type TrainingProgressData = {
  grid: Grid;
  /** Finished sessions within the grid's 12 months. */
  sessions: number;
  workouts: GoalProgress;
  lastDurationMinutes: number | null;
  progression: ProgressionSummary;
};

export async function getTrainingProgress(user: AppUser, now: Date = new Date()): Promise<TrainingProgressData> {
  const db = getDb();
  const [activity, training, rawSets, lastDone] = await Promise.all([
    getActivity(user, now),
    getTrainingSetup(user, now),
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
      .where(
        and(eq(workoutSessions.userId, user.id), eq(workoutSessions.status, "done"), isNotNull(workoutSets.weightKg)),
      )
      .orderBy(asc(workoutSessions.date), asc(workoutSets.sessionId), asc(workoutSets.setIndex)),
    db
      .select({ startedAt: workoutSessions.startedAt, endedAt: workoutSessions.endedAt })
      .from(workoutSessions)
      .where(and(eq(workoutSessions.userId, user.id), eq(workoutSessions.status, "done")))
      .orderBy(desc(workoutSessions.endedAt), desc(workoutSessions.id))
      .limit(1),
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
    ...buildTrainingGrid(activity.rows, activity.today, activity.restDaysOfWeek),
    workouts: buildWeeklyGoals(activity.rows, activity.today, training.goals, activity.restDaysOfWeek).workouts,
    lastDurationMinutes: lastDone[0] ? durationMinutes(lastDone[0].startedAt, lastDone[0].endedAt) : null,
    progression: buildExerciseProgression(loggedSets, training.exercises, user.weightUnit),
  };
}
