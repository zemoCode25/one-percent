import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { localDate, shouldRefreshDay } from "./day";

const TZ = "Asia/Manila"; // UTC+8, so local midnight is 16:00 UTC
type Check = Parameters<typeof shouldRefreshDay>[0];

/** Whether data loaded at one instant needs refetching at another. */
const stale = (loadedAt: string, at: string, over: Partial<Check> = {}, timeZone = TZ) =>
  shouldRefreshDay({
    loadedDay: localDate(timeZone, new Date(loadedAt)),
    today: localDate(timeZone, new Date(at)),
    visible: true,
    offline: false,
    refreshing: false,
    sinceLastTry: Infinity,
    ...over,
  });

describe("refreshing when the day changes", () => {
  it("waits for midnight in the app's timezone, not UTC's", () => {
    assert.equal(stale("2026-12-25T10:00:00Z", "2026-12-25T15:59:59Z"), false);
    assert.equal(stale("2026-12-25T10:00:00Z", "2026-12-25T16:00:00Z"), true);
    assert.equal(stale("2026-12-25T17:00:00Z", "2026-12-26T01:00:00Z"), false); // UTC's midnight
    assert.equal(stale("2026-12-25T10:00:00Z", "2026-12-25T16:00:00Z", {}, "America/New_York"), false);
  });
  it("notices month ends, year ends and 29 February", () => {
    assert.equal(stale("2026-11-30T15:00:00Z", "2026-11-30T16:00:00Z"), true);
    assert.equal(stale("2026-12-31T15:00:00Z", "2026-12-31T16:00:00Z"), true);
    assert.equal(stale("2028-02-28T15:00:00Z", "2028-02-28T16:00:00Z"), true); // the 29th
    assert.equal(stale("2028-02-29T15:00:00Z", "2028-02-29T16:00:00Z"), true); // 1 March
  });
  it("waits in the background, then refreshes on coming back, even days later", () => {
    assert.equal(stale("2026-12-25T10:00:00Z", "2026-12-25T16:00:00Z", { visible: false }), false);
    assert.equal(stale("2026-12-25T10:00:00Z", "2026-12-28T01:00:00Z"), true);
    assert.equal(stale("2026-12-25T10:00:00Z", "2026-12-25T11:00:00Z"), false); // same day
  });
  it("leaves offline and running refreshes alone, and spaces out retries", () => {
    const [before, after] = ["2026-12-25T15:59:00Z", "2026-12-25T16:01:00Z"];
    assert.equal(stale(before, after, { offline: true }), false);
    assert.equal(stale(before, after, { refreshing: true }), false);
    assert.equal(stale(before, after, { sinceLastTry: 15_000 }), false);
    assert.equal(stale(before, after, { sinceLastTry: 60_000 }), true);
  });
  it("never refreshes for a phone clock that's a day behind", () => {
    assert.equal(stale("2026-12-25T10:00:00Z", "2026-12-24T10:00:00Z"), false);
  });
});
