"use client";

import Link from "next/link";
import { useNow } from "@/components/use-now";
import { calendarHref, formatMinutes, itemsForDay, untilLabel, upNext, type CalendarData } from "@/lib/calendar";
import { EVENT_BAR } from "@/lib/event-style";
import { cn } from "@/lib/utils";

// Today's next timed event or task, counting down, or a task that's overdue.
// A task with a timeframe is on now during it, then counts down to its due time.
// Hidden when nothing's left.
// Tapping it opens the calendar on today.
export function UpNextCard({
  data,
  timeZone,
  initialNow,
}: {
  data: CalendarData;
  timeZone: string;
  initialNow: number;
}) {
  const now = useNow(timeZone, initialNow);
  const next = upNext(itemsForDay(data, now.today, now).timed, now.minute);
  if (!next) return null;
  const { item, state, at, due } = next;

  return (
    <Link
      href={calendarHref("day", now.today)}
      className="mt-3 flex w-full items-center gap-3.5 rounded-card border border-hair bg-card py-3.5 pr-5 pl-4 transition-transform active:scale-[0.98]"
    >
      <span
        aria-hidden
        className={cn(
          "min-h-[34px] w-1 flex-none self-stretch rounded-full",
          state === "now"
            ? "bg-lime"
            : item.kind === "event"
              ? EVENT_BAR[item.event.color]
              : "bg-card inset-ring-[1.5px] inset-ring-ring-border",
        )}
      />
      <span className="min-w-0 flex-1">
        <span className="block text-eyebrow text-muted-foreground uppercase">Up next · {due && "Due "}
          {formatMinutes(at)}</span>
        <b className="mt-[3px] block truncate text-[17px] leading-[1.3] font-bold tracking-[-0.015em]">{item.title}</b>
      </span>
      <span
        className={cn(
          "flex-none text-[14px] font-bold",
          state === "later" ? "text-muted-foreground" : "rounded-full px-2.5 py-1",
          state === "now" && "bg-lime text-on-lime",
          state === "overdue" && "bg-danger-tint text-destructive",
        )}
      >
        {state === "overdue" ? "Overdue" : untilLabel(at, now.minute)}
      </span>
    </Link>
  );
}
