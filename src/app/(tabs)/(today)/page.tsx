import type { Metadata } from "next";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { Screen } from "@/components/screen";
import { getActivity } from "@/lib/activity-reads";
import { getCalendarRange } from "@/lib/calendar-reads";
import { formatEyebrowDate, localDate } from "@/lib/day";
import { buildGrid } from "@/lib/grid";
import { countsToday } from "@/lib/series";
import { requireAuth } from "@/lib/session";
import { getTodayWorkoutStatus } from "@/lib/session-reads";
import { computeStreak } from "@/lib/streak";
import { getTodayTodos } from "@/lib/todos";
import { getTrainingSetup } from "@/lib/training-reads";
import { AddTodoSheet } from "../add-todo-sheet";
import { SplitCard } from "../split-card";
import { TaskList } from "../task-list";
import { TodayCard } from "../today-card";
import { UpNextCard } from "../up-next-card";

export const metadata: Metadata = { title: "Today" };

// Today: date eyebrow, title, the Today card, today's split from the weekly
// schedule (with active/done states), what's up next, the task list and the Add Todo FAB/sheet.
export default async function TodayPage() {
  // Also makes the page dynamic (it reads the session cookie), so the data is
  // fetched per request instead of being frozen at build time.
  const user = await requireAuth();
  const now = new Date();
  const timeZone = user.timeZone;
  const today = localDate(timeZone, now);
  const [todos, activity, training, calendar, workout] = await Promise.all([
    getTodayTodos(user, now),
    getActivity(user, now),
    getTrainingSetup(user, now),
    getCalendarRange(user, today, today),
    getTodayWorkoutStatus(user, now),
  ]);
  const split = training.schedule[training.todayDow];
  const { streak, activeToday } = computeStreak(activity.rows, activity.today, activity.restDaysOfWeek);
  // An edited plan counts only for the split it was made for.
  const planned = workout.planned?.split === split ? workout.planned : null;
  const exerciseCount = split ? (planned?.activeCount ?? training.programs[split].length) : 0;

  return (
    <Screen
      title="Today"
      eyebrow={formatEyebrowDate(timeZone, now)}
      eyebrowHref="/calendar"
      action={
        <Link href="/profile" aria-label="Open profile" className="rounded-full transition-transform active:scale-95">
          <Avatar name={user.name} image={user.image} />
        </Link>
      }
    >
      <TodayCard
        done={todos.filter((t) => t.done).length}
        total={todos.filter((t) => countsToday(t, today)).length}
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
      <UpNextCard data={calendar} timeZone={timeZone} initialNow={now.getTime()} />
      <TaskList todos={todos} today={activity.today} />
      <AddTodoSheet today={activity.today} raised={workout.activeSession !== null} />
    </Screen>
  );
}
