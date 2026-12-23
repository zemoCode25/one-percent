import type { Metadata } from "next";
import { Screen } from "@/components/screen";
import { getActivity } from "@/lib/activity-reads";
import { appTimeZone, formatEyebrowDate } from "@/lib/day";
import { buildGrid } from "@/lib/grid";
import { requireAuth } from "@/lib/session";
import { getTodayWorkoutStatus } from "@/lib/session-reads";
import { computeStreak } from "@/lib/streak";
import { getTodayTodos } from "@/lib/todos";
import { getTrainingSetup } from "@/lib/training-reads";
import { AddTodoSheet } from "./add-todo-sheet";
import { SplitCard } from "./split-card";
import { TaskList } from "./task-list";
import { TodayCard } from "./today-card";

export const metadata: Metadata = { title: "Today" };

// Today: date eyebrow, title, the Today card, today's split from the weekly
// schedule (with active/done states), the task list and the Add Todo FAB/sheet.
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
  const workout = await getTodayWorkoutStatus(split, now);
  const { streak, activeToday } = computeStreak(activity.rows, activity.today, activity.restDaysOfWeek);
  const exerciseCount = split ? (workout.plannedActiveCount ?? training.programs[split].length) : 0;

  return (
    <Screen title="Today" eyebrow={formatEyebrowDate(appTimeZone(), now)}>
      <TodayCard
        done={todos.filter((t) => t.done).length}
        total={todos.length}
        streak={streak}
        activeToday={activeToday}
        week={buildGrid(activity.rows, activity.today, activity.restDaysOfWeek, 1).weeks[0]}
      />
      <SplitCard
        split={split}
        exerciseCount={exerciseCount}
        activeSession={workout.activeSession}
        doneToday={workout.doneToday}
        initialNow={now.getTime()}
      />
      <TaskList todos={todos} today={activity.today} />
      <AddTodoSheet raised={workout.activeSession !== null} />
    </Screen>
  );
}
