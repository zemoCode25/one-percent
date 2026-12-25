// Pure helpers, types and input validation for Phase 6 session logging:
// Today's plan, active workout sessions, set logger drafts and the Train
// screen's "This week" strip. Imports nothing server-only so both Server
// Components/Actions and Client Components can share it.
import { addDays, dayOfWeek } from "./day";
import { isSplit, type ExerciseInfo, type Schedule, type Split } from "./training";

/** One row in Today's plan (backed by session_exercises on a planned session). */
export type PlanItem = {
  exerciseId: number;
  skipped: boolean;
  added: boolean;
};

/** One exercise card in an active session (non-skipped session_exercises). */
export type SessionExerciseItem = {
  exerciseId: number;
  added: boolean;
};

/** A single logged set in an active session. */
export type LoggedSet = {
  id: number;
  exerciseId: number;
  setIndex: number;
  reps: number;
  weightKg: number | null;
  restSeconds: number | null;
  toFailure: boolean;
  createdAt: string;
};

/** Most recent logged set for an exercise (from any session), for draft pre-fill. */
export type LastSetSeed = {
  reps: number;
  weightKg: number | null;
  restSeconds: number | null;
  toFailure: boolean;
};

/** Compact summary used by the Mini Session Bar and Today's SplitCard. */
export type ActiveSessionSummary = {
  id: number;
  split: Split;
  startedAt: string;
};

/** Full state of an in-progress workout session on /train. */
export type ActiveSession = ActiveSessionSummary & {
  date: string;
  items: SessionExerciseItem[];
  sets: LoggedSet[];
  /** Latest set ever logged per exerciseId (excluding nothing), for pre-fill. */
  lastSetsByExercise: Record<number, LastSetSeed>;
};

/** Editable draft values for the next set in the set logger. */
export type SetDraft = {
  reps: number;
  /** Null until one is known: no target and nothing logged yet. */
  weightKg: number | null;
  restMin: number;
  toFailure: boolean;
};

/** One day chip in Train's "This week" row (Monday through Sunday). */
export type WeekDaySummary = {
  date: string;
  /** 0 = Sunday … 6 = Saturday. */
  dow: number;
  split: Split | null;
  done: boolean;
  isToday: boolean;
  isPast: boolean;
};

export const DEFAULT_REST_SECONDS = 120; // Q2 placeholder
export const SET_LIMITS = {
  reps: [1, 200],
  kg: [0, 500],
  restSeconds: [0, 3600],
} as const;

/**
 * Heading for an exercise inside Today's plan or an active session:
 * - "Added" if added for today / this session only
 * - "Other" if permanently in this split's program from the other split
 * - "Push" / "Pull" on upper days
 * - null on lower days
 */
export function planSectionHeading(
  ex: Pick<ExerciseInfo, "group" | "section">,
  split: Split,
  addedToday: boolean,
): string | null {
  if (addedToday) return "Added";
  if (ex.group !== split) return "Other";
  if (split === "upper" && ex.section) return ex.section === "push" ? "Push" : "Pull";
  return null;
}

/**
 * True when Today's plan is identical to the permanent program (no skips, no
 * today-only additions, same order). When true, we don't need a planned row
 * and future program edits flow straight into today.
 */
export function isPlanMatchingProgram(items: PlanItem[], programIds: number[]): boolean {
  if (items.length !== programIds.length) return false;
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (item.skipped || item.added || item.exerciseId !== programIds[i]) return false;
  }
  return true;
}

/** Exercise IDs in Today's plan that will actually run when Start Session is tapped. */
export function activePlanIds(items: PlanItem[]): number[] {
  return items.filter((item) => !item.skipped).map((item) => item.exerciseId);
}

/** Converts stored rest seconds into display minutes (2 decimals, so 15-second steps stay exact). */
export function secondsToMinutes(seconds: number | null | undefined, fallbackSeconds = DEFAULT_REST_SECONDS): number {
  const value = seconds ?? fallbackSeconds;
  return Math.round((value / 60) * 100) / 100;
}

/** Converts typed rest minutes into integer seconds, clamped to valid bounds. */
export function minutesToSeconds(minutes: number): number {
  const secs = Math.round(minutes * 60);
  return Math.min(SET_LIMITS.restSeconds[1], Math.max(SET_LIMITS.restSeconds[0], secs));
}

/** Formats rest seconds for the logged-set meta text, e.g. "2 min rest". */
export function formatRestMinutes(restSeconds: number | null): string | null {
  if (restSeconds === null || restSeconds <= 0) return null;
  return `${secondsToMinutes(restSeconds, 0)} min rest`;
}

/**
 * Pre-fills a set draft from the last logged set for that exercise, or from
 * the exercise's target if it has never been logged. Rest and to-failure only
 * carry over within a session: a new one starts from the rest time in Settings.
 */
