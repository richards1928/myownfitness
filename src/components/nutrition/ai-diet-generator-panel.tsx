"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeftRight,
  Bookmark,
  CalendarDays,
  CheckCircle2,
  Database,
  RefreshCw,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  Card,
  CardHeader,
  CardSubtitle,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { isFoodCompatibleWithPreferences } from "@/data/indian-foods";
import { useFitness } from "@/providers/fitness-provider";
import { createId, formatShortDate } from "@/lib/utils";
import type {
  AiProviderStatus,
  DietPlanMealSlot,
  IndianFoodItem,
  MealCategory,
  PlannedDietMeal,
  SavedDietPlan,
} from "@/types/fitness";

function slotToFoodCategory(slot: DietPlanMealSlot): MealCategory {
  switch (slot) {
    case "breakfast":
      return "breakfast";
    case "mid_morning_snack":
    case "evening_snack":
      return "snacks";
    case "lunch":
      return "lunch";
    case "dinner":
      return "dinner";
  }
}

const SLOT_ORDER: Array<{
  slot: DietPlanMealSlot;
  label: string;
  prepHint: string;
}> = [
  {
    slot: "breakfast",
    label: "Breakfast",
    prepHint: "Prepare fresh with minimal oil; pair with water or herbal tea.",
  },
  {
    slot: "mid_morning_snack",
    label: "Mid-Morning Snack",
    prepHint: "Serve fresh for steady energy between breakfast and lunch.",
  },
  {
    slot: "lunch",
    label: "Lunch",
    prepHint: "Cook homestyle with light oil; add lemon & spices for flavor.",
  },
  {
    slot: "evening_snack",
    label: "Evening Snack",
    prepHint: "Great pre- or post-home workout bridge.",
  },
  {
    slot: "dinner",
    label: "Dinner",
    prepHint: "Keep dinner light, protein-anchored, and high in fibre.",
  },
];

function formatDelta(val: number, unit = ""): string {
  if (val === 0) return `0${unit}`;
  return `${val > 0 ? "+" : ""}${val}${unit}`;
}

