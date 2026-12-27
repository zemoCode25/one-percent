// Reads for the streak card and the contribution grid. Both come from
// daily_activity only (CLAUDE.md: never recompute them from raw todos or
// sets on load). Server-only.
import "server-only";
import { and, asc, eq, gte } from "drizzle-orm";
import { getDb } from "@/db";
import { dailyActivity, workoutSchedule } from "@/db/schema";
import { addDays, localDate } from "./day";
import type { ActivityDay } from "./streak";
import type { AppUser } from "./user";

/** Enough for the 7 × 53 grid; also the streak's look-back limit. */
export const ACTIVITY_WINDOW_DAYS = 371;

export type ActivityRow = ActivityDay & { intensity: number; setsLogged: number };

export type Activity = {
  today: string;
  rows: ActivityRow[];
  /** Weekdays the schedule marks as rest (0 = Sunday), for days with no row. */
  restDaysOfWeek: Set<number>;
};

export async function getActivity(user: Pick<AppUser, "id" | "timeZone">, now: Date = new Date()): Promise<Activity> {
  const today = localDate(user.timeZone, now);
  const from = addDays(today, -(ACTIVITY_WINDOW_DAYS - 1));
  const db = getDb();
  const [rows, schedule] = await db.batch([
    db
      .select({
        date: dailyActivity.date,
        todosCompleted: dailyActivity.todosCompleted,
        sessionCount: dailyActivity.sessionCount,
        setsLogged: dailyActivity.setsLogged,
        isRestDay: dailyActivity.isRestDay,
        intensity: dailyActivity.intensity,
      })
      .from(dailyActivity)
      .where(and(eq(dailyActivity.userId, user.id), gte(dailyActivity.date, from)))
      .orderBy(asc(dailyActivity.date)),
    db.select().from(workoutSchedule).where(eq(workoutSchedule.userId, user.id)),
  ]);
  return {
    today,
    rows,
    restDaysOfWeek: new Set(schedule.filter((s) => s.split === null).map((s) => s.dayOfWeek)),
  };
}
