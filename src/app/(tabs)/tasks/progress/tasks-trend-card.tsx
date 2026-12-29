"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { ViewSwitch } from "@/components/view-switch";
import { TASK_TREND_RANGES, type TaskTrend, type TaskTrendRange } from "@/lib/progress";
import { cn } from "@/lib/utils";

const chartConfig = {
  completed: {
    label: "Tasks",
    color: "var(--lime)",
  },
} satisfies ChartConfig;

const RANGES = (Object.keys(TASK_TREND_RANGES) as TaskTrendRange[]).map((value) => ({
  value,
  label: TASK_TREND_RANGES[value].label,
}));

// Tasks-completed trend card on Task progress (DESIGN.md §14), a week to a year.
// Reads exclusively from daily_activity via buildTaskTrend().
export function TasksTrendCard({ trends }: { trends: Record<TaskTrendRange, TaskTrend> }) {
  const [range, setRange] = useState<TaskTrendRange>("month");
  const trend = trends[range];
  const { label, bucketDays } = TASK_TREND_RANGES[range];
  const rangeLabel = label.replace("mo", "months");
  const deltaText =
    trend.delta === null
      ? null
      : trend.delta === 0
        ? `Same as previous ${rangeLabel}`
        : `${trend.delta > 0 ? "+" : "−"}${Math.abs(trend.delta).toLocaleString("en-US")} vs previous ${rangeLabel}`;

  return (
    <section className="rounded-card border border-hair bg-card p-5" aria-labelledby="tasks-trend-h">
      <h2 id="tasks-trend-h" className="inline-flex items-center gap-2 text-[18px] font-bold tracking-[-0.02em]">
        <Check className="size-[18px] text-green-soft" strokeWidth={2.4} aria-hidden />
        Tasks completed
      </h2>

      <ViewSwitch label="Time range" options={RANGES} value={range} onChange={setRange} className="mt-3" />

      <div className="mt-4 flex flex-wrap items-baseline gap-2.5">
        <b className="text-[44px] leading-none font-extrabold tracking-[-0.035em] tabular-nums">
          {trend.total.toLocaleString("en-US")}
        </b>
        <span className="text-[14px] font-semibold text-muted-foreground">
          {trend.total === 1 ? "task" : "tasks"}
        </span>
        {deltaText && (
          <span
            className={cn(
              "rounded-full px-2.5 py-1 text-[12.5px] font-bold tabular-nums",
              trend.delta !== null && trend.delta >= 0
                ? "bg-lime-tint text-green-soft"
                : "bg-chip text-muted-foreground",
            )}
          >
            {deltaText}
          </span>
        )}
      </div>

      {trend.total === 0 ? (
        <p className="mt-4 rounded-field border border-dashed border-hair px-4 py-6 text-center text-[14px] font-medium text-muted-foreground">
          No tasks completed in this time. Tick one off on Today to start your trend.
        </p>
      ) : (
        <>
          <div
            role="img"
            aria-label={`${trend.total} tasks completed over the last ${rangeLabel} across ${trend.activeDays} days${bucketDays > 1 ? ", shown per week" : ""}`}
            className="mt-3"
          >
            <ChartContainer config={chartConfig} className="aspect-auto h-[116px] w-full">
              <AreaChart data={trend.points} margin={{ top: 8, right: 6, left: 6, bottom: 2 }}>
                <defs>
                  <linearGradient id="tasksTrendFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--lime)" stopOpacity={0.32} />
                    <stop offset="100%" stopColor="var(--lime-tint)" stopOpacity={0.04} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--hair)" strokeDasharray="3 4" />
                <XAxis dataKey="label" hide />
                <YAxis hide domain={[0, (max: number) => Math.max(2, max + 1)]} />
                <ChartTooltip
                  cursor={{ stroke: "var(--hair)", strokeWidth: 1.5 }}
                  content={
                    <ChartTooltipContent
                      hideIndicator
                      labelFormatter={(_label, payload) => payload?.[0]?.payload?.label ?? ""}
                      formatter={(value) => (
                        <span className="font-bold text-green tabular-nums">
                          {value} {Number(value) === 1 ? "task" : "tasks"}
                        </span>
                      )}
                    />
                  }
                />
                <Area
                  type="monotone"
                  dataKey="completed"
                  baseValue={0}
                  stroke="var(--lime)"
                  strokeWidth={2.5}
                  fill="url(#tasksTrendFill)"
                  dot={false}
                  activeDot={{ r: 4.5, fill: "var(--green)", stroke: "var(--card)", strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ChartContainer>
          </div>

          <div
            aria-hidden
            className="mt-1.5 flex justify-between text-[13px] font-semibold text-muted-foreground tabular-nums"
          >
            <span>{trend.axisLabels[0]}</span>
            <span>{trend.axisLabels[1]}</span>
            <span>{trend.axisLabels[2]}</span>
          </div>
        </>
      )}
    </section>
  );
}
