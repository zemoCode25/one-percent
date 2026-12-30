// What a picture of a workout, or of the personal records, says (DESIGN.md §20),
// without how it's drawn (draw-picture.ts). Pure, so tests can use it.
import { monthName, type PersonalRecord, type WorkoutHistoryItem } from "./progress";
import { SPLIT_LABEL, type Split, type WeightUnit } from "./training";
import { dayOfWeek } from "./day";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

/** On the picture and in the file's name, also on staging. */
export const PICTURE_BRAND = "onepercent";

export type PictureRow = {
  name: string;
  /** "105 kg", or "12 reps" for a set without a weight. */
  main: string;
  /** " × 8" */
  tail: string;
  /** A new record: in the accent color, with a trophy. */
  record: boolean;
};

export type SharePicture = {
  title: string;
  /** The line above the title. */
  date: string;
  /** "2 new records" */
  pill: string | null;
  stats: { value: string; label: string }[];
  rows: PictureRow[];
  fileName: string;
};

const num = (n: number) => n.toLocaleString("en-US");
/** "1 set", "18 sets" */
export const plural = (n: number, word: string) => `${num(n)} ${word}${n === 1 ? "" : "s"}`;

type SetShown = { reps: number; weight: number | null };

const setParts = ({ reps, weight }: SetShown, unit: WeightUnit) =>
  weight ? { main: `${weight} ${unit}`, tail: ` × ${reps}` } : { main: plural(reps, "rep"), tail: "" };

/** "105 kg × 8", or "12 reps" without a weight. */
export function setText(set: SetShown, unit: WeightUnit): string {
  const { main, tail } = setParts(set, unit);
  return main + tail;
}

/** Heavier wins; at the same weight, more reps. */
const bestSet = (sets: readonly SetShown[]) =>
  sets.reduce((best, set) => {
    const more = (set.weight ?? 0) - (best.weight ?? 0);
    return more > 0 || (more === 0 && set.reps > best.reps) ? set : best;
  });

/** A finished workout, with the best set of each exercise. */
export function workoutPicture(workout: WorkoutHistoryItem, unit: WeightUnit): SharePicture {
  const { date, split, minutes, setCount, volume, records, exercises } = workout;
  const stats = [{ value: num(setCount), label: setCount === 1 ? "set" : "sets" }];
  if (minutes !== null) stats.unshift({ value: num(minutes), label: "min" });
  stats.push(
    volume > 0
      ? { value: num(volume), label: `${unit} lifted` }
      : { value: num(exercises.length), label: exercises.length === 1 ? "exercise" : "exercises" },
  );
  return {
    title: SPLIT_LABEL[split],
    date: `${WEEKDAYS[dayOfWeek(date)]} ${Number(date.slice(8))} ${monthName(date)}`,
    pill: records > 0 ? plural(records, "new record") : null,
    stats,
    rows: exercises.map((ex) => ({ name: ex.name, ...setParts(bestSet(ex.sets), unit), record: ex.record })),
    fileName: `${PICTURE_BRAND}-${split}-${date}.png`,
  };
}

/** The personal records on screen: all of them, or one split's. */
export function recordsPicture(
  { records, workoutCount, split }: { records: readonly PersonalRecord[]; workoutCount: number; split: Split | null },
  unit: WeightUnit,
  today: string,
): SharePicture {
  const fresh = records.filter((r) => r.isNew).length;
  const day = `${Number(today.slice(8))} ${monthName(today)} ${today.slice(0, 4)}`;
  return {
    title: "Personal records",
    date: split ? `${SPLIT_LABEL[split]} · ${day}` : day,
    pill: fresh > 0 ? `${fresh} new` : null,
    stats: [
      { value: num(workoutCount), label: workoutCount === 1 ? "workout" : "workouts" },
      { value: num(records.length), label: records.length === 1 ? "exercise" : "exercises" },
    ],
    rows: records.map((r) => ({ name: r.name, ...setParts(r, unit), record: r.isNew })),
    fileName: `${PICTURE_BRAND}-records-${split ? `${split}-` : ""}${today}.png`,
  };
}

/**
 * How many rows fit in `room`: they shrink from `max` to `least`, and then the
 * last line says how many more there are.
 */
export function fitRows(count: number, room: number, least: number, max: number) {
  const shown = count * least > room ? Math.max(0, Math.floor(room / least) - 1) : count;
  const extra = count - shown;
  const lines = shown + (extra > 0 ? 1 : 0);
  return { shown, extra, lines, height: lines === 0 ? 0 : Math.min(max, room / lines) };
}
