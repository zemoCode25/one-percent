import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { addDays } from "./day";
import { occursOn, type Repeat } from "./repeat";

const hits = (date: string, repeat: Repeat, from: string, days: number) =>
  Array.from({ length: days }, (_, i) => addDays(from, i)).filter((d) => occursOn({ date, repeat }, d));

describe("occursOn", () => {
  it("repeats every two weeks across a year end and 29 February", () => {
    assert.deepEqual(hits("2026-12-24", "biweekly", "2026-12-01", 60), ["2026-12-24", "2027-01-07", "2027-01-21"]);
    assert.deepEqual(hits("2028-02-20", "biweekly", "2028-02-01", 45), ["2028-02-20", "2028-03-05"]);
  });
  it("keeps the 31st, using the last day of shorter months", () => {
    assert.deepEqual(hits("2027-01-31", "monthly", "2027-01-01", 160), [
      "2027-01-31",
      "2027-02-28",
      "2027-03-31",
      "2027-04-30",
      "2027-05-31",
    ]);
    assert.deepEqual(hits("2028-01-30", "monthly", "2028-02-01", 60), ["2028-02-29", "2028-03-30"]);
  });
  it("repeats yearly, moving 29 February to the 28th in other years", () => {
    assert.deepEqual(hits("2028-02-29", "yearly", "2028-01-01", 1600), [
      "2028-02-29",
      "2029-02-28",
      "2030-02-28",
      "2031-02-28",
      "2032-02-29",
    ]);
  });
  it("never happens before its first day", () => {
    for (const repeat of ["daily", "weekly", "biweekly", "monthly", "yearly"] as const) {
      assert.deepEqual(hits("2026-12-24", repeat, "2025-12-01", 388), [], repeat);
    }
  });
});
