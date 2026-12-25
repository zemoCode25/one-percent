// Pure helpers and types for the weekly schedule, the programs and exercise
// targets. Shared by the server reads, the server actions and the client
// sheets, so it imports nothing server-only.

export const SPLITS = ["upper", "lower"] as const;
export type Split = (typeof SPLITS)[number];
export const SPLIT_LABEL: Record<Split, string> = { upper: "Upper", lower: "Lower" };

/** Settings lists the week Monday first; the schedule is keyed 0 = Sunday. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;
export const DAY_LABEL = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export type ExerciseInfo = {
  id: number;
  name: string;
  group: Split;
  section: "push" | "pull" | null;
  tracksWeight: boolean;
  defaultRestSeconds: number;
  targetSets: number;
  targetReps: number;
  /** Null until one is set: new accounts start without weights. */
  targetWeightKg: number | null;
  weightStepKg: number;
};

/** Index = day of week (0 = Sunday); null = rest day. */
export type Schedule = (Split | null)[];

export type Programs = Record<Split, number[]>;

export type Goals = { workouts: number; todos: number };

export type WeightUnit = "kg" | "lb";
export const KG_PER_LB = 0.45359237;

/** Weights are stored in kg; lb is display only (CLAUDE.md). */
export function formatWeight(kg: number, unit: WeightUnit): string {
  const value = unit === "kg" ? kg : kg / KG_PER_LB;
  const rounded = Math.round(value * 10) / 10;
  return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)} ${unit}`;
}

export function formatTarget(ex: Pick<ExerciseInfo, "targetSets" | "targetReps" | "targetWeightKg">, unit: WeightUnit) {
  return `${ex.targetSets} × ${ex.targetReps} · ${ex.targetWeightKg === null ? "no weight yet" : formatWeight(ex.targetWeightKg, unit)}`;
}

/** Push / Pull heading for a row of a split's list; null = no heading. */
export function sectionHeading(ex: ExerciseInfo, split: Split): string | null {
  if (ex.group !== split) return "Other";
  if (split === "upper" && ex.section) return ex.section === "push" ? "Push" : "Pull";
  return null;
}

// ───────── Validation (Server Actions are public endpoints) ─────────

export const TARGET_LIMITS = { sets: [1, 10], reps: [1, 50], kg: [0, 500] } as const;
export const WEIGHT_STEPS = [0.5, 1, 1.25, 2, 2.5, 5] as const;
/** Rest times in Settings, in seconds. */
export const REST_LIMITS = [15, 600] as const;
export const REST_STEP = 15;
export const GOAL_LIMITS = { workouts: [1, 14], todos: [5, 200] } as const;

const isInt = (v: unknown, [lo, hi]: readonly [number, number]): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= lo && v <= hi;

export function isSplit(v: unknown): v is Split {
  return v === "upper" || v === "lower";
}

export function parseSchedule(input: unknown): Schedule | null {
  if (!Array.isArray(input) || input.length !== 7) return null;
  return input.every((v) => v === null || isSplit(v)) ? (input as Schedule) : null;
}

export function parseProgram(split: unknown, ids: unknown): { split: Split; ids: number[] } | null {
  if (!isSplit(split) || !Array.isArray(ids) || ids.length > 50) return null;
  if (!ids.every((id) => isInt(id, [1, 2 ** 31 - 1]))) return null;
  if (new Set(ids).size !== ids.length) return null;
  return { split, ids: ids as number[] };
}

export type TargetInput = { id: number; sets: number; reps: number; kg: number | null; stepKg: number };

export function parseTarget(input: unknown): TargetInput | null {
  if (typeof input !== "object" || input === null) return null;
  const { id, sets, reps, kg, stepKg } = input as Record<string, unknown>;
  if (!isInt(id, [1, 2 ** 31 - 1]) || !isInt(sets, TARGET_LIMITS.sets) || !isInt(reps, TARGET_LIMITS.reps)) return null;
  if (kg !== null) {
    if (typeof kg !== "number" || !Number.isFinite(kg) || kg < TARGET_LIMITS.kg[0] || kg > TARGET_LIMITS.kg[1]) return null;
    // numeric(6,2) in the database: keep two decimals.
    if (Math.round(kg * 100) !== kg * 100) return null;
  }
  if (!(WEIGHT_STEPS as readonly unknown[]).includes(stepKg)) return null;
  return { id, sets, reps, kg, stepKg: stepKg as number };
}

export type RestTimeInput = { id: number; seconds: number };

export function parseRestTimes(input: unknown): RestTimeInput[] | null {
  if (!Array.isArray(input) || input.length === 0 || input.length > 50) return null;
  const parsed: RestTimeInput[] = [];
  for (const raw of input) {
    if (typeof raw !== "object" || raw === null) return null;
    const { id, seconds } = raw as Record<string, unknown>;
    if (!isInt(id, [1, 2 ** 31 - 1]) || !isInt(seconds, REST_LIMITS)) return null;
    if (parsed.some((p) => p.id === id)) return null;
    parsed.push({ id, seconds });
  }
  return parsed;
}

export function parseGoals(input: unknown): Goals | null {
  if (typeof input !== "object" || input === null) return null;
  const { workouts, todos } = input as Record<string, unknown>;
  return isInt(workouts, GOAL_LIMITS.workouts) && isInt(todos, GOAL_LIMITS.todos) ? { workouts, todos } : null;
}
