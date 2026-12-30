"use client";

import { ChartColumn } from "lucide-react";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { ViewSwitch } from "@/components/view-switch";
import { TRAINING_METRICS, TRAINING_WEEKS, type TrainingMetric, type TrainingWeeks } from "@/lib/progress";
import type { WeightUnit } from "@/lib/training";
import { cn } from "@/lib/utils";

const METRICS = (Object.keys(TRAINING_METRICS) as TrainingMetric[]).map((value) => ({
  value,
  label: TRAINING_METRICS[value],
}));

const chartConfig = { value: { label: "Training", color: "var(--lime)" } } satisfies ChartConfig;

function unitOf(metric: TrainingMetric, n: number, unit: WeightUnit): string {
  if (metric === "volume") return unit;
  return metric === "sets" ? (n === 1 ? "set" : "sets") : n === 1 ? "workout" : "workouts";
}

// Volume, sets or workouts per week on Training progress (DESIGN.md §05).
export function TrainingWeeksCard({ data, unit }: { data: TrainingWeeks; unit: WeightUnit }) {
  const [metric, setMetric] = useState<TrainingMetric>("volume");
  const { weeks, lastWeekByNow } = data;
  const thisWeek = weeks[weeks.length - 1][metric];
  const delta = lastWeekByNow && thisWeek - lastWeekByNow[metric];
  const text = (n: number) => `${n.toLocaleString("en-US")} ${unitOf(metric, n, unit)}`;
  const points = weeks.map((week, i) => ({
    label: i === weeks.length - 1 ? "This week" : `Week of ${week.label}`,
    value: week[metric],
    fill: i === weeks.length - 1 ? "var(--green)" : "var(--lime)",
  }));

  return (
    <section className="rounded-card border border-hair bg-card p-5" aria-labelledby="weeks-h">
      <div className="flex items-center justify-between gap-3">
        <h2 id="weeks-h" className="inline-flex items-center gap-2 text-[18px] font-bold tracking-[-0.02em]">
          <ChartColumn className="size-[18px] text-green-soft" strokeWidth={2} aria-hidden />
          Weekly training
        </h2>
        <span className="text-[14px] font-semibold text-muted-foreground">{TRAINING_WEEKS} weeks</span>
      </div>

      <ViewSwitch label="Measure" options={METRICS} value={metric} onChange={setMetric} className="mt-3" />

      <div className="mt-4 flex flex-wrap items-baseline gap-x-2 gap-y-1.5">
        <b className="text-[40px] leading-none font-extrabold tracking-[-0.035em] tabular-nums">
          {thisWeek.toLocaleString("en-US")}
        </b>
        <span className="text-[15px] font-semibold text-muted-foreground">
          {unitOf(metric, thisWeek, unit)} this week
        </span>
        {delta !== null && (
          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 text-[12.5px] font-bold tabular-nums",
              delta > 0 ? "bg-lime-tint text-green-soft" : "bg-chip text-muted-foreground",
            )}
          >
            {delta === 0
              ? "Same as last week by now"
              : `${delta > 0 ? "+" : "−"}${Math.abs(delta).toLocaleString("en-US")} vs last week by now`}
          </span>
        )}
      </div>

      <div
        role="img"
        aria-label={`${TRAINING_METRICS[metric]} per week, oldest first: ${points.map((p) => text(p.value)).join(", ")}`}
        className="mt-3"
      >
        <ChartContainer config={chartConfig} className="aspect-auto h-[126px] w-full">
          <BarChart data={points} margin={{ top: 8, right: 0, left: 0, bottom: 0 }} barCategoryGap="22%">
            <CartesianGrid vertical={false} stroke="var(--hair)" strokeDasharray="3 4" />
            <XAxis dataKey="label" hide />
            <YAxis hide domain={[0, "dataMax"]} />
            <ChartTooltip
              cursor={{ fill: "var(--chip)" }}
              content={
                <ChartTooltipContent
                  hideIndicator
                  labelFormatter={(_label, payload) => payload?.[0]?.payload?.label ?? ""}
                  formatter={(value) => (
                    <span className="font-bold text-green tabular-nums">{text(Number(value))}</span>
                  )}
                />
              }
            />
            <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
          </BarChart>
        </ChartContainer>
      </div>
      <div
        aria-hidden
        className="mt-1.5 flex justify-between text-[13px] font-semibold text-muted-foreground tabular-nums"
      >
        <span>{weeks[0].label}</span>
        <span>This week</span>
      </div>
    </section>
  );
}
