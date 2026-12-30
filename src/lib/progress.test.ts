import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { addDays } from "./day";
import {
  buildExerciseProgression,
  buildRecords,
  buildTaskBreakdown,
  buildTaskTrend,
  buildTrainingWeeks,
  buildWeekdayAverages,
  buildWorkoutHistory,
  groupByMonth,
  oneRepMaxKg,
  progressionStats,
  TASK_TREND_RANGES,
  type FinishedSession,
  type SessionSet,
  type TaskTrendRange,
} from "./progress";
import type { ExerciseInfo } from "./training";

// 2026-12-30 is a Wednesday.
const today = "2026-12-30";
const done = (date: string, todosCompleted: number) => ({ date, todosCompleted });

const exercise = (id: number, name: string): ExerciseInfo => ({
  id,
  name,
  group: "upper",
  section: "push",
  tracksWeight: true,
  defaultRestSeconds: 120,
  targetSets: 2,
  targetReps: 8,
  targetWeightKg: 50,
  weightStepKg: 2.5,
});
const press = exercise(1, "Press");
const row = exercise(2, "Row");
const set = (exerciseId: number, weightKg: number | null, reps: number): SessionSet => ({ exerciseId, weightKg, reps });
const session = (id: number, date: string, sets: SessionSet[]): FinishedSession => ({
  id,
  date,
  split: "upper",
  minutes: 40,
  sets,
});

describe("buildTaskTrend", () => {
  it("covers each range up to today and counts every task once", () => {
    const rows = Array.from({ length: 371 }, (_, i) => done(addDays(today, -i), 1));
    for (const range of Object.keys(TASK_TREND_RANGES) as TaskTrendRange[]) {
      const { days, bucketDays } = TASK_TREND_RANGES[range];
      const trend = buildTaskTrend(rows, today, range);
      assert.equal(trend.points.length, days / bucketDays, range);
      assert.equal(trend.total, days, range);
      assert.equal(trend.activeDays, days, range);
      assert.equal(addDays(trend.points.at(-1)!.date, bucketDays - 1), today, range);
    }
  });
  it("compares with the same length of time before, but not for a year", () => {
    const rows = [done(today, 5), done(addDays(today, -6), 1), done(addDays(today, -7), 2), done(addDays(today, -13), 1), done(addDays(today, -14), 9)];
    assert.equal(buildTaskTrend(rows, today, "week").delta, 3);
    assert.equal(buildTaskTrend([...rows, done(addDays(today, -365), 4)], today, "year").delta, null);
    assert.equal(buildTaskTrend([done(today, 5)], today, "week").delta, null);
  });
  it("labels days and weeks", () => {
    assert.equal(buildTaskTrend([], today, "week").points.at(-1)!.label, "Today");
    assert.equal(buildTaskTrend([], today, "quarter").points.at(-1)!.label, "24 Dec – today");
    assert.equal(buildTaskTrend([], today, "quarter").points.at(-2)!.label, "17 Dec – 23 Dec");
  });
});

describe("buildWeekdayAverages", () => {
  it("averages per weekday, Monday first, without today", () => {
    // Two weeks: 16 to 29 December. Mondays are the 21st and 28th.
    const rows = [done("2026-12-16", 1), done("2026-12-21", 4), done("2026-12-28", 3), done(today, 50)];
    const result = buildWeekdayAverages(rows, today)!;
    assert.deepEqual(result.days.map((d) => d.average), [3.5, 0, 0.5, 0, 0, 0, 0]);
    assert.equal(result.days[0].label, "Mon");
    assert.equal(result.bestDow, 1);
  });
  it("names no best day on a tie", () => {
    assert.equal(buildWeekdayAverages([done("2026-12-14", 2), done("2026-12-15", 2)], today)!.bestDow, null);
  });
  it("needs two weeks and a finished task", () => {
    assert.equal(buildWeekdayAverages([done("2026-12-17", 3)], today), null);
    assert.equal(buildWeekdayAverages([done("2026-12-01", 0)], today), null);
    assert.equal(buildWeekdayAverages([], today), null);
  });
});

describe("buildTaskBreakdown", () => {
  const task = (category: string | null, dueDate: string | null = null, doneDate = today) => ({ category, dueDate, doneDate });
  it("groups spellings of a category and sorts by count", () => {
    const { categories, total } = buildTaskBreakdown([task("Work"), task("Health"), task(" work "), task(null)]);
    assert.equal(total, 4);
    assert.deepEqual(categories, [
      { name: "Work", count: 2 },
      { name: "Health", count: 1 },
      { name: "No category", count: 1 },
    ]);
  });
  it("folds the rest into one row, but not a single one", () => {
    const names = ["a", "b", "c", "d", "e", "f", "g"];
    assert.equal(buildTaskBreakdown(names.slice(0, 6).map((n) => task(n))).categories.at(-1)!.name, "f");
    const { categories } = buildTaskBreakdown(names.map((n) => task(n)));
    assert.equal(categories.length, 6);
    assert.deepEqual(categories.at(-1), { name: "Everything else", count: 2 });
  });
  it("counts tasks done by their due day as on time", () => {
    const { withDueDate, onTime } = buildTaskBreakdown([task("a", today), task("a", "2026-12-31"), task("a", "2026-12-29"), task("a")]);
    assert.deepEqual([onTime, withDueDate], [2, 3]);
  });
});

