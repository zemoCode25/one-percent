"use client";

import { TrendingUp } from "lucide-react";
import { useState } from "react";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import type { ProgressionSummary } from "@/lib/progress";
import { SPLIT_LABEL, SPLITS, formatTarget, type Split } from "@/lib/training";
import { cn } from "@/lib/utils";

const chartConfig = {
  weight: {
    label: "Best weight",
    color: "var(--lime)",
  },
} satisfies ChartConfig;

function formatNum(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

// Per-exercise weight progression card on Progress (DESIGN.md §05).
// Upper/Lower split filter + scrollable exercise picker + Recharts LineChart
// plotted in the user's preferred weight unit (kg/lb cookie).
export function ExerciseProgressionCard({ progression }: { progression: ProgressionSummary }) {
  const { exercises, seriesById, unit, defaultExerciseId } = progression;
  const initialExercise = exercises.find((e) => e.id === defaultExerciseId) ?? exercises[0] ?? null;
  const [split, setSplit] = useState<Split>(initialExercise?.group ?? "upper");
  const [selectedId, setSelectedId] = useState<number | null>(initialExercise?.id ?? null);

  const visibleExercises = exercises.filter((e) => e.group === split);
  const selectedExercise =
    visibleExercises.find((e) => e.id === selectedId) ?? visibleExercises[0] ?? exercises[0] ?? null;
  const series = selectedExercise ? seriesById[selectedExercise.id] : null;
  const points = series?.points ?? [];
  const best = series?.best ?? null;

  function handleSplitChange(nextSplit: Split) {
    setSplit(nextSplit);
    const inSplit = exercises.filter((e) => e.group === nextSplit);
    const firstTracked = inSplit.find((e) => (seriesById[e.id]?.points.length ?? 0) > 0);
    setSelectedId((firstTracked ?? inSplit[0])?.id ?? null);
  }

  return (
    <section className="rounded-card border border-hair bg-card p-[22px]" aria-labelledby="progression-h">
      <div className="flex items-center justify-between gap-3">
        <h2 id="progression-h" className="inline-flex items-center gap-2 text-[18px] font-bold tracking-[-0.02em]">
          <TrendingUp className="size-[18px] text-green-soft" strokeWidth={2} aria-hidden />
          Progression
        </h2>
        <div
          role="group"
          aria-label="Filter exercises by split"
          className="inline-flex rounded-full bg-field p-1"
        >
          {SPLITS.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={split === s}
              onClick={() => handleSplitChange(s)}
              className={cn(
                "min-h-[30px] rounded-full px-3 text-[13px] font-bold transition-colors",
                split === s ? "bg-lime text-green" : "text-muted-foreground",
              )}
            >
              {SPLIT_LABEL[s]}
            </button>
          ))}
        </div>
      </div>

      {/* Horizontal exercise picker */}
      <div
        role="group"
        aria-label={`${SPLIT_LABEL[split]} exercises`}
        className="-mx-[22px] mt-3.5 flex gap-2 overflow-x-auto px-[22px] pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {visibleExercises.map((ex) => {
          const active = ex.id === selectedExercise?.id;
          const hasData = (seriesById[ex.id]?.points.length ?? 0) > 0;
          return (
            <button
              key={ex.id}
              type="button"
              aria-pressed={active}
              onClick={() => setSelectedId(ex.id)}
              className={cn(
                "inline-flex h-9 flex-none items-center gap-1.5 rounded-full border px-3.5 text-[14px] font-semibold transition-colors",
                active
                  ? "border-lime bg-lime font-bold text-green"
                  : "border-hair bg-card text-foreground active:bg-field",
              )}
            >
              {hasData && (
                <span
                  aria-hidden
                  className={cn("size-1.5 rounded-full", active ? "bg-green" : "bg-lime")}
                />
              )}
              {ex.name}
            </button>
          );
        })}
      </div>

      {selectedExercise && (
        <>
          <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
            {best ? (
              <div className="flex flex-wrap items-baseline gap-2">
                <b className="text-[40px] leading-none font-extrabold tracking-[-0.035em] tabular-nums">
                  {formatNum(best.weight)}
                </b>
                <span className="text-[15px] font-semibold text-muted-foreground tabular-nums">
                  {unit} · {best.reps} reps
                </span>
                {series?.delta !== null && series?.delta !== undefined && (
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-[12.5px] font-bold tabular-nums",
                      series.delta > 0
                        ? "bg-lime-tint text-[#2F5A12]"
                        : "bg-chip text-muted-foreground",
                    )}
                  >
                    {series.delta > 0 ? `+${formatNum(series.delta)}` : formatNum(series.delta)} {unit}
                  </span>
                )}
              </div>
            ) : (
              <span className="text-[14px] font-semibold text-muted-foreground">No sets logged yet</span>
            )}
            <span className="text-[12.5px] font-semibold text-green-soft tabular-nums">
              Target {formatTarget(selectedExercise, unit)}
            </span>
          </div>

          {points.length === 0 ? (
            <p className="mt-4 rounded-field border border-dashed border-hair px-4 py-6 text-center text-[14px] font-medium text-muted-foreground">
              Finish a session with {selectedExercise.name} to chart your progression.
            </p>
          ) : (
            <>
              <div
                role="img"
                aria-label={`${selectedExercise.name} progression across ${points.length} ${points.length === 1 ? "session" : "sessions"}, best ${formatNum(best?.weight ?? 0)} ${unit}`}
                className="mt-3"
              >
                <ChartContainer config={chartConfig} className="aspect-auto h-[126px] w-full">
                  <LineChart data={points} margin={{ top: 10, right: 10, left: 10, bottom: 4 }}>
                    <CartesianGrid vertical={false} stroke="var(--hair)" strokeDasharray="3 4" />
                    <XAxis dataKey="label" hide />
                    <YAxis
                      hide
                      domain={[
                        (min: number) => Math.max(0, Math.floor(min - 2)),
                        (max: number) => Math.ceil(max + 2),
                      ]}
                    />
                    <ChartTooltip
                      cursor={{ stroke: "var(--hair)", strokeWidth: 1.5 }}
                      content={
                        <ChartTooltipContent
                          hideIndicator
                          labelFormatter={(_label, payload) => payload?.[0]?.payload?.label ?? ""}
                          formatter={(_value, _name, item) => {
                            const p = item?.payload as ProgressionSummary["seriesById"][number]["points"][number];
                            if (!p) return null;
                            return (
                              <span className="font-bold text-green tabular-nums">
                                {formatNum(p.weight)} {unit} × {p.reps} ({p.setsCount}{" "}
                                {p.setsCount === 1 ? "set" : "sets"})
                              </span>
                            );
                          }}
                        />
                      }
                    />
                    <Line
                      type="monotone"
                      dataKey="weight"
                      stroke="var(--lime)"
                      strokeWidth={2.5}
                      dot={(props) => {
                        const isLast = props.index === points.length - 1;
                        return (
                          <circle
                            key={props.key}
                            cx={props.cx}
                            cy={props.cy}
                            r={isLast ? 5 : 3.5}
                            fill={isLast ? "var(--green)" : "#ffffff"}
                            stroke={isLast ? "#ffffff" : "var(--lime)"}
                            strokeWidth={2}
                          />
                        );
                      }}
                      activeDot={{ r: 5.5, fill: "var(--green)", stroke: "#ffffff", strokeWidth: 2 }}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ChartContainer>
              </div>

              <div className="mt-1.5 flex justify-between text-[13px] font-semibold text-muted-foreground tabular-nums">
                {points.length === 1 ? (
                  <>
                    <span>{points[0].label}</span>
                    <span>Log another session to see your trend</span>
                  </>
                ) : (
                  <>
                    <span>{points[0].label}</span>
                    <span>
                      {points.length} sessions · {points[points.length - 1].label}
                    </span>
                  </>
                )}
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}
