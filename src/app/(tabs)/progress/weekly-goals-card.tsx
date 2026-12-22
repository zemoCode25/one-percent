import { CheckSquare, Dumbbell, Flame, Target } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import type { WeeklyGoalsSummary } from "@/lib/progress";

// Weekly goals card on Progress (DESIGN.md §05; Q7 placeholder: bars).
// Workouts and tasks read this Mon–Sun week from daily_activity against
// active goals; best streak is shown cleanly below as a 12-month summary.
export function WeeklyGoalsCard({ summary }: { summary: WeeklyGoalsSummary }) {
  return (
    <section className="rounded-card border border-hair bg-card p-[22px]" aria-labelledby="goals-h">
      <div className="flex items-center justify-between gap-3">
        <h2 id="goals-h" className="inline-flex items-center gap-2 text-[18px] font-bold tracking-[-0.02em]">
          <Target className="size-[18px] text-green-soft" strokeWidth={2} aria-hidden />
          Goals
        </h2>
        <span className="text-[14px] font-semibold text-muted-foreground">This week</span>
      </div>

      <div className="mt-4 space-y-4">
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[16px] font-semibold tracking-[-0.015em]">
              <Dumbbell className="size-4 text-muted-foreground" strokeWidth={2} aria-hidden />
              Workouts
            </span>
            <b className="text-[16px] font-extrabold tabular-nums">
              {summary.workouts.done}/{summary.workouts.target}
            </b>
          </div>
          <Progress
            value={summary.workouts.pct}
            aria-label={`Weekly workouts: ${summary.workouts.done} of ${summary.workouts.target}`}
            className="mt-2.5 h-2 bg-chip [&_[data-slot=progress-indicator]]:bg-lime"
          />
        </div>

        <div className="border-t border-hair pt-4">
          <div className="flex items-baseline justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[16px] font-semibold tracking-[-0.015em]">
              <CheckSquare className="size-4 text-muted-foreground" strokeWidth={2} aria-hidden />
              Tasks
            </span>
            <b className="text-[16px] font-extrabold tabular-nums">
              {summary.tasks.done}/{summary.tasks.target}
            </b>
          </div>
          <Progress
            value={summary.tasks.pct}
            aria-label={`Weekly tasks: ${summary.tasks.done} of ${summary.tasks.target}`}
            className="mt-2.5 h-2 bg-chip [&_[data-slot=progress-indicator]]:bg-lime"
          />
        </div>

        <div className="flex items-center justify-between border-t border-hair pt-4">
          <span className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-muted-foreground">
            <Flame className="size-4 text-green-soft" strokeWidth={2} aria-hidden />
            Best streak (12 mo)
          </span>
          <span className="text-[15px] font-extrabold text-green tabular-nums">
            {summary.bestStreak} {summary.bestStreak === 1 ? "day" : "days"}
            {summary.currentStreak > 0 && summary.currentStreak === summary.bestStreak && (
              <span className="ml-1.5 rounded-full bg-lime-tint px-2 py-0.5 text-[11px] font-bold text-[#2F5A12]">
                Current
              </span>
            )}
          </span>
        </div>
      </div>
    </section>
  );
}
