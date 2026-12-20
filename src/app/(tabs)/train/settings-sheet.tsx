"use client";

import { Settings, X } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { DAY_LABEL, SPLIT_LABEL, WEEK_ORDER, type Schedule, type Split } from "@/lib/training";
import { cn } from "@/lib/utils";
import { upsertSchedule } from "./settings-actions";

export type SettingsData = {
  todayDow: number;
  schedule: Schedule;
};

// The settings sheet behind Train's gear (DESIGN.md "06 · Settings sheet").
// Swiping it down closes it; the ✕ closes it too.
export function SettingsSheet({ data }: { data: SettingsData }) {
  const [open, setOpen] = useState(false);

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger
        aria-label="Settings"
        className="grid size-[50px] flex-none place-items-center rounded-full border border-hair bg-card text-green"
      >
        <Settings className="size-[22px]" strokeWidth={1.8} />
      </DrawerTrigger>
      <DrawerContent>
        <div className="overflow-y-auto px-gutter pb-[calc(env(safe-area-inset-bottom)+28px)]">
          <div className="flex items-center justify-between">
            <DrawerTitle className="text-sheet font-extrabold">Weekly Schedule</DrawerTitle>
            <CloseButton label="Close settings" onClick={() => setOpen(false)} />
          </div>
          <DrawerDescription className="mt-1.5 mb-[18px] text-[16px] font-medium text-muted-foreground">
            Set the split for each day. Rest counts as complete.
          </DrawerDescription>
          {/* Keyed on the saved schedule so the draft resets after a save
              or when the sheet reopens with fresh data. */}
          <ScheduleEditor key={data.schedule.join()} schedule={data.schedule} todayDow={data.todayDow} />
        </div>
      </DrawerContent>
    </Drawer>
  );
}

export function CloseButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid size-10 flex-none place-items-center rounded-full bg-chip text-green"
    >
      <X className="size-[18px]" strokeWidth={2.4} />
    </button>
  );
}

const OPTIONS: (Split | null)[] = ["upper", "lower", null];

function ScheduleEditor({ schedule, todayDow }: { schedule: Schedule; todayDow: number }) {
  const [draft, setDraft] = useState<Schedule>(schedule);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const changed = draft.some((v, i) => v !== schedule[i]);

  function save() {
    setError(null);
    startTransition(async () => {
      try {
        const result = await upsertSchedule(draft);
        if (!result.ok) setError(result.error);
      } catch {
        setError("No connection. The schedule wasn't saved.");
      }
    });
  }

  return (
    <>
      <div className="flex flex-col">
        {WEEK_ORDER.map((dow) => (
          <div
            key={dow}
            className={cn(
              "-mx-2.5 grid grid-cols-[54px_1fr] items-center rounded-[20px] px-2.5 py-[7px]",
              dow === todayDow && "bg-lime-tint",
            )}
          >
            <b className="text-[17px] font-bold">{DAY_LABEL[dow]}</b>
            <div role="radiogroup" aria-label={`${DAY_LABEL[dow]} split`} className="flex gap-1 rounded-full bg-field p-[5px]">
              {OPTIONS.map((option) => {
                const on = draft[dow] === option;
                return (
                  <button
                    key={option ?? "rest"}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setDraft((d) => d.map((v, i) => (i === dow ? option : v)))}
                    className={cn(
                      "h-[38px] flex-1 rounded-full text-[14px] font-semibold text-muted-foreground transition-colors",
                      on && "bg-lime font-bold text-green",
                    )}
                  >
                    {option ? SPLIT_LABEL[option] : "Rest"}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      {error && (
        <p role="alert" className="mt-3 text-meta text-destructive">
          {error}
        </p>
      )}
      <Button
        type="button"
        onClick={save}
        disabled={!changed || pending}
        className="mt-[22px] h-primary w-full rounded-full text-row font-bold disabled:bg-[#ECECE7] disabled:text-[#B9BBB4] disabled:opacity-100"
      >
        {pending ? "Saving…" : changed ? "Save schedule" : "Schedule saved"}
      </Button>
    </>
  );
}
