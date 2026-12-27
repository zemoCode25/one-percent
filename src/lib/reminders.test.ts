import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseEventInput } from "./event-input";
import {
  keepReminders,
  parseReminders,
  planReminders,
  planStreakChecks,
  reminderBody,
  remindersText,
  type Remindable,
} from "./reminders";
import { parseTodoInput } from "./todo-input";

const manila = "Asia/Manila"; // UTC+8, no clock changes
const newYork = "America/New_York";
const event = (over: Partial<Remindable> = {}): Remindable => ({
  kind: "event",
  id: 1,
  title: "Dentist",
  date: "2026-12-28",
  repeat: "none",
  start: 600,
  end: 660,
  due: false,
  reminders: [10],
  bill: false,
  billAlerts: false,
  ...over,
});
const plan = (item: Remindable, now: string, tz = manila) =>
  planReminders(item, tz, new Date(now)).map((p) => [p.date, p.fireAt.toISOString()]);

describe("planReminders", () => {
  const now = "2026-12-27T12:00:00Z"; // 20:00 in Manila

  it("counts back from the local start", () => {
    assert.deepEqual(plan(event({ reminders: [0, 10, 60] }), now), [
      ["2026-12-28", "2026-12-28T02:00:00.000Z"],
      ["2026-12-28", "2026-12-28T01:50:00.000Z"],
      ["2026-12-28", "2026-12-28T01:00:00.000Z"],
    ]);
  });
  it("skips times already past and days further off than two days", () => {
    assert.deepEqual(plan(event({ reminders: [1440] }), now), []); // was 10:00 this morning
    assert.deepEqual(plan(event({ date: "2026-12-30" }), now), []);
    assert.deepEqual(plan(event({ date: "2026-12-30", reminders: [1440] }), now), [["2026-12-30", "2026-12-29T02:00:00.000Z"]]);
  });
  it("puts '1 day before' in the month before", () => {
    const item = event({ date: "2027-01-01", reminders: [1440] });
    assert.deepEqual(plan(item, "2026-12-30T12:00:00Z"), [["2027-01-01", "2026-12-31T02:00:00.000Z"]]);
  });
  it("counts from 9:00 without a time, and only whole days", () => {
    const item = event({ start: null, end: null, reminders: [0, 10, 1440], date: "2026-12-29" });
    assert.deepEqual(plan(item, now), [
      ["2026-12-29", "2026-12-29T01:00:00.000Z"],
      ["2026-12-29", "2026-12-28T01:00:00.000Z"],
    ]);
  });
  it("covers every turn of a repeat in the window, and no more", () => {
    const daily = event({ date: "2026-12-01", repeat: "daily" });
    assert.deepEqual(plan(daily, now).map(([d]) => d), ["2026-12-28", "2026-12-29"]);
    const weekly = event({ date: "2026-12-21", repeat: "weekly", reminders: [0, 1440] });
    assert.deepEqual(plan(weekly, now).map(([d]) => d), ["2026-12-28"]);
  });
  it("keeps the clock time when the clocks change", () => {
    // New York springs forward on 14 March 2027.
    const item = event({ date: "2027-03-14", reminders: [0, 1440] });
    assert.deepEqual(plan(item, "2027-03-13T12:00:00Z", newYork), [
      ["2027-03-14", "2027-03-14T14:00:00.000Z"],
      ["2027-03-14", "2027-03-13T15:00:00.000Z"],
    ]);
  });
});

describe("bill alerts", () => {
  const now = "2026-12-27T12:00:00Z"; // 20:00 in Manila
  const bill = (over: Partial<Remindable> = {}) =>
    event({ kind: "series", date: "2026-12-29", start: null, end: null, due: true, bill: true, billAlerts: true, reminders: [], ...over });
  const dayBefore = ["2026-12-29", "2026-12-28T01:00:00.000Z"];
  const onTheDay = ["2026-12-29", "2026-12-29T01:00:00.000Z"];

  it("come at 9:00 the day before and on the day, with nothing picked", () => {
    assert.deepEqual(plan(bill(), now).sort(), [dayBefore, onTheDay]);
    assert.deepEqual(plan(bill({ billAlerts: false }), now), []);
  });
  it("don't repeat the ones picked, and don't move with a due time", () => {
    assert.deepEqual(plan(bill({ reminders: [0, 1440] }), now).sort(), [dayBefore, onTheDay]);
    assert.deepEqual(plan(bill({ start: 1020, reminders: [60] }), now).sort(), [
      dayBefore,
      onTheDay,
      ["2026-12-29", "2026-12-29T08:00:00.000Z"],
    ]);
  });
});

