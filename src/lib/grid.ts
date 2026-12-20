// The Progress contribution grid (DESIGN.md §05): one column per week,
// Monday at the top, the latest week on the right. Pure: it only shapes
// daily_activity rows, so it can be unit-tested without a database.
import { addDays, dayOfWeek } from "./day";

/** 53 columns always cover the last 12 months, whatever weekday today is. */
export const GRID_WEEKS = 53;

export type GridRow = { date: string; intensity: number; isRestDay: boolean };

export type GridCell = {
  date: string;
  /** 0–4, from daily_activity.intensity; 0 for days with no row. */
  level: number;
  /** A rest day with no activity: drawn as an outlined cell, not a gap. */
  rest: boolean;
  /** After today, in the current week: drawn empty. */
  future: boolean;
  today: boolean;
};

export type Grid = {
  /** GRID_WEEKS columns of 7 cells, Monday first. */
  weeks: GridCell[][];
  /** Days with intensity above 0, for the accessible summary. */
  activeDays: number;
};

export function buildGrid(
  rows: readonly GridRow[],
  today: string,
  restDaysOfWeek: ReadonlySet<number>,
  weeks: number = GRID_WEEKS,
): Grid {
  const byDate = new Map(rows.map((r) => [r.date, r]));
  const monday = addDays(today, -((dayOfWeek(today) + 6) % 7));
  const start = addDays(monday, -7 * (weeks - 1));

  let activeDays = 0;
  const columns: GridCell[][] = [];
  for (let w = 0; w < weeks; w++) {
    const column: GridCell[] = [];
    for (let d = 0; d < 7; d++) {
      const date = addDays(start, w * 7 + d);
      const future = date > today;
      const row = byDate.get(date);
      const level = future ? 0 : (row?.intensity ?? 0);
      // A day's own row knows whether it was a rest day; days without a row
      // fall back to the current schedule.
      const isRest = row ? row.isRestDay : restDaysOfWeek.has(dayOfWeek(date));
      if (level > 0) activeDays++;
      column.push({ date, level, rest: !future && level === 0 && isRest, future, today: date === today });
    }
    columns.push(column);
  }
  return { weeks: columns, activeDays };
}
