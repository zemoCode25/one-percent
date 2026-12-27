import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  applyTodoChange,
  countsToday,
  currentTurn,
  openTurnsForToday,
  openTurnsInRange,
  seriesInfo,
  type DoneTurn,
  type TodoSeries,
} from "./series";

const today = "2026-12-26"; // a Saturday
const task = (over: Partial<TodoSeries> = {}): TodoSeries => ({
  id: 1,
  title: "Read",
  category: "Personal",
  priority: "medium",
  amount: null,
  notes: null,
  firstDate: "2026-12-20",
  dueTime: null,
  startTime: null,
  endTime: null,
  repeat: "daily",
  reminders: [],
  createdDate: "2026-12-20",
  ...over,
});
const bill = (over: Partial<TodoSeries> = {}) =>
  task({ title: "Internet", category: "Bills", amount: 1699, repeat: "monthly", firstDate: "2026-10-04", ...over });
const done = (...dates: string[]): DoneTurn[] => dates.map((date) => ({ date, amount: 1500 }));
const days = (s: TodoSeries, turns: DoneTurn[] = []) => openTurnsForToday(s, turns, today).map((t) => t.dueDate);

describe("repeating tasks", () => {
  it("shows one turn, however many were missed", () => {
    assert.deepEqual(days(task()), [today]);
    assert.deepEqual(days(task({ repeat: "weekly", firstDate: "2026-12-01" })), ["2026-12-22"]);
  });
  it("hides once the turn is done, until the next", () => {
    assert.deepEqual(days(task(), done(today)), []);
    assert.deepEqual(days(task(), done("2026-12-25")), [today]);
  });
  it("waits for its first day and can't be ticked before it", () => {
    const [first] = openTurnsForToday(task({ firstDate: "2026-12-29" }), [], today);
    assert.deepEqual([first.dueDate, first.fixed, countsToday(first, today)], ["2026-12-29", true, false]);
  });
  it("puts the current and later turns on the calendar, not missed ones", () => {
    const turns = openTurnsInRange(task(), [], "2026-12-20", "2026-12-28", today);
    assert.deepEqual(turns.map((t) => [t.dueDate, t.fixed]), [
      ["2026-12-26", false],
      ["2026-12-27", true],
      ["2026-12-28", true],
    ]);
  });
  it("finds a yearly turn from last year", () => {
    assert.equal(currentTurn(task({ repeat: "yearly", firstDate: "2024-12-27" }), today), "2025-12-27");
  });
});

describe("repeating bills", () => {
  it("keeps every unpaid due date", () => {
    assert.deepEqual(days(bill()), ["2026-10-04", "2026-11-04", "2026-12-04"]);
    assert.deepEqual(days(bill(), done("2026-10-04", "2026-11-04")), ["2026-12-04"]);
  });
  it("shows three days early without counting yet", () => {
    assert.deepEqual(days(bill({ firstDate: "2026-12-30" })), []);
    const [soon] = openTurnsForToday(bill({ firstDate: "2026-12-29" }), [], today);
    assert.deepEqual([soon.dueDate, soon.fixed, countsToday(soon, today)], ["2026-12-29", false, false]);
    assert.equal(countsToday({ ...soon, done: true }, today), true);
  });
  it("can be paid early from the calendar, then moves to the next due date", () => {
    const early = bill({ firstDate: "2027-01-04" });
    assert.equal(openTurnsInRange(early, [], "2027-01-01", "2027-01-31", today)[0].fixed, false);
    assert.equal(seriesInfo(early, done("2027-01-04"), "2027-01-04", today).nextDate, "2027-02-04");
  });
  it("remembers what the last one cost, whatever it costs now", () => {
    const info = seriesInfo(bill({ amount: 1899 }), done("2026-10-04", "2026-11-04"), "2026-12-04", today);
    assert.deepEqual(info.lastPaid, { date: "2026-11-04", amount: 1500 });
    assert.equal(info.nextDate, "2026-12-04");
    assert.equal(seriesInfo(bill(), done("2026-11-04"), "2026-10-04", today).lastPaid, null);
  });
});

describe("applyTodoChange", () => {
  it("keeps turns done on earlier days when a repeating task is deleted", () => {
    const [open] = openTurnsForToday(task(), [], today);
    const earlier = { ...open, key: "s1:2026-12-24", done: true, doneDate: "2026-12-24" };
    const paidToday = { ...open, key: "s1:2026-12-25", done: true, doneDate: today };
    const list = applyTodoChange([open, earlier, paidToday], { type: "remove", todo: open }, today);
    assert.deepEqual(list.map((t) => t.key), ["s1:2026-12-24"]);
  });
  it("ticks only the turn that was tapped", () => {
    const list = openTurnsForToday(bill(), [], today);
    const after = applyTodoChange(list, { type: "done", key: list[1].key, done: true }, today);
    assert.deepEqual(after.map((t) => t.done), [false, true, false]);
  });
});
