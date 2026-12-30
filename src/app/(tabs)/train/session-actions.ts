"use server";

// Workout session Server Actions (DESIGN.md §6, Phase 6):
// updateTodayPlan, startSession, addSessionExercise, logSet, deleteSet,
// closeSession, cancelSession.
// Every action checks the session cookie via requireAuth(), validates all
// inputs, converts DB errors into failed results instead of throwing, and
// updates daily_activity atomically in closeSession via db.batch.
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { programExercises, sessionExercises, workoutSessions, workoutSets } from "@/db/schema";
import { recountWorkoutsForDay } from "@/lib/activity-writes";
import { localDate } from "@/lib/day";
import type { WorkoutHistoryItem } from "@/lib/progress";
import { getFinishedWorkout } from "@/lib/progress-reads";
import { requireAuth } from "@/lib/session";
import { isSplit } from "@/lib/training";
import { ownsExercises } from "@/lib/training-reads";
import type { AppUser } from "@/lib/user";
import {
  isPlanMatchingProgram,
  parseLogSetInput,
  parsePlanItems,
  parsePositiveId,
  type LoggedSet,
} from "@/lib/workout";

export type ActionResult = { ok: true } | { ok: false; error: string };
export type StartSessionResult = { ok: true; sessionId: number } | { ok: false; error: string };
export type LogSetResult = { ok: true; set: LoggedSet } | { ok: false; error: string };
export type CloseSessionResult =
  | {
      ok: true;
      discarded: boolean;
      setCount: number;
      /** What was just finished, for its result. Null if there's nothing to show. */
      workout: WorkoutHistoryItem | null;
    }
  | { ok: false; error: string };

const SAVE_FAILED = "Couldn't save. Check your connection and try again.";

/** Whether this is the user's own session and still going. */
async function isRunning(user: AppUser, sessionId: number): Promise<boolean> {
  const rows = await getDb()
    .select({ id: workoutSessions.id })
    .from(workoutSessions)
    .where(and(eq(workoutSessions.userId, user.id), eq(workoutSessions.id, sessionId), eq(workoutSessions.status, "active")))
    .limit(1);
  return rows.length > 0;
}

/**
 * Saves Today's plan (reorder, skip/restore, add for today only) into a
 * `planned` workout_sessions row + its session_exercises. If the resulting
 * list matches the permanent program with no skips or additions, removes any
 * planned row so future program edits flow straight into today.
 */
export async function updateTodayPlan(splitInput: unknown, itemsInput: unknown): Promise<ActionResult> {
  const user = await requireAuth();
  const parsed = parsePlanItems(splitInput, itemsInput);
  if (!parsed) return { ok: false, error: "That plan isn't valid." };

  const today = localDate(user.timeZone, new Date());
  const db = getDb();

  try {
    const [owns, [programRows, plannedRows]] = await Promise.all([
      ownsExercises(user, parsed.items.map((i) => i.exerciseId)),
      db.batch([
        db
          .select({ exerciseId: programExercises.exerciseId })
          .from(programExercises)
          .where(and(eq(programExercises.userId, user.id), eq(programExercises.split, parsed.split)))
          .orderBy(asc(programExercises.position), asc(programExercises.id)),
        db
          .select({ id: workoutSessions.id, split: workoutSessions.split })
          .from(workoutSessions)
          .where(and(eq(workoutSessions.userId, user.id), eq(workoutSessions.date, today), eq(workoutSessions.status, "planned")))
          .limit(1),
      ]),
    ]);
    if (!owns) return { ok: false, error: "That plan isn't valid." };

    const programIds = programRows.map((r) => r.exerciseId);
    const existing = plannedRows[0];

    if (isPlanMatchingProgram(parsed.items, programIds)) {
      if (existing) {
        await db.delete(workoutSessions).where(and(eq(workoutSessions.userId, user.id), eq(workoutSessions.id, existing.id)));
      }
      revalidatePath("/train");
      revalidatePath("/");
      revalidatePath("/calendar");
      return { ok: true };
    }

    let sessionId: number;
    if (existing && existing.split === parsed.split) {
      sessionId = existing.id;
    } else {
      if (existing) {
        await db.delete(workoutSessions).where(and(eq(workoutSessions.userId, user.id), eq(workoutSessions.id, existing.id)));
      }
      const [created] = await db
        .insert(workoutSessions)
        .values({ userId: user.id, date: today, split: parsed.split, status: "planned" })
        .returning({ id: workoutSessions.id });
      sessionId = created.id;
    }

    const clear = db.delete(sessionExercises).where(eq(sessionExercises.sessionId, sessionId));
    if (parsed.items.length === 0) {
      await clear;
    } else {
      const insert = db.insert(sessionExercises).values(
        parsed.items.map((item, position) => ({
          sessionId,
          exerciseId: item.exerciseId,
          position,
          skipped: item.skipped,
          added: item.added,
        })),
      );
      await db.batch([clear, insert]);
    }
  } catch (error) {
    console.error("[sessions] updateTodayPlan failed", error);
    return { ok: false, error: SAVE_FAILED };
  }

  revalidatePath("/train");
  revalidatePath("/");
  revalidatePath("/calendar");
  return { ok: true };
}

