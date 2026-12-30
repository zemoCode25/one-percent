"use client";

import { Share } from "lucide-react";
import { useState } from "react";
import { ViewSwitch } from "@/components/view-switch";
import { Button } from "@/components/ui/button";
import { groupByMonth, type WorkoutRecordsData } from "@/lib/progress";
import { plural, recordsPicture, workoutPicture, type SharePicture } from "@/lib/share-picture";
import type { Split, WeightUnit } from "@/lib/training";
import { RecordRow } from "../record-row";
import { ShareSheet } from "../share-sheet";
import { WorkoutRow } from "../workout-row";

type Tab = "workouts" | "records";
const TABS = [
  { value: "workouts", label: "Workouts" },
  { value: "records", label: "Personal records" },
] as const;
const FILTERS = [
  { value: "all", label: "All" },
  { value: "upper", label: "Upper" },
  { value: "lower", label: "Lower" },
] as const;

/** How many months show at first, and with each "Show older workouts". */
const MONTHS = 3;

export function RecordsView({
  today,
  workouts,
  records,
  unit,
  name,
  initialTab,
}: WorkoutRecordsData & { unit: WeightUnit; name: string | null; initialTab: Tab }) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [filter, setFilter] = useState<Split | "all">("all");
  const [monthsShown, setMonthsShown] = useState(MONTHS);
  const [openId, setOpenId] = useState<number | null>(null);
  const [sharing, setSharing] = useState<{ title: string; picture: SharePicture } | null>(null);
  const [shareOpen, setShareOpen] = useState(false);

  if (workouts.length === 0) return <Empty>No workouts yet. Finish one and it shows up here.</Empty>;

  const inFilter = ({ split }: { split: Split }) => filter === "all" || split === filter;
  const shownWorkouts = workouts.filter(inFilter);
  const shownRecords = records.filter(inFilter);
  const months = groupByMonth(shownWorkouts, today);
  const count = tab === "workouts" ? shownWorkouts.length : shownRecords.length;

  function share(title: string, picture: SharePicture) {
    setSharing({ title, picture });
    setShareOpen(true);
  }

  return (
    <div className="pb-6">
      <ViewSwitch label="Show" options={TABS} value={tab} onChange={setTab} />
      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="text-[14px] font-semibold text-muted-foreground tabular-nums" aria-live="polite">
          {plural(count, tab === "workouts" ? "workout" : "exercise")}
        </p>
        <ViewSwitch label="Split" options={FILTERS} value={filter} onChange={setFilter} className="w-[204px] flex-none" />
      </div>

      {count === 0 ? (
        <Empty>Nothing here yet.</Empty>
      ) : tab === "records" ? (
        <>
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              share(
                "Share records",
                recordsPicture(
                  { records: shownRecords, workoutCount: shownWorkouts.length, split: filter === "all" ? null : filter },
                  unit,
                  today,
                ),
              )
            }
            className="mt-4 mb-3 h-12 w-full gap-2 rounded-full border-lime-line bg-lime-tint text-[15px] font-bold text-green"
          >
            <Share className="size-[18px]" strokeWidth={2} aria-hidden />
            Share records
          </Button>
          <ul className="divide-y divide-hair rounded-card border border-hair bg-card px-4">
            {shownRecords.map((r) => (
              <RecordRow key={r.exerciseId} record={r} unit={unit} />
            ))}
          </ul>
        </>
      ) : (
        <>
          {months.slice(0, monthsShown).map((month) => (
            <section key={month.key} aria-labelledby={`month-${month.key}`}>
              <div className="mt-6 mb-3 flex items-baseline justify-between gap-3">
                <h2 id={`month-${month.key}`} className="text-[18px] font-bold tracking-[-0.02em]">
                  {month.label}
                </h2>
                <span className="text-[14px] font-semibold text-muted-foreground tabular-nums">
                  {plural(month.workouts.length, "workout")}
                </span>
              </div>
              <ul className="divide-y divide-hair rounded-card border border-hair bg-card px-4">
                {month.workouts.map((w) => (
                  <WorkoutRow
                    key={w.id}
                    workout={w}
                    unit={unit}
                    open={openId === w.id}
                    onToggle={() => setOpenId(openId === w.id ? null : w.id)}
                  >
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => share("Share workout", workoutPicture(w, unit))}
                      className="mt-3 h-12 w-full gap-2 rounded-full border-hair bg-card text-[15px] font-bold text-green"
                    >
                      <Share className="size-[18px]" strokeWidth={2} aria-hidden />
                      Share workout
                    </Button>
                  </WorkoutRow>
                ))}
              </ul>
            </section>
          ))}
          {months.length > monthsShown && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setMonthsShown(monthsShown + MONTHS)}
              className="mt-5 h-primary w-full rounded-full border-hair bg-card text-row font-bold text-green"
            >
              Show older workouts
            </Button>
          )}
        </>
      )}

      <ShareSheet
        open={shareOpen}
        onOpenChange={setShareOpen}
        title={sharing?.title ?? "Share"}
        picture={sharing?.picture ?? null}
        name={name}
      />
    </div>
  );
}

function Empty({ children }: { children: string }) {
  return (
    <p className="mt-5 rounded-card border-[1.5px] border-dashed border-border-strong p-7 text-center text-meta text-muted-foreground">
      {children}
    </p>
  );
}
