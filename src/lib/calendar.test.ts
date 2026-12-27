import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  calendarHeading,
  defaultEnd,
  fromMinutes,
  itemPhase,
  itemsForDay,
  layoutDay,
  loadWindow,
  isLoaded,
  monthGrid,
  nextSlot,
  parseCalendarParams,
  relativeDay,
  shiftMonth,
  stepDate,
  toHM,
  toMinutes,
  untilLabel,
  upNext,
  VIEWS,
  viewRange,
  weekOf,
  type CalendarData,
  type CalendarEvent,
  type TimedItem,
} from "./calendar";
import { addDays, dayOfWeek, localMinutes } from "./day";
import { occursOn } from "./repeat";
import type { TodayTodo } from "./todos";

const event = (over: Partial<CalendarEvent> = {}): CalendarEvent => ({
  id: 1,
  title: "Event",
  notes: null,
  date: "2026-12-24",
  startTime: "09:00",
  endTime: "10:00",
  repeat: "none",
  color: "sage",
  reminders: [],
  ...over,
});
const todo = (over: Partial<TodayTodo> = {}): TodayTodo => ({
  key: `t${over.id ?? 1}`,
  id: 1,
  series: null,
  amount: null,
  startTime: null,
  endTime: null,
  fixed: false,
  title: "Task",
  category: null,
  priority: "medium",
  dueDate: "2026-12-24",
  dueTime: null,
  notes: null,
  reminders: [],
  done: false,
  doneDate: null,
  createdDate: "2026-12-20",
  ...over,
});
// Sunday first: rest, upper, lower, upper, rest, upper, lower.
const data = (over: Partial<CalendarData> = {}): CalendarData => ({
  from: "2026-11-30",
  to: "2027-01-20",
  events: [],
  todos: [],
  sessions: [],
  schedule: [null, "upper", "lower", "upper", null, "upper", "lower"],
  ...over,
});
const now = { today: "2026-12-24", minute: 600 }; // a Thursday, 10:00
const box = (start: string, end: string, id = 1): TimedItem => ({
  kind: "event",
  key: `event:${id}`,
  date: "2026-12-24",
  title: "Box",
  start: toMinutes(start),
  end: toMinutes(end),
  event: event({ id }),
});
const next = (items: TimedItem[], minute: number) => {
  const found = upNext(items, minute);
  return found && [found.item.key, found.state];
};
const shape = (items: TimedItem[]) => layoutDay(items).map((b) => [b.col, b.cols, b.span]);

describe("repeating events", () => {
  it("shows a one-off event on its day only", () => {
    assert.equal(occursOn(event(), "2026-12-24"), true);
    assert.equal(occursOn(event(), "2026-12-25"), false);
    assert.equal(occursOn(event(), "2026-12-17"), false);
  });
  it("repeats daily from its first day, never before", () => {
    const daily = event({ repeat: "daily" });
    assert.equal(occursOn(daily, "2026-12-23"), false);
    assert.equal(occursOn(daily, "2026-12-24"), true);
    assert.equal(occursOn(daily, "2027-03-01"), true);
  });
  it("repeats weekly on the weekday it starts, across a year end", () => {
    const weekly = event({ date: "2026-12-23", repeat: "weekly" }); // a Wednesday
    const hits = Array.from({ length: 28 }, (_, i) => addDays("2026-12-14", i)).filter((d) => occursOn(weekly, d));
    assert.deepEqual(hits, ["2026-12-23", "2026-12-30", "2027-01-06"]);
  });
  it("keeps weekly repeats right through 29 February", () => {
    const weekly = event({ date: "2028-02-22", repeat: "weekly" });
    assert.equal(occursOn(weekly, "2028-02-29"), true);
    assert.equal(occursOn(weekly, "2028-03-07"), true);
    assert.equal(occursOn(weekly, "2028-03-06"), false);
  });
});

