// Server-only reads for workout sessions, Today's plan, the Train week strip,
// the Mini Session Bar and Today's SplitCard.
import "server-only";
import { and, asc, desc, eq, exists, gte, lte, or, sql } from "drizzle-orm";
import { cache } from "react";
import { getDb } from "@/db";
import { sessionExercises, workoutSessions, workoutSets } from "@/db/schema";
import { weekOf } from "./calendar";
import { localDate } from "./day";
import { getTrainingSetup, type TrainingSetup } from "./training-reads";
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

/** The currently running session (if any). Read once per request: the layout and the page both ask. */
export const getActiveSessionSummary = cache(async (user: AppUser): Promise<ActiveSessionSummary | null> => {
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
});

export type TodayWorkoutStatus = {
  activeSession: ActiveSessionSummary | null;
  doneToday: boolean;
  /** Today's plan as edited: its split and how many exercises aren't skipped. Null if it wasn't edited. */
  planned: { split: "upper" | "lower"; activeCount: number } | null;
};

/** Compact workout state for Today's SplitCard and raised FAB. */
export async function getTodayWorkoutStatus(user: AppUser, now: Date = new Date()): Promise<TodayWorkoutStatus> {
  const today = localDate(user.timeZone, now);
  const db = getDb();
  const mine = eq(workoutSessions.userId, user.id);
  const [activeSession, [doneRows, plannedRows]] = await Promise.all([
    getActiveSessionSummary(user),
    db.batch([
      db
        .select({ id: workoutSessions.id })
        .from(workoutSessions)
        .where(and(mine, eq(workoutSessions.date, today), eq(workoutSessions.status, "done")))
        .limit(1),
      db
        .select({
          split: workoutSessions.split,
          activeCount: sql<number>`(count(*) filter (where not ${sessionExercises.skipped}))::int`,
        })
        .from(workoutSessions)
        .leftJoin(sessionExercises, eq(sessionExercises.sessionId, workoutSessions.id))
        .where(and(mine, eq(workoutSessions.date, today), eq(workoutSessions.status, "planned")))
        .groupBy(workoutSessions.id)
        .limit(1),
    ]),
  ]);
  return { activeSession, doneToday: doneRows.length > 0, planned: plannedRows[0] ?? null };
}

export type TrainPageData = {
  setup: TrainingSetup;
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

/**
 * Everything the Train screen needs (idle or active), in one wave of requests:
 * the lists of the running session and of today's plan are found by status, not
 * by an id that would have to be read first.
 */
export async function getTrainPageData(user: AppUser, now: Date = new Date()): Promise<TrainPageData> {
  const today = localDate(user.timeZone, now);
  const week = weekOf(today);

  const db = getDb();
  const mine = eq(workoutSessions.userId, user.id);
  const isActive = and(mine, eq(workoutSessions.status, "active"));
  const isPlanned = and(mine, eq(workoutSessions.date, today), eq(workoutSessions.status, "planned"));
  const [setup, [activeRows, plannedRows, weekDoneRows, lastDoneRows, itemRows, setRows, latestSetRows]] = await Promise.all([
    getTrainingSetup(user, now),
    db.batch([
      db
        .select({
          id: workoutSessions.id,
          date: workoutSessions.date,
          split: workoutSessions.split,
          startedAt: workoutSessions.startedAt,
        })
        .from(workoutSessions)
        .where(isActive)
        .orderBy(desc(workoutSessions.startedAt), desc(workoutSessions.id))
        .limit(1),
      db.select({ id: workoutSessions.id, split: workoutSessions.split }).from(workoutSessions).where(isPlanned).limit(1),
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
            gte(workoutSessions.date, week[0]),
            lte(workoutSessions.date, week[6]),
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
      // The running session's exercises, and today's plan's.
      db
        .select({
          sessionId: sessionExercises.sessionId,
          exerciseId: sessionExercises.exerciseId,
          skipped: sessionExercises.skipped,
          added: sessionExercises.added,
        })
        .from(sessionExercises)
        .innerJoin(workoutSessions, eq(sessionExercises.sessionId, workoutSessions.id))
        .where(or(isActive, isPlanned))
        .orderBy(asc(sessionExercises.position), asc(sessionExercises.id)),
      db
        .select({
          sessionId: workoutSets.sessionId,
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
        .innerJoin(workoutSessions, eq(workoutSets.sessionId, workoutSessions.id))
        .where(isActive)
        .orderBy(asc(workoutSets.setIndex), asc(workoutSets.id)),
      // Latest logged set per exercise across all sessions (for draft pre-fill).
      // Only the logger needs it, so it reads nothing unless a session is running.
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
        .where(and(mine, exists(db.select({ id: workoutSessions.id }).from(workoutSessions).where(isActive))))
        .orderBy(asc(workoutSets.exerciseId), desc(workoutSets.createdAt), desc(workoutSets.id)),
    ]),
  ]);
  const { todayDow, schedule, programs } = setup;
  const scheduledSplit = schedule[todayDow];

  const doneDates = new Set(weekDoneRows.map((r) => r.date));
  const todayDone = weekDoneRows.find((r) => r.date === today);
  const lastDone = lastDoneRows[0];
  const weekRow = buildWeekRow(today, schedule, doneDates);

  const active = activeRows[0];
  if (active && active.startedAt) {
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
      setup,
      activeSession: {
        id: active.id,
        date: active.date,
        split: active.split,
        startedAt: active.startedAt.toISOString(),
        items: itemRows
          .filter((i) => i.sessionId === active.id && !i.skipped)
          .map(({ exerciseId, added }) => ({ exerciseId, added })),
        sets: setRows
          .filter((s) => s.sessionId === active.id)
          .map(({ sessionId, createdAt, ...set }) => {
            void sessionId; // only for the filter above
            return { ...set, createdAt: createdAt.toISOString() };
          }),
        lastSetsByExercise,
      },
      planItems: null,
      doneToday: Boolean(todayDone),
      lastDurationMinutes: lastDone ? durationMinutes(lastDone.startedAt, lastDone.endedAt) : null,
      todayDurationMinutes: todayDone ? durationMinutes(todayDone.startedAt, todayDone.endedAt) : null,
      week: weekRow,
    };
  }

  // No active session: compute Today's plan (if today has a scheduled split).
  let planItems: PlanItem[] | null = null;
  if (scheduledSplit) {
    const planned = plannedRows[0];
    if (planned && planned.split === scheduledSplit) {
      planItems = itemRows
        .filter((i) => i.sessionId === planned.id)
        .map(({ exerciseId, skipped, added }) => ({ exerciseId, skipped, added }));
    } else {
      planItems = programs[scheduledSplit].map((exerciseId) => ({
        exerciseId,
        skipped: false,
        added: false,
      }));
    }
  }

  return {
    setup,
    activeSession: null,
    planItems,
    doneToday: Boolean(todayDone),
    lastDurationMinutes: lastDone ? durationMinutes(lastDone.startedAt, lastDone.endedAt) : null,
    todayDurationMinutes: todayDone ? durationMinutes(todayDone.startedAt, todayDone.endedAt) : null,
    week: weekRow,
  };
}

export { activePlanIds };
