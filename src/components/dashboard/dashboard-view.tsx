"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Award,
  BatteryCharging,
  Calendar,
  Camera,
  CheckCircle2,
  Clock,
  Dumbbell,
  Flame,
  GitCompare,
  Play,
  Plus,
  Ruler,
  Scale,
  SlidersHorizontal,
  Sparkles,
  Target,
  Utensils,
} from "lucide-react";
import {
  Card,
  CardHeader,
  CardSubtitle,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/progress-bar";
import { DataOriginBadge } from "@/components/ui/data-origin-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { WeightProgressChart } from "@/components/charts/weight-progress-chart";
import { WeeklyActivityChart } from "@/components/charts/weekly-activity-chart";
import { STARTER_HOME_WORKOUT_PLAN } from "@/data/sample-data";
import { useFitness } from "@/providers/fitness-provider";
import {
  clampPercentage,
  cmToFeetInches,
  createId,
  formatFullDisplayDate,
  formatShortDate,
} from "@/lib/utils";
import { IndexedPhoto } from "@/components/body-analysis/indexed-photo";
import { getRecentPersonalRecords } from "@/lib/services/progressive-overload";

export function DashboardView() {
  const {
    isHydrated,
    todayIso,
    snapshot,
    setActiveModal,
    effectiveWeightEntries,
    weightOrigin,
    weightSummary,
    todayNutritionOrigin,
    nutritionTargets,
    todayNutritionSummary,
    todayWaterMl,
    effectiveWorkoutEntries,
    workoutOrigin,
    workoutStats,
    photoSessions,
    aiBodyReports,
    toggleDemoMode,
    logWorkout,
  } = useFitness();

  const { profile, preferences } = snapshot;
  const [completedUpcomingId, setCompletedUpcomingId] = useState<string | null>(
    null
  );

  const displayDate = useMemo(
    () => (isHydrated ? formatFullDisplayDate(new Date()) : todayIso),
    [isHydrated, todayIso]
  );

  // Calorie & Protein percentages
  const caloriePct =
    todayNutritionSummary.calorieTarget !== null
      ? clampPercentage(
          (todayNutritionSummary.totalCalories /
            Math.max(1, todayNutritionSummary.calorieTarget)) *
            100
        )
      : 0;

  const proteinPct = clampPercentage(
    (todayNutritionSummary.totalProteinG /
      Math.max(1, nutritionTargets.proteinMinG)) *
      100
  );
  const proteinToMin = Math.max(
    0,
    nutritionTargets.proteinMinG - todayNutritionSummary.totalProteinG
  );

  // Macro energy distribution from saved daily totals
  const protKcal = todayNutritionSummary.totalProteinG * 4;
  const carbKcal = todayNutritionSummary.totalCarbsG * 4;
  const fatKcal = todayNutritionSummary.totalFatG * 9;
  const macroKcalSum = protKcal + carbKcal + fatKcal;
  const macroDist =
    macroKcalSum > 0
      ? {
          protPct: Math.round((protKcal / macroKcalSum) * 100),
          carbPct: Math.round((carbKcal / macroKcalSum) * 100),
          fatPct: Math.max(
            0,
            100 -
              Math.round((protKcal / macroKcalSum) * 100) -
              Math.round((carbKcal / macroKcalSum) * 100)
          ),
        }
      : { protPct: 0, carbPct: 0, fatPct: 0 };

  const nextWorkout = STARTER_HOME_WORKOUT_PLAN[0];
  const latestPhotoSession = photoSessions[0] ?? null;
  const latestMeasurement = snapshot.bodyMeasurements[0] ?? null;
  const latestAiReport = aiBodyReports[0] ?? null;
  const latestPhotoThumb =
    latestPhotoSession?.photos.front ??
    latestPhotoSession?.photos.side ??
    latestPhotoSession?.photos.back ??
    null;

  // Phase 5: Today's workout, Next scheduled workout, PRs, and Recovery summary
  const todayDayIndex = useMemo(() => {
    const parts = todayIso.split("-");
    if (parts.length !== 3) return 0;
    const jsDay = new Date(
      Number(parts[0]),
      Number(parts[1]) - 1,
      Number(parts[2]),
      12
    ).getDay();
    // Convert Sun(0)..Sat(6) -> Mon(0)..Sun(6)
    return jsDay === 0 ? 6 : jsDay - 1;
  }, [todayIso]);

  const todayScheduledDay = snapshot.weeklySchedule[todayDayIndex] ?? null;
  const nextScheduledDay = useMemo(() => {
    for (let offset = 1; offset <= 7; offset++) {
      const idx = (todayDayIndex + offset) % 7;
      const candidate = snapshot.weeklySchedule[idx];
      if (candidate && !candidate.isRestDay && candidate.workout) {
        return candidate;
      }
    }
    return null;
  }, [snapshot.weeklySchedule, todayDayIndex]);

  const recentPrs = useMemo(
    () => getRecentPersonalRecords(effectiveWorkoutEntries),
    [effectiveWorkoutEntries]
  );
  const latestRecovery = snapshot.recoveryLogs[0] ?? null;

  // Protein ring SVG geometry
  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (proteinPct / 100) * ringCircumference;

  async function handleCompleteUpcoming() {
    if (!nextWorkout) return;
    await logWorkout({
      name: nextWorkout.title,
      environment: nextWorkout.environment,
      durationMinutes: nextWorkout.estimatedMinutes,
      focusArea: nextWorkout.focusArea,
      date: todayIso,
      exercises: nextWorkout.exercises.map((ex) => ({
        id: createId("ex"),
        name: ex.name,
        sets: ex.sets,
        reps: ex.reps,
        weightKg: null,
      })),
      notes: "Completed from Dashboard upcoming workout card",
    });
    setCompletedUpcomingId(nextWorkout.id);
  }

  return (
    <div className="space-y-6">
      {/* Welcome & Demo Mode Control Header */}
      <section className="flex flex-col gap-4 border-b border-[#1d2128] pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#8b95a5]">
            <span className="font-medium text-[#b8f25a]">{displayDate}</span>
            <span className="text-[#3f4754]">•</span>
            <span>{profile.workoutPreferenceLabel}</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold tracking-[-0.025em] text-[#f2f4f7] sm:text-[30px]">
            Welcome back, {profile.displayName}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#8e98a8]">
            Focus:{" "}
            <span className="text-[#d0d5dd]">{profile.primaryGoal}</span>{" "}
            <span className="text-[#4a5362]">·</span> Secondary:{" "}
            <span className="text-[#d0d5dd]">{profile.additionalGoal}</span>
          </p>
        </div>

        {/* Intentional Demo Mode Switch (defaults OFF) + Profile Edit */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => toggleDemoMode(!preferences.demoMode)}
            aria-pressed={preferences.demoMode}
            className="inline-flex h-9 items-center gap-2.5 rounded-xl border border-[#262c35] bg-[#15181c] px-3 text-xs font-medium text-[#d0d5dd] transition-colors hover:border-[#353d4a] cursor-pointer"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                preferences.demoMode ? "bg-[#e9b34c]" : "bg-[#667085]"
              }`}
            />
            <span>Demo mode: {preferences.demoMode ? "On" : "Off"}</span>
          </button>

          <Button
            variant="secondary"
            size="md"
            onClick={() => setActiveModal("profile")}
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#98a2b3]" />
            Edit Profile
          </Button>
        </div>
      </section>

      {/* Quick Action Bar */}
      <section aria-label="Quick actions">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <button
            type="button"
            onClick={() => setActiveModal("weight")}
            className="group flex items-center gap-3 rounded-2xl border border-[#232830] bg-[#15181c] p-3.5 text-left transition-all duration-150 hover:border-[#b8f25a]/40 hover:bg-[#191d23] active:scale-[0.99] cursor-pointer"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#b8f25a]/10 text-[#b8f25a]">
              <Scale className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#f2f4f7]">
                Log Weight
              </div>
              <div className="truncate text-[11px] text-[#808a99]">
                Update scale trend
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveModal("meal")}
            className="group flex items-center gap-3 rounded-2xl border border-[#232830] bg-[#15181c] p-3.5 text-left transition-all duration-150 hover:border-[#b8f25a]/40 hover:bg-[#191d23] active:scale-[0.99] cursor-pointer"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1c2026] text-[#d0d5dd] group-hover:text-[#b8f25a]">
              <Utensils className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#f2f4f7]">
                Log Nutrition
              </div>
              <div className="truncate text-[11px] text-[#808a99]">
                Add meal & macros
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveModal("workout")}
            className="group flex items-center gap-3 rounded-2xl border border-[#232830] bg-[#15181c] p-3.5 text-left transition-all duration-150 hover:border-[#b8f25a]/40 hover:bg-[#191d23] active:scale-[0.99] cursor-pointer"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1c2026] text-[#d0d5dd] group-hover:text-[#b8f25a]">
              <Dumbbell className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#f2f4f7]">
                Log Workout
              </div>
              <div className="truncate text-[11px] text-[#808a99]">
                Record session & sets
              </div>
            </div>
          </button>

          <Link
            href="/skin-health"
            className="group flex items-center gap-3 rounded-2xl border border-[#232830] bg-[#15181c] p-3.5 text-left transition-all duration-150 hover:border-[#4cd4a9]/40 hover:bg-[#191d23]"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#4cd4a9]/10 text-[#4cd4a9]">
              <Sparkles className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#f2f4f7]">
                Skin Check-In
              </div>
              <div className="truncate text-[11px] text-[#808a99]">
                Routine & clarity
              </div>
            </div>
          </Link>
        </div>
      </section>

      {/* Primary KPI Row: Weight, Daily Nutrition, Protein Indicator, Workout Activity */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {/* Latest & Target Weight Card */}
        <Card className="flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#8e98a8]">
                Body Weight Target
              </span>
              <Badge tone={weightSummary.hasLoggedWeights ? "lime" : "neutral"}>
                {weightOrigin === "user"
                  ? "Logged"
                  : weightOrigin === "demo"
                    ? "Demo"
                    : "Baseline"}
              </Badge>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-semibold tracking-[-0.03em] text-[#f2f4f7] tabular-nums">
                {weightSummary.latestWeightKg.toFixed(1)}
              </span>
              <span className="text-sm text-[#8b95a5]">kg</span>
              <span className="ml-auto flex items-center gap-1 text-xs font-medium text-[#4cd4a9] tabular-nums">
                <Target className="h-3.5 w-3.5" />
                {weightSummary.targetWeightKg.toFixed(1)} kg
              </span>
            </div>
            <p className="mt-1.5 text-[11px] text-[#7b8594]">
              {weightSummary.hasLoggedWeights
                ? `Change since start: ${weightSummary.totalWeightChangeKg > 0 ? "+" : ""}${weightSummary.totalWeightChangeKg.toFixed(1)} kg`
                : profile.weightEstimateNote}
            </p>
          </div>

          <div className="mt-4 space-y-2 border-t border-[#20252d] pt-3.5">
            <div className="flex items-center justify-between text-xs tabular-nums">
              <span className="text-[#8e98a8]">Remaining to goal</span>
              <span className="font-semibold text-[#f2f4f7]">
                {weightSummary.remainingToTargetKg.toFixed(1)} kg
              </span>
            </div>
            <ProgressBar
              value={weightSummary.progressPercent}
              tone="lime"
              size="sm"
            />
            <div className="flex items-center justify-between text-[11px] text-[#727d8d] tabular-nums">
              <span>Start {weightSummary.startingWeightKg.toFixed(1)} kg</span>
              <span>
                {profile.heightCm} cm ({cmToFeetInches(profile.heightCm)})
              </span>
            </div>
          </div>
        </Card>

        {/* Daily Nutrition Overview Card */}
        <Card className="flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#8e98a8]">
                Daily Nutrition
              </span>
              <DataOriginBadge origin={todayNutritionOrigin} />
            </div>
            <div className="mt-3 flex items-baseline gap-1.5">
              <span className="text-3xl font-semibold tracking-[-0.03em] text-[#f2f4f7] tabular-nums">
                {todayNutritionSummary.totalCalories.toLocaleString()}
              </span>
              <span className="text-xs text-[#7b8594] tabular-nums">
                {todayNutritionSummary.calorieTarget !== null
                  ? `/ ${todayNutritionSummary.calorieTarget.toLocaleString()} kcal`
                  : "kcal today"}
              </span>
            </div>
            <p className="mt-1.5 text-[11px] text-[#7b8594] tabular-nums">
              {todayNutritionSummary.calorieTarget !== null &&
              todayNutritionSummary.remainingCalories !== null ? (
                todayNutritionSummary.remainingCalories >= 0 ? (
                  `${todayNutritionSummary.remainingCalories.toLocaleString()} kcal remaining today`
                ) : (
                  `${Math.abs(todayNutritionSummary.remainingCalories).toLocaleString()} kcal over target`
                )
              ) : (
                <>
                  Calorie target unset ·{" "}
                  <button
                    type="button"
                    onClick={() => setActiveModal("profile")}
                    className="font-medium text-[#b8f25a] hover:underline cursor-pointer"
                  >
                    Configure
                  </button>
                </>
              )}
            </p>
          </div>

          <div className="mt-4 space-y-2.5 border-t border-[#20252d] pt-3.5">
            {todayNutritionSummary.calorieTarget !== null ? (
              <ProgressBar value={caloriePct} tone="lime" size="sm" />
            ) : (
              <div className="h-1.5 w-full rounded-full bg-[#222730]" />
            )}

            {/* Macro Distribution Bar */}
            {macroKcalSum > 0 ? (
              <div
                aria-label="Macro calorie distribution"
                className="flex h-1.5 w-full overflow-hidden rounded-full bg-[#222730]"
              >
                <div
                  className="bg-[#b8f25a]"
                  style={{ width: `${macroDist.protPct}%` }}
                />
                <div
                  className="bg-[#4cd4a9]"
                  style={{ width: `${macroDist.carbPct}%` }}
                />
                <div
                  className="bg-[#e9b34c]"
                  style={{ width: `${macroDist.fatPct}%` }}
                />
              </div>
            ) : null}

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-[#111316] px-2 py-1.5">
                <div className="text-[10px] uppercase tracking-wider text-[#6d7787]">
                  Prot {macroKcalSum > 0 ? `${macroDist.protPct}%` : ""}
                </div>
                <div className="mt-0.5 text-xs font-semibold text-[#b8f25a] tabular-nums">
                  {todayNutritionSummary.totalProteinG}g
                </div>
              </div>
              <div className="rounded-lg bg-[#111316] px-2 py-1.5">
                <div className="text-[10px] uppercase tracking-wider text-[#6d7787]">
                  Carb {macroKcalSum > 0 ? `${macroDist.carbPct}%` : ""}
                </div>
                <div className="mt-0.5 text-xs font-semibold text-[#4cd4a9] tabular-nums">
                  {todayNutritionSummary.totalCarbsG}g
                </div>
              </div>
              <div className="rounded-lg bg-[#111316] px-2 py-1.5">
                <div className="text-[10px] uppercase tracking-wider text-[#6d7787]">
                  Fat {macroKcalSum > 0 ? `${macroDist.fatPct}%` : ""}
                </div>
                <div className="mt-0.5 text-xs font-semibold text-[#e9b34c] tabular-nums">
                  {todayNutritionSummary.totalFatG}g
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* Protein Intake Indicator Card */}
        <Card className="flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#8e98a8]">
              Protein Intake
            </span>
            <span className="font-mono text-[11px] text-[#98a2b3] tabular-nums">
              {profile.proteinRangeMinGPerKg}–{profile.proteinRangeMaxGPerKg}{" "}
              g/kg
            </span>
          </div>

          <div className="my-2 flex items-center gap-4">
            <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
              <svg className="h-24 w-24 -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r={ringRadius}
                  stroke="#222730"
                  strokeWidth="8"
                  fill="none"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={ringRadius}
                  stroke="#b8f25a"
                  strokeWidth="8"
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-300"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-base font-semibold text-[#f2f4f7] tabular-nums">
                  {proteinPct}%
                </span>
                <span className="text-[10px] text-[#7b8594]">of min</span>
              </div>
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="text-xl font-semibold text-[#f2f4f7] tabular-nums">
                {todayNutritionSummary.totalProteinG}g
                <span className="text-xs font-normal text-[#7b8594]">
                  {" "}
                  / {nutritionTargets.proteinMinG}–{nutritionTargets.proteinMaxG}
                  g
                </span>
              </div>
              <p className="text-xs leading-snug text-[#8b95a5] tabular-nums">
                {todayNutritionSummary.mealCount === 0
                  ? "Log your first meal to track daily protein intake."
                  : proteinToMin > 0
                    ? `${proteinToMin}g to reach your lower recomp target.`
                    : "Within your daily protein range."}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[#20252d] pt-3 text-[11px] text-[#808a99]">
            <span>Hydration: {(todayWaterMl / 1000).toFixed(2)} L</span>
            <Link
              href="/calories"
              className="font-medium text-[#b8f25a] hover:underline"
            >
              Open tracker
            </Link>
          </div>
        </Card>

        {/* Workout Activity Card */}
        <Card className="flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#8e98a8]">
                Workout Activity (7D)
              </span>
              <DataOriginBadge origin={workoutOrigin} />
            </div>
            <div className="mt-3 flex items-baseline gap-1.5">
              <span className="text-3xl font-semibold tracking-[-0.03em] text-[#f2f4f7] tabular-nums">
                {workoutStats.workoutsLast7Days}
              </span>
              <span className="text-xs text-[#7b8594] tabular-nums">
                / {workoutStats.weeklyWorkoutTarget} sessions
              </span>
            </div>
            <p className="mt-1.5 text-[11px] text-[#7b8594] tabular-nums">
              {workoutStats.activeMinutesLast7Days} active min ·{" "}
              {workoutStats.totalWorkouts} total logged
            </p>
          </div>

          <div className="mt-4 space-y-2.5 border-t border-[#20252d] pt-3.5">
            <ProgressBar
              value={workoutStats.weeklyAdherencePercent}
              tone="mint"
              size="sm"
            />
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-[#808a99]">Weekly adherence</span>
              <span className="font-semibold text-[#f2f4f7] tabular-nums">
                {workoutStats.weeklyAdherencePercent}%
              </span>
            </div>
          </div>
        </Card>
      </section>

      {/* Main Analytics Grid: Weight Progress Visualization + Weekly Activity Chart */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <Card className="xl:col-span-7">
          <CardHeader className="mb-5">
            <div>
              <CardTitle>Weight Progress Trajectory</CardTitle>
              <CardSubtitle>
                Tracking movement from {weightSummary.startingWeightKg} kg
                toward {profile.targetWeightKg} kg recomposition target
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

          {effectiveWeightEntries.length > 0 ? (
            <WeightProgressChart
              entries={effectiveWeightEntries}
              targetWeightKg={profile.targetWeightKg}
            />
          ) : (
            <EmptyState
              icon={<Scale className="h-5 w-5" />}
              title="No weigh-ins logged yet"
              description="Log your first weigh-in to begin plotting real weight progress toward 60 kg."
              actionLabel="Log First Weight"
              onAction={() => setActiveModal("weight")}
            />
          )}
        </Card>

        <Card className="xl:col-span-5">
          <CardHeader className="mb-5">
            <div>
              <CardTitle>Weekly Training Activity</CardTitle>
              <CardSubtitle>
                Active training minutes across the last 7 days
              </CardSubtitle>
            </div>
            <DataOriginBadge origin={workoutOrigin} />
          </CardHeader>

          {effectiveWorkoutEntries.length > 0 ? (
            <>
              <WeeklyActivityChart
                workouts={effectiveWorkoutEntries}
                rangePreset="7d"
                anchorDateIso={todayIso}
              />
              <div className="mt-4 flex items-center justify-between border-t border-[#20252d] pt-3.5 text-xs">
                <div className="flex items-center gap-2 text-[#8e98a8]">
                  <Activity className="h-3.5 w-3.5 text-[#b8f25a]" />
                  <span>
                    {workoutStats.workoutsLast7Days} logged session
                    {workoutStats.workoutsLast7Days === 1 ? "" : "s"} this week
                  </span>
                </div>
                <Link
                  href="/workouts"
                  className="inline-flex items-center gap-1 font-medium text-[#b8f25a] hover:underline"
                >
                  Workout Tracker
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </>
          ) : (
            <EmptyState
              icon={<Dumbbell className="h-5 w-5" />}
              title="No workouts logged yet"
              description="Record your first home workout to populate your 7-day activity chart."
              actionLabel="Log Workout"
              onAction={() => setActiveModal("workout")}
            />
          )}
        </Card>
      </section>

      {/* Phase 5: Training Intelligence, PRs & Recovery Summary Card */}
      <section aria-label="Training intelligence summary">
        <Card>
          <CardHeader className="mb-4 flex-col gap-3 sm:flex-row sm:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle>Training Intelligence & Recovery</CardTitle>
                <Badge tone="lime" className="capitalize">
                  {snapshot.equipmentProfile.trainingMode} Mode
                </Badge>
              </div>
              <CardSubtitle>
                Today&apos;s scheduled workout, next training day, recent
                personal records, and self-reported recovery
              </CardSubtitle>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/workouts?tab=live"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#b8f25a]/30 bg-[#b8f25a]/10 px-3 text-xs font-medium text-[#b8f25a] transition-colors hover:bg-[#b8f25a]/20"
              >
                <Play className="h-3 w-3" />
                Live Workout
              </Link>
              <Link
                href="/workouts?tab=planner"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#2a313b] bg-[#1c2026] px-3 text-xs font-medium text-[#f2f4f7] transition-colors hover:bg-[#232831]"
              >
                <Calendar className="h-3.5 w-3.5 text-[#98a2b3]" />
                Weekly Planner
              </Link>
            </div>
          </CardHeader>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
            {/* Today's Workout */}
            <div className="flex flex-col justify-between rounded-xl border border-[#222730] bg-[#111316] p-3.5">
              <div className="text-[11px] text-[#7b8594]">
                Today&apos;s Workout ({todayScheduledDay?.dayName ?? "Today"})
              </div>
              {todayScheduledDay &&
              !todayScheduledDay.isRestDay &&
              todayScheduledDay.workout ? (
                <div className="mt-1.5">
                  <div className="text-sm font-semibold text-[#f2f4f7]">
                    {todayScheduledDay.workout.name}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#8b95a5] tabular-nums">
                    {todayScheduledDay.workout.exercises.length} exercises · ~
                    {todayScheduledDay.workout.estimatedMinutes} min
                  </div>
                </div>
              ) : (
                <div className="mt-1.5">
                  <div className="text-sm font-medium text-[#98a2b3]">
                    Rest / Unscheduled
                  </div>
                  <Link
                    href="/workouts?tab=generator"
                    className="mt-0.5 inline-block text-[11px] font-medium text-[#b8f25a] hover:underline"
                  >
                    Build weekly split →
                  </Link>
                </div>
              )}
            </div>

            {/* Next Scheduled Workout */}
            <div className="flex flex-col justify-between rounded-xl border border-[#222730] bg-[#111316] p-3.5">
              <div className="text-[11px] text-[#7b8594]">
                Next Scheduled Workout
              </div>
              {nextScheduledDay && nextScheduledDay.workout ? (
                <div className="mt-1.5">
                  <div className="text-sm font-semibold text-[#f2f4f7]">
                    {nextScheduledDay.dayName} ·{" "}
                    <span className="text-[#b8f25a]">
                      {nextScheduledDay.workout.name}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#8b95a5]">
                    {nextScheduledDay.workout.focusArea}
                  </div>
                </div>
              ) : (
                <div className="mt-1.5">
                  <div className="text-sm font-medium text-[#98a2b3]">
                    No upcoming workouts
                  </div>
                  <Link
                    href="/workouts?tab=planner"
                    className="mt-0.5 inline-block text-[11px] font-medium text-[#98a2b3] hover:text-[#f2f4f7]"
                  >
                    Open calendar →
                  </Link>
                </div>
              )}
            </div>

            {/* Recent Personal Records */}
            <div className="flex flex-col justify-between rounded-xl border border-[#222730] bg-[#111316] p-3.5">
              <div className="flex items-center justify-between text-[11px] text-[#7b8594]">
                <span>Recent Personal Record</span>
                <Award className="h-3.5 w-3.5 text-[#b8f25a]" />
              </div>
              {recentPrs[0] ? (
                <div className="mt-1.5">
                  <div className="truncate text-sm font-semibold text-[#f2f4f7]">
                    {recentPrs[0].exerciseName}
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-[#b8f25a] tabular-nums">
                    {recentPrs[0].weightKg !== null
                      ? `${recentPrs[0].weightKg} kg`
                      : "Bodyweight"}{" "}
                    · {recentPrs[0].sets}×{recentPrs[0].reps}
                    {recentPrs[0].volumeKg !== null
                      ? ` (${recentPrs[0].volumeKg} kg vol)`
                      : ""}
                  </div>
                </div>
              ) : (
                <div className="mt-1.5">
                  <div className="text-sm font-medium text-[#98a2b3]">
                    No PRs recorded yet
                  </div>
                  <Link
                    href="/workouts?tab=overload"
                    className="mt-0.5 inline-block text-[11px] font-medium text-[#b8f25a] hover:underline"
                  >
                    Track overload →
                  </Link>
                </div>
              )}
            </div>

            {/* Recovery Summary */}
            <div className="flex flex-col justify-between rounded-xl border border-[#222730] bg-[#111316] p-3.5">
              <div className="flex items-center justify-between text-[11px] text-[#7b8594]">
                <span>Recovery Summary</span>
                <BatteryCharging className="h-3.5 w-3.5 text-[#4cd4a9]" />
              </div>
              {latestRecovery ? (
                <div className="mt-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold capitalize text-[#f2f4f7]">
                      {latestRecovery.recoveryStatus}
                    </span>
                    <span className="text-[11px] text-[#727d8d] tabular-nums">
                      {formatShortDate(latestRecovery.date)}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#8b95a5] tabular-nums">
                    Sleep {latestRecovery.sleepHours}h · Soreness{" "}
                    {latestRecovery.muscleSoreness}/5 · Energy{" "}
                    {latestRecovery.energyLevel}/5
                  </div>
                </div>
              ) : (
                <div className="mt-1.5">
                  <div className="text-sm font-medium text-[#98a2b3]">
                    No recovery logged
                  </div>
                  <Link
                    href="/workouts?tab=overload"
                    className="mt-0.5 inline-block text-[11px] font-medium text-[#4cd4a9] hover:underline"
                  >
                    Log sleep & soreness →
                  </Link>
                </div>
              )}
            </div>
          </div>
        </Card>
      </section>

      {/* Phase 3: Body Analysis Intelligence Summary Card */}
      <section aria-label="Body analysis summary">
        <Card>
          <CardHeader className="mb-4 flex-col gap-3 sm:flex-row sm:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle>Body Analysis & Visual Progress</CardTitle>
                <Badge tone="neutral">Private IndexedDB</Badge>
              </div>
              <CardSubtitle>
                Latest photo session, manual tape measurements, and AI
                assessment checkpoint
              </CardSubtitle>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/body-analysis?tab=photos"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#2a313b] bg-[#1c2026] px-3 text-xs font-medium text-[#f2f4f7] transition-colors hover:border-[#394250] hover:bg-[#232831]"
              >
                <Camera className="h-3.5 w-3.5 text-[#b8f25a]" />
                Photo Sessions
              </Link>
              <Link
                href="/body-analysis?tab=compare"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#b8f25a]/30 bg-[#b8f25a]/10 px-3 text-xs font-medium text-[#b8f25a] transition-colors hover:bg-[#b8f25a]/20"
              >
                <GitCompare className="h-3.5 w-3.5" />
                Compare Photos
              </Link>
            </div>
          </CardHeader>

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
            {/* Latest Photo Session */}
            <div className="flex items-center gap-3.5 rounded-xl border border-[#222730] bg-[#111316] p-3.5">
              <div className="h-16 w-12 shrink-0 overflow-hidden rounded-lg border border-[#262c36] bg-[#0b0c0e]">
                {latestPhotoThumb ? (
                  <IndexedPhoto
                    blobId={latestPhotoThumb.blobId}
                    alt="Latest body photo thumbnail"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[#525b68]">
                    <Camera className="h-4 w-4" />
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <div className="text-[11px] text-[#7b8594]">
                  Latest Photo Session
                </div>
                {latestPhotoSession ? (
                  <>
                    <div className="mt-0.5 text-sm font-semibold text-[#f2f4f7] tabular-nums">
                      {formatShortDate(latestPhotoSession.date)}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#8b95a5] tabular-nums">
                      {Object.keys(latestPhotoSession.photos).length} angle
                      {Object.keys(latestPhotoSession.photos).length === 1
                        ? ""
                        : "s"}
                      {latestPhotoSession.associatedWeightKg !== null
                        ? ` · ${latestPhotoSession.associatedWeightKg.toFixed(1)} kg`
                        : ""}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="mt-0.5 text-sm font-medium text-[#98a2b3]">
                      No sessions yet
                    </div>
                    <Link
                      href="/body-analysis?tab=photos"
                      className="mt-0.5 inline-block text-[11px] font-medium text-[#b8f25a] hover:underline"
                    >
                      Upload baseline photos →
                    </Link>
                  </>
                )}
              </div>
            </div>

            {/* Latest Measurement Entries */}
            <div className="flex flex-col justify-between rounded-xl border border-[#222730] bg-[#111316] p-3.5">
              <div className="flex items-center justify-between text-[11px] text-[#7b8594]">
                <span>Latest Measurements</span>
                <Ruler className="h-3.5 w-3.5 text-[#8b95a5]" />
              </div>
              {latestMeasurement ? (
                <div className="mt-1.5">
                  <div className="text-sm font-semibold text-[#f2f4f7] tabular-nums">
                    {formatShortDate(latestMeasurement.date)}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-[#98a2b3] tabular-nums">
                    {latestMeasurement.waistCm !== undefined ? (
                      <span>
                        Waist{" "}
                        <strong className="text-[#b8f25a]">
                          {latestMeasurement.waistCm} cm
                        </strong>
                      </span>
                    ) : null}
                    {latestMeasurement.chestCm !== undefined ? (
                      <span>Chest {latestMeasurement.chestCm} cm</span>
                    ) : null}
                    {latestMeasurement.hipsCm !== undefined ? (
                      <span>Hips {latestMeasurement.hipsCm} cm</span>
                    ) : null}
                  </div>
                </div>
              ) : (
                <div className="mt-1.5">
                  <div className="text-sm font-medium text-[#98a2b3]">
                    No measurements logged
                  </div>
                  <Link
                    href="/body-analysis?tab=measurements"
                    className="mt-0.5 inline-block text-[11px] font-medium text-[#b8f25a] hover:underline"
                  >
                    Record 7-site tape log →
                  </Link>
                </div>
              )}
            </div>

            {/* Last AI Assessment Date */}
            <div className="flex flex-col justify-between rounded-xl border border-[#222730] bg-[#111316] p-3.5">
              <div className="flex items-center justify-between text-[11px] text-[#7b8594]">
                <span>Last AI Assessment</span>
                <Sparkles className="h-3.5 w-3.5 text-[#4cd4a9]" />
              </div>
              {latestAiReport ? (
                <div className="mt-1.5">
                  <div className="text-sm font-semibold text-[#f2f4f7] tabular-nums">
                    {formatShortDate(latestAiReport.sessionDate)}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#8b95a5]">
                    {latestAiReport.provider} · Saved locally
                  </div>
                </div>
              ) : (
                <div className="mt-1.5">
                  <div className="text-sm font-medium text-[#98a2b3]">
                    No assessment saved
                  </div>
                  <Link
                    href="/body-analysis?tab=ai"
                    className="mt-0.5 inline-block text-[11px] font-medium text-[#4cd4a9] hover:underline"
                  >
                    Open opt-in AI analysis →
                  </Link>
                </div>
              )}
            </div>
          </div>
        </Card>
      </section>

      {/* Bottom Grid: Upcoming Workout Template + Personal Profile Snapshot */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <Card className="xl:col-span-7">
          <CardHeader className="mb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle>Suggested Next Home Workout</CardTitle>
                <DataOriginBadge
                  origin="demo"
                  templateLabel="Starter home template"
                />
              </div>
              <CardSubtitle>
                Optional home-phase session template — marking completed logs a
                real workout with all exercises
              </CardSubtitle>
            </div>
            <Link
              href="/workouts"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#98a2b3] transition-colors hover:text-[#f2f4f7]"
            >
              Open tracker
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>

          {nextWorkout ? (
            <div className="rounded-xl border border-[#232830] bg-[#111316] p-4 sm:p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="lime">{nextWorkout.dayLabel}</Badge>
                    <Badge tone="neutral">Home · Bodyweight</Badge>
                  </div>
                  <h3 className="mt-2 text-base font-semibold text-[#f2f4f7]">
                    {nextWorkout.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#8b95a5]">
                    {nextWorkout.focusArea}
                  </p>
                </div>

                <div className="flex items-center gap-4 text-xs text-[#98a2b3] tabular-nums">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-[#b8f25a]" />
                    {nextWorkout.estimatedMinutes} min
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Flame className="h-3.5 w-3.5 text-[#e9b34c]" />
                    {nextWorkout.intensity}
                  </span>
                </div>
              </div>

              <div className="mt-4 divide-y divide-[#1e232a] border-t border-[#1e232a]">
                {nextWorkout.exercises.map((exercise) => (
                  <div
                    key={exercise.name}
                    className="flex items-center justify-between gap-3 py-2.5 text-xs"
                  >
                    <div>
                      <div className="font-medium text-[#e4e7ec]">
                        {exercise.name}
                      </div>
                      <div className="text-[11px] text-[#727d8d]">
                        {exercise.focus}
                      </div>
                    </div>
                    <div className="shrink-0 font-mono text-[11px] text-[#98a2b3] tabular-nums">
                      {exercise.sets} × {exercise.reps}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#1e232a] pt-4">
                {completedUpcomingId === nextWorkout.id ? (
                  <div className="inline-flex items-center gap-2 text-xs font-medium text-[#b8f25a]">
                    <CheckCircle2 className="h-4 w-4" />
                    Logged to your personal workout history
                  </div>
                ) : (
                  <span className="text-[11px] text-[#7b8594]">
                    Completing saves this session and its exercises to your log.
                  </span>
                )}
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleCompleteUpcoming}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Mark Completed
                </Button>
              </div>
            </div>
          ) : null}
        </Card>

        {/* Personal Fitness Profile Snapshot */}
        <Card className="flex flex-col justify-between xl:col-span-5">
          <div>
            <CardHeader className="mb-4">
              <div>
                <CardTitle>Personal Fitness Profile</CardTitle>
                <CardSubtitle>
                  Persisted profile driving metrics and target estimates
                </CardSubtitle>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setActiveModal("profile")}
              >
                Edit
              </Button>
            </CardHeader>

            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-[#222730] bg-[#111316] p-3">
                <dt className="text-[11px] text-[#727d8d]">Age / Height</dt>
                <dd className="mt-1 font-semibold text-[#f2f4f7] tabular-nums">
                  {profile.age} yrs · {profile.heightCm} cm
                </dd>
              </div>
              <div className="rounded-xl border border-[#222730] bg-[#111316] p-3">
                <dt className="text-[11px] text-[#727d8d]">Activity / Freq</dt>
                <dd className="mt-1 font-semibold text-[#f2f4f7] capitalize">
                  {profile.activityLevel.replace("_", " ")} ·{" "}
                  {profile.weeklyWorkoutTarget}×/wk
                </dd>
              </div>
              <div className="col-span-2 rounded-xl border border-[#222730] bg-[#111316] p-3">
                <dt className="text-[11px] text-[#727d8d]">Fitness Goal</dt>
                <dd className="mt-1 font-semibold text-[#b8f25a]">
                  {profile.primaryGoal}
                </dd>
              </div>
              <div className="col-span-2 rounded-xl border border-[#222730] bg-[#111316] p-3">
                <dt className="text-[11px] text-[#727d8d]">
                  Workout Preference
                </dt>
                <dd className="mt-1 font-medium text-[#e4e7ec]">
                  {profile.workoutPreferenceLabel}
                </dd>
              </div>
              <div className="col-span-2 rounded-xl border border-[#222730] bg-[#111316] p-3">
                <dt className="text-[11px] text-[#727d8d]">Secondary Goal</dt>
                <dd className="mt-1 font-medium text-[#4cd4a9]">
                  {profile.additionalGoal}
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-[#20252d] pt-3.5 text-xs">
            <span className="text-[#727d8d]">Storage: Persistent local</span>
            <Link
              href="/settings"
              className="inline-flex items-center gap-1 font-medium text-[#98a2b3] hover:text-[#f2f4f7]"
            >
              All settings
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </Card>
      </section>
    </div>
  );
}