describe("itemsForDay", () => {
  it("separates all-day from timed, sorted by start", () => {
    const day = itemsForDay(
      data({
        events: [event({ id: 1, startTime: "15:00", endTime: "16:00" }), event({ id: 2, startTime: null, endTime: null })],
        todos: [todo({ id: 3 }), todo({ id: 4, dueTime: "08:00" }), todo({ id: 5, dueDate: "2026-12-25" })],
      }),
      "2026-12-24",
      now,
    );
    assert.deepEqual(day.allDay.map((i) => i.key), ["split:2026-12-24", "event:2:2026-12-24", "task:t3"]);
    assert.deepEqual(day.timed.map((i) => i.key), ["task:t4", "event:1:2026-12-24"]);
    assert.equal(day.timed[0].end, 510);
  });
  it("shows the scheduled split today and later, and only logged sessions in the past", () => {
    const sessions: CalendarData["sessions"] = [
      { id: 9, date: "2026-12-22", split: "lower", active: false, start: 420, end: 462 },
    ];
    const past = itemsForDay(data({ sessions }), "2026-12-22", now);
    assert.deepEqual([past.allDay.length, past.timed.map((i) => i.title)], [0, ["Lower session"]]);
    const missed = itemsForDay(data(), "2026-12-21", now);
    assert.deepEqual([missed.allDay.length, missed.timed.length], [0, 0]);
    assert.equal(itemsForDay(data(), "2026-12-24", now).allDay[0].title, "Rest day");
    assert.equal(itemsForDay(data(), "2026-12-25", now).allDay[0].title, "Upper day");
  });
  it("grows a running session to now", () => {
    const sessions: CalendarData["sessions"] = [
      { id: 9, date: "2026-12-24", split: "upper", active: true, start: 580, end: null },
    ];
    const { timed } = itemsForDay(data({ sessions }), "2026-12-24", now);
    assert.deepEqual([timed[0].start, timed[0].end, itemPhase(timed[0], now)], [580, 600, "live"]);
  });
  it("marks events past or live, but leaves tasks alone", () => {
    const at = (start: string, end: string) => itemPhase(box(start, end), now);
    assert.deepEqual([at("09:00", "10:00"), at("10:00", "11:00"), at("10:01", "11:00")], ["past", "live", null]);
    const { timed } = itemsForDay(data({ todos: [todo({ dueTime: "07:00" })] }), "2026-12-24", now);
    assert.equal(itemPhase(timed[0], now), null);
  });
});

describe("layoutDay", () => {
  it("gives back-to-back events the full width", () => {
    assert.deepEqual(shape([box("09:00", "10:00"), box("10:00", "11:00")]), [[0, 1, 1], [0, 1, 1]]);
  });
  it("puts three overlapping events in three columns", () => {
    assert.deepEqual(shape([box("09:00", "11:00"), box("09:30", "11:00"), box("10:00", "11:00")]), [
      [0, 3, 1],
      [1, 3, 1],
      [2, 3, 1],
    ]);
  });
  it("reuses a freed column and stretches into columns that stay free", () => {
    // The last one overlaps only the second, so it takes column 0; the fourth
    // starts after the third ends and can widen over it.
    assert.deepEqual(
      shape([box("09:00", "12:00"), box("09:00", "10:00"), box("09:00", "09:30"), box("10:00", "11:00")]),
      [
        [0, 3, 1],
        [1, 3, 1],
        [2, 3, 1],
        [1, 3, 2],
      ],
    );
  });
  it("never overlaps two boxes on screen, whatever the input", () => {
    let seed = 7;
    const rand = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    for (let run = 0; run < 200; run++) {
      const items = Array.from({ length: 1 + rand(12) }, (_, id) => {
        const start = rand(1430);
        return { ...box("00:00", "00:01", id), start, end: Math.min(1439, start + 1 + rand(180)) };
      }).sort((a, b) => a.start - b.start || b.end - a.end);
      const boxes = layoutDay(items);
      for (const a of boxes) {
        assert.ok(a.col + a.span <= a.cols && a.bottom <= 1440);
        for (const b of boxes) {
          if (a === b || a.top >= b.bottom || b.top >= a.bottom) continue;
          const [al, ar] = [a.col / a.cols, (a.col + a.span) / a.cols];
          const [bl, br] = [b.col / b.cols, (b.col + b.span) / b.cols];
          assert.ok(ar <= bl + 1e-9 || br <= al + 1e-9, `run ${run}`);
        }
      }
    }
  });
  it("keeps short and late events readable inside the day", () => {
    const [short] = layoutDay([box("09:00", "09:05")]);
    assert.equal(short.bottom - short.top, 25);
    const [late] = layoutDay([box("23:50", "23:59")]);
    assert.deepEqual([late.top, late.bottom], [1415, 1440]);
  });
});

