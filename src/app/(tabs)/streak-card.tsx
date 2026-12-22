"use client";

import { Flame } from "lucide-react";
import { useEffect, useRef } from "react";
import type { WeekDot } from "@/lib/streak";
import { cn } from "@/lib/utils";

// The streak card on Today (Impeccable v2): deep-green card, 68px lime hero
// number, Flame-led label, AA weekday letters (11px), and single calm pulse
// when the streak increments.
export function StreakCard({
  streak,
  activeToday,
  week,
}: {
  streak: number;
  activeToday: boolean;
  week: WeekDot[];
}) {
  const numberRef = useRef<HTMLSpanElement>(null);
  const previous = useRef(streak);

  useEffect(() => {
    const grew = streak > previous.current;
    previous.current = streak;
    if (!grew || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    numberRef.current?.animate(
      [{ transform: "scale(1)" }, { transform: "scale(1.08)" }, { transform: "scale(1)" }],
      { duration: 520, easing: "cubic-bezier(0.2, 0, 0, 1)" },
    );
  }, [streak]);

  const activeWeekCount = week.filter((d) => d.active).length;

  return (
    <section
      aria-label={`${streak} day streak${activeToday ? ", active today" : ", not active yet today"}`}
      className="flex items-end justify-between rounded-streak bg-green px-5 pt-5 pb-4"
    >
      <div>
        <div className="flex items-start gap-2">
          <span
            ref={numberRef}
            className="origin-bottom-left text-hero text-lime tabular-nums"
          >
            {streak}
          </span>
          <span
            aria-hidden
            className={cn(
              "mt-1.5 size-2.5 rounded-full",
              activeToday ? "bg-lime" : "border-2 border-lime/50 bg-transparent",
            )}
          />
        </div>
        <p className="mt-2 inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#CFE3C2]">
          <Flame className="size-[15px] text-lime" strokeWidth={2} aria-hidden />
          day streak
        </p>
      </div>

      <div
        aria-label={`${activeWeekCount} of 7 days active this week`}
        className="grid grid-cols-[repeat(7,13px)] justify-items-center gap-x-1 gap-y-1.5"
      >
        {week.map((d) => (
          <i
            key={d.date}
            aria-hidden
            title={d.date}
            className={cn("block size-2 rounded-full", d.active ? "bg-lime" : "bg-white/16")}
          />
        ))}
        {week.map((d) => (
          <span
            key={`${d.date}-label`}
            aria-hidden
            className={cn(
              "text-[11px] font-bold",
              d.today ? "text-white" : "text-white/75",
            )}
          >
            {d.label}
          </span>
        ))}
      </div>
    </section>
  );
}