export function draftFromExercise(
  ex: Pick<ExerciseInfo, "targetReps" | "targetWeightKg"> & { defaultRestSeconds?: number },
  lastSet?: LastSetSeed | null,
  options?: { sameSession?: boolean },
): SetDraft {
  const defaultRest = ex.defaultRestSeconds ?? DEFAULT_REST_SECONDS;
  if (!lastSet) {
    return {
      reps: ex.targetReps,
      weightKg: ex.targetWeightKg,
      restMin: secondsToMinutes(defaultRest, defaultRest),
      toFailure: false,
    };
  }
  return {
    reps: lastSet.reps,
    weightKg: lastSet.weightKg ?? ex.targetWeightKg,
    restMin: secondsToMinutes(options?.sameSession ? lastSet.restSeconds : defaultRest, defaultRest),
    toFailure: options?.sameSession ? lastSet.toFailure : false,
  };
}

/** Formats elapsed milliseconds as m:ss (e.g. "24:55" or "0:04"). */
export function formatElapsed(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

/** Formats a session duration in whole minutes ("42 minutes", "1 minute"). */
export function formatDurationMinutes(minutes: number): string {
  const m = Math.max(1, Math.round(minutes));
  return `${m} minute${m === 1 ? "" : "s"}`;
}

/**
 * Builds Train's Monday–Sunday "This week" row for the week containing `today`.
 * `doneDates` holds YYYY-MM-DD dates with at least one finished session.
 */
export function buildWeekRow(
  today: string,
  schedule: Schedule,
  doneDates: ReadonlySet<string>,
): { days: WeekDaySummary[]; done: number; scheduled: number } {
  const todayDow = dayOfWeek(today);
  const mondayOffset = todayDow === 0 ? -6 : 1 - todayDow;
  const monday = addDays(today, mondayOffset);

  const days: WeekDaySummary[] = [];
  let scheduled = 0;
  let done = 0;
  for (let i = 0; i < 7; i++) {
    const date = addDays(monday, i);
    const dow = dayOfWeek(date);
    const split = schedule[dow] ?? null;
    const isToday = date === today;
    const isPast = date < today;
    const isDone = doneDates.has(date);
    days.push({ date, dow, split, done: isDone, isToday, isPast });
    if (date <= today) {
      if (split !== null) scheduled++;
      if (isDone) done++;
    }
  }
  return { days, done, scheduled };
}

// ───────── Validation (Server Actions are public endpoints) ─────────

const isInt = (v: unknown, [lo, hi]: readonly [number, number]): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= lo && v <= hi;

export function parsePositiveId(v: unknown): number | null {
  return isInt(v, [1, 2 ** 31 - 1]) ? v : null;
}

export function parsePlanItems(split: unknown, items: unknown): { split: Split; items: PlanItem[] } | null {
  if (!isSplit(split) || !Array.isArray(items) || items.length > 50) return null;
  const seen = new Set<number>();
  const parsed: PlanItem[] = [];
  for (const raw of items) {
    if (typeof raw !== "object" || raw === null) return null;
    const { exerciseId, skipped, added } = raw as Record<string, unknown>;
    const id = parsePositiveId(exerciseId);
    if (id === null || seen.has(id)) return null;
    if (typeof skipped !== "boolean" || typeof added !== "boolean") return null;
    seen.add(id);
    parsed.push({ exerciseId: id, skipped, added });
  }
  return { split, items: parsed };
}

export type LogSetInput = {
  sessionId: number;
  exerciseId: number;
  reps: number;
  weightKg: number | null;
  restSeconds: number | null;
  toFailure: boolean;
};

export function parseLogSetInput(input: unknown): LogSetInput | null {
  if (typeof input !== "object" || input === null) return null;
  const { sessionId, exerciseId, reps, weightKg, restSeconds, toFailure } = input as Record<string, unknown>;
  const sid = parsePositiveId(sessionId);
  const eid = parsePositiveId(exerciseId);
  if (sid === null || eid === null) return null;
  if (!isInt(reps, SET_LIMITS.reps)) return null;

  let parsedWeight: number | null = null;
  if (weightKg !== null && weightKg !== undefined) {
    if (typeof weightKg !== "number" || !Number.isFinite(weightKg)) return null;
    if (weightKg < SET_LIMITS.kg[0] || weightKg > SET_LIMITS.kg[1]) return null;
    if (Math.round(weightKg * 100) !== weightKg * 100) return null;
    parsedWeight = weightKg;
  }

  let parsedRest: number | null = null;
  if (restSeconds !== null && restSeconds !== undefined) {
    if (!isInt(restSeconds, SET_LIMITS.restSeconds)) return null;
    parsedRest = restSeconds;
  }

  if (typeof toFailure !== "boolean") return null;
  return {
    sessionId: sid,
    exerciseId: eid,
    reps,
    weightKg: parsedWeight,
    restSeconds: parsedRest,
    toFailure,
  };
}
