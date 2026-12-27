import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { untilNextSecond, workoutText, workoutToShow } from "./workout-notification";

// Local times, like the phone's clock.
const at = (h: number, m: number, s = 0) => new Date(2026, 11, 28, h, m, s).getTime();
const session = { id: 1, split: "upper" as const, startedAt: new Date(at(15, 10)).toISOString() };
const rest = { sessionId: 1, endsAt: at(15, 42), totalMs: 120_000 };

describe("workoutToShow", () => {
  const resting = { name: "Upper", startedAt: at(15, 10), restEndsAt: at(15, 42) };
  it("shows a rest at once, with the app open or not", () => {
    assert.deepEqual(workoutToShow(session, rest, at(15, 40), false), resting);
    assert.deepEqual(workoutToShow(session, rest, at(15, 40), true), resting);
  });
  it("shows the session between rests only while the app is away", () => {
    assert.equal(workoutToShow(session, null, at(15, 40), false), null);
    assert.deepEqual(workoutToShow(session, null, at(15, 40), true), { ...resting, restEndsAt: null });
  });
  it("ignores a rest that is over or from another workout", () => {
    assert.equal(workoutToShow(session, rest, at(15, 42), false), null);
    assert.equal(workoutToShow(session, { ...rest, sessionId: 2 }, at(15, 40), false), null);
  });
  it("shows nothing without a workout", () => assert.equal(workoutToShow(null, rest, at(15, 40), true), null));
});

describe("workoutText", () => {
  const workout = { name: "Upper", startedAt: at(15, 10), restEndsAt: null };
  it("says when the workout started", () => {
    assert.deepEqual(workoutText(workout, at(15, 30)), {
      title: "Upper session",
      body: "Started 15:10",
      timestamp: at(15, 10),
    });
  });
  it("counts a rest down and says when it ends", () => {
    const resting = { ...workout, restEndsAt: at(15, 42) };
    assert.deepEqual(workoutText(resting, at(15, 40, 18)), {
      title: "Rest 1:42",
      body: "Upper · next set at 15:42",
      timestamp: at(15, 42),
    });
    assert.equal(workoutText(resting, at(15, 41, 59) + 900).title, "Rest 0:01");
  });
});

describe("untilNextSecond", () => {
  it("wakes when the shown second changes", () => {
    assert.equal(untilNextSecond(10_000, 7_300), 700);
    assert.equal(untilNextSecond(10_000, 7_000), 1000);
  });
});
