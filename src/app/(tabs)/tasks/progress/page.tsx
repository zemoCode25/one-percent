import { CheckSquare, Flame } from "lucide-react";
import type { Metadata } from "next";
import { GoalsCard } from "@/components/goals-card";
import { Screen } from "@/components/screen";
import { StatsRow } from "@/components/stats-row";
import { getTaskProgress } from "@/lib/progress-reads";
import { requireAuth } from "@/lib/session";
import { TasksTrendCard } from "./tasks-trend-card";

export const metadata: Metadata = { title: "Task progress" };

// Task progress (DESIGN.md §14), opened from the Today card: streak stats,
// the 30-day tasks trend, and the tasks and streak goals.
export default async function TaskProgressPage() {
  const user = await requireAuth();
  const { taskTrend, weeklyGoals, activeDays } = await getTaskProgress(user);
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
        <TasksTrendCard trend={taskTrend} />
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
      </div>
    </Screen>
  );
}