/**
 * Starts a workout session for `split`.
 * - If an active session already exists, returns it (prevents duplicate active sessions).
 * - If a `planned` session for today matches `split`, promotes it to `active`
 *   (running its non-skipped exercises in order).
 * - Otherwise creates a new `active` session copied from `program_exercises`.
 */
export async function startSession(splitInput: unknown): Promise<StartSessionResult> {
  const user = await requireAuth();
  if (!isSplit(splitInput)) return { ok: false, error: "Choose Upper or Lower." };
  const split = splitInput;
  const now = new Date();
  const today = localDate(user.timeZone, now);
  const db = getDb();

  try {
    const [activeRows, plannedRows, programRows] = await db.batch([
      db
        .select({ id: workoutSessions.id })
        .from(workoutSessions)
        .where(and(eq(workoutSessions.userId, user.id), eq(workoutSessions.status, "active")))
        .limit(1),
      db
        .select({
          id: workoutSessions.id,
          split: workoutSessions.split,
          activeCount: sql<number>`(count(*) filter (where not ${sessionExercises.skipped}))::int`,
        })
        .from(workoutSessions)
        .leftJoin(sessionExercises, eq(sessionExercises.sessionId, workoutSessions.id))
        .where(and(eq(workoutSessions.userId, user.id), eq(workoutSessions.date, today), eq(workoutSessions.status, "planned")))
        .groupBy(workoutSessions.id)
        .limit(1),
      db
        .select({ exerciseId: programExercises.exerciseId })
        .from(programExercises)
        .where(and(eq(programExercises.userId, user.id), eq(programExercises.split, split)))
        .orderBy(asc(programExercises.position), asc(programExercises.id)),
    ]);

    if (activeRows[0]) {
      revalidatePath("/train");
      revalidatePath("/");
      revalidatePath("/calendar");
      return { ok: true, sessionId: activeRows[0].id };
    }

    const planned = plannedRows[0];
    if (planned && planned.split === split) {
      if (planned.activeCount === 0) {
        return { ok: false, error: "Restore or add at least one exercise before starting." };
      }
      await db
        .update(workoutSessions)
        .set({ status: "active", startedAt: now })
        .where(and(eq(workoutSessions.userId, user.id), eq(workoutSessions.id, planned.id)));
      revalidatePath("/train");
      revalidatePath("/");
      revalidatePath("/calendar");
      return { ok: true, sessionId: planned.id };
    }

    if (programRows.length === 0) {
      return { ok: false, error: "This split has no exercises. Add some in Settings → Program." };
    }

    // One transaction: the session is never left without its exercises. currval
    // is the id this same transaction just gave it.
    const [[created]] = await db.batch([
      db
        .insert(workoutSessions)
        .values({ userId: user.id, date: today, split, status: "active", startedAt: now })
        .returning({ id: workoutSessions.id }),
      db.insert(sessionExercises).values(
        programRows.map((row, position) => ({
          sessionId: sql`currval(pg_get_serial_sequence('workout_sessions', 'id'))`,
          exerciseId: row.exerciseId,
          position,
          skipped: false,
          added: false,
        })),
      ),
    ]);

    revalidatePath("/train");
    revalidatePath("/");
    revalidatePath("/calendar");
    return { ok: true, sessionId: created.id };
  } catch (error) {
    console.error("[sessions] startSession failed", error);
    return { ok: false, error: SAVE_FAILED };
  }
}

/**
 * Adds an exercise to an active session (`added = true`). If the exercise had
 * been skipped in Today's plan before starting, un-skips it and moves it to
 * the end of the session list.
 */
