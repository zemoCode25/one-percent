// The activity grids (DESIGN.md §02 and §05): one column per week,
// Monday at the top, the latest week on the right. Pure: it only shapes
// daily_activity rows, so it can be unit-tested without a database.
import { addDays, dayOfWeek } from "./day";

/** 53 columns always cover the last 12 months, whatever weekday today is. */
export const GRID_WEEKS = 53;

/** Columns on the compact grid at the top of Train (about four months). */
export const TRAIN_CARD_WEEKS = 17;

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

/**
 * Training-only intensity 0–4 for a day, from the sets in finished sessions.
 * A full Lower day (7 × 2 = 14 sets) and a full Upper day (9 × 2 = 18) both
 * reach the brightest level.
 */
export function trainingLevel(setsLogged: number): 0 | 1 | 2 | 3 | 4 {
  if (setsLogged >= 14) return 4;
  if (setsLogged >= 9) return 3;
  if (setsLogged >= 5) return 2;
  if (setsLogged >= 1) return 1;
  return 0;
}

export type TrainingRow = { date: string; setsLogged: number; sessionCount: number; isRestDay: boolean };

/** The same grid shaded by training alone, plus the sessions it covers. */
export function buildTrainingGrid(
  rows: readonly TrainingRow[],
  today: string,
  restDaysOfWeek: ReadonlySet<number>,
  weeks: number = GRID_WEEKS,
): { grid: Grid; sessions: number } {
  const grid = buildGrid(
    rows.map((r) => ({ date: r.date, intensity: trainingLevel(r.setsLogged), isRestDay: r.isRestDay })),
    today,
    restDaysOfWeek,
    weeks,
  );
  const start = grid.weeks[0][0].date;
  const sessions = rows.reduce((n, r) => (r.date >= start && r.date <= today ? n + r.sessionCount : n), 0);
  return { grid, sessions };
}
