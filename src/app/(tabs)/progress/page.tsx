import type { Metadata } from "next";
import { Screen } from "@/components/screen";

export const metadata: Metadata = { title: "Progress" };

// Progress: contribution grid, trend, goals and exercise charts. Built in
// Phases 4 and 7; this is the route stub for the app shell.
export default function ProgressPage() {
  return (
    <Screen title="Progress">
      <p className="text-meta text-muted-foreground">Charts arrive in Phase 7.</p>
    </Screen>
  );
}
