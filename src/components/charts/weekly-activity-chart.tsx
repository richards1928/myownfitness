"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  formatShortDate,
  formatWeekdayShort,
  getRelativeIsoDate,
  offsetIsoDate,
} from "@/lib/utils";
import type { DateRangePreset, WorkoutEntry } from "@/types/fitness";

interface WeeklyActivityChartProps {
  workouts: WorkoutEntry[];
  rangePreset?: DateRangePreset;
  anchorDateIso?: string;
  height?: number;
}

interface ActivityBarPoint {
  key: string;
  label: string;
  sublabel: string;
  minutes: number;
  sessions: number;
  titles: string[];
}

interface ActivityTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload: ActivityBarPoint }>;
}

function ActivityTooltip({ active, payload }: ActivityTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  return (
    <div className="rounded-xl border border-[#2f3642] bg-[#111316] px-3 py-2 shadow-xl">
      <div className="text-[11px] font-medium text-[#8b95a5]">
        {point.label} · {point.sublabel}
      </div>
      <div className="mt-0.5 text-sm font-semibold text-[#f2f4f7] tabular-nums">
        {point.minutes > 0
          ? `${point.minutes} min (${point.sessions} ${point.sessions === 1 ? "session" : "sessions"})`
          : "Rest / no activity"}
      </div>
      {point.titles.length > 0 ? (
        <div className="mt-1 space-y-0.5 text-[11px] text-[#98a2b3]">
          {point.titles.slice(0, 3).map((t, idx) => (
            <div key={idx}>{t}</div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function WeeklyActivityChart({
  workouts,
  rangePreset = "7d",
  anchorDateIso,
  height = 204,
}: WeeklyActivityChartProps) {
  const baseDate = anchorDateIso ?? getRelativeIsoDate(0);
  let bars: ActivityBarPoint[];

  if (rangePreset === "7d") {
    bars = Array.from({ length: 7 }, (_, idx) => {
      const offset = idx - 6;
      const iso = offsetIsoDate(baseDate, offset);
      const matching = workouts.filter((w) => w.date === iso);
      return {
        key: iso,
        label: formatWeekdayShort(iso),
        sublabel: iso,
        minutes: matching.reduce((sum, w) => sum + w.durationMinutes, 0),
        sessions: matching.length,
        titles: matching.map((w) => w.name),
      };
    });
  } else {
    // Group logged sessions by date for 30d / 90d / all
    const byDate = new Map<string, WorkoutEntry[]>();
    for (const w of workouts) {
      const list = byDate.get(w.date) ?? [];
      list.push(w);
      byDate.set(w.date, list);
    }
    bars = Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([iso, list]) => ({
        key: iso,
        label: formatShortDate(iso),
        sublabel: iso,
        minutes: list.reduce((sum, w) => sum + w.durationMinutes, 0),
        sessions: list.length,
        titles: list.map((w) => w.name),
      }));
  }

  const maxMinutes = Math.max(45, ...bars.map((d) => d.minutes));

  return (
    <div className="w-full min-w-0" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <BarChart
          data={bars}
          margin={{ top: 8, right: 6, left: -22, bottom: 0 }}
          barCategoryGap="26%"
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
            domain={[0, Math.ceil(maxMinutes / 10) * 10]}
            axisLine={false}
            tickLine={false}
            tick={{ fill: "#727d8d", fontSize: 11 }}
            tickFormatter={(val: number) => `${val}m`}
          />
          <Tooltip
            content={<ActivityTooltip />}
            cursor={{ fill: "rgba(255, 255, 255, 0.03)" }}
          />
          <Bar dataKey="minutes" radius={[6, 6, 2, 2]} maxBarSize={32}>
            {bars.map((entry) => (
              <Cell
                key={entry.key}
                fill={entry.minutes > 0 ? "#b8f25a" : "#222730"}
                fillOpacity={entry.minutes > 0 ? 0.9 : 0.7}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