describe("buildTrainingWeeks", () => {
  const sessions = [
    session(1, "2026-12-22", [set(1, 50, 10), set(1, null, 12)]), // last Tuesday
    session(2, "2026-12-24", [set(1, 50, 10)]), // last Thursday, after today's weekday
    session(3, "2026-12-28", [set(1, 60, 10), set(2, 20, 5)]),
  ];
  it("adds up each week, Monday to Sunday", () => {
    const { weeks } = buildTrainingWeeks(sessions, today, "kg");
    assert.equal(weeks.length, 12);
    assert.deepEqual(weeks.at(-1), { start: "2026-12-28", label: "28 Dec", volume: 700, sets: 2, workouts: 1 });
    assert.deepEqual(weeks.at(-2), { start: "2026-12-21", label: "21 Dec", volume: 1000, sets: 3, workouts: 2 });
  });
  it("compares with last week up to the same weekday", () => {
    assert.deepEqual(buildTrainingWeeks(sessions, today, "kg").lastWeekByNow, { volume: 500, sets: 2, workouts: 1 });
    assert.equal(buildTrainingWeeks(sessions.slice(1), today, "kg").lastWeekByNow, null);
  });
  it("shows volume in pounds", () => {
    assert.equal(buildTrainingWeeks([session(1, today, [set(1, 45.359237, 10)])], today, "lb").weeks.at(-1)!.volume, 1000);
  });
});

describe("buildExerciseProgression", () => {
  const sessions = [
    session(1, "2025-12-01", [set(1, 200, 1)]), // over a year ago
    session(2, "2026-12-21", [set(1, 50, 8), set(1, 50, 9), set(1, 45, 20), set(1, null, 30)]),
    session(3, "2026-12-28", [set(1, 55, 6)]),
  ];
  const { pointsById, defaultExerciseId } = buildExerciseProgression(sessions, [row, press], "kg", today);
  it("keeps a point per session from the last year", () => {
    assert.deepEqual(pointsById[2], []);
    assert.deepEqual(pointsById[1].map((p) => p.date), ["2026-12-21", "2026-12-28"]);
    assert.deepEqual(pointsById[1][0], { date: "2026-12-21", weight: 50, reps: 9, oneRepMax: 75, volume: 1750, sets: 3 });
  });
  it("opens on the first exercise with sessions", () => assert.equal(defaultExerciseId, 1));
  it("finds the best and the change per metric", () => {
    assert.deepEqual(progressionStats(pointsById[1], "weight"), { best: pointsById[1][1], delta: 5 });
    assert.deepEqual(progressionStats(pointsById[1], "volume"), { best: pointsById[1][0], delta: -1420 });
    assert.deepEqual(progressionStats([], "weight"), { best: null, delta: null });
  });
  it("estimates one rep at its own weight", () => {
    assert.equal(oneRepMaxKg(100, 1), 100);
    assert.equal(oneRepMaxKg(90, 10), 120);
  });
});

describe("buildRecords", () => {
  const sessions = [
    session(1, "2025-11-03", [set(1, 50, 8), set(2, 30, 8)]),
    session(2, "2026-12-21", [set(1, 50, 8), set(2, 30, 10)]), // Row: more reps
    session(3, "2026-12-28", [set(1, 52.5, 6), set(1, 55, 3), set(2, 27.5, 12)]), // Press: heavier
  ];
  const { records, bySession } = buildRecords(sessions, [press, row], "kg", today);
  it("keeps each exercise's best, latest first, with what it added", () => {
    assert.deepEqual(records.map((r) => [r.name, r.weight, r.reps, r.label]), [
      ["Press", 55, 3, "28 Dec"],
      ["Row", 30, 10, "21 Dec"],
    ]);
    assert.deepEqual(records.map((r) => r.gain), [{ weight: 5, reps: -5 }, { weight: 0, reps: 2 }]);
  });
  it("marks one record per exercise and session, and none for a first session", () => {
    assert.deepEqual([...bySession].map(([id, exercises]) => [id, ...exercises]), [[2, 2], [3, 1]]);
  });
  it("matching a record isn't a new one, and a first mark isn't new", () => {
    const [mark] = buildRecords(sessions.slice(0, 2), [press], "kg", today).records;
    assert.deepEqual([mark.date, mark.label, mark.gain, mark.isNew], ["2025-11-03", "3 Nov 2025", null, false]);
    assert.equal(buildRecords([session(1, today, [set(1, 50, 8)])], [press], "kg", today).records[0].isNew, false);
  });
});

describe("buildWorkoutHistory", () => {
  it("lists the latest first, with sets in the order they were logged", () => {
    const [latest, older] = buildWorkoutHistory(
      [session(1, "2025-12-30", []), session(2, "2026-12-28", [set(2, 20, 5), set(1, 50, 8), set(2, null, 6)])],
      [press, row],
      "kg",
      today,
      new Map([[2, new Set([1])]]),
    );
    assert.equal(older.label, "Tue 30 Dec 2025");
    assert.deepEqual(latest, {
      id: 2,
      date: "2026-12-28",
      label: "Mon 28 Dec",
      split: "upper",
      minutes: 40,
      setCount: 3,
      volume: 500,
      records: 1,
      exercises: [
        { id: 2, name: "Row", record: false, sets: [{ reps: 5, weight: 20 }, { reps: 6, weight: null }] },
        { id: 1, name: "Press", record: true, sets: [{ reps: 8, weight: 50 }] },
      ],
    });
  });
  it("groups by month, with the year when it isn't this one", () => {
    const dates = ["2025-12-30", "2026-11-30", "2026-12-01", "2026-12-28"];
    const history = buildWorkoutHistory(dates.map((d, i) => session(i, d, [])), [], "kg", today, new Map());
    assert.deepEqual(groupByMonth(history, today).map((m) => [m.label, m.workouts.length]), [
      ["December", 2],
      ["November", 1],
      ["December 2025", 1],
    ]);
  });
});
