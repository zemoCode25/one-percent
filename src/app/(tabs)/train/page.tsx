import type { Metadata } from "next";
import { Screen } from "@/components/screen";
import { getWeightUnit } from "@/lib/prefs";
import { requireAuth } from "@/lib/session";
import { getTrainPageData } from "@/lib/session-reads";
import { getTrainingSetup } from "@/lib/training-reads";
import { SettingsSheet } from "./settings-sheet";
import { TrainIdle } from "./train-idle";

export const metadata: Metadata = { title: "Train" };

export default async function TrainPage() {
  await requireAuth();
  const now = new Date();
  const [setup, unit] = await Promise.all([getTrainingSetup(now), getWeightUnit()]);
  const train = await getTrainPageData(setup);

  return (
    <Screen
      title="Train"
      action={
        <SettingsSheet
          data={{
            todayDow: setup.todayDow,
            schedule: setup.schedule,
            programs: setup.programs,
            exercises: setup.exercises,
            goals: setup.goals,
            unit,
          }}
        />
      }
    >
      <TrainIdle
        scheduledSplit={setup.schedule[setup.todayDow]}
        doneToday={train.doneToday}
        lastDurationMinutes={train.lastDurationMinutes}
        todayDurationMinutes={train.todayDurationMinutes}
        planItems={train.planItems}
        programs={setup.programs}
        exercises={setup.exercises}
        unit={unit}
        week={train.week}
      />
    </Screen>
  );
}
