import type { Metadata } from "next";
import { Screen } from "@/components/screen";
import { getProgressData } from "@/lib/progress-reads";
import { requireAuth } from "@/lib/session";
import { ActivityGrid } from "./activity-grid";
import { ExerciseProgressionCard } from "./exercise-progression-card";
import { TasksTrendCard } from "./tasks-trend-card";
import { WeeklyGoalsCard } from "./weekly-goals-card";

export const metadata: Metadata = { title: "Progress" };

// Progress (DESIGN.md §05): 12-month contribution grid, 30-day tasks trend,
// weekly goals (bars, Q7) + best streak, and per-exercise progression chart.
export default async function ProgressPage() {
  await requireAuth();
  const { grid, taskTrend, weeklyGoals, progression } = await getProgressData();

  return (
    <Screen title="Progress">
      <div className="flex flex-col gap-cards">
        <ActivityGrid grid={grid} />
        <TasksTrendCard trend={taskTrend} />
        <WeeklyGoalsCard summary={weeklyGoals} />
        <ExerciseProgressionCard progression={progression} />
      </div>
    </Screen>
  );
}
