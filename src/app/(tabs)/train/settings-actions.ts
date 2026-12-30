"use server";

// Settings writes (DESIGN.md §6): the weekly schedule, programs, new exercises,
// exercise targets, goals and the kg/lb preference. Like the todo actions, every one
// checks the session and validates its input (a Server Action is a public
// endpoint), and a database failure comes back as a result instead of a
// throw that would replace the screen with the error boundary.
import { and, count, eq, gte, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { dailyActivity, exercises, goals, programExercises, users, workoutSchedule, workoutSessions } from "@/db/schema";
import { dayOfWeek, localDate } from "@/lib/day";
import { requireAuth } from "@/lib/session";
import {
  MAX_EXERCISES,
  parseGoals,
  parseNewExercise,
  parseProgram,
  parseRestTimes,
  parseSchedule,
  parseTarget,
} from "@/lib/training";
import { ownsExercises } from "@/lib/training-reads";

export type SettingsResult = { ok: true } | { ok: false; error: string };
export type CreateExerciseResult = { ok: true; id: number } | { ok: false; error: string };

const SAVE_FAILED = "Couldn't save. Check your connection and try again.";

async function write(label: string, run: () => Promise<unknown>): Promise<SettingsResult> {
  try {
    await run();
  } catch (error) {
    console.error(`[settings] ${label} failed`, error);
    return { ok: false, error: SAVE_FAILED };
  }
  // Train, Today's split card and the progress pages read these settings.
  revalidatePath("/train");
  revalidatePath("/");
  revalidatePath("/calendar");
  revalidatePath("/tasks/progress");
  revalidatePath("/train/progress");
  revalidatePath("/train/records");
  revalidatePath("/profile");
  return { ok: true };
}

/**
 * Saves all 7 days (index 0 = Sunday, null = rest) and, in the same
 * transaction, re-labels daily_activity rows from today on, so the streak and
 * grid treat upcoming days by the new schedule. Past rows keep the schedule
 * they were lived under.
 */
export async function upsertSchedule(input: unknown): Promise<SettingsResult> {
  const user = await requireAuth();
  const schedule = parseSchedule(input);
  if (!schedule) return { ok: false, error: "That schedule isn't valid." };
  const today = localDate(user.timeZone, new Date());
  const db = getDb();

  const todaySplit = schedule[dayOfWeek(today)];
  const queries = schedule.flatMap((split, dow) => [
    db
      .insert(workoutSchedule)
      .values({ userId: user.id, dayOfWeek: dow, split })
      .onConflictDoUpdate({ target: [workoutSchedule.userId, workoutSchedule.dayOfWeek], set: { split } }),
    db
      .update(dailyActivity)
      .set({ isRestDay: split === null, scheduledSplit: split })
      .where(
        and(
          eq(dailyActivity.userId, user.id),
          gte(dailyActivity.date, today),
          eq(sql`extract(dow from ${dailyActivity.date})`, dow),
        ),
      ),
  ]);
  // Drop any unstarted plan for today whose split no longer matches the new schedule.
  const clearStalePlan = db
    .delete(workoutSessions)
    .where(
      todaySplit === null
        ? and(eq(workoutSessions.userId, user.id), eq(workoutSessions.date, today), eq(workoutSessions.status, "planned"))
        : and(
            eq(workoutSessions.userId, user.id),
            eq(workoutSessions.date, today),
            eq(workoutSessions.status, "planned"),
            ne(workoutSessions.split, todaySplit),
          ),
    );
  return write("schedule", () => db.batch([clearStalePlan, ...queries]));
}

/**
 * Replaces a split's permanent list with `exerciseIds`, in that order
 * (Settings → Program). Sending the whole list makes reorder, remove and add
 * one action, and a retried or repeated call harmless. One transaction, so a
 * failure leaves the old list intact. Today's plan only follows a program
 * edit when it hasn't been changed by hand (Phase 6).
 */
export async function updateProgram(split: unknown, exerciseIds: unknown): Promise<SettingsResult> {
  const user = await requireAuth();
  const program = parseProgram(split, exerciseIds);
  if (!program) return { ok: false, error: "That list isn't valid." };
  const db = getDb();
  const clear = db.delete(programExercises).where(and(eq(programExercises.userId, user.id), eq(programExercises.split, program.split)));
  if (program.ids.length === 0) return write("program", () => clear);
  const insert = db
    .insert(programExercises)
    .values(program.ids.map((exerciseId, position) => ({ userId: user.id, split: program.split, exerciseId, position })));
  let known = true;
  const result = await write("program", async () => {
    known = await ownsExercises(user, program.ids);
    if (known) await db.batch([clear, insert]);
  });
  return result.ok && !known ? { ok: false, error: "That list isn't valid." } : result;
}

/**
 * Adds an exercise to the user's own library and returns its id. It isn't in
 * any program or plan yet: the picker that opened the form adds it, the same
 * way as an exercise that already existed.
 */
export async function createExercise(input: unknown): Promise<CreateExerciseResult> {
  const user = await requireAuth();
  const parsed = parseNewExercise(input);
  if (!parsed) return { ok: false, error: "That exercise isn't valid." };
  const db = getDb();
  let full = false;
  let id: number | undefined;
  const result = await write("new exercise", async () => {
    const [{ n }] = await db.select({ n: count() }).from(exercises).where(eq(exercises.userId, user.id));
    full = n >= MAX_EXERCISES;
    if (full) return;
    const rows = await db
      .insert(exercises)
      .values({
        userId: user.id,
        name: parsed.name,
        slug: parsed.slug,
        group: parsed.group,
        section: parsed.section,
        targetSets: parsed.sets,
        targetReps: parsed.reps,
        targetWeightKg: parsed.kg,
        weightStepKg: parsed.stepKg,
        defaultRestSeconds: parsed.restSeconds,
        sortOrder: sql`(select coalesce(max(${exercises.sortOrder}), 0) + 1 from ${exercises} where ${eq(exercises.userId, user.id)})`,
      })
      .onConflictDoNothing({ target: [exercises.userId, exercises.slug] })
      .returning({ id: exercises.id });
    id = rows[0]?.id;
  });
  if (!result.ok) return result;
  if (full) return { ok: false, error: `You can have up to ${MAX_EXERCISES} exercises.` };
  if (id === undefined) return { ok: false, error: `You already have an exercise called ${parsed.name}.` };
  return { ok: true, id };
}

/**
 * Sets an exercise's target (sets × reps · kg) and its weight step, the
 * stack increment the set logger's stepper uses. Applies to every future
 * session; logged sets keep what was lifted.
 */
export async function updateExerciseTarget(input: unknown): Promise<SettingsResult> {
  const user = await requireAuth();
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
      .where(and(eq(exercises.userId, user.id), eq(exercises.id, target.id)))
      .returning({ id: exercises.id });
    found = rows.length > 0;
  });
  return result.ok && !found ? { ok: false, error: "Unknown exercise." } : result;
}

