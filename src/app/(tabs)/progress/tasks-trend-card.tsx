"use client";

import { Check } from "lucide-react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import type { TaskTrend } from "@/lib/progress";
import { cn } from "@/lib/utils";

const chartConfig = {
  completed: {
    label: "Tasks",
    color: "var(--lime)",
  },
} satisfies ChartConfig;

// 30-day tasks-completed trend card on Progress (DESIGN.md §05).
// Reads exclusively from daily_activity via buildTaskTrend().
export function TasksTrendCard({ trend }: { trend: TaskTrend }) {
  const deltaText =
    trend.delta === null
      ? null
      : trend.delta > 0
        ? `+${trend.delta} vs prev 30d`
        : trend.delta === 0
          ? "Same as prev 30d"
          : `${trend.delta} vs prev 30d`;

  return (
    <section className="rounded-card border border-hair bg-card p-[22px]" aria-labelledby="tasks-trend-h">
      <div className="flex items-center justify-between gap-3">
        <h2 id="tasks-trend-h" className="inline-flex items-center gap-2 text-[18px] font-bold tracking-[-0.02em]">
          <Check className="size-[18px] text-green-soft" strokeWidth={2.4} aria-hidden />
          Tasks
        </h2>
        <span className="text-[14px] font-semibold text-muted-foreground">30 days</span>
      </div>

      <div className="mt-2.5 flex flex-wrap items-baseline gap-2.5">
        <b className="text-[44px] leading-none font-extrabold tracking-[-0.035em] tabular-nums">{trend.total}</b>
        <span className="text-[14px] font-semibold text-muted-foreground">
          {trend.total === 1 ? "task" : "tasks"} · {trend.activeDays}/30 active days
        </span>
        {deltaText && (
          <span
            className={cn(
              "rounded-full px-2.5 py-1 text-[12.5px] font-bold tabular-nums",
              trend.delta !== null && trend.delta >= 0
                ? "bg-lime-tint text-[#2F5A12]"
                : "bg-chip text-muted-foreground",
            )}
          >
            {deltaText}
          </span>
        )}
      </div>

      {trend.total === 0 ? (
        <p className="mt-4 rounded-field border border-dashed border-hair px-4 py-6 text-center text-[14px] font-medium text-muted-foreground">
          Complete a task on Today to start your 30-day trend.
        </p>
      ) : (
        <>
          <div
            role="img"
            aria-label={`${trend.total} tasks completed over the last 30 days across ${trend.activeDays} active days`}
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
                  stroke="var(--lime)"
                  strokeWidth={2.5}
                  fill="url(#tasksTrendFill)"
                  dot={false}
                  activeDot={{ r: 4.5, fill: "var(--green)", stroke: "#ffffff", strokeWidth: 2 }}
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
