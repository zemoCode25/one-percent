import { CalendarDays } from "lucide-react";
import { WEEKDAY_WINDOW_DAYS, type WeekdayAverages } from "@/lib/progress";
import { cn } from "@/lib/utils";

const FULL_DAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// Average tasks finished per weekday on Task progress (DESIGN.md §14).
export function WeekdaysCard({ weekdays }: { weekdays: WeekdayAverages }) {
  const { days, bestDow } = weekdays;
  const top = Math.max(...days.map((d) => d.average));

  return (
    <section className="rounded-card border border-hair bg-card p-5" aria-labelledby="weekdays-h">
      <div className="flex items-center justify-between gap-3">
        <h2 id="weekdays-h" className="inline-flex items-center gap-2 text-[18px] font-bold tracking-[-0.02em]">
          <CalendarDays className="size-[18px] text-green-soft" strokeWidth={2} aria-hidden />
          Best days
        </h2>
        <span className="text-[14px] font-semibold text-muted-foreground">Last {WEEKDAY_WINDOW_DAYS / 7} weeks</span>
      </div>
      <p className="mt-1.5 text-[14px] font-medium text-muted-foreground">
        {bestDow === null ? "Average tasks finished per day." : `You finish the most on ${FULL_DAY[bestDow]}s.`}
      </p>

      <ul className="mt-4 grid grid-cols-7 gap-2">
        {days.map(({ dow, label, average }) => (
          <li key={dow} className="flex flex-col items-center text-[13px] font-semibold text-muted-foreground">
            <span className="flex h-28 w-full flex-col items-center justify-end">
              <b className={cn("mb-1 font-bold tabular-nums", dow === bestDow && "text-green")}>{average}</b>
              <i
                aria-hidden
                className={cn("block min-h-[2px] w-full max-w-6 rounded-t-[4px]", dow === bestDow ? "bg-lime" : "bg-i2")}
                style={{ height: `${(average / top) * 80}%` }}
              />
            </span>
            <span className="mt-1.5 w-full border-t border-hair pt-1.5 text-center">{label}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
