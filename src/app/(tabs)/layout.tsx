import { DayRefresh } from "@/components/day-refresh";
import { MiniSessionBar } from "@/components/mini-session-bar";
import { TabBar } from "@/components/tab-bar";
import { appTimeZone, localDate } from "@/lib/day";
import { isAuthenticated } from "@/lib/session";
import { getActiveSessionSummary } from "@/lib/session-reads";
import { cn } from "@/lib/utils";

// Layout for the tab screens. Bottom padding keeps content clear of the
// fixed tab bar (and the mini session bar when a workout is running) plus
// the home indicator.
export default async function TabsLayout({ children }: LayoutProps<"/">) {
  const now = new Date();
  const timeZone = appTimeZone();
  let activeSession = null;
  if (await isAuthenticated()) {
    try {
      activeSession = await getActiveSessionSummary();
    } catch (error) {
      // Keep the layout and tab bar alive so (tabs)/error.tsx can handle DB outages.
      console.error("[layout] getActiveSessionSummary failed", error);
    }
  }

  return (
    <>
      <div
        className={cn(
          "flex flex-1 flex-col",
          activeSession
            ? "pb-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+76px)]"
            : "pb-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom))]",
        )}
      >
        {children}
      </div>
      <MiniSessionBar session={activeSession} initialNow={now.getTime()} />
      <TabBar />
      <DayRefresh timeZone={timeZone} loadedDay={localDate(timeZone, now)} initialNow={now.getTime()} />
    </>
  );
}
