import { Tag } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { TASK_TREND_DAYS, type TaskBreakdown } from "@/lib/progress";

// Finished tasks by category, and how many were on time, on Task progress (DESIGN.md §14).
export function BreakdownCard({ breakdown }: { breakdown: TaskBreakdown }) {
  const { total, categories, withDueDate, onTime } = breakdown;

  return (
    <section className="rounded-card border border-hair bg-card p-5" aria-labelledby="breakdown-h">
      <div className="flex items-center justify-between gap-3">
        <h2 id="breakdown-h" className="inline-flex items-center gap-2 text-[18px] font-bold tracking-[-0.02em]">
          <Tag className="size-[18px] text-green-soft" strokeWidth={2} aria-hidden />
          By category
        </h2>
        <span className="text-[14px] font-semibold text-muted-foreground">{TASK_TREND_DAYS} days</span>
      </div>

      <ul className="mt-4 flex flex-col gap-3.5">
        {categories.map(({ name, count }) => {
          const pct = Math.round((count / total) * 100);
          return (
            <li key={name}>
              <div className="flex items-baseline justify-between gap-3 text-[15px] font-semibold">
                <span className="min-w-0 truncate">{name}</span>
                <span className="shrink-0 text-muted-foreground tabular-nums">
                  <b className="font-extrabold text-green">{count}</b> · {pct}%
                </span>
              </div>
              <Progress
                value={pct}
                aria-label={`${name}: ${pct}% of finished tasks`}
                className="mt-1.5 h-2 bg-chip [&_[data-slot=progress-indicator]]:bg-lime"
              />
            </li>
          );
        })}
      </ul>

      {withDueDate > 0 && (
        <p className="mt-4 flex items-baseline justify-between gap-3 border-t border-hair pt-4 text-[15px] font-semibold">
          <span>
            Done on time
            <span className="block text-[13px] font-medium text-muted-foreground">
              {onTime} of {withDueDate} with a due date
            </span>
          </span>
          <b className="text-[26px] leading-none font-extrabold tracking-[-0.03em] tabular-nums">
            {Math.round((onTime / withDueDate) * 100)}%
          </b>
        </p>
      )}
    </section>
  );
}
