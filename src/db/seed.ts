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
import { EXERCISES, GOALS, SCHEDULE } from "./starter";
import { exercises, goals, programExercises, users, workoutSchedule } from "./schema";

loadEnvConfig(process.cwd(), true);
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set (see .env.development.local)");
const db = drizzle({ client: neon(url), schema, casing: "snake_case" });

// The owner's targets (AGENTS.md). New accounts start without weights.
const OWNER_KG: Record<string, number> = {
  "pec-dec": 105,
  "shoulder-press": 32,
  "incline-chest-press": 22.5,
  "lateral-raises": 34.5,
  "ab-crunches": 25,
  "incline-curls": 32,
  "lat-pulldown": 54,
  "wide-grip-row": 32.5,
  "close-grip-row": 32.5,
  "leg-press": 40,
  "leg-curls": 45,
  "adduction": 65,
  "calf-raises": 87.5,
  "leg-extension": 49.5,
  "tricep-pushdowns": 21.5,
  "overhead-triceps": 12.5,
};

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
    .values(EXERCISES.map((e) => ({ ...e, targetWeightKg: OWNER_KG[e.slug], userId })))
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
