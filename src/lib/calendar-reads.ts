// Reads for the Calendar screen and Today's "Up next" card: events, tasks by
// due date, sessions and the weekly schedule for a span of days, in one round
// trip whatever the span. Server-only.
import "server-only";
import { and, asc, between, eq, inArray, lte, ne, or } from "drizzle-orm";
import { getDb } from "@/db";
import { events, todos, workoutSchedule, workoutSessions } from "@/db/schema";
import { LAST_MINUTE, toHM, type CalendarData } from "./calendar";
import { localDate, localMinutes } from "./day";
import { openTurnsInRange } from "./series";
import { seriesQuery, toSeriesMap, toTodayTodo, todoColumns, turnsQuery } from "./todos";
import type { Schedule } from "./training";
import type { AppUser } from "./user";

export async function getCalendarRange(user: AppUser, from: string, to: string): Promise<CalendarData> {
  const tz = user.timeZone;
  const db = getDb();
  const today = localDate(tz);
  const [eventRows, todoRows, sessionRows, scheduleRows, seriesRows, turnRows] = await db.batch([
    db
      .select({
        id: events.id,
        title: events.title,
        notes: events.notes,
        date: events.date,
        startTime: events.startTime,
        endTime: events.endTime,
        repeat: events.repeat,
        color: events.color,
        reminders: events.reminders,
      })
      .from(events)
      // Repeating events have no end, so any that started by the last day count.
      .where(
        and(
          eq(events.userId, user.id),
          or(between(events.date, from, to), and(ne(events.repeat, "none"), lte(events.date, to))),
        ),
      )
      .orderBy(asc(events.date), asc(events.id)),
    db
      .select(todoColumns)
      .from(todos)
      .where(and(eq(todos.userId, user.id), between(todos.dueDate, from, to)))
      .orderBy(asc(todos.id)),
    db
      .select({
        id: workoutSessions.id,
        date: workoutSessions.date,
        split: workoutSessions.split,
        status: workoutSessions.status,
        startedAt: workoutSessions.startedAt,
        endedAt: workoutSessions.endedAt,
      })
      .from(workoutSessions)
      .where(
        and(
          eq(workoutSessions.userId, user.id),
          between(workoutSessions.date, from, to),
          inArray(workoutSessions.status, ["active", "done"]),
        ),
      )
      .orderBy(asc(workoutSessions.id)),
    db.select().from(workoutSchedule).where(eq(workoutSchedule.userId, user.id)),
    seriesQuery(user.id),
    turnsQuery(user.id, today),
  ]);
  const series = toSeriesMap(seriesRows, turnRows, tz);

  // A session finished after midnight still ends on the day it belongs to.
  const minuteOn = (date: string, at: Date) => (localDate(tz, at) > date ? LAST_MINUTE : localMinutes(tz, at));

  const schedule: Schedule = Array(7).fill(null);
  for (const row of scheduleRows) schedule[row.dayOfWeek] = row.split;

  return {
    from,
    to,
    events: eventRows.map((e) => ({
      ...e,
      startTime: e.startTime && toHM(e.startTime),
      endTime: e.endTime && toHM(e.endTime),
    })),
    // Finished turns are rows like any other; the open ones are worked out.
    todos: [
      ...todoRows.map((row) => toTodayTodo(row, series, today, tz)),
      ...[...series.values()].flatMap((s) => openTurnsInRange(s.series, s.turns, from, to, today)),
    ],
    sessions: sessionRows.flatMap(({ startedAt, endedAt, status, ...s }) =>
      startedAt
        ? [
            {
              ...s,
              active: status === "active",
              start: minuteOn(s.date, startedAt),
              end: status === "active" || !endedAt ? null : minuteOn(s.date, endedAt),
            },
          ]
        : [],
    ),
    schedule,
  };
}

