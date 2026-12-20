import type { Metadata } from "next";
import { Screen } from "@/components/screen";
import { getActivity } from "@/lib/activity-reads";
import { buildGrid } from "@/lib/grid";
import { requireAuth } from "@/lib/session";
import { ActivityGrid } from "./activity-grid";

export const metadata: Metadata = { title: "Progress" };

// Progress: the activity grid (Phase 4). The trend, goals and exercise
// charts arrive in Phase 7.
export default async function ProgressPage() {
  await requireAuth();
  const activity = await getActivity();
  const grid = buildGrid(activity.rows, activity.today, activity.restDaysOfWeek);
  return (
    <Screen title="Progress">
      <ActivityGrid grid={grid} />
    </Screen>
  );
}
