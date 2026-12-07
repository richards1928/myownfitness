"use client";

import React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatShortDate } from "@/lib/utils";
import type { WeightEntry } from "@/types/fitness";

interface WeightProgressChartProps {
  entries: WeightEntry[];
  targetWeightKg: number;
  height?: number;
}

interface WeightChartPoint {
  date: string;
  label: string;
  weightKg: number;
  note?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload: WeightChartPoint }>;
}

function WeightTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  return (
    <div className="rounded-xl border border-[#2f3642] bg-[#111316] px-3 py-2 shadow-xl">
      <div className="text-[11px] font-medium text-[#8b95a5]">{point.label}</div>
      <div className="mt-0.5 text-sm font-semibold text-[#f2f4f7] tabular-nums">
        {point.weightKg.toFixed(1)} kg
      </div>
      {point.note ? (
        <div className="mt-1 max-w-[190px] text-[11px] text-[#98a2b3]">
          {point.note}
        </div>
      ) : null}
    </div>
  );
}

export function WeightProgressChart({
  entries,
  targetWeightKg,
  height = 228,
}: WeightProgressChartProps) {
  const data: WeightChartPoint[] = entries.map((entry) => ({
    date: entry.date,
    label: formatShortDate(entry.date),
    weightKg: entry.weightKg,
    note: entry.note,
  }));

  const values = data.map((d) => d.weightKg);
  const minVal = Math.min(targetWeightKg, ...values);
  const maxVal = Math.max(targetWeightKg, ...values);
  const domainMin = Math.floor(minVal - 1.5);
  const domainMax = Math.ceil(maxVal + 1.5);

  return (
    <div className="w-full min-w-0" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <AreaChart
          data={data}
          margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
        >
          <defs>
            <linearGradient id="weightAreaTint" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#b8f25a" stopOpacity={0.18} />
              <stop offset="100%" stopColor="#b8f25a" stopOpacity={0.0} />
            </linearGradient>
          </defs>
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
            dy={8}
          />
          <YAxis
            domain={[domainMin, domainMax]}
            axisLine={false}
            tickLine={false}
            tick={{ fill: "#727d8d", fontSize: 11 }}
            tickFormatter={(val: number) => `${val}kg`}
          />
          <Tooltip
            content={<WeightTooltip />}
            cursor={{ stroke: "#384150", strokeDasharray: "3 3" }}
          />
          <ReferenceLine
            y={targetWeightKg}
            stroke="#4cd4a9"
            strokeDasharray="4 4"
            strokeOpacity={0.7}
            label={{
              value: `Target ${targetWeightKg} kg`,
              position: "insideTopRight",
              fill: "#4cd4a9",
              fontSize: 11,
            }}
          />
          <Area
            type="monotone"
            dataKey="weightKg"
            stroke="#b8f25a"
            strokeWidth={2}
            fill="url(#weightAreaTint)"
            isAnimationActive={false}
            dot={{
              r: data.length === 1 ? 5.5 : 3.5,
              fill: data.length === 1 ? "#b8f25a" : "#15181c",
              stroke: "#b8f25a",
              strokeWidth: 2,
            }}
            activeDot={{
              r: 5.5,
              fill: "#b8f25a",
              stroke: "#0b0c0e",
              strokeWidth: 2,
            }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
