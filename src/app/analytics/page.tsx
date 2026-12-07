"use client";

import React, { useMemo, useState } from "react";
import {
  Dumbbell,
  Flame,
  Plus,
  Scale,
  TrendingDown,
  Utensils,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import {
  Card,
  CardHeader,
  CardSubtitle,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DataOriginBadge } from "@/components/ui/data-origin-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { WeightProgressChart } from "@/components/charts/weight-progress-chart";
import { WeeklyActivityChart } from "@/components/charts/weekly-activity-chart";
import {
  DailyCaloriesChart,
  ProteinIntakeChart,
} from "@/components/charts/daily-nutrition-charts";
import { fitnessService } from "@/lib/services/fitness-service";
import { useFitness } from "@/providers/fitness-provider";
import type { DateRangePreset } from "@/types/fitness";

const RANGE_OPTIONS: Array<{ id: DateRangePreset; label: string }> = [
  { id: "7d", label: "7 days" },
  { id: "30d", label: "30 days" },
  { id: "90d", label: "90 days" },
  { id: "all", label: "All time" },
];

export default function ProgressAnalyticsPage() {
  const {
    snapshot,
    todayIso,
    effectiveWeightEntries,
    weightOrigin,
    weightSummary,
    effectiveMealEntries,
    nutritionTargets,
    effectiveWorkoutEntries,
    workoutOrigin,
    setActiveModal,
  } = useFitness();
  const { profile } = snapshot;

  const [range, setRange] = useState<DateRangePreset>("30d");

  const filteredWeights = useMemo(
    () =>
      fitnessService.filterByDateRange(effectiveWeightEntries, range, todayIso),
    [effectiveWeightEntries, range, todayIso]
  );

  const dailyMacroSeries = useMemo(
    () =>
      fitnessService.getDailyMacroSeries(effectiveMealEntries, range, todayIso),
    [effectiveMealEntries, range, todayIso]
  );

  const filteredWorkouts = useMemo(
    () =>
      fitnessService.filterByDateRange(
        effectiveWorkoutEntries,
        range,
        todayIso
      ),
    [effectiveWorkoutEntries, range, todayIso]
  );

  const mealOrigin =
    snapshot.mealEntries.length > 0
      ? ("user" as const)
      : effectiveMealEntries.length > 0
        ? ("demo" as const)
        : ("empty" as const);

  const avgCalories =
    dailyMacroSeries.length > 0
      ? Math.round(
          dailyMacroSeries.reduce((s, d) => s + d.calories, 0) /
            dailyMacroSeries.length
        )
      : null;

  const avgProtein =
    dailyMacroSeries.length > 0
      ? Math.round(
          dailyMacroSeries.reduce((s, d) => s + d.proteinG, 0) /
            dailyMacroSeries.length
        )
      : null;

  const totalRangeMinutes = filteredWorkouts.reduce(
    (sum, item) => sum + item.durationMinutes,
    0
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Trends & Adherence"
        title="Progress Analytics"
        description="Real-data charts across body weight, daily calories, protein intake, and workout activity. Filter by date window or log new entries directly."
        actions={
          <div className="inline-flex rounded-xl border border-[#232830] bg-[#15181c] p-1">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  range === opt.id
                    ? "bg-[#b8f25a] text-[#0b0c0e] font-semibold"
                    : "text-[#98a2b3] hover:text-[#f2f4f7]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        }
      />

      {/* Range Summary KPI Strip */}
      <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <Card padding="sm">
          <div className="flex items-center justify-between text-[11px] text-[#8b95a5]">
            <span>Weight Change</span>
            <TrendingDown className="h-3.5 w-3.5 text-[#b8f25a]" />
          </div>
          <div className="mt-2 text-2xl font-semibold text-[#f2f4f7] tabular-nums">
            {weightSummary.hasLoggedWeights
              ? `${weightSummary.totalWeightChangeKg > 0 ? "+" : ""}${weightSummary.totalWeightChangeKg.toFixed(1)} kg`
              : "—"}
          </div>
          <div className="mt-0.5 text-[11px] text-[#727d8d]">
            {weightSummary.hasLoggedWeights
              ? `${weightSummary.remainingToTargetKg.toFixed(1)} kg to ${profile.targetWeightKg} kg`
              : "Log weigh-ins to track"}
          </div>
        </Card>

        <Card padding="sm">
          <div className="text-[11px] text-[#8b95a5]">Avg Daily Calories</div>
          <div className="mt-2 text-2xl font-semibold text-[#f2f4f7] tabular-nums">
            {avgCalories !== null ? `${avgCalories.toLocaleString()}` : "—"}
          </div>
          <div className="mt-0.5 text-[11px] text-[#727d8d]">
            {dailyMacroSeries.length > 0
              ? `Across ${dailyMacroSeries.length} logged day${dailyMacroSeries.length === 1 ? "" : "s"}`
              : "No meals in range"}
          </div>
        </Card>

        <Card padding="sm">
          <div className="text-[11px] text-[#8b95a5]">Avg Daily Protein</div>
          <div className="mt-2 text-2xl font-semibold text-[#4cd4a9] tabular-nums">
            {avgProtein !== null ? `${avgProtein}g` : "—"}
          </div>
          <div className="mt-0.5 text-[11px] text-[#727d8d] tabular-nums">
            Range {nutritionTargets.proteinMinG}–{nutritionTargets.proteinMaxG}g
          </div>
        </Card>

        <Card padding="sm">
          <div className="text-[11px] text-[#8b95a5]">Active Volume</div>
          <div className="mt-2 text-2xl font-semibold text-[#b8f25a] tabular-nums">
            {totalRangeMinutes} min
          </div>
          <div className="mt-0.5 text-[11px] text-[#727d8d] tabular-nums">
            {filteredWorkouts.length} session
            {filteredWorkouts.length === 1 ? "" : "s"} in range
          </div>
        </Card>
      </section>

      {/* Row 1: Weight Progression + Weekly Workout Activity */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <Card className="xl:col-span-7">
          <CardHeader className="mb-5">
            <div>
              <CardTitle>Weight Progression</CardTitle>
              <CardSubtitle>
                Logged scale weight plotted against your{" "}
                {profile.targetWeightKg} kg target
              </CardSubtitle>
            </div>
            <div className="flex items-center gap-2">
              <DataOriginBadge origin={weightOrigin} />
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setActiveModal("weight")}
              >
                <Plus className="h-3.5 w-3.5" />
                Log
              </Button>
            </div>
          </CardHeader>

          {filteredWeights.length > 0 ? (
            <WeightProgressChart
              entries={filteredWeights}
              targetWeightKg={profile.targetWeightKg}
              height={250}
            />
          ) : (
            <EmptyState
              icon={<Scale className="h-5 w-5" />}
              title="No weight entries in this date range"
              description="Log your weigh-ins to visualize real body-weight progression toward your 60 kg goal."
              actionLabel="Log Weight"
              onAction={() => setActiveModal("weight")}
            />
          )}
        </Card>

        <Card className="xl:col-span-5">
          <CardHeader className="mb-5">
            <div>
              <CardTitle>Workout Activity</CardTitle>
              <CardSubtitle>
                Active training minutes for the selected period
              </CardSubtitle>
            </div>
            <DataOriginBadge origin={workoutOrigin} />
          </CardHeader>

          {filteredWorkouts.length > 0 ? (
            <WeeklyActivityChart
              workouts={filteredWorkouts}
              rangePreset={range}
              anchorDateIso={todayIso}
              height={250}
            />
          ) : (
            <EmptyState
              icon={<Dumbbell className="h-5 w-5" />}
              title="No workouts logged in this date range"
              description="Record a home or gym session to populate your activity chart."
              actionLabel="Log Workout"
              onAction={() => setActiveModal("workout")}
            />
          )}
        </Card>
      </section>

      {/* Row 2: Daily Calorie Consumption + Protein Intake Charts */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <Card className="xl:col-span-6">
          <CardHeader className="mb-5">
            <div>
              <CardTitle>Daily Calorie Consumption</CardTitle>
              <CardSubtitle>
                {nutritionTargets.dailyCalorieTarget !== null
                  ? `Compared against ${nutritionTargets.dailyCalorieTarget.toLocaleString()} kcal target`
                  : "Calorie target unset — displaying logged daily totals"}
              </CardSubtitle>
            </div>
            <DataOriginBadge origin={mealOrigin} />
          </CardHeader>

          {dailyMacroSeries.length > 0 ? (
            <DailyCaloriesChart
              data={dailyMacroSeries}
              calorieTarget={nutritionTargets.dailyCalorieTarget}
              height={240}
            />
          ) : (
            <EmptyState
              icon={<Flame className="h-5 w-5" />}
              title="No daily calorie records in this range"
              description="Log meals in the Calorie Tracker to chart daily energy intake."
              actionLabel="Log Nutrition"
              onAction={() => setActiveModal("meal")}
            />
          )}
        </Card>

        <Card className="xl:col-span-6">
          <CardHeader className="mb-5">
            <div>
              <CardTitle>Protein Intake</CardTitle>
              <CardSubtitle>
                Daily protein grams against your {nutritionTargets.proteinMinG}–
                {nutritionTargets.proteinMaxG}g recomposition range
              </CardSubtitle>
            </div>
            <DataOriginBadge origin={mealOrigin} />
          </CardHeader>

          {dailyMacroSeries.length > 0 ? (
            <ProteinIntakeChart
              data={dailyMacroSeries}
              proteinTargetMinG={nutritionTargets.proteinMinG}
              proteinTargetMaxG={nutritionTargets.proteinMaxG}
              height={240}
            />
          ) : (
            <EmptyState
              icon={<Utensils className="h-5 w-5" />}
              title="No protein intake records in this range"
              description="Log meals to monitor daily protein consistency for muscle retention."
              actionLabel="Log Nutrition"
              onAction={() => setActiveModal("meal")}
            />
          )}
        </Card>
      </section>
    </div>
  );
}
