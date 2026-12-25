// Server-only reads for workout sessions, Today's plan, the Train week strip,
// the Mini Session Bar and Today's SplitCard.
import "server-only";
import { and, asc, desc, eq, gte, lte } from "drizzle-orm";
import { getDb } from "@/db";
import { sessionExercises, workoutSessions, workoutSets } from "@/db/schema";
import { addDays, localDate } from "./day";
import type { TrainingSetup } from "./training-reads";
import type { AppUser } from "./user";
import {
  activePlanIds,
  buildWeekRow,
  type ActiveSession,
  type ActiveSessionSummary,
  type LastSetSeed,
  type PlanItem,
  type WeekDaySummary,
} from "./workout";

/** The currently running session (if any), for the Mini Session Bar and SplitCard. */
export async function getActiveSessionSummary(user: AppUser): Promise<ActiveSessionSummary | null> {
  const mine = eq(workoutSessions.userId, user.id);
  const [row] = await getDb()
    .select({
      id: workoutSessions.id,
      split: workoutSessions.split,
      startedAt: workoutSessions.startedAt,
    })
    .from(workoutSessions)
    .where(and(mine, eq(workoutSessions.status, "active")))
    .orderBy(desc(workoutSessions.startedAt), desc(workoutSessions.id))
    .limit(1);

  if (!row || !row.startedAt) return null;
  return { id: row.id, split: row.split, startedAt: row.startedAt.toISOString() };
}

export type TodayWorkoutStatus = {
  activeSession: ActiveSessionSummary | null;
  doneToday: boolean;
  /** Count of non-skipped exercises in Today's plan, or null if no custom plan exists. */
  plannedActiveCount: number | null;
};

/** Compact workout state for Today's SplitCard and raised FAB. */
export async function getTodayWorkoutStatus(
  user: AppUser,
  scheduledSplit: "upper" | "lower" | null,
  now: Date = new Date(),
): Promise<TodayWorkoutStatus> {
  const today = localDate(user.timeZone, now);
  const db = getDb();
  const mine = eq(workoutSessions.userId, user.id);
  const [activeRows, doneRows, plannedRows] = await db.batch([
    db
      .select({
        id: workoutSessions.id,
        split: workoutSessions.split,
        startedAt: workoutSessions.startedAt,
      })
      .from(workoutSessions)
      .where(and(mine, eq(workoutSessions.status, "active")))
      .orderBy(desc(workoutSessions.startedAt), desc(workoutSessions.id))
      .limit(1),
    db
      .select({ id: workoutSessions.id })
      .from(workoutSessions)
      .where(and(mine, eq(workoutSessions.date, today), eq(workoutSessions.status, "done")))
      .limit(1),
    scheduledSplit
      ? db
          .select({ id: workoutSessions.id })
          .from(workoutSessions)
          .where(
            and(
              mine,
              eq(workoutSessions.date, today),
              eq(workoutSessions.status, "planned"),
              eq(workoutSessions.split, scheduledSplit),
            ),
          )
          .limit(1)
      : db
          .select({ id: workoutSessions.id })
          .from(workoutSessions)
          .where(eq(workoutSessions.id, -1))
          .limit(0),
  ]);

  const active = activeRows[0];
  let plannedActiveCount: number | null = null;
  if (plannedRows[0]) {
    const items = await db
      .select({ skipped: sessionExercises.skipped })
      .from(sessionExercises)
      .where(eq(sessionExercises.sessionId, plannedRows[0].id));
    plannedActiveCount = items.filter((i) => !i.skipped).length;
  }

  return {
    activeSession:
      active && active.startedAt
        ? { id: active.id, split: active.split, startedAt: active.startedAt.toISOString() }
        : null,
    doneToday: doneRows.length > 0,
    plannedActiveCount,
  };
}

export type TrainPageData = {
  activeSession: ActiveSession | null;
  /** Today's plan items (from planned session_exercises, or derived from program). Null on rest days. */
  planItems: PlanItem[] | null;
  /** Whether today has at least one finished session. */
  doneToday: boolean;
  /** Duration in minutes of the latest finished session (for the Train lede). */
  lastDurationMinutes: number | null;
  /** Duration in minutes of today's latest finished session (for the Done state). */
  todayDurationMinutes: number | null;
  week: { days: WeekDaySummary[]; done: number; scheduled: number };
};

export function durationMinutes(startedAt: Date | null, endedAt: Date | null): number | null {
  if (!startedAt || !endedAt) return null;
  const mins = Math.round((endedAt.getTime() - startedAt.getTime()) / 60000);
  return Math.max(1, mins);
}

