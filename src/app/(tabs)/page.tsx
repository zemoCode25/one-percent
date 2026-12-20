import type { Metadata } from "next";
import { Screen } from "@/components/screen";
import { appTimeZone, formatEyebrowDate } from "@/lib/day";
import { requireAuth } from "@/lib/session";
import { getTodayTodos } from "@/lib/todos";
import { TaskList } from "./task-list";

export const metadata: Metadata = { title: "Today" };

// Today: date eyebrow, title and the task list. The streak card and the
// split card arrive in Phase 4 / Phase 6.
export default async function TodayPage() {
  // Also makes the page dynamic (it reads the session cookie), so the list is
  // fetched per request instead of being frozen at build time.
  await requireAuth();
  const todos = await getTodayTodos();

  return (
    <Screen title="Today" eyebrow={formatEyebrowDate(appTimeZone())}>
      <TaskList todos={todos} />
    </Screen>
  );
}
