import { Dumbbell } from "lucide-react";
import {
  SLOT_MINUTES,
  dayNumber,
  formatMinutes,
  formatTimeRange,
  fullDate,
  hasPlans,
  itemPhase,
  itemsForDay,
  layoutDay,
  weekdayShort,
  type CalendarData,
  type CalendarItem,
  type Now,
  type Placed,
} from "@/lib/calendar";
import { formatMoney, isBill, isLate } from "@/lib/bills";
import { EVENT_FILL } from "@/lib/event-style";
import { taskTimeText } from "@/lib/task-time";
import type { TodayTodo } from "@/lib/todos";
import { SPLIT_LABEL } from "@/lib/training";
import { cn } from "@/lib/utils";
import { TaskCheck } from "./task-check";

/** Pixels per hour. */
const HOUR = 52;
const px = (minutes: number) => (minutes / 60) * HOUR;
const SLOTS = Array.from({ length: 1440 / SLOT_MINUTES }, (_, i) => i * SLOT_MINUTES);

type ItemHandlers = {
  onOpen: (item: CalendarItem) => void;
  onToggleTask: (todo: TodayTodo) => void;
};

// Day and 3 Day: all-day strip on top, then the hour grid.
export function TimeGrid({
  data,
  days,
  now,
  onNew,
  onOpenDay,
  ...handlers
}: ItemHandlers & {
  data: CalendarData;
  days: string[];
  now: Now;
  onNew: (date: string, start: number) => void;
  onOpenDay: (date: string) => void;
}) {
  const single = days.length === 1;
  const columns = { gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` };
  const items = days.map((day) => itemsForDay(data, day, now));
  const anchor = days.includes(now.today) ? Math.max(0, now.minute - 90) : 450;
  const empty = !items.some(hasPlans);

  return (
    <>
      <div data-sticky className="sticky top-0 z-[4] border-b border-hair bg-background pr-4">
        {!single && (
          <div className="ml-[52px] grid pt-2" style={columns}>
            {days.map((day) => (
              <button
                key={day}
                type="button"
                aria-label={`Open ${fullDate(day)}`}
                onClick={() => onOpenDay(day)}
                className="flex min-h-9 items-center justify-center gap-1.5"
              >
                <span className="text-[12px] font-bold text-muted-foreground">{weekdayShort(day)}</span>
                <b className={cn("rounded-full px-[7px] py-px text-[16px] font-extrabold", day === now.today && "bg-lime text-on-lime")}>
                  {dayNumber(day)}
                </b>
              </button>
            ))}
          </div>
        )}
        <div className="flex py-2">
          <span className="w-[52px] flex-none pt-2 pr-2 text-right text-[11px] font-semibold text-muted-foreground">
            all-day
          </span>
          <div className="grid min-w-0 flex-1 gap-1" style={columns}>
            {items.map(({ allDay }, i) => (
              <ul key={days[i]} className="flex min-h-8 min-w-0 flex-col gap-1">
                {allDay.map((item) => (
                  <AllDayChip key={item.key} item={item} today={now.today} short={!single} {...handlers} />
                ))}
              </ul>
            ))}
          </div>
        </div>
      </div>

      <div className="relative mt-2.5 mr-4" style={{ height: px(1440) }}>
        <i data-scroll-anchor aria-hidden className="absolute" style={{ top: px(anchor) }} />
        <div aria-hidden className="absolute inset-y-0 left-0 w-[52px]">
          {Array.from({ length: 23 }, (_, i) => (
            <span
              key={i}
              className="absolute right-2 -translate-y-1/2 text-[11px] font-semibold text-muted-foreground tabular-nums"
              style={{ top: px((i + 1) * 60) }}
            >
              {i + 1}:00
            </span>
          ))}
        </div>

        {empty && (
          <p
            className="pointer-events-none absolute right-0 left-[52px] z-[1] text-center text-[14px] leading-[1.45] font-medium text-muted-foreground"
            style={{ top: px(anchor + 158) }}
          >
            <span className="bg-background px-2">Nothing planned.</span>
            <br />
            <span className="bg-background px-2">Tap a time to add something.</span>
          </p>
        )}

        <div className="absolute inset-y-0 right-0 left-[52px] grid" style={columns}>
          {days.map((day, i) => (
            <div key={day} role="group" aria-label={fullDate(day)} className="relative border-l border-hair">
              {/* Empty slots: every half hour starts a new event. Kept out of the
                  tab order (the + button does the same); touch screen readers
                  still find them. */}
              {SLOTS.map((start) => (
                <button
                  key={start}
                  type="button"
                  tabIndex={-1}
                  aria-label={`Add at ${formatMinutes(start)}, ${fullDate(day)}`}
                  onClick={() => onNew(day, start)}
                  className={cn("absolute inset-x-0 active:bg-lime-tint", start % 60 === 0 && "border-t border-hair")}
                  style={{ top: px(start), height: px(SLOT_MINUTES) }}
                />
              ))}
              {day === now.today && (
                <div
                  aria-hidden
                  className="pointer-events-none absolute right-0 -left-px h-0.5 bg-lime before:absolute before:-top-1 before:-left-[5px] before:size-2.5 before:rounded-full before:bg-lime before:shadow-[0_0_0_2px_var(--bg)]"
                  style={{ top: px(now.minute) }}
                />
              )}
              {layoutDay(items[i].timed).map((box) => (
                <TimedBox key={box.item.key} box={box} now={now} {...handlers} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function AllDayChip({
  item,
  today,
  short,
  onOpen,
  onToggleTask,
}: ItemHandlers & { item: CalendarItem; today: string; short: boolean }) {
  const isTask = item.kind === "task";
  const isSplit = item.kind === "split";
  const rest = isSplit && item.split === null;
  const done = (isTask && item.todo.done) || (isSplit && item.done);
  const late = isTask && isLate(item.todo, today);
  const cost = isTask && !short && isBill(item.todo.category) ? item.todo.amount : null;
  const label = isSplit
    ? item.split === null
      ? "Rest"
      : `${short ? SPLIT_LABEL[item.split] : item.title}${item.done && !short ? " · done" : ""}`
    : item.title;

  return (
    <li
      className={cn(
        "flex h-8 min-w-0 items-stretch rounded-lg text-[12px] font-bold",
        item.kind === "event" && EVENT_FILL[item.event.color],
        isTask && "bg-card inset-ring inset-ring-hair",
        isSplit &&
          (rest
            ? "border border-dashed border-border-strong text-muted-foreground"
            : done
              ? "bg-lime-tint inset-ring inset-ring-lime-line"
              : "bg-card inset-ring inset-ring-hair"),
      )}
    >
      {isTask && <TaskCheck todo={item.todo} onToggle={onToggleTask} size="sm" className="w-[27px] pl-1" />}
      <button
        type="button"
        onClick={() => onOpen(item)}
        aria-label={isSplit ? `${item.title}${item.done ? ", done" : ""}` : undefined}
        className={cn("flex min-w-0 flex-1 items-center gap-[5px] pr-2 text-left", isTask ? "pl-0.5" : "pl-2")}
      >
        {isSplit && !rest && <Dumbbell className="size-3.5 flex-none" strokeWidth={2} aria-hidden />}
        <span className={cn("min-w-0 flex-1 truncate", late && "text-destructive", isTask && done && "text-muted-2 line-through")}>
          {label}
        </span>
        {cost !== null && (
          <span className={cn("flex-none tabular-nums", late && "text-destructive", done && "text-muted-2")}>
            {formatMoney(cost)}
          </span>
        )}
      </button>
    </li>
  );
}

function TimedBox({ box, now, onOpen, onToggleTask }: ItemHandlers & { box: Placed; now: Now }) {
  const { item } = box;
  const phase = itemPhase(item, now);
  const height = Math.max(20, px(box.bottom - box.top) - 2);
  const isTask = item.kind === "task";
  const isWork = item.kind === "work";
  const done = isTask && item.todo.done;
  const time = isTask
    ? (taskTimeText(item.todo) ?? "Task")
    : isWork && item.session.active
      ? "In progress"
      : isWork
        ? `${item.end - item.start} min`
        : formatTimeRange(item.start, item.end);

  return (
    <div
      className={cn(
        "absolute z-[2] flex overflow-hidden rounded-lg border",
        isWork
          ? "border-deep bg-deep text-white"
          : isTask
            ? "border-hair bg-card"
            : phase === "live"
              ? "border-[1.5px] border-lime bg-lime-tint"
              : phase === "past"
                ? "border-hair bg-field text-muted-foreground"
                : cn("border-green/7", item.kind === "event" && EVENT_FILL[item.event.color]),
      )}
      style={{
        top: px(box.top),
        height,
        left: `calc(${(box.col / box.cols) * 100}% + 2px)`,
        width: `calc(${(box.span / box.cols) * 100}% - 4px)`,
      }}
    >
      {isTask && (
        <TaskCheck todo={item.todo} onToggle={onToggleTask} size="sm" className="w-6 content-start pt-[3px] pl-0.5" />
      )}
      <button
        type="button"
        onClick={() => onOpen(item)}
        aria-label={`${item.title}, ${isTask ? time : formatTimeRange(item.start, item.end)}${done ? ", done" : ""}`}
        className={cn("flex min-w-0 flex-1 flex-col gap-px pt-[3px] pr-1.5 text-left", isTask ? "pl-0.5" : "pl-[7px]")}
      >
        <b
          className={cn(
            "w-full truncate text-[12.5px] leading-[1.25] font-bold tracking-[-0.01em]",
            done && "text-muted-2 line-through",
          )}
        >
          {item.title}
        </b>
        {height >= 36 && (
          <span
            className={cn(
              "w-full truncate text-[11px] font-semibold",
              isWork ? "text-on-deep" : phase === "past" || isTask ? "text-muted-foreground" : "text-green/76",
            )}
          >
            {time}
          </span>
        )}
      </button>
    </div>
  );
}
