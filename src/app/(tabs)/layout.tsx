import { DayRefresh } from "@/components/day-refresh";
import { MiniSessionBar } from "@/components/mini-session-bar";
import { PushSync } from "@/components/push-sync";
import { ReminderPrompt } from "@/components/reminder-prompt";
import { TabBar } from "@/components/tab-bar";
import { localDate } from "@/lib/day";
import { REMINDERS_AVAILABLE } from "@/lib/reminders";
import { getCurrentUser } from "@/lib/session";
import { getActiveSessionSummary } from "@/lib/session-reads";
import { cn } from "@/lib/utils";

// Layout for the tab screens. Bottom padding keeps content clear of the
// fixed tab bar (and the mini session bar when a workout is running) plus
// the home indicator.
export default async function TabsLayout({ children }: LayoutProps<"/">) {
  const now = new Date();
  let activeSession = null;
  let timeZone: string | null = null;
  let userId: string | null = null;
  try {
    const user = await getCurrentUser();
    if (user) {
      timeZone = user.timeZone;
      userId = user.id;
      activeSession = await getActiveSessionSummary(user);
    }
  } catch (error) {
    // Keep the layout and tab bar alive so (tabs)/error.tsx can handle DB
    // outages and a missing APP_TIMEZONE.
    console.error("[layout] loading failed", error);
  }

  return (
    <>
      {/* data-session tells Train's loading screen which shape to show. */}
      <div
        data-session={activeSession ? "" : undefined}
        className={cn(
          "group/tabs flex flex-1 flex-col",
          activeSession
            ? "pb-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+76px)]"
            : "pb-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom))]",
        )}
      >
        {children}
      </div>
      <MiniSessionBar session={activeSession} initialNow={now.getTime()} />
      <TabBar />
      {REMINDERS_AVAILABLE && userId && (
        <>
          <PushSync userId={userId} session={activeSession} />
          <ReminderPrompt userId={userId} />
        </>
      )}
      {timeZone && <DayRefresh timeZone={timeZone} loadedDay={localDate(timeZone, now)} initialNow={now.getTime()} />}
    </>
  );
}