export function AiDietGeneratorPanel({
  onGoToProfile,
}: {
  onGoToProfile: () => void;
}) {
  const {
    snapshot,
    weightSummary,
    nutritionTargets,
    allIndianFoods,
    saveDietPlan,
    deleteDietPlan,
  } = useFitness();

  const prefs = snapshot.nutritionPreferences;
  const [providerStatus, setProviderStatus] =
    useState<AiProviderStatus | null>(null);
  const [activePlan, setActivePlan] = useState<SavedDietPlan | null>(null);
  const [activeDayIdx, setActiveDayIdx] = useState(0);
  const [loadingMode, setLoadingMode] = useState<
    "daily" | "weekly" | "regen" | null
  >(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Smart Meal Replacement modal state
  const [replaceTarget, setReplaceTarget] = useState<{
    dayIdx: number;
    meal: PlannedDietMeal;
  } | null>(null);
  const [selectedAlternativeId, setSelectedAlternativeId] = useState<
    string | null
  >(null);
  const [confirmDeletePlanId, setConfirmDeletePlanId] = useState<
    string | null
  >(null);

  useEffect(() => {
    let mounted = true;
    fetch("/api/diet-plan", { method: "GET" })
      .then((res) => res.json() as Promise<AiProviderStatus>)
      .then((data) => {
        if (mounted) setProviderStatus(data);
      })
      .catch(() => {
        if (mounted) {
          setProviderStatus({
            available: false,
            provider: null,
            providerLabel: "Unavailable",
            model: null,
            reason: "Unable to reach the local AI diet endpoint.",
          });
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Compatible reference foods strictly filtered by dietary preference, allergies, intolerances, and disliked foods
  const compatibleFoods = useMemo(() => {
    const disliked = prefs.foodsDisliked.map((s) => s.toLowerCase());
    return allIndianFoods.filter((food) => {
      if (
        !isFoodCompatibleWithPreferences(
          food,
          prefs.dietaryPreference,
          prefs.allergies,
          prefs.intolerances
        )
      ) {
        return false;
      }
      const lowerName = food.name.toLowerCase();
      if (disliked.some((d) => d && lowerName.includes(d))) return false;
      return true;
    });
  }, [allIndianFoods, prefs]);

  async function requestAiPlan(mode: "daily" | "weekly") {
    setApiError(null);
    setSavedNotice(null);
    if (nutritionTargets.dailyCalorieTarget === null) {
      setApiError(
        "Complete your Nutrition Profile (provide Sex or a custom calorie target) before generating a personalized plan."
      );
      return;
    }

    setLoadingMode(mode);
    try {
      const res = await fetch("/api/diet-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          targets: {
            dailyCalorieTarget: nutritionTargets.dailyCalorieTarget,
            proteinMinG: nutritionTargets.proteinMinG,
            proteinMaxG: nutritionTargets.proteinMaxG,
            carbsTargetG: nutritionTargets.carbsTargetG,
            fatTargetG: nutritionTargets.fatTargetG,
            fibreTargetG: nutritionTargets.fibreTargetG,
          },
          profile: {
            age: snapshot.profile.age,
            heightCm: snapshot.profile.heightCm,
            currentWeightKg: weightSummary.latestWeightKg,
            targetWeightKg: snapshot.profile.targetWeightKg,
            primaryGoal: snapshot.profile.primaryGoal,
            additionalGoal: snapshot.profile.additionalGoal,
            activityLevel: snapshot.profile.activityLevel,
          },
          nutritionPreferences: prefs,
        }),
      });
      const data = (await res.json()) as {
        plan?: SavedDietPlan;
        error?: string;
      };
      if (!res.ok || !data.plan) {
        throw new Error(
          data.error ||
            "AI diet provider is currently unavailable. No fabricated AI plan was generated."
        );
      }
      setActivePlan(data.plan);
      setActiveDayIdx(0);
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : "Unable to generate AI diet plan."
      );
    } finally {
      setLoadingMode(null);
    }
  }

  /**
   * Builds a transparent Reference Database Meal Plan strictly from verified
   * IFCT/USDA foods matching the user's restrictions (never disguised as AI).
   */
  function buildReferenceDatabasePlan(planType: "daily" | "weekly") {
    setApiError(null);
    setSavedNotice(null);

    const dayLabels =
      planType === "weekly"
        ? [
            "Day 1 · Mon",
            "Day 2 · Tue",
            "Day 3 · Wed",
            "Day 4 · Thu",
            "Day 5 · Fri",
            "Day 6 · Sat",
            "Day 7 · Sun",
          ]
        : ["Daily Reference Plan"];

    const days = dayLabels.map((dayLabel, dayIndex) => {
      const meals: PlannedDietMeal[] = SLOT_ORDER.map((slotDef, slotIdx) => {
        const cat = slotToFoodCategory(slotDef.slot);
        const candidates = compatibleFoods.filter((f) => f.category === cat);
        const pool = candidates.length > 0 ? candidates : compatibleFoods;
        const chosen = pool[(dayIndex + slotIdx) % Math.max(1, pool.length)];

        if (!chosen) {
          return {
            id: createId("pm"),
            slot: slotDef.slot,
            slotLabel: slotDef.label,
            foodName: "No compatible reference food found",
            quantity: "—",
            calories: 0,
            proteinG: 0,
            carbsG: 0,
            fatG: 0,
            fibreG: 0,
            preparation: "Adjust dietary filters or add custom foods.",
          };
        }

        return {
          id: createId("pm"),
          slot: slotDef.slot,
          slotLabel: slotDef.label,
          foodName: chosen.name,
          quantity: chosen.servingQuantity,
          calories: chosen.calories,
          proteinG: chosen.proteinG,
          carbsG: chosen.carbsG,
          fatG: chosen.fatG,
          fibreG: chosen.fibreG,
          preparation: slotDef.prepHint,
          sourceFoodId: chosen.id,
        };
      });

      return { dayLabel, meals };
    });

    const plan: SavedDietPlan = {
      id: createId("refplan"),
      title:
        planType === "weekly"
          ? "7-Day Indian Reference Plan (IFCT/USDA)"
          : "Daily Indian Reference Plan (IFCT/USDA)",
      planType,
      origin: "reference_database",
      providerLabel: "IFCT 2017 / USDA Database (Not AI)",
      createdAt: new Date().toISOString(),
      targetCalories: nutritionTargets.dailyCalorieTarget,
      dietaryPreference: prefs.dietaryPreference,
      days,
      disclaimer:
        "Assembled deterministically from verified IFCT 2017 / USDA Indian food reference entries respecting your dietary preference and allergy filters. Adjust portions to align with your calorie target.",
    };

    setActivePlan(plan);
    setActiveDayIdx(0);
  }

  async function handleRegenerateSingleMeal(
    dayIdx: number,
    meal: PlannedDietMeal
  ) {
    if (!activePlan) return;
    setApiError(null);

    if (activePlan.origin === "ai" && providerStatus?.available) {
      setLoadingMode("regen");
      try {
        const res = await fetch("/api/diet-plan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "regenerate_meal",
            slotToRegenerate: meal.slot,
            currentMealName: meal.foodName,
            targets: {
              dailyCalorieTarget: nutritionTargets.dailyCalorieTarget,
              proteinMinG: nutritionTargets.proteinMinG,
              proteinMaxG: nutritionTargets.proteinMaxG,
              carbsTargetG: nutritionTargets.carbsTargetG,
              fatTargetG: nutritionTargets.fatTargetG,
              fibreTargetG: nutritionTargets.fibreTargetG,
            },
            nutritionPreferences: prefs,
          }),
        });
        const data = (await res.json()) as {
          meal?: PlannedDietMeal;
          error?: string;
        };
        if (!res.ok || !data.meal) {
          throw new Error(data.error || "Unable to regenerate meal.");
        }
        setActivePlan((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            days: prev.days.map((d, idx) =>
              idx !== dayIdx
                ? d
                : {
                    ...d,
                    meals: d.meals.map((m) =>
                      m.id === meal.id ? data.meal! : m
                    ),
                  }
            ),
          };
        });
      } catch (err) {
        setApiError(
          err instanceof Error ? err.message : "Failed to regenerate meal."
        );
      } finally {
        setLoadingMode(null);
      }
      return;
    }

    // For reference database plans, open Smart Meal Replacement directly
    openReplaceModal(dayIdx, meal);
  }

  function openReplaceModal(dayIdx: number, meal: PlannedDietMeal) {
    setReplaceTarget({ dayIdx, meal });
    setSelectedAlternativeId(null);
  }

  // Smart Meal Replacement candidates: same category, strictly diet/allergy safe, sorted by macro similarity
  const replacementCandidates = useMemo<IndianFoodItem[]>(() => {
    if (!replaceTarget) return [];
    const cat = slotToFoodCategory(replaceTarget.meal.slot);
    const sameCat = compatibleFoods.filter(
      (f) =>
        f.category === cat &&
        f.name.toLowerCase() !== replaceTarget.meal.foodName.toLowerCase()
    );
    return [...sameCat].sort((a, b) => {
      const scoreA =
        Math.abs(a.calories - replaceTarget.meal.calories) +
        Math.abs(a.proteinG - replaceTarget.meal.proteinG) * 6;
      const scoreB =
        Math.abs(b.calories - replaceTarget.meal.calories) +
        Math.abs(b.proteinG - replaceTarget.meal.proteinG) * 6;
      return scoreA - scoreB;
    });
  }, [replaceTarget, compatibleFoods]);

  const selectedAlternative =
    replacementCandidates.find((c) => c.id === selectedAlternativeId) ??
    replacementCandidates[0] ??
    null;

  function confirmSmartReplacement() {
    if (!replaceTarget || !selectedAlternative || !activePlan) return;
    const { dayIdx, meal } = replaceTarget;

    const replacedMeal: PlannedDietMeal = {
      ...meal,
      id: createId("pm"),
      foodName: selectedAlternative.name,
      quantity: selectedAlternative.servingQuantity,
      calories: selectedAlternative.calories,
      proteinG: selectedAlternative.proteinG,
      carbsG: selectedAlternative.carbsG,
      fatG: selectedAlternative.fatG,
      fibreG: selectedAlternative.fibreG,
      sourceFoodId: selectedAlternative.id,
      preparation: `Replaced via Smart Meal Replacement (${selectedAlternative.sourceLabel}).`,
    };

    setActivePlan({
      ...activePlan,
      days: activePlan.days.map((d, idx) =>
        idx !== dayIdx
          ? d
          : {
              ...d,
              meals: d.meals.map((m) => (m.id === meal.id ? replacedMeal : m)),
            }
      ),
    });
    setReplaceTarget(null);
  }

  async function handleSaveActivePlan() {
    if (!activePlan) return;
    await saveDietPlan(activePlan);
    setSavedNotice("Diet plan saved to your local workspace.");
    setTimeout(() => setSavedNotice(null), 3000);
  }

  const currentDay = activePlan?.days[activeDayIdx] ?? null;
  const currentDayTotals = useMemo(() => {
    if (!currentDay) return null;
    return currentDay.meals.reduce(
      (acc, m) => ({
        calories: acc.calories + m.calories,
        proteinG: acc.proteinG + m.proteinG,
        carbsG: acc.carbsG + m.carbsG,
        fatG: acc.fatG + m.fatG,
        fibreG: acc.fibreG + m.fibreG,
      }),
      { calories: 0, proteinG: 0, carbsG: 0, fatG: 0, fibreG: 0 }
    );
  }, [currentDay]);

  return (
    <div className="space-y-6">
      {/* Generator Header & AI Provider Status */}
      <Card>
        <CardHeader className="mb-4 flex-col gap-3 sm:flex-row sm:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#b8f25a]" />
              <CardTitle>AI Indian Diet Generator & Planner</CardTitle>
              {providerStatus === null ? (
                <Badge tone="neutral">Checking AI provider...</Badge>
              ) : providerStatus.available ? (
                <Badge tone="lime">
                  {providerStatus.providerLabel} · {providerStatus.model}
                </Badge>
              ) : (
                <Badge tone="amber">AI Provider Unavailable</Badge>
              )}
            </div>
            <CardSubtitle>
              Respects dietary preference (
              {prefs.dietaryPreference
                ? prefs.dietaryPreference.replace("_", "-")
                : "any"}
              ), allergies ({prefs.allergies.length}), and intolerances (
              {prefs.intolerances.length}). Server-side API keys are never
              exposed to the client.
            </CardSubtitle>
          </div>
        </CardHeader>

        {/* Honest AI Provider Unavailable State */}
        {providerStatus && !providerStatus.available ? (
          <div
            role="status"
            className="mb-4 flex items-start gap-3 rounded-xl border border-[#e9b34c]/30 bg-[#e9b34c]/5 p-3.5 text-xs"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#e9b34c]" />
            <div className="space-y-1">
              <div className="font-semibold text-[#f2f4f7]">
                External AI Diet Provider Not Configured
              </div>
              <p className="leading-relaxed text-[#98a2b3]">
                {providerStatus.reason}
              </p>
            </div>
          </div>
        ) : null}

        {nutritionTargets.dailyCalorieTarget === null ? (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#2a303a] bg-[#111316] p-3 text-xs text-[#98a2b3]">
            <span>
              Complete Sex (or custom calorie target) in Nutrition Profile to
              unlock personalized AI calorie planning.
            </span>
            <Button variant="secondary" size="sm" onClick={onGoToProfile}>
              Complete Profile
            </Button>
          </div>
        ) : null}

        {apiError ? (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-xl border border-[#e56b6f]/35 bg-[#29171a] p-3 text-xs text-[#f09ca0]"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{apiError}</span>
          </div>
        ) : null}

        <div className="flex flex-wrap gap-2.5">
          <Button
            variant="primary"
            onClick={() => requestAiPlan("daily")}
            disabled={loadingMode !== null}
          >
            <Sparkles className="h-4 w-4" />
            {loadingMode === "daily"
              ? "Generating AI Plan..."
              : "Generate AI Daily Plan"}
          </Button>
          <Button
            variant="secondary"
            onClick={() => requestAiPlan("weekly")}
            disabled={loadingMode !== null}
          >
            <CalendarDays className="h-4 w-4 text-[#b8f25a]" />
            {loadingMode === "weekly"
              ? "Generating Weekly..."
              : "Generate AI Weekly Plan"}
          </Button>
          <Button
            variant="secondary"
            onClick={() => buildReferenceDatabasePlan("daily")}
          >
            <Database className="h-4 w-4 text-[#4cd4a9]" />
            Build Reference Daily Plan (IFCT/USDA)
          </Button>
          <Button
            variant="secondary"
            onClick={() => buildReferenceDatabasePlan("weekly")}
          >
            <CalendarDays className="h-4 w-4 text-[#4cd4a9]" />
            Build Reference Weekly Plan
          </Button>
        </div>
      </Card>

      {/* Active Plan Viewer */}
      {activePlan && currentDay && currentDayTotals ? (
        <Card className="border-[#2b333e]">
          <CardHeader className="mb-4 flex-col gap-3 sm:flex-row sm:items-start">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle>{activePlan.title}</CardTitle>
                <Badge
                  tone={activePlan.origin === "ai" ? "lime" : "mint"}
                >
                  {activePlan.providerLabel}
                </Badge>
              </div>
              <CardSubtitle>{activePlan.disclaimer}</CardSubtitle>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {savedNotice ? (
                <Badge tone="lime">
                  <CheckCircle2 className="h-3 w-3" />
                  Saved
                </Badge>
              ) : null}
              <Button
                variant="primary"
                size="sm"
                onClick={handleSaveActivePlan}
              >
                <Bookmark className="h-3.5 w-3.5" />
                Save Plan
              </Button>
            </div>
          </CardHeader>

          {/* Day tabs if weekly plan */}
          {activePlan.days.length > 1 ? (
            <div className="mb-4 flex flex-wrap gap-1.5">
              {activePlan.days.map((d, idx) => (
                <button
                  key={d.dayLabel}
                  type="button"
                  onClick={() => setActiveDayIdx(idx)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    idx === activeDayIdx
                      ? "border-[#b8f25a] bg-[#b8f25a]/15 text-[#b8f25a]"
                      : "border-[#232830] bg-[#111316] text-[#98a2b3] hover:text-[#f2f4f7]"
                  }`}
                >
                  {d.dayLabel}
                </button>
              ))}
            </div>
          ) : null}

          {/* Day Totals Banner */}
          <div className="mb-4 grid grid-cols-2 gap-2.5 rounded-xl border border-[#232830] bg-[#111316] p-3 text-center sm:grid-cols-5 tabular-nums">
            <div>
              <div className="text-[10px] uppercase text-[#727d8d]">
                Plan Kcal
              </div>
              <div className="text-sm font-semibold text-[#f2f4f7]">
                {currentDayTotals.calories} kcal
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase text-[#727d8d]">
                Protein
              </div>
              <div className="text-sm font-semibold text-[#b8f25a]">
                {currentDayTotals.proteinG}g
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase text-[#727d8d]">Carbs</div>
              <div className="text-sm font-semibold text-[#d0d5dd]">
                {currentDayTotals.carbsG}g
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase text-[#727d8d]">Fats</div>
              <div className="text-sm font-semibold text-[#d0d5dd]">
                {currentDayTotals.fatG}g
              </div>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <div className="text-[10px] uppercase text-[#727d8d]">Fibre</div>
              <div className="text-sm font-semibold text-[#4cd4a9]">
                {currentDayTotals.fibreG}g
              </div>
            </div>
          </div>

          {/* 5 Meal Slots */}
          <div className="space-y-3">
            {currentDay.meals.map((meal) => (
              <div
                key={meal.id}
                className="rounded-xl border border-[#232830] bg-[#111316] p-4"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="neutral">{meal.slotLabel}</Badge>
                      <span className="text-sm font-semibold text-[#f2f4f7]">
                        {meal.foodName}
                      </span>
                      <span className="text-xs text-[#8b95a5]">
                        ({meal.quantity})
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-[#8b95a5]">
                      Prep: {meal.preparation}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-3 font-mono text-[11px] text-[#98a2b3] tabular-nums">
                      <span className="text-[#f2f4f7]">
                        {meal.calories} kcal
                      </span>
                      <span className="text-[#b8f25a]">P {meal.proteinG}g</span>
                      <span>C {meal.carbsG}g</span>
                      <span>F {meal.fatG}g</span>
                      <span className="text-[#4cd4a9]">
                        Fibre {meal.fibreG}g
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => openReplaceModal(activeDayIdx, meal)}
                    >
                      <ArrowLeftRight className="h-3.5 w-3.5 text-[#b8f25a]" />
                      Replace Meal
                    </Button>
                    {activePlan.origin === "ai" ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          handleRegenerateSingleMeal(activeDayIdx, meal)
                        }
                        disabled={loadingMode === "regen"}
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Regenerate
                      </Button>
                    ) : null}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      {/* Saved Diet Plans History */}
      <Card>
        <CardHeader className="mb-4">
          <div>
            <CardTitle>Saved Meal Plans</CardTitle>
            <CardSubtitle>
              Previously saved daily and weekly Indian meal plans stored locally
            </CardSubtitle>
          </div>
          <Badge tone="neutral">
            {snapshot.savedDietPlans.length} saved
          </Badge>
        </CardHeader>

        {snapshot.savedDietPlans.length > 0 ? (
          <div className="divide-y divide-[#1e232a]">
            {snapshot.savedDietPlans.map((plan) => (
              <div
                key={plan.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[#f2f4f7]">
                      {plan.title}
                    </span>
                    <Badge tone={plan.origin === "ai" ? "lime" : "mint"}>
                      {plan.planType}
                    </Badge>
                    <span className="text-[#727d8d]">
                      {formatShortDate(plan.createdAt.slice(0, 10))}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#8b95a5]">
                    {plan.providerLabel} · {plan.days.length} day
                    {plan.days.length === 1 ? "" : "s"}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setActivePlan(plan);
                      setActiveDayIdx(0);
                    }}
                  >
                    Open Plan
                  </Button>
                  {confirmDeletePlanId === plan.id ? (
                    <div className="inline-flex items-center gap-1">
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={async () => {
                          await deleteDietPlan(plan.id);
                          setConfirmDeletePlanId(null);
                          if (activePlan?.id === plan.id) setActivePlan(null);
                        }}
                      >
                        Delete
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setConfirmDeletePlanId(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeletePlanId(plan.id)}
                      aria-label={`Delete plan ${plan.title}`}
                      className="rounded-lg p-1.5 text-[#727d8d] hover:bg-[#1c2026] hover:text-[#e56b6f] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Bookmark className="h-5 w-5" />}
            title="No saved meal plans yet"
            description="Generate an AI meal plan (when configured) or build a reference IFCT/USDA plan above and save it here."
          />
        )}
      </Card>

      {/* SMART MEAL REPLACEMENT MODAL */}
      <Modal
        open={Boolean(replaceTarget)}
        onClose={() => setReplaceTarget(null)}
        title={`Smart Meal Replacement · ${replaceTarget?.meal.slotLabel ?? ""}`}
        description="Preserves meal category and dietary/allergy rules, showing exact calorie and macro differences before replacing."
      >
        {replaceTarget ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-[#232830] bg-[#111316] p-3 text-xs">
              <div className="text-[10px] uppercase text-[#727d8d]">
                Current Meal
              </div>
              <div className="mt-0.5 font-semibold text-[#f2f4f7]">
                {replaceTarget.meal.foodName}{" "}
                <span className="font-normal text-[#8b95a5]">
                  ({replaceTarget.meal.quantity})
                </span>
              </div>
              <div className="mt-1 font-mono text-[11px] text-[#98a2b3] tabular-nums">
                {replaceTarget.meal.calories} kcal · P{" "}
                {replaceTarget.meal.proteinG}g · C {replaceTarget.meal.carbsG}g
                · F {replaceTarget.meal.fatG}g
              </div>
            </div>

            {replacementCandidates.length > 0 ? (
              <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                {replacementCandidates.map((cand) => {
                  const isSelected = selectedAlternative?.id === cand.id;
                  const dKcal = cand.calories - replaceTarget.meal.calories;
                  const dProt = cand.proteinG - replaceTarget.meal.proteinG;
                  const dCarbs = cand.carbsG - replaceTarget.meal.carbsG;
                  const dFat = cand.fatG - replaceTarget.meal.fatG;

                  return (
                    <button
                      key={cand.id}
                      type="button"
                      onClick={() => setSelectedAlternativeId(cand.id)}
                      className={`w-full rounded-xl border p-3 text-left text-xs transition-colors cursor-pointer ${
                        isSelected
                          ? "border-[#b8f25a] bg-[#b8f25a]/10"
                          : "border-[#232830] bg-[#111316] hover:border-[#343c48]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#f2f4f7]">
                          {cand.name}
                        </span>
                        <span className="font-mono text-[11px] text-[#b8f25a] tabular-nums">
                          {cand.calories} kcal
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#8b95a5]">
                        {cand.servingQuantity}
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-2.5 font-mono text-[10px] tabular-nums">
                        <span className="text-[#d0d5dd]">
                          Δ Kcal {formatDelta(dKcal)}
                        </span>
                        <span className="text-[#b8f25a]">
                          Δ P {formatDelta(dProt, "g")}
                        </span>
                        <span className="text-[#98a2b3]">
                          Δ C {formatDelta(dCarbs, "g")}
                        </span>
                        <span className="text-[#98a2b3]">
                          Δ F {formatDelta(dFat, "g")}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-[#8b95a5]">
                No alternative foods matched your current category and dietary
                restrictions.
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setReplaceTarget(null)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                disabled={!selectedAlternative}
                onClick={confirmSmartReplacement}
              >
                Confirm Replacement
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
