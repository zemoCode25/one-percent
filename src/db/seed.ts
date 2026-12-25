// Seed the owner's account (OWNER_EMAIL): the exercise library, each split's program, the weekly schedule and
// default goals. Run with `npm run db:seed` against the database in
// .env.development.local, after `npm run db:migrate` has created that account.
//
// Insert-only: it adds what's missing and never overwrites a row, so targets,
// program order and schedule edited in the app survive a re-run. A second run
// inserts 0 rows everywhere. The flip side: changing a value here does not
// change a row that already exists.
//
// `--if-empty` (used by the production deploy, scripts/predeploy.ts): do
// nothing unless the owner has no exercises, i.e. seed a fresh database
// exactly once. Without it, a split whose program the owner emptied on
// purpose would be re-seeded on every deploy.
//
// Uses its own client rather than src/db/index.ts, whose `server-only` import
// throws outside Next.
import { loadEnvConfig } from "@next/env";
import { neon } from "@neondatabase/serverless";
import { and, asc, count, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-http";
import { ownerEmail } from "../lib/user";
import * as schema from "./schema";
import { exercises, goals, programExercises, users, workoutSchedule } from "./schema";

loadEnvConfig(process.cwd(), true);
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set (see .env.development.local)");
const db = drizzle({ client: neon(url), schema, casing: "snake_case" });

type Split = (typeof schema.splitEnum.enumValues)[number];

// The gym seed from CLAUDE.md. Defaults cover the rest: tracks_weight true,
// weight_step_kg 2.5 (Q1 placeholder), default_rest_seconds 120 (Q2).
const EXERCISES: Omit<typeof exercises.$inferInsert, "userId">[] = [
  // Upper · Push
  { slug: "pec-dec", name: "Pec Dec", group: "upper", section: "push", targetSets: 2, targetReps: 8, targetWeightKg: 105 },
  { slug: "shoulder-press", name: "Shoulder Press", group: "upper", section: "push", targetSets: 2, targetReps: 7, targetWeightKg: 32 },
  { slug: "incline-chest-press", name: "Incline Chest Press", group: "upper", section: "push", targetSets: 2, targetReps: 6, targetWeightKg: 22.5 },
  { slug: "lateral-raises", name: "Lateral Raises", group: "upper", section: "push", targetSets: 2, targetReps: 7, targetWeightKg: 34.5 },
  { slug: "ab-crunches", name: "Ab Crunches", group: "upper", section: "push", targetSets: 2, targetReps: 6, targetWeightKg: 25 },
  { slug: "incline-curls", name: "Incline Curls", group: "upper", section: "push", targetSets: 2, targetReps: 7, targetWeightKg: 32 }, // Q3
  // Upper · Pull
  { slug: "lat-pulldown", name: "Lat Pulldown", group: "upper", section: "pull", targetSets: 2, targetReps: 6, targetWeightKg: 54 },
  { slug: "wide-grip-row", name: "Wide Grip Row", group: "upper", section: "pull", targetSets: 2, targetReps: 8, targetWeightKg: 32.5 },
  { slug: "close-grip-row", name: "Close Grip Row", group: "upper", section: "pull", targetSets: 2, targetReps: 6, targetWeightKg: 32.5 },
  // Lower (no sections; triceps on lower days on purpose)
  { slug: "leg-press", name: "Leg Press", group: "lower", targetSets: 2, targetReps: 8, targetWeightKg: 40 },
  { slug: "leg-curls", name: "Leg Curls", group: "lower", targetSets: 2, targetReps: 6, targetWeightKg: 45 },
  { slug: "adduction", name: "Adduction", group: "lower", targetSets: 2, targetReps: 6, targetWeightKg: 65 },
  { slug: "calf-raises", name: "Calf Raises", group: "lower", targetSets: 2, targetReps: 7, targetWeightKg: 87.5 },
  { slug: "leg-extension", name: "Leg Extension", group: "lower", targetSets: 2, targetReps: 7, targetWeightKg: 49.5 },
  { slug: "tricep-pushdowns", name: "Tricep Pushdowns", group: "lower", targetSets: 2, targetReps: 7, targetWeightKg: 21.5 },
  { slug: "overhead-triceps", name: "Overhead Triceps", group: "lower", targetSets: 2, targetReps: 7, targetWeightKg: 12.5 },
].map((e, i) => ({ ...e, sortOrder: i + 1 }) as Omit<typeof exercises.$inferInsert, "userId">);

// 0 = Sunday. Mon Upper · Tue Lower · Wed Upper · Thu Rest · Fri Upper ·
// Sat Lower · Sun Rest. null = rest day.
const SCHEDULE: { dayOfWeek: number; split: Split | null }[] = [
  { dayOfWeek: 0, split: null },
  { dayOfWeek: 1, split: "upper" },
  { dayOfWeek: 2, split: "lower" },
  { dayOfWeek: 3, split: "upper" },
  { dayOfWeek: 4, split: null },
  { dayOfWeek: 5, split: "upper" },
  { dayOfWeek: 6, split: "lower" },
];

// Placeholders, unconfirmed (see PROGRESS.md).
const GOALS: Omit<typeof goals.$inferInsert, "userId">[] = [
  { type: "workout_sessions", period: "week", target: 5 },
  { type: "todos_completed", period: "week", target: 35 },
];

async function main() {
  const [owner] = await db.select({ id: users.id }).from(users).where(eq(users.email, ownerEmail()));
  if (!owner) throw new Error("No account for OWNER_EMAIL yet: run `npm run db:migrate` first");
  const userId = owner.id;

  if (process.argv.includes("--if-empty")) {
    const [{ n }] = await db.select({ n: count() }).from(exercises).where(eq(exercises.userId, userId));
    if (n > 0) {
      console.log(`seed skipped (--if-empty): ${n} exercises already present`);
      return;
    }
    console.log("seed (--if-empty): empty database, seeding");
  }

  // Exercises: by slug. Rows are never deleted at runtime, so re-adding a
  // missing slug can't resurrect something the owner removed.
  const ex = await db
    .insert(exercises)
    .values(EXERCISES.map((e) => ({ ...e, userId })))
    .onConflictDoNothing({ target: [exercises.userId, exercises.slug] })
    .returning({ id: exercises.id });
  console.log(`exercises          inserted ${ex.length}`);

  // Program: a split is seeded only while it has no rows at all. Per-row
  // "insert if missing" would bring back exercises removed in Settings.
  for (const split of schema.splitEnum.enumValues) {
    const [{ n }] = await db
      .select({ n: count() })
      .from(programExercises)
      .where(and(eq(programExercises.userId, userId), eq(programExercises.split, split)));
    let inserted = 0;
    if (n === 0) {
      const home = await db
        .select({ id: exercises.id })
        .from(exercises)
        .where(and(eq(exercises.userId, userId), eq(exercises.group, split)))
        .orderBy(asc(exercises.sortOrder));
      if (home.length > 0) {
        const rows = await db
          .insert(programExercises)
          .values(home.map((e, position) => ({ userId, split, exerciseId: e.id, position })))
          .onConflictDoNothing()
          .returning({ id: programExercises.id });
        inserted = rows.length;
      }
    }
    console.log(`${`program (${split})`.padEnd(19)}inserted ${inserted}`);
  }

  // Schedule: by day; a day already set (or changed in the app) is kept.
  const days = await db
    .insert(workoutSchedule)
    .values(SCHEDULE.map((d) => ({ ...d, userId })))
    .onConflictDoNothing({ target: [workoutSchedule.userId, workoutSchedule.dayOfWeek] })
    .returning({ day: workoutSchedule.dayOfWeek });
  console.log(`workout_schedule   inserted ${days.length}`);

  // Goals have no natural key: seed only when there are none.
  const [{ n: goalCount }] = await db.select({ n: count() }).from(goals).where(eq(goals.userId, userId));
  const g = goalCount === 0 ? await db.insert(goals).values(GOALS.map((g) => ({ ...g, userId }))).returning({ id: goals.id }) : [];
  console.log(`goals              inserted ${g.length}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
