// Writes to daily_activity, the rollup the streak and grid read from
// (CLAUDE.md: written by the same action that changes todos or sessions,
// never recomputed on load). Server-only.
import "server-only";
import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { dailyActivity, todos, workoutSchedule, workoutSessions, workoutSets } from "@/db/schema";
import { addDays, dayOfWeek, startOfLocalDay } from "./day";
import type { AppUser } from "./user";

/**
 * An upsert that sets a person's todos_completed to the number of todos whose
 * completed_at falls on that local day. Put it in the same db.batch as the
 * todo write it follows: the batch is one transaction and statements run in
 * order, so the count already sees the write.
 *
 * Recounting (rather than +1 / −1) keeps the rollup correct whatever
 * happened: a double tap, a completion that matched no row, a deleted todo.
 *
 * A new row takes is_rest_day / scheduled_split from the weekly schedule;
 * an existing row keeps its own (Phase 5's schedule editor owns those).
 * intensity is a generated column, so Postgres updates it.
 */
export function recountTodosForDay(user: AppUser, date: string) {
  const from = startOfLocalDay(date, user.timeZone).toISOString();
  const to = startOfLocalDay(addDays(date, 1), user.timeZone).toISOString();
  const dow = dayOfWeek(date);

  return getDb()
    .insert(dailyActivity)
    .values({
      userId: user.id,
      date,
      todosCompleted: sql`(
        select count(*)::smallint from ${todos}
        where ${todos.userId} = ${user.id}
          and ${todos.completedAt} >= ${from}::timestamptz
          and ${todos.completedAt} < ${to}::timestamptz
      )`,
      scheduledSplit: sql`(select ${workoutSchedule.split} from ${workoutSchedule} where ${workoutSchedule.userId} = ${user.id} and ${workoutSchedule.dayOfWeek} = ${dow})`,
      isRestDay: sql`not exists (
        select 1 from ${workoutSchedule}
        where ${workoutSchedule.userId} = ${user.id} and ${workoutSchedule.dayOfWeek} = ${dow} and ${workoutSchedule.split} is not null
      )`,
    })
    .onConflictDoUpdate({
      target: [dailyActivity.userId, dailyActivity.date],
      set: { todosCompleted: sql`excluded.todos_completed` },
    });
}

/**
 * An upsert that recounts a person's done workout sessions and their logged sets for a
 * local day. Put in the same db.batch as the closeSession update so the
 * counts see the newly finished session. Postgres updates `intensity` via
 * its generated column.
 */
export function recountWorkoutsForDay(user: AppUser, date: string) {
  const dow = dayOfWeek(date);

  return getDb()
    .insert(dailyActivity)
    .values({
      userId: user.id,
      date,
      sessionCount: sql`(
        select count(*)::smallint from ${workoutSessions}
        where ${workoutSessions.userId} = ${user.id}
          and ${workoutSessions.date} = ${date}
          and ${workoutSessions.status} = 'done'
      )`,
      setsLogged: sql`(
        select count(*)::smallint from ${workoutSets}
        inner join ${workoutSessions} on ${workoutSets.sessionId} = ${workoutSessions.id}
        where ${workoutSessions.userId} = ${user.id}
          and ${workoutSessions.date} = ${date}
          and ${workoutSessions.status} = 'done'
      )`,
      scheduledSplit: sql`(select ${workoutSchedule.split} from ${workoutSchedule} where ${workoutSchedule.userId} = ${user.id} and ${workoutSchedule.dayOfWeek} = ${dow})`,
      isRestDay: sql`not exists (
        select 1 from ${workoutSchedule}
        where ${workoutSchedule.userId} = ${user.id} and ${workoutSchedule.dayOfWeek} = ${dow} and ${workoutSchedule.split} is not null
      )`,
    })
    .onConflictDoUpdate({
      target: [dailyActivity.userId, dailyActivity.date],
      set: {
        sessionCount: sql`excluded.session_count`,
        setsLogged: sql`excluded.sets_logged`,
      },
    });
}
