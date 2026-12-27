import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseEventInput } from "./event-input";
import { parseTodoInput } from "./todo-input";

const form = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};
const good = { title: " Dentist ", date: "2028-02-29", startTime: "09:00", endTime: "23:59", repeat: "weekly", color: "mist" };
const parse = (over: Record<string, string> = {}) => parseEventInput(form({ ...good, ...over }));

describe("parseEventInput", () => {
  it("accepts a full event and trims it", () => {
    assert.deepEqual(parse(), {
      ok: true,
      value: {
        title: "Dentist",
        notes: null,
        date: "2028-02-29",
        startTime: "09:00",
        endTime: "23:59",
        repeat: "weekly",
        color: "mist",
        reminders: [],
      },
    });
  });
  it("treats two empty times as all day and drops seconds", () => {
    const allDay = parse({ startTime: "", endTime: "" });
    assert.ok(allDay.ok && allDay.value.startTime === null && allDay.value.endTime === null);
    const seconds = parse({ startTime: "09:00:00", endTime: "10:00:00" });
    assert.ok(seconds.ok && seconds.value.endTime === "10:00");
  });
  it("rejects what the form shouldn't send", () => {
    const bad: Record<string, string>[] = [
      { title: "  " },
      { title: "x".repeat(201) },
      { date: "2027-02-29" },
      { date: "" },
      { startTime: "09:00", endTime: "" },
      { startTime: "09:00", endTime: "09:00" },
      { startTime: "10:00", endTime: "09:00" },
      { startTime: "09:00", endTime: "24:00" },
      { startTime: "9am", endTime: "10am" },
      { repeat: "hourly" },
      { color: "red" },
      { notes: "x".repeat(2001) },
    ];
    for (const over of bad) assert.equal(parse(over).ok, false, JSON.stringify(over).slice(0, 60));
  });
});

describe("parseTodoInput due time", () => {
  const due = (dueDate: string, dueTime: string) => parseTodoInput(form({ title: "Task", dueDate, dueTime }));
  it("keeps a time with a date and drops it without one", () => {
    const timed = due("2026-12-24", "17:00:00");
    assert.ok(timed.ok && timed.value.dueTime === "17:00");
    const undated = due("", "17:00");
    assert.ok(undated.ok && undated.value.dueTime === null);
    const untimed = due("2026-12-24", "");
    assert.ok(untimed.ok && untimed.value.dueTime === null);
  });
  it("rejects a time that isn't one", () => {
    assert.equal(due("2026-12-24", "25:00").ok, false);
  });
});