/** All session state needed by the Train screen (idle or active). */
export async function getTrainPageData(user: AppUser, setup: TrainingSetup): Promise<TrainPageData> {
  const { today, todayDow, schedule, programs } = setup;
  const scheduledSplit = schedule[todayDow];
  const mondayOffset = todayDow === 0 ? -6 : 1 - todayDow;
  const weekStart = addDays(today, mondayOffset);
  const weekEnd = addDays(weekStart, 6);

  const db = getDb();
  const mine = eq(workoutSessions.userId, user.id);
  const [activeRows, plannedRows, weekDoneRows, lastDoneRows] = await db.batch([
    db
      .select({
        id: workoutSessions.id,
        date: workoutSessions.date,
        split: workoutSessions.split,
        startedAt: workoutSessions.startedAt,
      })
      .from(workoutSessions)
      .where(and(mine, eq(workoutSessions.status, "active")))
      .orderBy(desc(workoutSessions.startedAt), desc(workoutSessions.id))
      .limit(1),
    db
      .select({
        id: workoutSessions.id,
        split: workoutSessions.split,
      })
      .from(workoutSessions)
      .where(and(mine, eq(workoutSessions.date, today), eq(workoutSessions.status, "planned")))
      .limit(1),
    db
      .select({
        date: workoutSessions.date,
        startedAt: workoutSessions.startedAt,
        endedAt: workoutSessions.endedAt,
      })
      .from(workoutSessions)
      .where(
        and(
          mine,
          gte(workoutSessions.date, weekStart),
          lte(workoutSessions.date, weekEnd),
          eq(workoutSessions.status, "done"),
        ),
      )
      .orderBy(desc(workoutSessions.endedAt)),
    db
      .select({
        startedAt: workoutSessions.startedAt,
        endedAt: workoutSessions.endedAt,
      })
      .from(workoutSessions)
      .where(and(mine, eq(workoutSessions.status, "done")))
      .orderBy(desc(workoutSessions.endedAt), desc(workoutSessions.id))
      .limit(1),
  ]);

  const doneDates = new Set(weekDoneRows.map((r) => r.date));
  const todayDone = weekDoneRows.find((r) => r.date === today);
  const lastDone = lastDoneRows[0];
  const week = buildWeekRow(today, schedule, doneDates);

  const active = activeRows[0];
  if (active && active.startedAt) {
    const [exRows, setRows, latestSetRows] = await db.batch([
      db
        .select({
          exerciseId: sessionExercises.exerciseId,
          added: sessionExercises.added,
        })
        .from(sessionExercises)
        .where(and(eq(sessionExercises.sessionId, active.id), eq(sessionExercises.skipped, false)))
        .orderBy(asc(sessionExercises.position), asc(sessionExercises.id)),
      db
        .select({
          id: workoutSets.id,
          exerciseId: workoutSets.exerciseId,
          setIndex: workoutSets.setIndex,
          reps: workoutSets.reps,
          weightKg: workoutSets.weightKg,
          restSeconds: workoutSets.restSeconds,
          toFailure: workoutSets.toFailure,
          createdAt: workoutSets.createdAt,
        })
        .from(workoutSets)
        .where(eq(workoutSets.sessionId, active.id))
        .orderBy(asc(workoutSets.setIndex), asc(workoutSets.id)),
      // Latest logged set per exercise across all sessions (for draft pre-fill).
      db
        .selectDistinctOn([workoutSets.exerciseId], {
          exerciseId: workoutSets.exerciseId,
          reps: workoutSets.reps,
          weightKg: workoutSets.weightKg,
          restSeconds: workoutSets.restSeconds,
          toFailure: workoutSets.toFailure,
        })
        .from(workoutSets)
        .innerJoin(workoutSessions, eq(workoutSets.sessionId, workoutSessions.id))
        .where(mine)
        .orderBy(asc(workoutSets.exerciseId), desc(workoutSets.createdAt), desc(workoutSets.id)),
    ]);

    const lastSetsByExercise: Record<number, LastSetSeed> = {};
    for (const row of latestSetRows) {
      lastSetsByExercise[row.exerciseId] = {
        reps: row.reps,
        weightKg: row.weightKg,
        restSeconds: row.restSeconds,
        toFailure: row.toFailure,
      };
    }

    return {
      activeSession: {
        id: active.id,
        date: active.date,
        split: active.split,
        startedAt: active.startedAt.toISOString(),
        items: exRows,
        sets: setRows.map((s) => ({ ...s, createdAt: s.createdAt.toISOString() })),
        lastSetsByExercise,
      },
      planItems: null,
      doneToday: Boolean(todayDone),
      lastDurationMinutes: lastDone ? durationMinutes(lastDone.startedAt, lastDone.endedAt) : null,
      todayDurationMinutes: todayDone ? durationMinutes(todayDone.startedAt, todayDone.endedAt) : null,
      week,
    };
  }

  // No active session: compute Today's plan (if today has a scheduled split).
  let planItems: PlanItem[] | null = null;
  if (scheduledSplit) {
    const planned = plannedRows[0];
    if (planned && planned.split === scheduledSplit) {
      const rows = await db
        .select({
          exerciseId: sessionExercises.exerciseId,
          skipped: sessionExercises.skipped,
          added: sessionExercises.added,
        })
        .from(sessionExercises)
        .where(eq(sessionExercises.sessionId, planned.id))
        .orderBy(asc(sessionExercises.position), asc(sessionExercises.id));
      planItems = rows;
    } else {
      planItems = programs[scheduledSplit].map((exerciseId) => ({
        exerciseId,
        skipped: false,
        added: false,
      }));
    }
  }

  return {
    activeSession: null,
    planItems,
    doneToday: Boolean(todayDone),
    lastDurationMinutes: lastDone ? durationMinutes(lastDone.startedAt, lastDone.endedAt) : null,
    todayDurationMinutes: todayDone ? durationMinutes(todayDone.startedAt, todayDone.endedAt) : null,
    week,
  };
}

export { activePlanIds };
