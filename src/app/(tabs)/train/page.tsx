import type { Metadata } from "next";
import { Screen } from "@/components/screen";
import { getActivity } from "@/lib/activity-reads";
import { buildTrainingGrid, TRAIN_CARD_WEEKS } from "@/lib/grid";
import { getWeightUnit } from "@/lib/prefs";
import { requireAuth } from "@/lib/session";
import { getTrainPageData } from "@/lib/session-reads";
import { getTrainingSetup } from "@/lib/training-reads";
import { ActiveSessionView } from "./active-session";
import { SettingsSheet } from "./settings-sheet";
import { TrainGridCard } from "./train-grid-card";
import { TrainIdle } from "./train-idle";

export const metadata: Metadata = { title: "Train" };

// Train (DESIGN.md "02 · Train" / "03 · Active session"):
// - When a session is active, renders the full deep-green session logger.
// - Otherwise renders the training grid card, today's scheduled split (or Rest / Done), Today's plan,
//   the This week strip, and the Settings gear.
export default async function TrainPage() {
  await requireAuth();
  const now = new Date();
  const [setup, unit, activity] = await Promise.all([getTrainingSetup(now), getWeightUnit(), getActivity(now)]);
  const train = await getTrainPageData(setup);

  if (train.activeSession) {
    return (
      <ActiveSessionView
        session={train.activeSession}
        exercises={setup.exercises}
        unit={unit}
        initialNow={now.getTime()}
      />
    );
  }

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
      <TrainGridCard
        {...buildTrainingGrid(activity.rows, activity.today, activity.restDaysOfWeek, TRAIN_CARD_WEEKS)}
      />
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
