"use client";

import { ChevronDown, TrendingUp } from "lucide-react";
import { useState } from "react";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { ViewSwitch } from "@/components/view-switch";
import {
  formatShortDate,
  PROGRESSION_METRICS,
  PROGRESSION_SESSIONS,
  progressionStats,
  type ProgressionMetric,
  type ProgressionPoint,
  type ProgressionSummary,
} from "@/lib/progress";
import { formatTarget, type ExerciseInfo } from "@/lib/training";
import { cn } from "@/lib/utils";

const chartConfig = {
  value: {
    label: "Best",
    color: "var(--lime)",
  },
} satisfies ChartConfig;

const METRICS = (Object.keys(PROGRESSION_METRICS) as ProgressionMetric[]).map((value) => ({
  value,
  label: PROGRESSION_METRICS[value],
}));

const RANGES = [
  { value: "recent", label: `${PROGRESSION_SESSIONS} sessions` },
  { value: "year", label: "1 year" },
] as const;

const GROUPS: { label: string; has: (e: ExerciseInfo) => boolean }[] = [
  { label: "Upper · Push", has: (e) => e.group === "upper" && e.section !== "pull" },
  { label: "Upper · Pull", has: (e) => e.group === "upper" && e.section === "pull" },
  { label: "Lower", has: (e) => e.group === "lower" },
];

const formatNum = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 1 });

// Per-exercise progression card on Training progress (DESIGN.md §05): heaviest set,
// estimated one-rep max or volume, per session.
// Exercise dropdown (native select: the phone's own picker) + Recharts LineChart
// plotted in the user's weight unit.
export function ExerciseProgressionCard({ progression }: { progression: ProgressionSummary }) {
  const { exercises, pointsById, unit, defaultExerciseId } = progression;
  const [selectedId, setSelectedId] = useState<number | null>(defaultExerciseId);
  const selectedExercise = exercises.find((e) => e.id === selectedId) ?? exercises[0] ?? null;
  const [metric, setMetric] = useState<ProgressionMetric>("weight");
  const [range, setRange] = useState<(typeof RANGES)[number]["value"]>("recent");
  const yearPoints = selectedExercise ? pointsById[selectedExercise.id] : [];
  const points = range === "year" ? yearPoints : yearPoints.slice(-PROGRESSION_SESSIONS);
  const { best, delta } = progressionStats(points, metric);
  // A dot per session turns to noise over a year.
  const showDots = points.length <= PROGRESSION_SESSIONS * 2;

  return (
    <section className="rounded-card border border-hair bg-card p-5" aria-labelledby="progression-h">
      <h2 id="progression-h" className="inline-flex items-center gap-2 text-[18px] font-bold tracking-[-0.02em]">
        <TrendingUp className="size-[18px] text-green-soft" strokeWidth={2} aria-hidden />
        Progression
      </h2>

      <div className="relative mt-3">
        <select
          aria-label="Exercise"
          value={selectedExercise?.id ?? ""}
          onChange={(event) => setSelectedId(Number(event.target.value))}
          className="h-12 w-full cursor-pointer appearance-none rounded-field border border-ring-border bg-card pr-11 pl-4 text-[16px] font-bold tracking-[-0.01em] text-green focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green"
        >
          {GROUPS.map(({ label, has }) => (
            <optgroup key={label} label={label}>
              {exercises.filter(has).map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-4 size-[18px] -translate-y-1/2 text-green-soft"
          strokeWidth={2.2}
        />
      </div>

      {selectedExercise && (
        <>
          <ViewSwitch label="Measure" options={METRICS} value={metric} onChange={setMetric} className="mt-3" />
          <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
            {best ? (
              <div className="flex flex-wrap items-baseline gap-2">
                <b className="text-[40px] leading-none font-extrabold tracking-[-0.035em] tabular-nums">
                  {formatNum(best[metric])}
                </b>
                <span className="text-[15px] font-semibold text-muted-foreground tabular-nums">
                  {unit} · {metric === "weight" ? `${best.reps} reps` : formatShortDate(best.date)}
                </span>
                {delta !== null && (
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-[12.5px] font-bold tabular-nums",
                      delta > 0
                        ? "bg-lime-tint text-green-soft"
                        : "bg-chip text-muted-foreground",
                    )}
                  >
                    {delta > 0 ? "+" : delta < 0 ? "−" : ""}
                    {formatNum(Math.abs(delta))} {unit}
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
                aria-label={`${selectedExercise.name}, ${PROGRESSION_METRICS[metric]}, across ${points.length} ${points.length === 1 ? "session" : "sessions"}, best ${formatNum(best?.[metric] ?? 0)} ${unit}`}
                className="mt-3"
              >
                <ChartContainer config={chartConfig} className="aspect-auto h-[126px] w-full">
                  <LineChart
                    data={points.map((p) => ({ ...p, value: p[metric] }))}
                    margin={{ top: 10, right: 10, left: 10, bottom: 4 }}>
                    <CartesianGrid vertical={false} stroke="var(--hair)" strokeDasharray="3 4" />
                    <XAxis dataKey="date" hide />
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
                          labelFormatter={(_label, payload) => formatShortDate(payload?.[0]?.payload?.date ?? "")}
                          formatter={(_value, _name, item) => {
                            const p = item?.payload as ProgressionPoint | undefined;
                            if (!p) return null;
                            return (
                              <span className="font-bold text-green tabular-nums">
                                {formatNum(p[metric])} {unit}
                                {metric === "weight" && ` × ${p.reps}`} ({p.sets} {p.sets === 1 ? "set" : "sets"})
                              </span>
                            );
                          }}
                        />
                      }
                    />
                    <Line
                      type="monotone"
                      dataKey="value"
                      stroke="var(--lime)"
                      strokeWidth={2.5}
                      dot={(props) => {
                        const isLast = props.index === points.length - 1;
                        if (!isLast && !showDots) return <g key={props.key} />;
                        return (
                          <circle
                            key={props.key}
                            cx={props.cx}
                            cy={props.cy}
                            r={isLast ? 5 : 3.5}
                            fill={isLast ? "var(--green)" : "var(--card)"}
                            stroke={isLast ? "var(--card)" : "var(--lime)"}
                            strokeWidth={2}
                          />
                        );
                      }}
                      activeDot={{ r: 5.5, fill: "var(--green)", stroke: "var(--card)", strokeWidth: 2 }}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ChartContainer>
              </div>

              <div className="mt-1.5 flex justify-between text-[13px] font-semibold text-muted-foreground tabular-nums">
                {points.length === 1 ? (
                  <>
                    <span>{formatShortDate(points[0].date)}</span>
                    <span>Log another session to see your trend</span>
                  </>
                ) : (
                  <>
                    <span>{formatShortDate(points[0].date)}</span>
                    <span>
                      {points.length} sessions · {formatShortDate(points[points.length - 1].date)}
                    </span>
                  </>
                )}
              </div>
              {metric === "oneRepMax" && (
                <p className="mt-2 text-[13px] font-medium text-muted-foreground">
                  The most you could lift once, estimated from your sets.
                </p>
              )}
              {yearPoints.length > PROGRESSION_SESSIONS && (
                <ViewSwitch label="Time range" options={RANGES} value={range} onChange={setRange} className="mt-4" />
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
