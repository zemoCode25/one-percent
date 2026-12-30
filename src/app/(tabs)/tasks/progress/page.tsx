import { CheckSquare, Flame } from "lucide-react";
import type { Metadata } from "next";
import { ActivityGrid } from "@/components/activity-grid";
import { GoalsCard } from "@/components/goals-card";
import { Screen } from "@/components/screen";
import { StatsRow } from "@/components/stats-row";
import { getTaskProgress } from "@/lib/progress-reads";
import { requireAuth } from "@/lib/session";
import { BreakdownCard } from "./breakdown-card";
import { TasksTrendCard } from "./tasks-trend-card";
import { WeekdaysCard } from "./weekdays-card";

export const metadata: Metadata = { title: "Task progress" };

// Task progress (DESIGN.md §14), opened from the Today card: streak stats,
// the tasks trend, the tasks and streak goals, a year of task days, the best
// weekdays and what the finished tasks were. The last two wait for data.
export default async function TaskProgressPage() {
  const user = await requireAuth();
  const { taskTrends, weeklyGoals, activeDays, grid, weekdays, breakdown } = await getTaskProgress(user);
  const { currentStreak, bestStreak, tasks } = weeklyGoals;

  return (
    <Screen title="Task progress" back={{ href: "/", label: "Today" }}>
      <div className="flex flex-col gap-cards">
        <StatsRow
          items={[
            { value: currentStreak, label: "day streak" },
            { value: bestStreak, label: "best streak" },
            { value: `${activeDays}/30`, label: "active days" },
          ]}
        />
        <TasksTrendCard trends={taskTrends} />
        <GoalsCard
          goals={[
            { icon: CheckSquare, label: "Tasks this week", ...tasks },
            // Nothing to chase until there has been a streak.
            ...(bestStreak > 0
              ? [
                  {
                    icon: Flame,
                    label: "Streak to record",
                    done: currentStreak,
                    target: bestStreak,
                    pct: Math.round((currentStreak / bestStreak) * 100),
                  },
                ]
              : []),
          ]}
        />
        <ActivityGrid grid={grid} noun="task" />
        {weekdays && <WeekdaysCard weekdays={weekdays} />}
        {breakdown.total > 0 && <BreakdownCard breakdown={breakdown} />}
      </div>
    </Screen>
  );
}
