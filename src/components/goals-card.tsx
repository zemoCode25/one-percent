import { Target, type LucideIcon } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import type { GoalProgress } from "@/lib/progress";

export type GoalRow = GoalProgress & { icon: LucideIcon; label: string };

// Goal bars on the progress pages (Q7 placeholder: bars, not rings).
export function GoalsCard({ goals }: { goals: GoalRow[] }) {
  return (
    <section className="rounded-card border border-hair bg-card p-5" aria-labelledby="goals-h">
      <h2 id="goals-h" className="inline-flex items-center gap-2 text-[18px] font-bold tracking-[-0.02em]">
        <Target className="size-[18px] text-green-soft" strokeWidth={2} aria-hidden />
        Goals
      </h2>
      <div className="mt-3 divide-y divide-hair border-t border-hair">
        {goals.map(({ icon: Icon, label, done, target, pct }) => (
          <div key={label} className="py-4 last:pb-0">
            <div className="flex items-baseline justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[16px] font-semibold tracking-[-0.015em]">
                <Icon className="size-4 text-muted-foreground" strokeWidth={2} aria-hidden />
                {label}
              </span>
              <b className="text-[16px] font-extrabold tabular-nums">
                {done}/{target}
              </b>
            </div>
            <Progress
              value={pct}
              aria-label={`${label}: ${done} of ${target}`}
              className="mt-2.5 h-2 bg-chip [&_[data-slot=progress-indicator]]:bg-lime"
            />
          </div>
        ))}
      </div>
    </section>
  );
}