describe("planStreakChecks", () => {
  const checks = (now: string, tz = manila) => planStreakChecks(tz, new Date(now)).map((p) => [p.date, p.fireAt.toISOString()]);
  it("is at 20:00 local on the next two evenings", () => {
    assert.deepEqual(checks("2026-12-27T11:59:00Z"), [
      ["2026-12-27", "2026-12-27T12:00:00.000Z"],
      ["2026-12-28", "2026-12-28T12:00:00.000Z"],
    ]);
    assert.deepEqual(checks("2026-12-27T20:00:00Z", newYork), [
      ["2026-12-27", "2026-12-28T01:00:00.000Z"],
      ["2026-12-28", "2026-12-29T01:00:00.000Z"],
    ]);
  });
  it("leaves out tonight's once it's past", () => {
    assert.deepEqual(checks("2026-12-27T12:00:00Z").map(([d]) => d), ["2026-12-28", "2026-12-29"]);
  });
});

describe("reminder text", () => {
  const at = (iso: string, over: Partial<Remindable> = {}) => reminderBody(event(over), "2026-12-28", manila, new Date(iso));
  it("says how long is left when it's sent", () => {
    assert.equal(at("2026-12-28T01:50:04Z"), "In 10 min · 10:00–11:00");
    assert.equal(at("2026-12-28T01:00:01Z"), "In 1 hr · 10:00–11:00");
    assert.equal(at("2026-12-28T02:00:02Z"), "Now · 10:00–11:00");
    assert.equal(at("2026-12-27T02:00:00Z"), "Tomorrow · 10:00–11:00");
    assert.equal(at("2026-12-28T02:05:00Z", { due: true, end: null }), "Due 10:00");
  });
  it("handles things without a time", () => {
    const untimed = { start: null, end: null };
    assert.equal(at("2026-12-28T01:00:00Z", untimed), "Today");
    assert.equal(at("2026-12-27T01:00:00Z", { ...untimed, due: true }), "Due tomorrow");
  });
  it("lists them for the details sheet", () => {
    assert.equal(remindersText([0, 10, 1440], true), "At start, 10 min before, 1 day before");
    assert.equal(remindersText([1440], false), "Day before, 9:00");
    assert.equal(remindersText([10], false), null);
  });
});

describe("reminders from forms", () => {
  const form = (o: Record<string, string>) => {
    const f = new FormData();
    for (const [k, v] of Object.entries(o)) f.set(k, v);
    return f;
  };
  it("sorts, removes repeats and refuses anything not offered", () => {
    assert.deepEqual(parseReminders("60,10,10", true), [10, 60]);
    assert.deepEqual(parseReminders("", true), []);
    assert.equal(parseReminders("7", true), null);
    assert.equal(parseReminders("10,abc", true), null);
    assert.deepEqual(keepReminders([10, 1440], false), [1440]);
  });
  it("needs a due date on a task, and a time for minutes", () => {
    const task = (o: Record<string, string>) => {
      const r = parseTodoInput(form({ title: "Rent", reminders: "10,1440", ...o }));
      return r.ok ? r.value.reminders : r.error;
    };
    assert.deepEqual(task({}), []);
    assert.deepEqual(task({ dueDate: "2026-12-28" }), [1440]);
    assert.deepEqual(task({ dueDate: "2026-12-28", dueTime: "17:00" }), [10, 1440]);
  });
  it("reads an event's", () => {
    const r = parseEventInput(form({ title: "Gym", date: "2026-12-28", startTime: "10:00", endTime: "11:00", reminders: "0,30" }));
    assert.deepEqual(r.ok && r.value.reminders, [0, 30]);
  });
});
