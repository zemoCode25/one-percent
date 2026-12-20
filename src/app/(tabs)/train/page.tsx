import type { Metadata } from "next";
import { Screen } from "@/components/screen";
import { getWeightUnit } from "@/lib/prefs";
import { requireAuth } from "@/lib/session";
import { SPLIT_LABEL } from "@/lib/training";
import { getTrainingSetup } from "@/lib/training-reads";
import { SettingsSheet } from "./settings-sheet";

export const metadata: Metadata = { title: "Train" };

// Train (DESIGN.md "02 · Train"): today's split from the weekly schedule as a
// display word, with the size of its program. Start Session, Today's plan
// and the session itself arrive in Phase 6. The gear opens the settings sheet.
export default async function TrainPage() {
  await requireAuth();
  const [setup, unit] = await Promise.all([getTrainingSetup(), getWeightUnit()]);
  const split = setup.schedule[setup.todayDow];
  const count = split ? setup.programs[split].length : 0;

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
      <p className="mt-2 text-eyebrow text-muted-foreground uppercase">Today</p>
      <p className="mt-2 -ml-1.25 mb-4 text-display font-extrabold">{split ? SPLIT_LABEL[split] : "Rest"}</p>
      <p className="text-[17px] leading-[1.45] font-medium text-muted-foreground">
        {split
          ? `${count} ${count === 1 ? "exercise" : "exercises"} in the ${SPLIT_LABEL[split]} program.`
          : "Rest day. It counts toward your streak. Finish a task to keep the day active."}
      </p>
    </Screen>
  );
}