export async function addSessionExercise(sessionIdInput: unknown, exerciseIdInput: unknown): Promise<ActionResult> {
  const user = await requireAuth();
  const sessionId = parsePositiveId(sessionIdInput);
  const exerciseId = parsePositiveId(exerciseIdInput);
  if (sessionId === null || exerciseId === null) return { ok: false, error: "Invalid exercise." };
  const db = getDb();

  try {
    const [running, owns, [existing]] = await Promise.all([
      isRunning(user, sessionId),
      ownsExercises(user, [exerciseId]),
      db
        .select({ skipped: sessionExercises.skipped })
        .from(sessionExercises)
        .where(and(eq(sessionExercises.sessionId, sessionId), eq(sessionExercises.exerciseId, exerciseId)))
        .limit(1),
    ]);
    if (!running) return { ok: false, error: "This session is no longer active." };
    if (!owns) return { ok: false, error: "Invalid exercise." };
    if (existing && !existing.skipped) {
      revalidatePath("/train");
      return { ok: true };
    }

    const nextPos = sql`(
      select coalesce(max(${sessionExercises.position}), -1) + 1
      from ${sessionExercises}
      where ${sessionExercises.sessionId} = ${sessionId}
    )`;
    await db
      .insert(sessionExercises)
      .values({
        sessionId,
        exerciseId,
        position: nextPos,
        skipped: false,
        added: true,
      })
      .onConflictDoUpdate({
        target: [sessionExercises.sessionId, sessionExercises.exerciseId],
        set: {
          skipped: false,
          added: true,
          position: sql`excluded.position`,
        },
      });
  } catch (error) {
    console.error("[sessions] addSessionExercise failed", error);
    return { ok: false, error: SAVE_FAILED };
  }

  revalidatePath("/train");
  return { ok: true };
}

/**
 * Logs one set (used by both Log Set and Repeat Last Set). Computes the next
 * 1-based set_index in SQL so rapid taps or offline retries stay contiguous.
 */
export async function logSet(input: unknown): Promise<LogSetResult> {
  const user = await requireAuth();
  const parsed = parseLogSetInput(input);
  if (!parsed) return { ok: false, error: "That set isn't valid." };
  const db = getDb();

  try {
    const [running, owns] = await Promise.all([isRunning(user, parsed.sessionId), ownsExercises(user, [parsed.exerciseId])]);
    if (!running) return { ok: false, error: "This session is no longer active." };
    if (!owns) return { ok: false, error: "That set isn't valid." };

    const [inserted] = await db
      .insert(workoutSets)
      .values({
        sessionId: parsed.sessionId,
        exerciseId: parsed.exerciseId,
        setIndex: sql`(
          select coalesce(max(${workoutSets.setIndex}), 0) + 1
          from ${workoutSets}
          where ${workoutSets.sessionId} = ${parsed.sessionId}
            and ${workoutSets.exerciseId} = ${parsed.exerciseId}
        )`,
        reps: parsed.reps,
        weightKg: parsed.weightKg,
        restSeconds: parsed.restSeconds,
        toFailure: parsed.toFailure,
      })
      .returning({
        id: workoutSets.id,
        exerciseId: workoutSets.exerciseId,
        setIndex: workoutSets.setIndex,
        reps: workoutSets.reps,
        weightKg: workoutSets.weightKg,
        restSeconds: workoutSets.restSeconds,
        toFailure: workoutSets.toFailure,
        createdAt: workoutSets.createdAt,
      });

    revalidatePath("/train");
    return {
      ok: true,
      set: { ...inserted, createdAt: inserted.createdAt.toISOString() },
    };
  } catch (error) {
    console.error("[sessions] logSet failed", error);
    return { ok: false, error: SAVE_FAILED };
  }
}

/**
 * Deletes one logged set from the running session. A set already gone counts
 * as deleted, so a retry is harmless; a finished workout's sets stay.
 */
export async function deleteSet(setIdInput: unknown): Promise<ActionResult> {
  const user = await requireAuth();
  const setId = parsePositiveId(setIdInput);
  if (setId === null) return { ok: false, error: "Unknown set." };
  const db = getDb();

  try {
    const mine = db.select({ id: workoutSessions.id }).from(workoutSessions).where(eq(workoutSessions.userId, user.id));
    const running = db
      .select({ id: workoutSessions.id })
      .from(workoutSessions)
      .where(and(eq(workoutSessions.userId, user.id), eq(workoutSessions.status, "active")));
    const [, left] = await db.batch([
      db.delete(workoutSets).where(and(eq(workoutSets.id, setId), inArray(workoutSets.sessionId, running))),
      db
        .select({ id: workoutSets.id })
        .from(workoutSets)
        .where(and(eq(workoutSets.id, setId), inArray(workoutSets.sessionId, mine))),
    ]);
    if (left.length > 0) return { ok: false, error: "This session is no longer active." };
  } catch (error) {
    console.error("[sessions] deleteSet failed", error);
    return { ok: false, error: SAVE_FAILED };
  }

  revalidatePath("/train");
  return { ok: true };
}

