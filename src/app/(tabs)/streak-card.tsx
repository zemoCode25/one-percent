"use client";

import { useEffect, useRef } from "react";
import type { WeekDot } from "@/lib/streak";
import { cn } from "@/lib/utils";

// The streak card on Today (DESIGN.md "01 · Today"): deep-green card, the
// streak as a lime hero number, a "live" dot that is filled once today
// counts and an outlined ring before that, and a Mon–Sun row of dots.
// When the number goes up it pulses once (DESIGN.md §1.7); never on load
// or when it goes down, and not at all for reduced motion.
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
      [{ transform: "scale(1)" }, { transform: "scale(1.12)" }, { transform: "scale(1)" }],
      { duration: 520, easing: "cubic-bezier(.2,.8,.2,1)" },
    );
  }, [streak]);

  return (
    <section
      aria-label={`${streak} day streak${activeToday ? ", today counts" : ", today not counted yet"}`}
      className="mt-[22px] flex items-end justify-between rounded-streak bg-green px-[26px] pt-6 pb-5"
    >
      <div>
        <div className="flex items-start gap-2">
          <span
            ref={numberRef}
            className="origin-bottom-left text-hero leading-[0.85] text-lime tabular-nums"
          >
            {streak}
          </span>
          <span
            aria-hidden
            className={cn(
              "mt-1.5 size-[11px] rounded-full",
              activeToday ? "bg-lime" : "border-2 border-lime/45 bg-transparent",
            )}
          />
        </div>
        <p className="mt-3 text-[16px] font-semibold text-[#CFE3C2]">day streak</p>
      </div>

      <div aria-hidden className="grid grid-cols-[repeat(7,10px)] justify-items-center gap-1.5">
        {week.map((d) => (
          <i
            key={d.date}
            title={d.date}
            className={cn("block size-2 rounded-full", d.active ? "bg-lime" : "bg-white/15")}
          />
        ))}
        {week.map((d) => (
          <span
            key={`${d.date}-label`}
            className={cn("text-[9px] font-bold", d.today ? "text-white/80" : "text-white/45")}
          >
            {d.label}
          </span>
        ))}
      </div>
    </section>
  );
}
