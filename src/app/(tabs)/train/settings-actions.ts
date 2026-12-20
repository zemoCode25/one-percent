"use server";

// Settings writes (DESIGN.md §6): the weekly schedule, programs, exercise
// targets, goals and the kg/lb preference. Like the todo actions, every one
// checks the session and validates its input (a Server Action is a public
// endpoint), and a database failure comes back as a result instead of a
// throw that would replace the screen with the error boundary.
import { and, eq, gte, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { dailyActivity, exercises, programExercises, workoutSchedule } from "@/db/schema";
import { appTimeZone, localDate } from "@/lib/day";
import { requireAuth } from "@/lib/session";
import { parseProgram, parseSchedule, parseTarget } from "@/lib/training";

export type SettingsResult = { ok: true } | { ok: false; error: string };

const SAVE_FAILED = "Couldn't save. Check your connection and try again.";

async function write(label: string, run: () => Promise<unknown>): Promise<SettingsResult> {
  try {
    await run();
  } catch (error) {
    console.error(`[settings] ${label} failed`, error);
    return { ok: false, error: SAVE_FAILED };
  }
  // Train and Today's split card both read these settings.
  revalidatePath("/train");
  revalidatePath("/");
  return { ok: true };
}

/**
 * Saves all 7 days (index 0 = Sunday, null = rest) and, in the same
 * transaction, re-labels daily_activity rows from today on, so the streak and
 * grid treat upcoming days by the new schedule. Past rows keep the schedule
 * they were lived under.
 */
export async function upsertSchedule(input: unknown): Promise<SettingsResult> {
  await requireAuth();
  const schedule = parseSchedule(input);
  if (!schedule) return { ok: false, error: "That schedule isn't valid." };
  const today = localDate(appTimeZone(), new Date());
  const db = getDb();

  const queries = schedule.flatMap((split, dayOfWeek) => [
    db
      .insert(workoutSchedule)
      .values({ dayOfWeek, split })
      .onConflictDoUpdate({ target: workoutSchedule.dayOfWeek, set: { split } }),
    db
      .update(dailyActivity)
      .set({ isRestDay: split === null, scheduledSplit: split })
      .where(and(gte(dailyActivity.date, today), eq(sql`extract(dow from ${dailyActivity.date})`, dayOfWeek))),
  ]);
  return write("schedule", () => db.batch(queries as [(typeof queries)[number], ...typeof queries]));
}

/**
 * Replaces a split's permanent list with `exerciseIds`, in that order
 * (Settings → Program). Sending the whole list makes reorder, remove and add
 * one action, and a retried or repeated call harmless. One transaction, so a
 * failure leaves the old list intact. Today's plan only follows a program
 * edit when it hasn't been changed by hand (Phase 6).
 */
export async function updateProgram(split: unknown, exerciseIds: unknown): Promise<SettingsResult> {
  await requireAuth();
  const program = parseProgram(split, exerciseIds);
  if (!program) return { ok: false, error: "That list isn't valid." };
  const db = getDb();
  const clear = db.delete(programExercises).where(eq(programExercises.split, program.split));
  if (program.ids.length === 0) return write("program", () => clear);
  // An unknown exercise id fails the foreign key and rolls the batch back.
  const insert = db
    .insert(programExercises)
    .values(program.ids.map((exerciseId, position) => ({ split: program.split, exerciseId, position })));
  return write("program", () => db.batch([clear, insert]));
}

/**
 * Sets an exercise's target (sets × reps · kg) and its weight step, the
 * stack increment the set logger's stepper uses. Applies to every future
 * session; logged sets keep what was lifted.
 */
export async function updateExerciseTarget(input: unknown): Promise<SettingsResult> {
  await requireAuth();
  const target = parseTarget(input);
  if (!target) return { ok: false, error: "That target isn't valid." };
  let found = true;
  const result = await write("target", async () => {
    const rows = await getDb()
      .update(exercises)
      .set({
        targetSets: target.sets,
        targetReps: target.reps,
        targetWeightKg: target.kg,
        weightStepKg: target.stepKg,
      })
      .where(eq(exercises.id, target.id))
      .returning({ id: exercises.id });
    found = rows.length > 0;
  });
  return result.ok && !found ? { ok: false, error: "Unknown exercise." } : result;
}
