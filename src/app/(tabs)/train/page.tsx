import type { Metadata } from "next";
import { Screen } from "@/components/screen";

export const metadata: Metadata = { title: "Train" };

// Train: today's split, Today's plan and the session. Built in Phases 5–6;
// this is the route stub for the app shell.
export default function TrainPage() {
  return (
    <Screen title="Train">
      <p className="text-meta text-muted-foreground">Workouts arrive in Phase 6.</p>
    </Screen>
  );
}
