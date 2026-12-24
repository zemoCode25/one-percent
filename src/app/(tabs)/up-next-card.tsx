"use client";

import Link from "next/link";
import { useNow } from "@/components/use-now";
import { calendarHref, formatMinutes, itemsForDay, untilLabel, upNext, type CalendarData } from "@/lib/calendar";
import { EVENT_BAR } from "@/lib/event-style";
import { cn } from "@/lib/utils";

// Today's next timed event or task, counting down. Hidden when nothing's left.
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
  const item = upNext(itemsForDay(data, now.today, now).timed, now.minute);
  if (!item) return null;
  const live = item.start <= now.minute;

  return (
    <Link
      href={calendarHref("day", now.today)}
      className="mt-3 flex w-full items-center gap-3.5 rounded-card border border-hair bg-card py-3.5 pr-5 pl-4 transition-transform active:scale-[0.98]"
    >
      <span
        aria-hidden
        className={cn(
          "min-h-[34px] w-1 flex-none self-stretch rounded-full",
          live
            ? "bg-lime"
            : item.kind === "event"
              ? EVENT_BAR[item.event.color]
              : "bg-card inset-ring-[1.5px] inset-ring-ring-border",
        )}
      />
      <span className="min-w-0 flex-1">
        <span className="block text-eyebrow text-muted-foreground uppercase">Up next · {formatMinutes(item.start)}</span>
        <b className="mt-[3px] block truncate text-[17px] leading-[1.3] font-bold tracking-[-0.015em]">{item.title}</b>
      </span>
      <span
        className={cn(
          "flex-none text-[14px] font-bold",
          live ? "rounded-full bg-lime px-2.5 py-1 text-green" : "text-muted-foreground",
        )}
      >
        {untilLabel(item.start, now.minute)}
      </span>
    </Link>
  );
}
