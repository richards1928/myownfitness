"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DailyMacroPoint } from "@/lib/services/fitness-service";
import { formatShortDate } from "@/lib/utils";

interface MacroChartPoint extends DailyMacroPoint {
  label: string;
}

interface MacroTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload: MacroChartPoint }>;
  metric: "calories" | "protein";
}

function MacroTooltip({ active, payload, metric }: MacroTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  return (
    <div className="rounded-xl border border-[#2f3642] bg-[#111316] px-3 py-2 shadow-xl">
      <div className="text-[11px] font-medium text-[#8b95a5]">
        {point.label} ({point.date})
      </div>
      <div className="mt-0.5 text-sm font-semibold text-[#f2f4f7] tabular-nums">
        {metric === "calories"
          ? `${point.calories.toLocaleString()} kcal`
          : `${point.proteinG}g protein`}
      </div>
      <div className="mt-1 text-[11px] text-[#98a2b3] tabular-nums">
        P {point.proteinG}g · C {point.carbsG}g · F {point.fatG}g ({point.mealCount}{" "}
        {point.mealCount === 1 ? "entry" : "entries"})
      </div>
    </div>
  );
}

export function DailyCaloriesChart({
  data,
  calorieTarget,
  height = 230,
}: {
  data: DailyMacroPoint[];
  calorieTarget: number | null;
  height?: number;
}) {
  const chartData: MacroChartPoint[] = data.map((d) => ({
    ...d,
    label: formatShortDate(d.date),
  }));

  const maxVal = Math.max(
    calorieTarget ?? 0,
    500,
    ...chartData.map((d) => d.calories)
  );

  return (
    <div className="w-full min-w-0" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <BarChart
          data={chartData}
          margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
          barCategoryGap="28%"
        >
          <CartesianGrid
            stroke="#222730"
            strokeDasharray="3 4"
            vertical={false}
          />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "#727d8d", fontSize: 11 }}
            dy={6}
          />
          <YAxis
            domain={[0, Math.ceil((maxVal * 1.15) / 100) * 100]}
            axisLine={false}
            tickLine={false}
            tick={{ fill: "#727d8d", fontSize: 11 }}
          />
          <Tooltip
            content={<MacroTooltip metric="calories" />}
            cursor={{ fill: "rgba(255, 255, 255, 0.03)" }}
          />
          {calorieTarget !== null ? (
            <ReferenceLine
              y={calorieTarget}
              stroke="#4cd4a9"
              strokeDasharray="4 4"
              label={{
                value: `Target ${calorieTarget}`,
                position: "insideTopRight",
                fill: "#4cd4a9",
                fontSize: 11,
              }}
            />
          ) : null}
          <Bar
            dataKey="calories"
            fill="#b8f25a"
            fillOpacity={0.88}
            radius={[6, 6, 2, 2]}
            maxBarSize={32}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ProteinIntakeChart({
  data,
  proteinTargetMinG,
  proteinTargetMaxG,
  height = 230,
}: {
  data: DailyMacroPoint[];
  proteinTargetMinG: number;
  proteinTargetMaxG: number;
  height?: number;
}) {
  const chartData: MacroChartPoint[] = data.map((d) => ({
    ...d,
    label: formatShortDate(d.date),
  }));

  const maxVal = Math.max(
    proteinTargetMaxG,
    80,
    ...chartData.map((d) => d.proteinG)
  );

  return (
    <div className="w-full min-w-0" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <BarChart
          data={chartData}
          margin={{ top: 10, right: 12, left: -18, bottom: 0 }}
          barCategoryGap="28%"
        >
          <CartesianGrid
            stroke="#222730"
            strokeDasharray="3 4"
            vertical={false}
          />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "#727d8d", fontSize: 11 }}
            dy={6}
          />
          <YAxis
            domain={[0, Math.ceil((maxVal * 1.15) / 20) * 20]}
            axisLine={false}
            tickLine={false}
            tick={{ fill: "#727d8d", fontSize: 11 }}
            tickFormatter={(v: number) => `${v}g`}
          />
          <Tooltip
            content={<MacroTooltip metric="protein" />}
            cursor={{ fill: "rgba(255, 255, 255, 0.03)" }}
          />
          <ReferenceLine
            y={proteinTargetMinG}
            stroke="#b8f25a"
            strokeDasharray="4 4"
            strokeOpacity={0.75}
            label={{
              value: `Min ${proteinTargetMinG}g`,
              position: "insideTopRight",
              fill: "#b8f25a",
              fontSize: 11,
            }}
          />
          <Bar
            dataKey="proteinG"
            fill="#4cd4a9"
            fillOpacity={0.88}
            radius={[6, 6, 2, 2]}
            maxBarSize={32}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