describe("dates and views", () => {
  it("builds Monday-first months of 4, 5 and 6 weeks", () => {
    for (const [month, weeks] of [["2027-02-10", 4], ["2026-12-24", 5], ["2026-08-15", 6], ["2028-02-29", 5]] as const) {
      const days = monthGrid(month);
      assert.equal(days.length, weeks * 7, month);
      assert.equal(dayOfWeek(days[0]), 1);
      assert.ok(days.includes(`${month.slice(0, 7)}-01`));
      assert.ok(days.includes(addDays(shiftMonth(month, 1), -1)));
    }
  });
  it("steps each view, including from the 31st", () => {
    assert.equal(stepDate("day", "2026-12-31", 1), "2027-01-01");
    assert.equal(stepDate("3day", "2026-12-31", 1), "2027-01-03");
    assert.equal(stepDate("list", "2026-12-31", -1), "2026-12-24");
    assert.equal(stepDate("month", "2027-01-31", 1), "2027-02-01");
    assert.equal(stepDate("month", "2027-01-31", -1), "2026-12-01");
  });
  it("loads enough for every view of the chosen day", () => {
    for (let i = 0; i < 400; i++) {
      const date = addDays("2027-12-01", i);
      for (const view of VIEWS) assert.ok(isLoaded(loadWindow(date), view, date), `${view} ${date}`);
    }
    assert.equal(isLoaded(loadWindow("2026-12-24"), "month", "2027-02-01"), false);
  });
  it("puts Sunday at the end of its week", () => {
    assert.deepEqual([weekOf("2026-12-27")[0], weekOf("2026-12-27")[6]], ["2026-12-21", "2026-12-27"]);
    assert.deepEqual(viewRange("3day", "2026-12-27"), { from: "2026-12-21", to: "2026-12-29" });
  });
  it("falls back to Day and today for bad links", () => {
    const today = "2026-12-24";
    assert.deepEqual(parseCalendarParams({ view: "month", date: "2027-01-02" }, today), { view: "month", date: "2027-01-02" });
    for (const date of ["2026-02-30", "2027-02-29", "nope", "", undefined, null, [], "9999-01-01"]) {
      assert.deepEqual(parseCalendarParams({ view: "week", date }, today), { view: "day", date: today });
    }
    assert.equal(parseCalendarParams({ date: "2028-02-29" }, today).date, "2028-02-29");
  });
  it("lands on the same loaded day on the server and in the browser, whatever the link repeats", () => {
    const today = "2026-12-24";
    // What Next gives a page: a string, or an array when a parameter repeats.
    const onServer = (query: URLSearchParams, name: string) => {
      const all = query.getAll(name);
      return all.length > 1 ? all : all[0];
    };
    for (const [link, view, date] of [
      ["date=2027-06-01&date=2027-06-02", "day", "2027-06-01"],
      ["view=month&view=list&date=2027-06-01", "month", "2027-06-01"],
      ["view=nope&view=list", "day", today],
      ["date=nope&date=2027-06-02", "day", today],
      ["date=&date=2027-06-02&view=list", "list", today],
      ["", "day", today],
    ]) {
      const query = new URLSearchParams(link);
      const server = parseCalendarParams({ view: onServer(query, "view"), date: onServer(query, "date") }, today);
      const browser = parseCalendarParams({ view: query.get("view"), date: query.get("date") }, today);
      assert.deepEqual(server, { view, date }, link);
      assert.deepEqual(browser, server, link);
      assert.ok(isLoaded(loadWindow(server.date), browser.view, browser.date), link);
    }
  });
  it("writes headings that cross months and years", () => {
    assert.deepEqual(calendarHeading("day", "2026-12-24", "2026-12-24"), { eyebrow: "Today · December 2026", title: "Thu 24" });
    assert.equal(calendarHeading("3day", "2026-12-30", "2026-12-24").title, "30–1 Jan");
    assert.equal(calendarHeading("list", "2026-12-25", "2026-12-24").eyebrow, "From tomorrow");
    assert.equal(relativeDay("2026-12-31", "2026-12-24"), "Thu 31 Dec");
  });
});

