import type { Metadata } from "next";
import { Screen } from "@/components/screen";
import { getWorkoutRecords } from "@/lib/progress-reads";
import { requireAuth } from "@/lib/session";
import { publicName } from "@/lib/user";
import { RecordsView } from "./records-view";

export const metadata: Metadata = { title: "Workout records" };

// Workout records (DESIGN.md §19), opened from "See all" on Training progress:
// every finished workout and every personal record, each to share as a picture.
// ?show=records opens on the personal records.
export default async function WorkoutRecordsPage({ searchParams }: PageProps<"/train/records">) {
  const user = await requireAuth();
  const [{ show }, data] = await Promise.all([searchParams, getWorkoutRecords(user)]);

  return (
    <Screen title="Workout records" back={{ href: "/train/progress", label: "Training progress" }}>
      <RecordsView
        {...data}
        unit={user.weightUnit}
        name={publicName(user)}
        initialTab={show === "records" ? "records" : "workouts"}
      />
    </Screen>
  );
}
