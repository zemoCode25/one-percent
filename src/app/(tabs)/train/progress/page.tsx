import { Dumbbell } from "lucide-react";
import type { Metadata } from "next";
import { GoalsCard } from "@/components/goals-card";
import { Screen } from "@/components/screen";
import { StatsRow } from "@/components/stats-row";
import { getTrainingProgress } from "@/lib/progress-reads";
import { requireAuth } from "@/lib/session";
import { ActivityGrid } from "./activity-grid";
import { ExerciseProgressionCard } from "./exercise-progression-card";

export const metadata: Metadata = { title: "Training progress" };

// Training progress (DESIGN.md §05), opened from the grid card on Train:
// session stats, the 12-month training grid, the workouts goal and the
// per-exercise progression chart.
export default async function TrainingProgressPage() {
  const user = await requireAuth();
  const { grid, sessions, workouts, lastDurationMinutes, progression } = await getTrainingProgress(user);

  return (
    <Screen title="Training progress" back={{ href: "/train", label: "Train" }}>
      <div className="flex flex-col gap-cards">
        <StatsRow
          items={[
            { value: sessions, label: sessions === 1 ? "session" : "sessions" },
            { value: `${workouts.done}/${workouts.target}`, label: "this week" },
            { value: lastDurationMinutes === null ? "–" : `${lastDurationMinutes}m`, label: "last session" },
          ]}
        />
        <ActivityGrid grid={grid} />
        <GoalsCard goals={[{ icon: Dumbbell, label: "Workouts this week", ...workouts }]} />
        <ExerciseProgressionCard progression={progression} />
      </div>
    </Screen>
  );
}
