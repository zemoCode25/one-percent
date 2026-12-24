import { CalendarFrame, CalendarSkeleton } from "./calendar-frame";

export default function CalendarLoading() {
  return (
    <CalendarFrame
      header={
        <div aria-hidden className="space-y-4 pb-3">
          <div className="h-[54px]" />
          <div className="h-[46px] rounded-full bg-field" />
        </div>
      }
    >
      <CalendarSkeleton view="day" />
    </CalendarFrame>
  );
}
