"use client";

import { ChevronRight, Flame } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import type { GridCell } from "@/lib/grid";
import { cn } from "@/lib/utils";

const DAY_LABELS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const LEVEL_ON_GREEN = ["bg-white/12", "bg-lime/38", "bg-lime/55", "bg-lime/78", "bg-lime"] as const;

// The Today card (DESIGN.md §01): % of today's tasks done, the day streak and
// this week as activity squares. The whole card opens Task progress. The
// streak pill pulses once when the streak grows.
export function TodayCard({
  done,
  total,
  streak,
  activeToday,
  week,
}: {
  done: number;
  total: number;
  streak: number;
  activeToday: boolean;
  /** Monday to Sunday. */
  week: GridCell[];
}) {
  const pillRef = useRef<HTMLSpanElement>(null);
  const previous = useRef(streak);

  useEffect(() => {
    const grew = streak > previous.current;
    previous.current = streak;
    if (!grew || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    pillRef.current?.animate(
      [{ transform: "scale(1)" }, { transform: "scale(1.08)" }, { transform: "scale(1)" }],
      { duration: 520, easing: "cubic-bezier(0.2, 0, 0, 1)" },
    );
  }, [streak]);

  const pct = total > 0 ? Math.round((done / total) * 100) : null;
  const summary = total > 0 ? `${done} of ${total} tasks done` : "No tasks today";

  return (
    <Link
      href="/tasks/progress"
      aria-label={`${summary}, ${streak} day streak${activeToday ? "" : ", not active yet today"}. Open task progress`}
      className="today-card relative isolate grid items-end gap-x-3 gap-y-4 overflow-hidden rounded-streak px-5 pt-5 pb-4 transition-transform active:scale-[0.99] min-[341px]:grid-cols-[1fr_auto]"
    >
      <span
        aria-hidden
        className="absolute top-4 right-4 inline-flex items-center gap-0.5 text-[13px] font-bold text-white/75"
      >
        Progress
        <ChevronRight className="size-3.5" strokeWidth={2.4} />
      </span>

      <span className="min-w-0">
        {/* Three digits step down a size so 100% still fits beside the week. */}
        <span className={cn("flex items-baseline text-hero text-lime tabular-nums", pct === 100 && "text-[52px] leading-none font-extrabold tracking-[-0.045em]")}>
          {pct ?? "–"}
          {pct !== null && <span className="ml-[3px] text-[0.46em] tracking-[-0.02em]">%</span>}
        </span>
        <span className="mt-2 block text-[14px] font-semibold text-[#CFE3C2] tabular-nums">{summary}</span>
      </span>

      <span className="flex flex-col items-start gap-2">
        <span
          ref={pillRef}
          title={`${streak}-day streak`}
          className={cn(
            "inline-flex h-6 origin-left items-center gap-1 rounded-full pr-[9px] pl-[7px] text-[12.5px] font-bold tabular-nums",
            activeToday ? "bg-lime/16 text-lime" : "bg-white/8 text-white/75",
          )}
        >
          <Flame className="size-3.5" strokeWidth={2.2} aria-hidden />
          {streak}
        </span>
        <span aria-hidden className="grid grid-cols-[repeat(7,18px)] justify-items-center gap-x-1 gap-y-1.5">
          {week.map((d) => (
            <i
              key={d.date}
              className={cn(
                "size-4 rounded-[4px]",
                d.future
                  ? "bg-white/5"
                  : d.rest
                    ? "shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.3)]"
                    : LEVEL_ON_GREEN[d.level],
                d.today && "outline-2 outline-offset-[1.5px] outline-white outline-solid",
              )}
            />
          ))}
          {DAY_LABELS.map((label) => (
            <span key={label} className="text-[11px] font-bold text-white/75">
              {label}
            </span>
          ))}
        </span>
      </span>
    </Link>
  );
}
