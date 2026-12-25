// What a new account starts with: the exercise library, each split's program,
// the weekly schedule and default goals. No weights: someone else's aren't a
// safe default. No Next imports, so src/db/seed.ts can use it too.
import { and, count, eq, sql } from "drizzle-orm";
import type { NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";
import { exercises, goals, programExercises, workoutSchedule } from "./schema";

type Db = NeonHttpDatabase<typeof schema>;
type Split = (typeof schema.splitEnum.enumValues)[number];

// The gym seed from AGENTS.md. Defaults cover the rest: tracks_weight true,
// weight_step_kg 2.5 (Q1 placeholder), default_rest_seconds 120 (Q2).
export const EXERCISES: Omit<typeof exercises.$inferInsert, "userId">[] = [
  // Upper · Push
  { slug: "pec-dec", name: "Pec Dec", group: "upper", section: "push", targetSets: 2, targetReps: 8 },
  { slug: "shoulder-press", name: "Shoulder Press", group: "upper", section: "push", targetSets: 2, targetReps: 7 },
  { slug: "incline-chest-press", name: "Incline Chest Press", group: "upper", section: "push", targetSets: 2, targetReps: 6 },
  { slug: "lateral-raises", name: "Lateral Raises", group: "upper", section: "push", targetSets: 2, targetReps: 7 },
  { slug: "ab-crunches", name: "Ab Crunches", group: "upper", section: "push", targetSets: 2, targetReps: 6 },
  { slug: "incline-curls", name: "Incline Curls", group: "upper", section: "push", targetSets: 2, targetReps: 7 }, // Q3
  // Upper · Pull
  { slug: "lat-pulldown", name: "Lat Pulldown", group: "upper", section: "pull", targetSets: 2, targetReps: 6 },
  { slug: "wide-grip-row", name: "Wide Grip Row", group: "upper", section: "pull", targetSets: 2, targetReps: 8 },
  { slug: "close-grip-row", name: "Close Grip Row", group: "upper", section: "pull", targetSets: 2, targetReps: 6 },
  // Lower (no sections; triceps on lower days on purpose)
  { slug: "leg-press", name: "Leg Press", group: "lower", targetSets: 2, targetReps: 8 },
  { slug: "leg-curls", name: "Leg Curls", group: "lower", targetSets: 2, targetReps: 6 },
  { slug: "adduction", name: "Adduction", group: "lower", targetSets: 2, targetReps: 6 },
  { slug: "calf-raises", name: "Calf Raises", group: "lower", targetSets: 2, targetReps: 7 },
  { slug: "leg-extension", name: "Leg Extension", group: "lower", targetSets: 2, targetReps: 7 },
  { slug: "tricep-pushdowns", name: "Tricep Pushdowns", group: "lower", targetSets: 2, targetReps: 7 },
  { slug: "overhead-triceps", name: "Overhead Triceps", group: "lower", targetSets: 2, targetReps: 7 },
].map((e, i) => ({ ...e, sortOrder: i + 1 }) as Omit<typeof exercises.$inferInsert, "userId">);

// 0 = Sunday. Mon Upper · Tue Lower · Wed Upper · Thu Rest · Fri Upper ·
// Sat Lower · Sun Rest. null = rest day.
export const SCHEDULE: { dayOfWeek: number; split: Split | null }[] = [
  { dayOfWeek: 0, split: null },
  { dayOfWeek: 1, split: "upper" },
  { dayOfWeek: 2, split: "lower" },
  { dayOfWeek: 3, split: "upper" },
  { dayOfWeek: 4, split: null },
  { dayOfWeek: 5, split: "upper" },
  { dayOfWeek: 6, split: "lower" },
];

// Placeholders, unconfirmed (see PROGRESS.md).
export const GOALS: Omit<typeof goals.$inferInsert, "userId">[] = [
  { type: "workout_sessions", period: "week", target: 5 },
  { type: "todos_completed", period: "week", target: 35 },
];

/**
 * Gives an account the starter data, all or nothing. Does nothing if it already
 * has exercises, so it's safe on every sign-in.
 */
export async function createStarter(db: Db, userId: string): Promise<void> {
  const [{ n }] = await db.select({ n: count() }).from(exercises).where(eq(exercises.userId, userId));
  if (n > 0) return;
  const positions = { upper: 0, lower: 0 };
  await db.batch([
    db.insert(exercises).values(EXERCISES.map((e) => ({ ...e, userId }))),
    db.insert(programExercises).values(
      EXERCISES.map((e) => ({
        userId,
        split: e.group,
        exerciseId: sql`(select ${exercises.id} from ${exercises} where ${and(eq(exercises.userId, userId), eq(exercises.slug, e.slug))})`,
        position: positions[e.group]++,
      })),
    ),
    db.insert(workoutSchedule).values(SCHEDULE.map((d) => ({ ...d, userId }))),
    db.insert(goals).values(GOALS.map((g) => ({ ...g, userId }))),
  ]);
}
