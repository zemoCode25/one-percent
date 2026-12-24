import type { ReactNode, Ref } from "react";
import type { CalendarView } from "@/lib/calendar";
import { cn } from "@/lib/utils";

// The calendar's frame: a fixed header with its own scrolling body, ending at
// the tab bar. Shared by the screen and its loading state.
export function CalendarFrame({
  header,
  children,
  bodyRef,
  raised = false,
}: {
  header: ReactNode;
  children: ReactNode;
  bodyRef?: Ref<HTMLDivElement>;
  /** Leaves room for the mini session bar. */
  raised?: boolean;
}) {
  return (
    <main className="fixed inset-x-0 top-0 bottom-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom))] flex flex-col">
      <div className="flex-none border-b border-hair px-gutter pt-[calc(env(safe-area-inset-top)+20px)]">{header}</div>
      <div
        ref={bodyRef}
        className={cn(
          "relative min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          raised ? "pb-[164px]" : "pb-[96px]",
        )}
      >
        {children}
      </div>
    </main>
  );
}

const block = "block rounded-lg bg-i0 animate-breathe motion-reduce:animate-none";

/** Placeholder blocks while a view's days are on their way. */
export function CalendarSkeleton({ view }: { view: CalendarView }) {
  return (
    <div role="status">
      <span className="sr-only">Loading the calendar</span>
      {view === "month" ? (
        <div className="grid grid-cols-7 px-3 pt-8">
          {Array.from({ length: 35 }, (_, i) => (
            <div key={i} className="min-h-[74px] space-y-1 border-t border-hair px-0.5 py-1">
              <span className={cn(block, "size-6 rounded-full")} />
              <span className={cn(block, "h-3.5")} />
            </div>
          ))}
        </div>
      ) : view === "list" ? (
        <div className="px-gutter pt-6">
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className="flex items-center gap-3 border-b border-hair py-3">
              <span className={cn(block, "h-3.5 w-[46px]")} />
              <span className={cn(block, "h-9 flex-1")} />
            </div>
          ))}
        </div>
      ) : (
        <>
          <div className="border-b border-hair py-2 pr-4 pl-[54px]">
            <span className={cn(block, "h-8")} />
          </div>
          <div className="relative mr-4 ml-[52px] h-[400px] border-l border-hair">
            {[
              [8, 52],
              [84, 78],
              [196, 52],
              [280, 104],
            ].map(([top, height]) => (
              <span key={top} className={cn(block, "absolute inset-x-0.5")} style={{ top, height }} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
