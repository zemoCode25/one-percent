import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DONE_SHOWN_MS, parseStoredRest, restView, shiftRest } from "./rest-timer";
import { REST_LIMITS, parseRestTimes } from "./training";
import { draftFromExercise, formatRestMinutes, minutesToSeconds, secondsToMinutes } from "./workout";

const rest = { sessionId: 7, endsAt: 100_000, totalMs: 90_000 };

describe("restView", () => {
  it("counts down in whole seconds", () => {
    assert.deepEqual(restView(rest, 10_000), { sessionId: 7, phase: "running", left: 90, fraction: 1 });
    assert.equal(restView(rest, 99_999)?.left, 1);
  });
  it("says done for a minute, then goes away", () => {
    assert.equal(restView(rest, 100_000)?.phase, "done");
    assert.equal(restView(rest, 100_000 + DONE_SHOWN_MS - 1)?.phase, "done");
    assert.equal(restView(rest, 100_000 + DONE_SHOWN_MS), null);
    assert.equal(restView(null, 0), null);
  });
});

describe("shiftRest", () => {
  it("adds and removes time, never ending in the past", () => {
    assert.equal(shiftRest(rest, 15, 50_000).endsAt, 115_000);
    assert.equal(shiftRest(rest, -15, 50_000).endsAt, 85_000);
    assert.equal(shiftRest(rest, -15, 95_000).endsAt, 95_000);
  });
  it("keeps the progress bar within its width", () => {
    const longer = shiftRest(rest, 15, 10_000);
    assert.equal(restView(longer, 10_000)?.fraction, 1);
  });
});

describe("parseStoredRest", () => {
  it("ignores anything that isn't a saved rest", () => {
    assert.deepEqual(parseStoredRest(JSON.stringify(rest)), rest);
    for (const raw of [null, "", "nope", "null", "{}", '{"sessionId":7,"endsAt":"x","totalMs":1}']) {
      assert.equal(parseStoredRest(raw), null);
    }
  });
});

describe("parseRestTimes", () => {
  it("accepts a list of exercises with seconds in range", () => {
    assert.deepEqual(parseRestTimes([{ id: 1, seconds: 90 }]), [{ id: 1, seconds: 90 }]);
  });
  it("refuses bad ids, seconds, duplicates and empty lists", () => {
    const [lo, hi] = REST_LIMITS;
    for (const bad of [
      null,
      [],
      [{ id: 0, seconds: 90 }],
      [{ id: 1, seconds: lo - 1 }],
      [{ id: 1, seconds: hi + 1 }],
      [{ id: 1, seconds: 90.5 }],
      [{ id: 1, seconds: 90 }, { id: 1, seconds: 60 }],
    ]) {
      assert.equal(parseRestTimes(bad), null);
    }
  });
});

describe("rest in the set logger", () => {
  const ex = { targetReps: 8, targetWeightKg: 50, defaultRestSeconds: 75 };
  const last = { reps: 6, weightKg: 52.5, restSeconds: 180, toFailure: true };

  it("starts a session from the rest time in Settings, not last time's", () => {
    const draft = draftFromExercise(ex, last);
    assert.deepEqual(draft, { reps: 6, weightKg: 52.5, restMin: 1.25, toFailure: false });
  });
  it("keeps what was used earlier in the same session", () => {
    assert.deepEqual(draftFromExercise(ex, last, { sameSession: true }), {
      reps: 6,
      weightKg: 52.5,
      restMin: 3,
      toFailure: true,
    });
  });
  it("keeps 15-second steps exact in minutes", () => {
    for (let s = REST_LIMITS[0]; s <= REST_LIMITS[1]; s += 15) assert.equal(minutesToSeconds(secondsToMinutes(s)), s);
    assert.equal(formatRestMinutes(75), "1.25 min rest");
    assert.equal(formatRestMinutes(120), "2 min rest");
  });
});