/**
 * Sets the rest time of one or more exercises: how long the timer runs after a
 * set. Applies from the next session; logged sets keep their own rest.
 */
export async function updateRestTimes(input: unknown): Promise<SettingsResult> {
  const user = await requireAuth();
  const times = parseRestTimes(input);
  if (!times) return { ok: false, error: "Those rest times aren't valid." };
  const db = getDb();
  const [first, ...others] = times.map(({ id, seconds }) =>
    db
      .update(exercises)
      .set({ defaultRestSeconds: seconds })
      .where(and(eq(exercises.userId, user.id), eq(exercises.id, id))),
  );
  let known = true;
  const result = await write("rest times", async () => {
    known = await ownsExercises(user, times.map((t) => t.id));
    if (known) await db.batch([first, ...others]);
  });
  return result.ok && !known ? { ok: false, error: "Unknown exercise." } : result;
}

/** Weekly targets for workouts and tasks (the goal bars on Progress, Phase 7). */
export async function updateGoals(input: unknown): Promise<SettingsResult> {
  const user = await requireAuth();
  const parsed = parseGoals(input);
  if (!parsed) return { ok: false, error: "Those goals aren't valid." };
  const db = getDb();
  const weekly = (type: "workout_sessions" | "todos_completed", target: number) =>
    db
      .update(goals)
      .set({ target })
      .where(and(eq(goals.userId, user.id), eq(goals.type, type), eq(goals.period, "week"), eq(goals.active, true)));
  return write("goals", () =>
    db.batch([weekly("workout_sessions", parsed.workouts), weekly("todos_completed", parsed.todos)]),
  );
}

/** kg or lb for display; weights stay in kg in the database (Q12). */
export async function setWeightUnit(unit: unknown): Promise<SettingsResult> {
  const user = await requireAuth();
  if (unit !== "kg" && unit !== "lb") return { ok: false, error: "Unknown unit." };
  return write("unit", () =>
    getDb().update(users).set({ weightUnit: unit, updatedAt: new Date() }).where(eq(users.id, user.id)),
  );
}
