// Reads for Train, the settings sheet and Today's split card: the weekly
// schedule, both programs, every exercise with its target, and the weekly
// goals, in one round trip. Server-only.
import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { exercises, goals, programExercises, workoutSchedule } from "@/db/schema";
import { appTimeZone, dayOfWeek, localDate } from "./day";
import type { ExerciseInfo, Goals, Programs, Schedule } from "./training";

export type TrainingSetup = {
  today: string;
  /** 0 = Sunday. */
  todayDow: number;
  schedule: Schedule;
  programs: Programs;
  exercises: ExerciseInfo[];
  goals: Goals;
};

/** Seed placeholders, used only if a goal row is missing. */
const DEFAULT_GOALS: Goals = { workouts: 5, todos: 35 };

export async function getTrainingSetup(now: Date = new Date()): Promise<TrainingSetup> {
  const today = localDate(appTimeZone(), now);
  const db = getDb();
  const [scheduleRows, exerciseRows, programRows, goalRows] = await db.batch([
    db.select().from(workoutSchedule),
    db
      .select({
        id: exercises.id,
        name: exercises.name,
        group: exercises.group,
        section: exercises.section,
        tracksWeight: exercises.tracksWeight,
        defaultRestSeconds: exercises.defaultRestSeconds,
        targetSets: exercises.targetSets,
        targetReps: exercises.targetReps,
        targetWeightKg: exercises.targetWeightKg,
        weightStepKg: exercises.weightStepKg,
      })
      .from(exercises)
      .orderBy(asc(exercises.sortOrder)),
    db
      .select({ split: programExercises.split, exerciseId: programExercises.exerciseId })
      .from(programExercises)
      .orderBy(asc(programExercises.position), asc(programExercises.id)),
    db
      .select({ type: goals.type, target: goals.target })
      .from(goals)
      .where(and(eq(goals.period, "week"), eq(goals.active, true))),
  ]);

  const schedule: Schedule = Array(7).fill(null);
  for (const row of scheduleRows) schedule[row.dayOfWeek] = row.split;

  const programs: Programs = { upper: [], lower: [] };
  for (const row of programRows) programs[row.split].push(row.exerciseId);

  const target = (type: "workout_sessions" | "todos_completed") => goalRows.find((g) => g.type === type)?.target;

  return {
    today,
    todayDow: dayOfWeek(today),
    schedule,
    programs,
    exercises: exerciseRows,
    goals: {
      workouts: target("workout_sessions") ?? DEFAULT_GOALS.workouts,
      todos: target("todos_completed") ?? DEFAULT_GOALS.todos,
    },
  };
}
