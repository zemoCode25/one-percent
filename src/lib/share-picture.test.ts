import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { PersonalRecord, WorkoutHistoryItem } from "./progress";
import { fitRows, recordsPicture, setText, workoutPicture } from "./share-picture";

const workout: WorkoutHistoryItem = {
  id: 1,
  date: "2026-12-28", // a Monday
  label: "Mon 28 Dec",
  split: "upper",
  minutes: 47,
  setCount: 18,
  volume: 5025,
  records: 1,
  exercises: [
    { id: 1, name: "Press", record: true, sets: [{ reps: 8, weight: 50 }, { reps: 5, weight: 52.5 }, { reps: 6, weight: 52.5 }] },
    { id: 2, name: "Crunches", record: false, sets: [{ reps: 12, weight: null }, { reps: 15, weight: null }] },
  ],
};
const record = (name: string, isNew: boolean): PersonalRecord => ({
  exerciseId: 1,
  name,
  split: "lower",
  weight: 40,
  reps: 8,
  date: "2026-12-28",
  label: "28 Dec",
  gain: null,
  isNew,
});

describe("workoutPicture", () => {
  it("shows the best set of each exercise", () => {
    const picture = workoutPicture(workout, "kg");
    assert.deepEqual(picture.rows, [
      { name: "Press", main: "52.5 kg", tail: " × 6", record: true },
      { name: "Crunches", main: "15 reps", tail: "", record: false },
    ]);
    assert.deepEqual([picture.title, picture.date, picture.pill], ["Upper", "Monday 28 December", "1 new record"]);
    assert.deepEqual(picture.stats.map((s) => `${s.value} ${s.label}`), ["47 min", "18 sets", "5,025 kg lifted"]);
    assert.equal(picture.fileName, "onepercent-upper-2026-12-28.png");
  });
  it("leaves out what isn't known", () => {
    const picture = workoutPicture({ ...workout, minutes: null, volume: 0, records: 0, setCount: 1 }, "lb");
    assert.deepEqual(picture.stats.map((s) => `${s.value} ${s.label}`), ["1 set", "2 exercises"]);
    assert.equal(picture.pill, null);
  });
});

describe("recordsPicture", () => {
  it("counts the new ones and names the split", () => {
    const records = [record("Leg Press", true), record("Leg Curls", false)];
    const lower = recordsPicture({ records, workoutCount: 87, split: "lower" }, "kg", "2026-12-30");
    assert.deepEqual([lower.date, lower.pill, lower.fileName], [
      "Lower · 30 December 2026",
      "1 new",
      "onepercent-records-lower-2026-12-30.png",
    ]);
    assert.deepEqual(lower.stats.map((s) => `${s.value} ${s.label}`), ["87 workouts", "2 exercises"]);
    assert.equal(recordsPicture({ records, workoutCount: 1, split: null }, "kg", "2026-12-30").date, "30 December 2026");
  });
});

describe("setText", () => {
  it("shows reps alone without a weight", () => {
    assert.equal(setText({ reps: 8, weight: 105 }, "kg"), "105 kg × 8");
    assert.equal(setText({ reps: 1, weight: null }, "kg"), "1 rep");
  });
});

describe("fitRows", () => {
  it("keeps full height, then shrinks, then counts the rest", () => {
    assert.deepEqual(fitRows(3, 900, 50, 100), { shown: 3, extra: 0, lines: 3, height: 100 });
    assert.deepEqual(fitRows(15, 900, 50, 100), { shown: 15, extra: 0, lines: 15, height: 60 });
    assert.deepEqual(fitRows(20, 900, 50, 100), { shown: 17, extra: 3, lines: 18, height: 50 });
  });
  it("copes with no rows", () => assert.equal(fitRows(0, 900, 50, 100).height, 0));
});
