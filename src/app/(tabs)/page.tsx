import type { Metadata } from "next";
import { Screen } from "@/components/screen";
import { getActivity } from "@/lib/activity-reads";
import { appTimeZone, formatEyebrowDate } from "@/lib/day";
import { requireAuth } from "@/lib/session";
import { computeStreak, weekDots } from "@/lib/streak";
import { getTodayTodos } from "@/lib/todos";
import { getTrainingSetup } from "@/lib/training-reads";
import { AddTodoSheet } from "./add-todo-sheet";
import { SplitCard } from "./split-card";
import { StreakCard } from "./streak-card";
import { TaskList } from "./task-list";

export const metadata: Metadata = { title: "Today" };

// Today: date eyebrow, title, the streak card, today's split from the weekly
// schedule, the task list and the Add Todo FAB/sheet.
export default async function TodayPage() {
  // Also makes the page dynamic (it reads the session cookie), so the data is
  // fetched per request instead of being frozen at build time.
  await requireAuth();
  const now = new Date();
  const [todos, activity, training] = await Promise.all([
    getTodayTodos(now),
    getActivity(now),
    getTrainingSetup(now),
  ]);
  const split = training.schedule[training.todayDow];
  const { streak, activeToday } = computeStreak(activity.rows, activity.today, activity.restDaysOfWeek);

  return (
    <Screen title="Today" eyebrow={formatEyebrowDate(appTimeZone(), now)}>
      <StreakCard streak={streak} activeToday={activeToday} week={weekDots(activity.rows, activity.today)} />
      <SplitCard split={split} exerciseCount={split ? training.programs[split].length : 0} />
      <TaskList todos={todos} today={activity.today} />
      <AddTodoSheet />
    </Screen>
  );
}
