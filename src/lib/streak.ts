// The day streak (CLAUDE.md "Streak belongs to the day"). Pure: it works on
// daily_activity rows already read, so it can be tested without a database.

import { addDays, dayOfWeek } from "./day";
import { isActiveDay } from "./activity";

export type ActivityDay = {
  date: string; // YYYY-MM-DD, local day
  todosCompleted: number;
  sessionCount: number;
  isRestDay: boolean;
};

export type StreakResult = {
  /** Active days in the unbroken run ending today (or yesterday). */
  streak: number;
  /** Today already counts (a todo completed or a session closed). */
  activeToday: boolean;
};

/**
 * Walk back from today, counting active days:
 * - today counts if it's active; if not, it doesn't break anything yet
 *   (the day isn't over), so counting starts from yesterday;
 * - an active day adds one;
 * - a rest day with no activity neither adds nor breaks (strict daily
 *   streak: a rest day counts only once a todo fills it);
 * - any other inactive day ends the run.
 *
 * Rest days come from the day's own row when there is one, otherwise from
 * the weekly schedule (`restDaysOfWeek`, 0 = Sunday). The walk stops at the
 * earliest row, so rest days before the app was used don't count as gaps
 * or stretch forever.
 */
export function computeStreak(
  rows: readonly ActivityDay[],
  today: string,
  restDaysOfWeek: ReadonlySet<number>,
): StreakResult {
  const byDate = new Map(rows.map((r) => [r.date, r]));
  const todayRow = byDate.get(today);
  const activeToday = todayRow ? isActiveDay(todayRow) : false;
  if (rows.length === 0) return { streak: 0, activeToday };

  const earliest = rows.reduce((min, r) => (r.date < min ? r.date : min), rows[0].date);
  let streak = activeToday ? 1 : 0;

  for (let date = addDays(today, -1); date >= earliest; date = addDays(date, -1)) {
    const row = byDate.get(date);
    if (row && isActiveDay(row)) {
      streak += 1;
      continue;
    }
    const isRest = row ? row.isRestDay : restDaysOfWeek.has(dayOfWeek(date));
    if (!isRest) break;
  }
  return { streak, activeToday };
}

export type WeekDot = { date: string; label: string; active: boolean; future: boolean; today: boolean };

/** The Mon–Sun dots on the streak card for the week containing `today`. */
export function weekDots(rows: readonly ActivityDay[], today: string): WeekDot[] {
  const byDate = new Map(rows.map((r) => [r.date, r]));
  const monday = addDays(today, -((dayOfWeek(today) + 6) % 7));
  return ["M", "T", "W", "T", "F", "S", "S"].map((label, i) => {
    const date = addDays(monday, i);
    const row = byDate.get(date);
    return {
      date,
      label,
      active: row ? isActiveDay(row) : false,
      future: date > today,
      today: date === today,
    };
  });
}
