"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  Calculator,
  CheckCircle2,
  Droplets,
  Info,
  Minus,
  Plus,
  Save,
  SlidersHorizontal,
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
import { calculateDailyNutritionTargets } from "@/lib/services/nutrition-calculator";
import { useFitness } from "@/providers/fitness-provider";
import { clampPercentage } from "@/lib/utils";
import type {
  ActivityLevel,
  BiologicalSex,
  CookingTimePreference,
  DietaryPreference,
  NutritionPreferences,
  UserProfile,
  WorkoutSchedulePreference,
} from "@/types/fitness";

const INPUT_CLASS =
  "w-full rounded-xl border border-[#2a303a] bg-[#101215] px-3 py-2 text-sm text-[#f2f4f7] placeholder:text-[#5c6675] focus:border-[#b8f25a]/60 focus:outline-none";
const LABEL_CLASS = "mb-1.5 block text-xs font-medium text-[#98a2b3]";

function parseCommaList(raw: string): string[] {
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function NutritionProfileForm({
  initialProfile,
  initialPrefs,
  latestWeightKg,
  onSaveAll,
}: {
  initialProfile: UserProfile;
  initialPrefs: NutritionPreferences;
  latestWeightKg: number;
  onSaveAll: (
    profile: UserProfile,
    prefs: NutritionPreferences
  ) => Promise<{ ok: boolean; error?: string }>;
}) {
  const [sex, setSex] = useState<BiologicalSex | "">(initialProfile.sex ?? "");
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(
    initialProfile.activityLevel
  );
  const [weeklyWorkouts, setWeeklyWorkouts] = useState(
    String(initialProfile.weeklyWorkoutTarget)
  );
  const [customCalInput, setCustomCalInput] = useState(
    initialProfile.customCalorieTarget !== null
      ? String(initialProfile.customCalorieTarget)
      : ""
  );

  const [dietaryPreference, setDietaryPreference] = useState<
    DietaryPreference | ""
  >(initialPrefs.dietaryPreference ?? "");
  const [allergiesText, setAllergiesText] = useState(
    initialPrefs.allergies.join(", ")
  );
  const [intolerancesText, setIntolerancesText] = useState(
    initialPrefs.intolerances.join(", ")
  );
  const [preferredCuisine, setPreferredCuisine] = useState(
    initialPrefs.preferredCuisine
  );
  const [foodsLikedText, setFoodsLikedText] = useState(
    initialPrefs.foodsLiked.join(", ")
  );
  const [foodsDislikedText, setFoodsDislikedText] = useState(
    initialPrefs.foodsDisliked.join(", ")
  );
  const [dailyBudget, setDailyBudget] = useState(
    initialPrefs.dailyBudgetInr !== null
      ? String(initialPrefs.dailyBudgetInr)
      : ""
  );
  const [mealsPerDay, setMealsPerDay] = useState(
    initialPrefs.mealsPerDay !== null ? String(initialPrefs.mealsPerDay) : ""
  );
  const [cookingTime, setCookingTime] = useState<CookingTimePreference | "">(
    initialPrefs.cookingTime ?? ""
  );
  const [workoutSchedule, setWorkoutSchedule] = useState<
    WorkoutSchedulePreference | ""
  >(initialPrefs.workoutSchedule ?? "");
  const [preferredMealTimings, setPreferredMealTimings] = useState(
    initialPrefs.preferredMealTimings
  );

  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const draftProfile: UserProfile = {
    ...initialProfile,
    sex: (sex || null) as BiologicalSex | null,
    activityLevel,
    weeklyWorkoutTarget: Math.max(
      1,
      Math.min(14, Number.parseInt(weeklyWorkouts, 10) || 4)
    ),
    customCalorieTarget:
      customCalInput.trim() !== "" ? Number(customCalInput) : null,
  };

  const liveTargets = calculateDailyNutritionTargets(
    draftProfile,
    latestWeightKg
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const nextPrefs: NutritionPreferences = {
      dietaryPreference: (dietaryPreference || null) as DietaryPreference | null,
      allergies: parseCommaList(allergiesText),
      intolerances: parseCommaList(intolerancesText),
      preferredCuisine: preferredCuisine.trim(),
      foodsLiked: parseCommaList(foodsLikedText),
      foodsDisliked: parseCommaList(foodsDislikedText),
      dailyBudgetInr:
        dailyBudget.trim() !== "" && Number(dailyBudget) > 0
          ? Math.round(Number(dailyBudget))
          : null,
      mealsPerDay:
        mealsPerDay.trim() !== "" && Number(mealsPerDay) >= 2
          ? Math.min(8, Math.round(Number(mealsPerDay)))
          : null,
      cookingTime: (cookingTime || null) as CookingTimePreference | null,
      workoutSchedule: (workoutSchedule || null) as
        | WorkoutSchedulePreference
        | null,
      preferredMealTimings: preferredMealTimings.trim(),
      updatedAt: new Date().toISOString(),
    };

    const res = await onSaveAll(draftProfile, nextPrefs);
    if (!res.ok) {
      setError(res.error ?? "Unable to save nutrition profile.");
      return;
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  return (
    <div className="space-y-6">
      {/* Deterministic Mifflin-St Jeor Calculator Output */}
      <Card>
        <CardHeader className="mb-4 flex-col gap-3 sm:flex-row sm:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Calculator className="h-4 w-4 text-[#b8f25a]" />
              <CardTitle>Deterministic Calorie & Macro Calculator</CardTitle>
              <Badge
                tone={
                  liveTargets.dailyCalorieTarget !== null ? "lime" : "amber"
                }
              >
                {liveTargets.calorieTargetSource === "calculated"
                  ? "Mifflin-St Jeor Estimate"
                  : liveTargets.calorieTargetSource === "custom"
                    ? "Custom Target"
                    : "Profile Info Needed"}
              </Badge>
            </div>
            <CardSubtitle>
              Calculated from Age {initialProfile.age}, Height{" "}
              {initialProfile.heightCm} cm, Weight {latestWeightKg.toFixed(1)}{" "}
              kg → Target {initialProfile.targetWeightKg} kg
            </CardSubtitle>
          </div>
        </CardHeader>

        {liveTargets.dailyCalorieTarget === null ? (
          <div
            role="status"
            className="mb-4 flex items-start gap-2.5 rounded-xl border border-[#e9b34c]/30 bg-[#e9b34c]/5 p-3.5 text-xs"
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#e9b34c]" />
            <div>
              <div className="font-semibold text-[#f2f4f7]">
                Complete required information to generate a personalized calorie
                target
              </div>
              <p className="mt-0.5 text-[#98a2b3]">
                Missing:{" "}
                <strong className="text-[#f2f4f7]">
                  {liveTargets.missingFieldsForCalorieEstimate.join(", ")}
                </strong>
                . Select <strong>Sex</strong> below for a standard Mifflin-St
                Jeor calculation (or enter an optional custom calorie target).
                MyOwnFitness never assumes a hardcoded 1,950 kcal default.
              </p>
            </div>
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
          <div className="rounded-xl border border-[#232830] bg-[#111316] p-3">
            <div className="text-[10px] uppercase tracking-wider text-[#727d8d]">
              Est. BMR
            </div>
            <div className="mt-1 text-lg font-semibold text-[#f2f4f7] tabular-nums">
              {liveTargets.bmrEstimate ?? "—"}
            </div>
            <div className="text-[10px] text-[#667085]">kcal/day</div>
          </div>

          <div className="rounded-xl border border-[#232830] bg-[#111316] p-3">
            <div className="text-[10px] uppercase tracking-wider text-[#727d8d]">
              Maintenance
            </div>
            <div className="mt-1 text-lg font-semibold text-[#f2f4f7] tabular-nums">
              {liveTargets.tdeeEstimate ?? "—"}
            </div>
            <div className="text-[10px] text-[#667085]">TDEE est.</div>
          </div>

          <div className="rounded-xl border border-[#b8f25a]/30 bg-[#111316] p-3">
            <div className="text-[10px] uppercase tracking-wider text-[#b8f25a]">
              Calorie Target
            </div>
            <div className="mt-1 text-lg font-semibold text-[#b8f25a] tabular-nums">
              {liveTargets.dailyCalorieTarget !== null
                ? liveTargets.dailyCalorieTarget.toLocaleString()
                : "Unset"}
            </div>
            <div className="text-[10px] text-[#8b95a5] tabular-nums">
              {liveTargets.recompAdjustmentKcal !== null &&
              liveTargets.calorieTargetSource === "calculated"
                ? `${liveTargets.recompAdjustmentKcal} kcal moderate`
                : "Recomposition"}
            </div>
          </div>

          <div className="rounded-xl border border-[#232830] bg-[#111316] p-3">
            <div className="text-[10px] uppercase tracking-wider text-[#727d8d]">
              Protein
            </div>
            <div className="mt-1 text-lg font-semibold text-[#f2f4f7] tabular-nums">
              {liveTargets.proteinMidpointG}g
            </div>
            <div className="text-[10px] text-[#8b95a5] tabular-nums">
              Range {liveTargets.proteinMinG}–{liveTargets.proteinMaxG}g
            </div>
          </div>

          <div className="rounded-xl border border-[#232830] bg-[#111316] p-3">
            <div className="text-[10px] uppercase tracking-wider text-[#727d8d]">
              Carbs
            </div>
            <div className="mt-1 text-lg font-semibold text-[#f2f4f7] tabular-nums">
              {liveTargets.carbsTargetG !== null
                ? `${liveTargets.carbsTargetG}g`
                : "—"}
            </div>
            <div className="text-[10px] text-[#667085]">Training fuel</div>
          </div>

          <div className="rounded-xl border border-[#232830] bg-[#111316] p-3">
            <div className="text-[10px] uppercase tracking-wider text-[#727d8d]">
              Fats
            </div>
            <div className="mt-1 text-lg font-semibold text-[#f2f4f7] tabular-nums">
              {liveTargets.fatTargetG !== null
                ? `${liveTargets.fatTargetG}g`
                : "—"}
            </div>
            <div className="text-[10px] text-[#667085]">Hormone floor</div>
          </div>

          <div className="rounded-xl border border-[#232830] bg-[#111316] p-3">
            <div className="text-[10px] uppercase tracking-wider text-[#727d8d]">
              Fibre
            </div>
            <div className="mt-1 text-lg font-semibold text-[#4cd4a9] tabular-nums">
              {liveTargets.fibreTargetG}g
            </div>
            <div className="text-[10px] text-[#667085]">14g / 1000 kcal</div>
          </div>
        </div>

        <p className="mt-3.5 text-[11px] leading-relaxed text-[#7b8594]">
          All energy and macronutrient outputs are evidence-based estimates, not
          exact physiological measurements. A safe energy floor prevents
          excessive calorie restriction; refine intake only after observing 2–3
          weeks of consistent weigh-ins.
        </p>
      </Card>

      {/* Nutrition Preferences Form */}
      <Card>
        <CardHeader className="mb-5">
          <div>
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-[#b8f25a]" />
              <CardTitle>Personal Nutrition Preferences</CardTitle>
            </div>
            <CardSubtitle>
              Used across the Indian Food Database, Smart Meal Replacement, and
              AI Diet Planner. Missing fields are never assumed.
            </CardSubtitle>
          </div>
          {saved ? (
            <Badge tone="lime">
              <CheckCircle2 className="h-3 w-3" />
              Preferences saved
            </Badge>
          ) : null}
        </CardHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-[#e56b6f]/35 bg-[#29171a] px-3.5 py-2.5 text-xs text-[#f09ca0]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="np-sex" className={LABEL_CLASS}>
                Sex (for BMR / TDEE estimate)
              </label>
              <select
                id="np-sex"
                value={sex}
                onChange={(e) => setSex(e.target.value as BiologicalSex | "")}
                className={INPUT_CLASS}
              >
                <option value="">Not specified</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
              </select>
            </div>

            <div>
              <label htmlFor="np-diet" className={LABEL_CLASS}>
                Dietary preference
              </label>
              <select
                id="np-diet"
                value={dietaryPreference}
                onChange={(e) =>
                  setDietaryPreference(e.target.value as DietaryPreference | "")
                }
                className={INPUT_CLASS}
              >
                <option value="">Not selected</option>
                <option value="vegetarian">Vegetarian</option>
                <option value="eggetarian">Eggetarian</option>
                <option value="non_vegetarian">Non-vegetarian</option>
                <option value="vegan">Vegan</option>
              </select>
            </div>

            <div>
              <label htmlFor="np-activity" className={LABEL_CLASS}>
                Activity level
              </label>
              <select
                id="np-activity"
                value={activityLevel}
                onChange={(e) =>
                  setActivityLevel(e.target.value as ActivityLevel)
                }
                className={INPUT_CLASS}
              >
                <option value="sedentary">Sedentary</option>
                <option value="lightly_active">Lightly active</option>
                <option value="moderately_active">Moderately active</option>
                <option value="very_active">Very active</option>
              </select>
            </div>

            <div>
              <label htmlFor="np-wkfreq" className={LABEL_CLASS}>
                Weekly workouts
              </label>
              <input
                id="np-wkfreq"
                type="number"
                min="1"
                max="14"
                value={weeklyWorkouts}
                onChange={(e) => setWeeklyWorkouts(e.target.value)}
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="np-allergies" className={LABEL_CLASS}>
                Food allergies (comma-separated)
              </label>
              <input
                id="np-allergies"
                type="text"
                placeholder="e.g. peanuts, tree nuts, shellfish"
                value={allergiesText}
                onChange={(e) => setAllergiesText(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="np-intolerances" className={LABEL_CLASS}>
                Food intolerances (comma-separated)
              </label>
              <input
                id="np-intolerances"
                type="text"
                placeholder="e.g. lactose, gluten"
                value={intolerancesText}
                onChange={(e) => setIntolerancesText(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="np-cuisine" className={LABEL_CLASS}>
                Preferred Indian cuisine
              </label>
              <input
                id="np-cuisine"
                type="text"
                placeholder="e.g. South Indian, North Indian, Mixed"
                value={preferredCuisine}
                onChange={(e) => setPreferredCuisine(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="np-liked" className={LABEL_CLASS}>
                Foods liked (comma-separated)
              </label>
              <input
                id="np-liked"
                type="text"
                placeholder="e.g. paneer, idli, dosa, sprouts, banana"
                value={foodsLikedText}
                onChange={(e) => setFoodsLikedText(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="np-disliked" className={LABEL_CLASS}>
                Foods disliked (comma-separated)
              </label>
              <input
                id="np-disliked"
                type="text"
                placeholder="e.g. bitter gourd, mushrooms"
                value={foodsDislikedText}
                onChange={(e) => setFoodsDislikedText(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="np-budget" className={LABEL_CLASS}>
                Daily food budget (₹ INR)
              </label>
              <input
                id="np-budget"
                type="number"
                min="50"
                step="10"
                placeholder="e.g. 250"
                value={dailyBudget}
                onChange={(e) => setDailyBudget(e.target.value)}
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
            <div>
              <label htmlFor="np-meals" className={LABEL_CLASS}>
                Meals per day
              </label>
              <select
                id="np-meals"
                value={mealsPerDay}
                onChange={(e) => setMealsPerDay(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">Not selected</option>
                <option value="3">3 meals</option>
                <option value="4">4 meals</option>
                <option value="5">5 meals (3 main + 2 snacks)</option>
                <option value="6">6 meals</option>
              </select>
            </div>
            <div>
              <label htmlFor="np-cook" className={LABEL_CLASS}>
                Cooking time availability
              </label>
              <select
                id="np-cook"
                value={cookingTime}
                onChange={(e) =>
                  setCookingTime(e.target.value as CookingTimePreference | "")
                }
                className={INPUT_CLASS}
              >
                <option value="">Not selected</option>
                <option value="minimal_15m">Quick (10–15 min/meal)</option>
                <option value="moderate_30m">Moderate (20–30 min/meal)</option>
                <option value="flexible_60m">Flexible (30–60 min)</option>
              </select>
            </div>
            <div>
              <label htmlFor="np-wksched" className={LABEL_CLASS}>
                Workout schedule
              </label>
              <select
                id="np-wksched"
                value={workoutSchedule}
                onChange={(e) =>
                  setWorkoutSchedule(
                    e.target.value as WorkoutSchedulePreference | ""
                  )
                }
                className={INPUT_CLASS}
              >
                <option value="">Not selected</option>
                <option value="morning">Morning</option>
                <option value="afternoon">Afternoon</option>
                <option value="evening">Evening</option>
                <option value="flexible">Flexible</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="np-timings" className={LABEL_CLASS}>
                Preferred meal timings
              </label>
              <input
                id="np-timings"
                type="text"
                placeholder="e.g. 08:30 Breakfast, 13:30 Lunch, 17:30 Snack, 20:30 Dinner"
                value={preferredMealTimings}
                onChange={(e) => setPreferredMealTimings(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="np-custom-cal" className={LABEL_CLASS}>
                Optional custom calorie override (leave blank for formula)
              </label>
              <input
                id="np-custom-cal"
                type="number"
                min="1200"
                max="6000"
                placeholder="Auto from Mifflin-St Jeor"
                value={customCalInput}
                onChange={(e) => setCustomCalInput(e.target.value)}
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" variant="primary">
              <Save className="h-4 w-4" />
              Save Nutrition Profile
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

export function NutritionProfilePanel() {
  const {
    snapshot,
    weightSummary,
    todayWaterMl,
    addWater,
    updateProfile,
    saveNutritionPreferences,
  } = useFitness();

  const waterPct = clampPercentage(
    (todayWaterMl / Math.max(1, snapshot.profile.dailyWaterTargetMl)) * 100
  );

  async function handleSaveAll(
    nextProfile: UserProfile,
    nextPrefs: NutritionPreferences
  ) {
    const res = await updateProfile(nextProfile);
    if (!res.ok) return res;
    await saveNutritionPreferences(nextPrefs);
    return { ok: true };
  }

  return (
    <div className="space-y-6">
      <NutritionProfileForm
        key={`${snapshot.profile.updatedAt}-${snapshot.nutritionPreferences.updatedAt}`}
        initialProfile={snapshot.profile}
        initialPrefs={snapshot.nutritionPreferences}
        latestWeightKg={weightSummary.latestWeightKg}
        onSaveAll={handleSaveAll}
      />

      {/* Preserved Daily Hydration Tracker */}
      <Card>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Droplets className="h-4 w-4 text-[#4cd4a9]" />
              <CardTitle>Daily Hydration</CardTitle>
              <DataOriginBadge origin={todayWaterMl > 0 ? "user" : "empty"} />
            </div>
            <p className="mt-1 text-xs text-[#8b95a5] tabular-nums">
              {(todayWaterMl / 1000).toFixed(2)} L /{" "}
              {(snapshot.profile.dailyWaterTargetMl / 1000).toFixed(2)} L logged
              today ({waterPct}%)
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => addWater(250)}
            >
              <Plus className="h-3.5 w-3.5" />
              250 ml
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => addWater(500)}
            >
              <Plus className="h-3.5 w-3.5" />
              500 ml
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => addWater(-250)}
              disabled={todayWaterMl <= 0}
            >
              <Minus className="h-3.5 w-3.5" />
              250 ml
            </Button>
          </div>
        </div>
        <ProgressBar value={waterPct} tone="mint" size="sm" className="mt-3.5" />
      </Card>
    </div>
  );
}
