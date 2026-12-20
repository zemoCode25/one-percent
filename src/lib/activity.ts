// Activity rules shared by the streak card and the contribution grid. Pure
// (no database, no Next), so they can be tested on their own.

/**
 * Grid intensity 0–4 for a day (open question Q10, placeholder):
 * 0 nothing · 1 one todo · 2 two or three todos · 3 four+ todos or a
 * session · 4 a session plus two+ todos.
 *
 * Postgres computes the stored value (daily_activity.intensity is a
 * generated column in src/db/schema.ts); this mirrors it for tests and docs.
 * Change both together.
 */
export function intensityFor(todosCompleted: number, sessionCount: number): 0 | 1 | 2 | 3 | 4 {
  if (sessionCount > 0 && todosCompleted >= 2) return 4;
  if (sessionCount > 0 || todosCompleted >= 4) return 3;
  if (todosCompleted >= 2) return 2;
  if (todosCompleted >= 1) return 1;
  return 0;
}

/** A day counts for the streak when a todo was completed or a session closed. */
export function isActiveDay(day: { todosCompleted: number; sessionCount: number }): boolean {
  return day.todosCompleted > 0 || day.sessionCount > 0;
}
