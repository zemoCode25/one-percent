"use client";

import { Calendar } from "lucide-react";
import { useEffect, useRef } from "react";
import type { Grid } from "@/lib/grid";
import { cn } from "@/lib/utils";

const LEVEL_BG = ["bg-i0", "bg-i1", "bg-i2", "bg-i3", "bg-i4"] as const;
const REST_RING = "shadow-[inset_0_0_0_1px_#DEE0D7]";

// Activity card on Progress (DESIGN.md §05). The grid scrolls sideways and
// opens on the latest week; everything it shows comes from daily_activity.
export function ActivityGrid({ grid }: { grid: Grid }) {
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, []);

  return (
    <section className="rounded-card border border-hair bg-card p-[22px]" aria-labelledby="activity-h">
      <div className="flex items-center justify-between">
        <h2 id="activity-h" className="inline-flex items-center gap-2 text-[18px] font-bold tracking-[-0.02em]">
          <Calendar className="size-[18px] text-green-soft" strokeWidth={2} aria-hidden />
          Activity
        </h2>
        <span className="text-[14px] font-semibold text-muted-foreground">Last 12 months</span>
      </div>

      <div
        ref={scroller}
        className="mt-4 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <div
          role="img"
          aria-label={`${grid.activeDays} active ${grid.activeDays === 1 ? "day" : "days"} in the last 12 months`}
          className="grid w-max grid-flow-col grid-rows-[repeat(7,10px)] auto-cols-[10px] gap-[3px] p-[2.5px]"
        >
          {grid.weeks.flat().map((c) => (
            <i
              key={c.date}
              title={c.future ? undefined : `${c.date}${c.today ? " · today" : ""}${c.rest ? " · rest day" : ""}`}
              className={cn(
                "rounded-[2.5px]",
                c.future ? "bg-transparent" : c.rest ? cn("bg-transparent", REST_RING) : LEVEL_BG[c.level],
                c.today && "outline-[1.5px] outline-offset-1 outline-green outline-solid",
              )}
            />
          ))}
        </div>
      </div>

      <div
        aria-hidden
        className="mt-3.5 flex items-center gap-[5px] text-[13px] font-semibold text-muted-foreground"
      >
        Less
        {LEVEL_BG.map((bg) => (
          <i key={bg} className={cn("inline-block size-[11px] rounded-[3px]", bg)} />
        ))}
        More
        <span className="w-2.5" />
        <i className={cn("inline-block size-[11px] rounded-[3px]", REST_RING)} />
        Rest
      </div>
    </section>
  );
}