/** The finished workout, or null: it's already saved, so failing to read it back isn't an error. */
async function readResult(user: AppUser, sessionId: number): Promise<WorkoutHistoryItem | null> {
  try {
    return await getFinishedWorkout(user, sessionId);
  } catch (error) {
    console.error("[sessions] reading the result failed", error);
    return null;
  }
}

/**
 * Finishes an active session.
 * - If 0 sets were logged, deletes the session (cascades session_exercises)
 *   and never counts it in daily_activity.
 * - Otherwise marks it `done` with ended_at = now and recounts daily_activity
 *   (session_count, sets_logged; Postgres updates intensity) in one db.batch.
 */
export async function closeSession(sessionIdInput: unknown): Promise<CloseSessionResult> {
  const user = await requireAuth();
  const sessionId = parsePositiveId(sessionIdInput);
  if (sessionId === null) return { ok: false, error: "Unknown session." };
  const db = getDb();

  try {
    const [session] = await db
      .select({
        date: workoutSessions.date,
        status: workoutSessions.status,
        setCount: db.$count(workoutSets, eq(workoutSets.sessionId, sessionId)),
      })
      .from(workoutSessions)
      .where(and(eq(workoutSessions.userId, user.id), eq(workoutSessions.id, sessionId)))
      .limit(1);

    if (!session || session.status !== "active") {
      revalidatePath("/train");
      revalidatePath("/");
      revalidatePath("/calendar");
      revalidatePath("/tasks/progress");
      revalidatePath("/train/progress");
      revalidatePath("/train/records");
      // Done already: a retry after the answer got lost still gets its result.
      const workout = session?.status === "done" ? await readResult(user, sessionId) : null;
      return { ok: true, discarded: false, setCount: 0, workout };
    }

    const { setCount } = session;
    if (setCount === 0) {
      await db.delete(workoutSessions).where(and(eq(workoutSessions.userId, user.id), eq(workoutSessions.id, sessionId)));
      revalidatePath("/train");
      revalidatePath("/");
      revalidatePath("/calendar");
      revalidatePath("/tasks/progress");
      revalidatePath("/train/progress");
      revalidatePath("/train/records");
      return { ok: true, discarded: true, setCount: 0, workout: null };
    }

    const now = new Date();
    await db.batch([
      db
        .update(workoutSessions)
        .set({ status: "done", endedAt: now })
        .where(and(eq(workoutSessions.userId, user.id), eq(workoutSessions.id, sessionId), eq(workoutSessions.status, "active"))),
      recountWorkoutsForDay(user, session.date),
    ]);

    revalidatePath("/train");
    revalidatePath("/");
    revalidatePath("/calendar");
    revalidatePath("/tasks/progress");
    revalidatePath("/train/progress");
    revalidatePath("/train/records");
    return { ok: true, discarded: false, setCount, workout: await readResult(user, sessionId) };
  } catch (error) {
    console.error("[sessions] closeSession failed", error);
    return { ok: false, error: SAVE_FAILED };
  }
}

/**
 * Throws away an active session with every set logged in it (they cascade).
 * daily_activity only counts finished sessions, so it needs no update. A
 * session that has already finished is left alone.
 */
export async function cancelSession(sessionIdInput: unknown): Promise<ActionResult> {
  const user = await requireAuth();
  const sessionId = parsePositiveId(sessionIdInput);
  if (sessionId === null) return { ok: false, error: "Unknown session." };

  try {
    await getDb()
      .delete(workoutSessions)
      .where(and(eq(workoutSessions.userId, user.id), eq(workoutSessions.id, sessionId), eq(workoutSessions.status, "active")));
  } catch (error) {
    console.error("[sessions] cancelSession failed", error);
    return { ok: false, error: SAVE_FAILED };
  }

  revalidatePath("/train");
  revalidatePath("/");
  revalidatePath("/calendar");
  revalidatePath("/train/progress");
  revalidatePath("/train/records");
  return { ok: true };
}
