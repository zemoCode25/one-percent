import type { Metadata } from "next";
import { loadWindow, parseCalendarParams } from "@/lib/calendar";
import { getCalendarRange } from "@/lib/calendar-reads";
import { localDate } from "@/lib/day";
import { requireAuth } from "@/lib/session";
import { getActiveSessionSummary } from "@/lib/session-reads";
import { CalendarScreen } from "./calendar-screen";

export const metadata: Metadata = { title: "Calendar" };

// Calendar (DESIGN.md "09 / 10 · Calendar"). The view and date live in the
// URL; this loads the weeks around the date and the client moves inside them.
export default async function CalendarPage({ searchParams }: PageProps<"/calendar">) {
  const user = await requireAuth();
  const now = new Date();
  const timeZone = user.timeZone;
  const { date } = parseCalendarParams(await searchParams, localDate(timeZone, now));
  const { from, to } = loadWindow(date);
  const [data, activeSession] = await Promise.all([getCalendarRange(user, from, to), getActiveSessionSummary(user)]);

  return (
    <CalendarScreen
      data={data}
      timeZone={timeZone}
      initialNow={now.getTime()}
      sessionRunning={activeSession !== null}
    />
  );
}
