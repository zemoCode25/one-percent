"use client";

import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { fabClass } from "@/components/fab";
import { useNow } from "@/components/use-now";
import {
  calendarHeading,
  calendarHref,
  dateRange,
  dayNumber,
  fullDate,
  hasPlans,
  isLoaded,
  itemsForDay,
  nextSlot,
  parseCalendarParams,
  stepDate,
  viewRange,
  weekOf,
  type CalendarData,
  type CalendarItem,
  type CalendarView,
} from "@/lib/calendar";
import { applyTodoChange, type TodoChange } from "@/lib/series";
import type { TodayTodo } from "@/lib/todos";
import { cn } from "@/lib/utils";
import { deleteTask, toggleTask as saveToggle } from "../task-ops";
import { TaskSheet } from "../task-sheet";
import type { TodoResult } from "../todo-actions";
import { ListView, MonthView } from "./agenda";
import { CalendarFrame, CalendarSkeleton } from "./calendar-frame";
import { CalendarSheet, type SheetState } from "./calendar-sheet";
import { TimeGrid } from "./time-grid";

const VIEW_LABEL: Record<CalendarView, string> = { day: "Day", "3day": "3 Day", month: "Month", list: "List" };
const OFFLINE = "No connection. The change wasn't saved.";

type Place = { view: CalendarView; date: string };

