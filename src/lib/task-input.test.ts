import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatMoney, parseAmount } from "./bills";
import { rowDates } from "./task-style";
import { NO_TIMES, moveFrameStart, taskTimeError, taskTimeText, toggleDue, toggleFrame } from "./task-time";
import { parseTodoInput } from "./todo-input";

const parse = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries({ title: "Task", dueDate: "2026-12-26", ...fields })) f.set(k, v);
  return parseTodoInput(f);
};
const frame = { startTime: "11:30", endTime: "12:15" };

describe("task times", () => {
  it("allows a due time, a timeframe, both or neither", () => {
    for (const t of [NO_TIMES, { ...NO_TIMES, dueTime: "09:00" }, { ...frame, dueTime: null }, { ...frame, dueTime: "12:15" }]) {
      assert.equal(taskTimeError(t), null);
    }
    assert.equal(taskTimeError({ ...frame, dueTime: "12:00" }), "It's due before the timeframe ends.");
    assert.equal(taskTimeError({ dueTime: null, startTime: "10:00", endTime: "10:00" }), "The end has to be after the start.");
    assert.ok(taskTimeError({ dueTime: null, startTime: "10:00", endTime: null }));
  });
  it("fills one in from the other, always valid", () => {
    assert.deepEqual(toggleFrame({ ...NO_TIMES, dueTime: "17:00" }), { startTime: "16:00", endTime: "17:00", dueTime: "17:00" });
    assert.deepEqual(toggleFrame({ ...NO_TIMES, dueTime: "09:00" }, { start: "09:00", end: "10:00" }), {
      startTime: "09:00",
      endTime: "10:00",
      dueTime: "10:00",
    });
    assert.equal(toggleDue({ ...frame, dueTime: null }).dueTime, "12:15");
    for (const dueTime of ["00:00", "00:05", "00:30", "23:59"]) {
      assert.equal(taskTimeError(toggleFrame({ ...NO_TIMES, dueTime })), null, dueTime);
    }
  });
  it("keeps the length when the start moves", () => {
    assert.equal(moveFrameStart({ ...frame, dueTime: null }, "13:00").endTime, "13:45");
    assert.equal(moveFrameStart({ ...frame, dueTime: null }, "23:30").endTime, "23:59");
  });
  it("reads as one line", () => {
    assert.equal(taskTimeText({ ...frame, dueTime: "18:00" }), "11:30–12:15 · due 18:00");
    assert.equal(taskTimeText({ ...NO_TIMES, dueTime: "09:05" }), "Due 9:05");
    assert.equal(taskTimeText(NO_TIMES), null);
  });
});

describe("amounts", () => {
  it("reads typed amounts and leaves empty ones out", () => {
    assert.deepEqual(["1,699", "₱ 640.5", "", "0", ".5"].map(parseAmount), [1699, 640.5, null, null, 0.5]);
    for (const bad of ["abc", "-5", "1.234", "1e9", "999999999", "."]) assert.equal(parseAmount(bad), undefined, bad);
    assert.deepEqual([formatMoney(1699), formatMoney(1899.5)], ["₱1,699", "₱1,899.50"]);
  });
});

describe("parseTodoInput", () => {
  it("keeps an amount for bills only", () => {
    const bill = parse({ category: "Bills", amount: "1,699", repeat: "monthly" });
    assert.ok(bill.ok && bill.value.amount === 1699 && bill.value.repeat === "monthly");
    const other = parse({ category: "Work", amount: "junk" });
    assert.ok(other.ok && other.value.amount === null && other.value.repeat === "none");
    assert.equal(parse({ category: "Bills", amount: "junk" }).ok, false);
  });
  it("drops times and the repeat without a date", () => {
    const r = parse({ dueDate: "", ...frame, dueTime: "18:00", repeat: "daily" });
    assert.ok(r.ok);
    assert.deepEqual([r.value.startTime, r.value.endTime, r.value.dueTime, r.value.repeat], [null, null, null, "none"]);
  });
  it("rejects times that disagree, unknown repeats and mistyped years", () => {
    assert.equal(parse({ ...frame, dueTime: "12:00" }).ok, false);
    assert.equal(parse({ startTime: "10:00" }).ok, false);
    assert.equal(parse({ repeat: "hourly" }).ok, false);
    assert.equal(parse({ repeat: "daily", dueDate: "0026-12-26" }).ok, false);
  });
});

describe("rowDates", () => {
  const today = "2026-12-26";
  const row = (over: Partial<Parameters<typeof rowDates>[0]> = {}) =>
    rowDates({ category: null, createdDate: "2026-12-24", done: false, dueDate: today, series: null, ...NO_TIMES, ...over }, today);
  it("says when it's due", () => {
    assert.deepEqual(row(), { age: "2d ago", due: { text: "Due today", tone: "soon" } });
    assert.equal(row({ dueTime: "17:00" }).due?.text, "Due 17:00");
    assert.equal(row({ dueTime: "09:00", dueDate: "2026-12-27" }).due?.text, "Tomorrow 9:00");
    assert.deepEqual(row({ ...frame, dueTime: "18:00" }), { age: null, due: { text: "11:30–12:15 · due 18:00", tone: "soon" } });
    assert.equal(row({ dueDate: "2026-12-20" }).due?.text, "Overdue");
    assert.equal(row({ dueDate: null }).due, null);
  });
  it("names the date of a late bill, and says Paid", () => {
    assert.deepEqual(row({ category: "Bills", dueDate: "2026-12-04" }), { age: null, due: { text: "Overdue · Fri 4 Dec", tone: "overdue" } });
    assert.equal(row({ category: "Bills", done: true }).due?.text, "Paid");
  });
});
