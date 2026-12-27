import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { workoutText } from "./workout-notification";

// Local times, like the phone's clock.
const at = (h: number, m: number) => new Date(2026, 11, 28, h, m).getTime();
const session = { id: 1, split: "upper" as const, startedAt: new Date(at(15, 10)).toISOString() };
const rest = { sessionId: 1, endsAt: at(15, 42), totalMs: 120_000 };

describe("workoutText", () => {
  it("says when the workout started", () => {
    assert.deepEqual(workoutText(session, null, at(15, 30)), {
      title: "Upper session",
      body: "Started 15:10",
      timestamp: at(15, 10),
    });
  });
  it("says when a running rest ends", () => {
    assert.deepEqual(workoutText(session, rest, at(15, 40)), {
      title: "Rest ends 15:42",
      body: "Upper · started 15:10",
      timestamp: at(15, 42),
    });
  });
  it("ignores a rest that is over or from another workout", () => {
    assert.equal(workoutText(session, rest, at(15, 42)).title, "Upper session");
    assert.equal(workoutText(session, { ...rest, sessionId: 2 }, at(15, 40)).title, "Upper session");
  });
});
