import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { streakAtRisk, type ActivityDay } from "./streak";

// 2026-12-28 is a Monday.
const today = "2026-12-28";
const day = (date: string, todosCompleted = 0, over: Partial<ActivityDay> = {}): ActivityDay => ({
  date,
  todosCompleted,
  sessionCount: 0,
  isRestDay: false,
  ...over,
});
const past = [day("2026-12-26", 1), day("2026-12-27", 2)];
const none = new Set<number>();

describe("streakAtRisk", () => {
  it("is the streak while nothing is done today", () => {
    assert.equal(streakAtRisk(past, today, none), 2);
    assert.equal(streakAtRisk([...past, day(today)], today, none), 2);
  });
  it("is 0 once a task or a workout counts", () => {
    assert.equal(streakAtRisk([...past, day(today, 1)], today, none), 0);
    assert.equal(streakAtRisk([...past, day(today, 0, { sessionCount: 1 })], today, none), 0);
  });
  it("is 0 on a rest day, by the day's own row or else the schedule", () => {
    assert.equal(streakAtRisk(past, today, new Set([1])), 0);
    assert.equal(streakAtRisk([...past, day(today, 0, { isRestDay: true })], today, none), 0);
    assert.equal(streakAtRisk([...past, day(today)], today, new Set([1])), 2);
  });
  it("is 0 without a streak", () => {
    assert.equal(streakAtRisk([], today, none), 0);
    assert.equal(streakAtRisk([day("2026-12-25", 3)], today, none), 0);
  });
});