describe("times", () => {
  it("shortens Postgres times", () => {
    assert.equal(toHM("09:05:00"), "09:05");
    assert.equal(toMinutes("23:59"), 1439);
  });
  it("starts new events at the next half hour, rolling over to tomorrow", () => {
    const slot = (time: string, today = "2026-12-24") => {
      const { date, start } = nextSlot({ today, minute: toMinutes(time) });
      return `${date} ${fromMinutes(start)}`;
    };
    assert.equal(slot("00:00"), "2026-12-24 00:30");
    assert.equal(slot("10:10"), "2026-12-24 10:30");
    assert.equal(slot("10:30"), "2026-12-24 11:00");
    assert.equal(slot("22:50"), "2026-12-24 23:00");
    assert.equal(slot("23:10"), "2026-12-24 23:30");
    assert.equal(slot("23:30"), "2026-12-25 00:00");
    assert.equal(slot("23:59"), "2026-12-25 00:00");
    // Month end, year end, and February with and without a 29th.
    assert.equal(slot("23:45", "2026-11-30"), "2026-12-01 00:00");
    assert.equal(slot("23:45", "2026-12-31"), "2027-01-01 00:00");
    assert.equal(slot("23:45", "2028-02-28"), "2028-02-29 00:00");
    assert.equal(slot("23:45", "2027-02-28"), "2027-03-01 00:00");
  });
  it("ends new events after they start, on the same day", () => {
    assert.deepEqual([defaultEnd(0), defaultEnd(1380), defaultEnd(1410)], [60, 1439, 1439]);
    for (let start = 0; start < 1440; start += 30) assert.ok(defaultEnd(start) > start && defaultEnd(start) < 1440);
  });
  it("counts down", () => {
    assert.deepEqual(
      [untilLabel(600, 600), untilLabel(619, 600), untilLabel(720, 600), untilLabel(665, 600)],
      ["Now", "in 19 min", "in 2 h", "in 1 h 5 min"],
    );
  });
  it("reads the clock in the app's timezone", () => {
    assert.equal(localMinutes("Asia/Manila", new Date("2026-12-24T16:05:00Z")), 5);
    assert.equal(localMinutes("America/New_York", new Date("2026-12-24T16:05:00Z")), 665);
  });
  it("finds what's next, skipping done tasks and workouts", () => {
    const { timed } = itemsForDay(
      data({
        events: [event({ id: 1, startTime: "08:00", endTime: "10:00" }), event({ id: 2, startTime: "11:00", endTime: "12:00" })],
        todos: [todo({ id: 3, dueTime: "10:30", done: true })],
        sessions: [{ id: 4, date: "2026-12-24", split: "upper", active: true, start: 590, end: null }],
      }),
      "2026-12-24",
      now,
    );
    assert.deepEqual(next(timed, 599), ["event:1:2026-12-24", "now"]);
    assert.deepEqual(next(timed, 600), ["event:2:2026-12-24", "later"]);
    assert.equal(next(timed, 720), null);
  });
  it("keeps an unfinished task until the day ends, behind events on now or still to come", () => {
    const { timed } = itemsForDay(
      data({
        events: [event({ id: 1, startTime: "10:00", endTime: "11:00" }), event({ id: 2, startTime: "14:00", endTime: "15:00" })],
        todos: [todo({ id: 3, dueTime: "09:00" }), todo({ id: 4, dueTime: "09:30" }), todo({ id: 5, dueTime: "12:00" })],
      }),
      "2026-12-24",
      now,
    );
    assert.deepEqual(next(timed, 540), ["task:t3", "now"]); // the minute it's due
    assert.deepEqual(next(timed, 580), ["event:1:2026-12-24", "later"]); // 3 and 4 overdue
    assert.deepEqual(next(timed, 600), ["event:1:2026-12-24", "now"]);
    assert.deepEqual(next(timed, 660), ["task:t5", "later"]);
    assert.deepEqual(next(timed, 721), ["event:2:2026-12-24", "later"]);
    assert.deepEqual(next(timed, 900), ["task:t3", "overdue"]); // oldest first
    assert.deepEqual(next(timed, 1439), ["task:t3", "overdue"]);
  });
  it("puts an event on now before a task due this minute", () => {
    const { timed } = itemsForDay(
      data({ events: [event({ startTime: "10:00", endTime: "11:00" })], todos: [todo({ id: 3, dueTime: "10:00" })] }),
      "2026-12-24",
      now,
    );
    assert.deepEqual(next(timed, 600), ["event:1:2026-12-24", "now"]);
  });
  it("follows a task through its timeframe to its due time", () => {
    const { timed } = itemsForDay(
      data({ todos: [todo({ startTime: "11:30", endTime: "12:15", dueTime: "18:00" })] }),
      "2026-12-24",
      now,
    );
    assert.deepEqual([timed[0].start, timed[0].end], [690, 735]);
    const at = (minute: number) => {
      const found = upNext(timed, minute);
      return found && [found.state, found.at, found.due];
    };
    assert.deepEqual(at(600), ["later", 690, false]);
    assert.deepEqual(at(700), ["now", 690, false]);
    assert.deepEqual(at(735), ["later", 1080, true]); // waits for the due time
    assert.deepEqual(at(1081), ["overdue", 1080, true]);
  });
  it("drops an overdue task once it's done, but still draws it half an hour tall", () => {
    const day = (done: boolean) =>
      itemsForDay(data({ todos: [todo({ id: 3, dueTime: "09:00", done })] }), "2026-12-24", now).timed;
    assert.deepEqual(next(day(false), 600), ["task:t3", "overdue"]);
    assert.equal(next(day(true), 600), null);
    assert.equal(day(false)[0].end - day(false)[0].start, 30);
  });
});