export function CalendarScreen({
  data: saved,
  timeZone,
  initialNow,
  sessionRunning,
}: {
  data: CalendarData;
  timeZone: string;
  initialNow: number;
  sessionRunning: boolean;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const now = useNow(timeZone, initialNow);
  const [, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // Where we are: the URL, or the place being loaded.
  const urlPlace = parseCalendarParams({ view: params.get("view"), date: params.get("date") }, now.today);
  const [{ view, date }, goingTo] = useOptimistic(urlPlace, (_, next: Place) => next);

  const [data, changeTodo] = useOptimistic(saved, (state, change: TodoChange) => ({
    ...state,
    todos: applyTodoChange(state.todos, change, now.today),
  }));

  // Two things can be open: a task (the sheet Today uses) or a calendar sheet.
  const [taskKey, setTaskKey] = useState<string | null>(null);
  /** The task a notification opened: its sheet can snooze it. */
  const [remindedKey, setRemindedKey] = useState<string | null>(null);
  const [sheet, setSheet] = useState<SheetState | null>(null);

  // A tapped notification links to one event or task (`&event=5`, `&task=t9`).
  // Opened once, then dropped from the address, so going back doesn't reopen it.
  const link = params.get("event") ?? params.get("task");
  const [openedLink, setOpenedLink] = useState<string | null>(null);
  if (link !== openedLink) {
    setOpenedLink(link);
    const event = saved.events.find((e) => String(e.id) === params.get("event"));
    if (link) {
      setSheet(event ? { type: "event", event, date: urlPlace.date, snooze: true } : null);
      setTaskKey(params.get("task"));
      setRemindedKey(params.get("task"));
    }
  }
  const plainHref = calendarHref(urlPlace.view, urlPlace.date);
  useEffect(() => {
    if (link) window.history.replaceState(null, "", plainHref);
  }, [link, plainHref]);

  const loaded = isLoaded(data, view, date);
  const days = view === "3day" ? dateRange(date, 3) : [date];
  const heading = calendarHeading(view, date, now.today);

  // Open the grid near now (or at the start of the day) when the view changes
  // or Today is tapped; moving between days keeps the scroll position.
  const bodyRef = useRef<HTMLDivElement>(null);
  const [scrollRequest, setScrollRequest] = useState(0);
  useLayoutEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    const anchor = body.querySelector<HTMLElement>("[data-scroll-anchor]");
    const sticky = body.querySelector<HTMLElement>("[data-sticky]");
    body.scrollTop = anchor
      ? anchor.getBoundingClientRect().top -
        body.getBoundingClientRect().top +
        body.scrollTop -
        (sticky?.offsetHeight ?? 0) -
        8
      : 0;
  }, [view, scrollRequest, loaded]);

  function go(next: Place) {
    const href = calendarHref(next.view, next.date);
    // Inside the loaded weeks the URL changes without a request.
    if (isLoaded(saved, next.view, next.date)) {
      window.history.replaceState(null, "", href);
      return;
    }
    startTransition(() => {
      goingTo(next);
      router.replace(href, { scroll: false });
    });
  }

  function run(change: TodoChange, action: () => Promise<TodoResult>) {
    startTransition(async () => {
      changeTodo(change);
      let result: TodoResult;
      try {
        result = await action();
      } catch {
        result = { ok: false, error: OFFLINE };
      }
      setError(result.ok ? null : result.error);
    });
  }

  function toggleTask(todo: TodayTodo) {
    run({ type: "done", key: todo.key, done: !todo.done }, () => saveToggle(todo));
  }

  function openItem(item: CalendarItem) {
    if (item.kind === "task") setTaskKey(item.todo.key);
    else if (item.kind === "event") setSheet({ type: "event", event: item.event, date: item.date });
    else setSheet({ type: "workout", item });
  }

  const openNew = (day: string, start: number) => setSheet({ type: "new", date: day, start });

  /** The + button: the next half hour today, or 9:00 on another day. */
  function openNext() {
    const slot = date === now.today ? nextSlot(now) : { date, start: 540 };
    openNew(slot.date, slot.start);
  }

  /** After saving, show the day it landed on unless it's already on screen. */
  function showSaved(day: string) {
    const range = view === "3day" ? { from: date, to: days[2] } : viewRange(view, date);
    if (view === "day" || view === "month" || day < range.from || day > range.to) go({ view, date: day });
  }

  const header = (
    <>
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="mb-1 text-eyebrow text-muted-foreground uppercase">{heading.eyebrow}</p>
          <h1 className="text-title whitespace-nowrap max-[359px]:text-[30px]">{heading.title}</h1>
        </div>
        <div className="mb-0.5 flex flex-none items-center gap-2">
          {date !== now.today && (
            <button
              type="button"
              onClick={() => {
                go({ view, date: now.today });
                setScrollRequest((n) => n + 1);
              }}
              className="relative h-10 rounded-full border border-hair bg-card px-3.5 text-[14px] font-bold after:absolute after:-inset-0.5"
            >
              Today
            </button>
          )}
          <StepButton label="Previous" onClick={() => go({ view, date: stepDate(view, date, -1) })}>
            <ChevronLeft className="size-[18px]" strokeWidth={2.4} />
          </StepButton>
          <StepButton label="Next" onClick={() => go({ view, date: stepDate(view, date, 1) })}>
            <ChevronRight className="size-[18px]" strokeWidth={2.4} />
          </StepButton>
        </div>
      </div>

      <div role="group" aria-label="Calendar view" className="mt-4 mb-3 flex gap-1 rounded-full bg-field p-1">
        {(Object.keys(VIEW_LABEL) as CalendarView[]).map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={view === v}
            onClick={() => go({ view: v, date })}
            className={cn(
              "h-[38px] flex-1 rounded-full text-[14px] font-semibold text-muted-foreground transition-colors",
              view === v && "bg-thumb font-bold text-green shadow-[0_1px_3px_rgb(var(--shade)/.1)]",
            )}
          >
            {VIEW_LABEL[v]}
          </button>
        ))}
      </div>

      {(view === "day" || view === "3day") && (
        <div className="mb-2.5 grid grid-cols-7">
          {weekOf(date).map((day, i) => {
            const selected = days.includes(day);
            const busy = loaded && hasPlans(itemsForDay(data, day, now));
            return (
              <button
                key={day}
                type="button"
                aria-pressed={selected}
                aria-current={day === now.today ? "date" : undefined}
                aria-label={`${fullDate(day)}${busy ? ", has plans" : ""}`}
                onClick={() => go({ view, date: day })}
                className="flex flex-col items-center gap-1 py-0.5"
              >
                <span className="text-[11px] font-bold text-muted-foreground">{"MTWTFSS"[i]}</span>
                <b
                  className={cn(
                    "grid size-9 place-items-center rounded-full text-[16px] font-bold tabular-nums",
                    selected && "bg-deep text-white",
                  )}
                >
                  {dayNumber(day)}
                </b>
                <i
                  className={cn(
                    "size-[5px] rounded-full",
                    day === now.today ? "bg-lime" : busy ? "bg-muted-2" : "bg-transparent",
                  )}
                />
              </button>
            );
          })}
        </div>
      )}

      {error && (
        <p role="alert" className="pb-3 text-meta text-destructive">
          {error}
        </p>
      )}
    </>
  );

  return (
    <>
      <CalendarFrame header={header} bodyRef={bodyRef} raised={sessionRunning}>
        {!loaded ? (
          <CalendarSkeleton view={view} />
        ) : view === "month" ? (
          <MonthView
            data={data}
            date={date}
            now={now}
            onPickDay={(day) => go({ view, date: day })}
            onOpen={openItem}
            onToggleTask={toggleTask}
          />
        ) : view === "list" ? (
          <ListView data={data} date={date} now={now} onOpen={openItem} onToggleTask={toggleTask} />
        ) : (
          <TimeGrid
            data={data}
            days={days}
            now={now}
            onOpen={openItem}
            onToggleTask={toggleTask}
            onNew={openNew}
            onOpenDay={(day) => go({ view: "day", date: day })}
          />
        )}
      </CalendarFrame>

      <button
        type="button"
        aria-label="New event or task"
        onClick={openNext}
        className={fabClass(sessionRunning)}
      >
        <Plus className="size-[26px]" strokeWidth={2.4} />
      </button>

      <CalendarSheet
        sheet={sheet}
        now={now}
        sessionRunning={sessionRunning}
        onChange={setSheet}
        onSaved={showSaved}
      />
      <TaskSheet
        todo={data.todos.find((t) => t.key === taskKey) ?? null}
        today={now.today}
        snooze={taskKey !== null && taskKey === remindedKey}
        onClose={() => {
          setTaskKey(null);
          setRemindedKey(null);
        }}
        onToggle={toggleTask}
        onDelete={(todo) => {
          setTaskKey(null);
          run({ type: "remove", todo }, () => deleteTask(todo));
        }}
      />
    </>
  );
}

function StepButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="relative grid size-10 place-items-center rounded-full border border-hair bg-card transition-transform after:absolute after:-inset-0.5 active:scale-95"
    >
      {children}
    </button>
  );
}
