"use client";

import React, { useMemo } from "react";
import { BarChart3, CheckCircle2, Info, Scale } from "lucide-react";
import {
  Card,
  CardHeader,
  CardSubtitle,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/progress-bar";
import { DataOriginBadge } from "@/components/ui/data-origin-badge";
import { fitnessService } from "@/lib/services/fitness-service";
import { useFitness } from "@/providers/fitness-provider";

export function WeeklyNutritionReportPanel() {
  const {
    snapshot,
    todayIso,
    effectiveMealEntries,
    effectiveWeightEntries,
    nutritionTargets,
  } = useFitness();

  const report = useMemo(
    () =>
      fitnessService.getWeeklyNutritionReport(
        effectiveMealEntries,
        effectiveWeightEntries,
        snapshot.profile,
        todayIso
      ),
    [effectiveMealEntries, effectiveWeightEntries, snapshot.profile, todayIso]
  );

  const origin =
    snapshot.mealEntries.length > 0
      ? ("user" as const)
      : effectiveMealEntries.length > 0
        ? ("demo" as const)
        : ("empty" as const);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="mb-5">
          <div>
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[#b8f25a]" />
              <CardTitle>Weekly Nutrition & Adherence Report (7D)</CardTitle>
            </div>
            <CardSubtitle>
              Computed strictly from your logged meals and weigh-ins over the
              past 7 days
            </CardSubtitle>
          </div>
          <DataOriginBadge origin={origin} />
        </CardHeader>

        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-3">
          <div className="rounded-xl border border-[#232830] bg-[#111316] p-4">
            <div className="text-[11px] text-[#7b8594]">Avg Daily Calories</div>
            <div className="mt-1.5 text-2xl font-semibold text-[#f2f4f7] tabular-nums">
              {report.avgDailyCalories !== null
                ? `${report.avgDailyCalories.toLocaleString()} kcal`
                : "—"}
            </div>
            <div className="mt-1 text-[11px] text-[#727d8d]">
              {report.loggedDaysCount} logged day
              {report.loggedDaysCount === 1 ? "" : "s"} in last 7d
            </div>
          </div>

          <div className="rounded-xl border border-[#232830] bg-[#111316] p-4">
            <div className="text-[11px] text-[#7b8594]">Avg Daily Protein</div>
            <div className="mt-1.5 text-2xl font-semibold text-[#b8f25a] tabular-nums">
              {report.avgDailyProteinG !== null
                ? `${report.avgDailyProteinG}g`
                : "—"}
            </div>
            <div className="mt-1 text-[11px] text-[#727d8d] tabular-nums">
              Target range {nutritionTargets.proteinMinG}–
              {nutritionTargets.proteinMaxG}g · Avg fibre{" "}
              {report.avgDailyFibreG ?? 0}g
            </div>
          </div>

          <div className="col-span-2 rounded-xl border border-[#232830] bg-[#111316] p-4 lg:col-span-1">
            <div className="flex items-center justify-between text-[11px] text-[#7b8594]">
              <span>7-Day Weight Trend</span>
              <Scale className="h-3.5 w-3.5 text-[#8b95a5]" />
            </div>
            <div className="mt-1.5 text-2xl font-semibold text-[#f2f4f7] tabular-nums">
              {report.weightTrendKg !== null
                ? `${report.weightTrendKg > 0 ? "+" : ""}${report.weightTrendKg.toFixed(1)} kg`
                : "—"}
            </div>
            <div className="mt-1 text-[11px] text-[#727d8d]">
              {report.weightEntriesInWeek >= 2
                ? `${report.weightEntriesInWeek} weigh-ins in 7d`
                : "Need 2+ weigh-ins for trend"}
            </div>
          </div>
        </div>

        {/* Consistency Meters */}
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-[#222730] bg-[#111316] p-3.5">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="text-[#98a2b3]">Calorie Consistency</span>
              <span className="font-mono font-semibold text-[#f2f4f7] tabular-nums">
                {report.calorieConsistencyPct !== null
                  ? `${report.calorieConsistencyPct}%`
                  : "Unset"}
              </span>
            </div>
            <ProgressBar
              value={report.calorieConsistencyPct ?? 0}
              tone="lime"
              size="sm"
            />
          </div>

          <div className="rounded-xl border border-[#222730] bg-[#111316] p-3.5">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="text-[#98a2b3]">Protein Consistency</span>
              <span className="font-mono font-semibold text-[#b8f25a] tabular-nums">
                {report.proteinConsistencyPct !== null
                  ? `${report.proteinConsistencyPct}%`
                  : "—"}
              </span>
            </div>
            <ProgressBar
              value={report.proteinConsistencyPct ?? 0}
              tone="mint"
              size="sm"
            />
          </div>

          <div className="rounded-xl border border-[#222730] bg-[#111316] p-3.5">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="text-[#98a2b3]">Nutrition Adherence</span>
              <span className="font-mono font-semibold text-[#f2f4f7] tabular-nums">
                {report.adherenceScorePct !== null
                  ? `${report.adherenceScorePct}%`
                  : "—"}
              </span>
            </div>
            <ProgressBar
              value={report.adherenceScorePct ?? 0}
              tone="lime"
              size="sm"
            />
          </div>
        </div>
      </Card>

      {/* Data-Grounded Recommendations */}
      <Card>
        <CardHeader className="mb-4">
          <div>
            <CardTitle>Evidence-Based Weekly Takeaways</CardTitle>
            <CardSubtitle>
              Generated deterministically from your actual logged data
            </CardSubtitle>
          </div>
          <Badge tone="neutral">No Auto Calorie Jumps</Badge>
        </CardHeader>

        <div className="space-y-2.5">
          {report.recommendations.map((rec, idx) => (
            <div
              key={idx}
              className="flex items-start gap-2.5 rounded-xl border border-[#232830] bg-[#111316] p-3.5 text-xs leading-relaxed text-[#d0d5dd]"
            >
              {idx === report.recommendations.length - 1 ? (
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#4cd4a9]" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#b8f25a]" />
              )}
              <span>{rec}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
