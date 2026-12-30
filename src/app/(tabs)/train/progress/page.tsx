import { Dumbbell } from "lucide-react";
import type { Metadata } from "next";
import { ActivityGrid } from "@/components/activity-grid";
import { GoalsCard } from "@/components/goals-card";
import { Screen } from "@/components/screen";
import { StatsRow } from "@/components/stats-row";
import { getTrainingProgress } from "@/lib/progress-reads";
import { requireAuth } from "@/lib/session";
import { ExerciseProgressionCard } from "./exercise-progression-card";
import { HistoryCard } from "./history-card";
import { RecordsCard } from "./records-card";
import { TrainingWeeksCard } from "./training-weeks-card";

export const metadata: Metadata = { title: "Training progress" };

// Training progress (DESIGN.md §05), opened from the grid card on Train:
// session stats, the 12-month training grid, the workouts goal, training per
// week, the per-exercise progression chart, and the latest records and workouts
// (the rest are on Workout records). A new account sees neither of the empty
// lists nor the empty weeks.
export default async function TrainingProgressPage() {
  const user = await requireAuth();
  const {
    grid,
    sessions,
    workouts,
    lastDurationMinutes,
    weeks,
    progression,
    records,
    recordCount,
    history,
    workoutCount,
  } = await getTrainingProgress(user);
  const unit = user.weightUnit;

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
        <ActivityGrid grid={grid} noun="training" />
        <GoalsCard goals={[{ icon: Dumbbell, label: "Workouts this week", ...workouts }]} />
        {history.length > 0 && <TrainingWeeksCard data={weeks} unit={unit} />}
        <ExerciseProgressionCard progression={progression} />
        {records.length > 0 && <RecordsCard records={records} count={recordCount} unit={unit} />}
        {history.length > 0 && <HistoryCard history={history} count={workoutCount} unit={unit} />}
      </div>
    </Screen>
  );
}
