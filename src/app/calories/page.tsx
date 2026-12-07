"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Database,
  Flame,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  Utensils,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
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
import { isFoodCompatibleWithPreferences } from "@/data/indian-foods";
import { useFitness } from "@/providers/fitness-provider";
import { fitnessService } from "@/lib/services/fitness-service";
import { clampPercentage, formatShortDate } from "@/lib/utils";
import type { IndianFoodItem, MealCategory, MealEntry } from "@/types/fitness";

const INPUT_CLASS =
  "w-full rounded-xl border border-[#2a303a] bg-[#101215] px-3 py-2 text-sm text-[#f2f4f7] placeholder:text-[#5c6675] focus:border-[#b8f25a]/60 focus:outline-none";

const CATEGORIES: Array<{ id: MealCategory; label: string }> = [
  { id: "breakfast", label: "Breakfast" },
  { id: "lunch", label: "Lunch" },
  { id: "snacks", label: "Snacks" },
  { id: "dinner", label: "Dinner" },
];

function shiftIsoDate(iso: string, deltaDays: number): string {
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  const d = new Date(
    Number(parts[0]),
    Number(parts[1]) - 1,
    Number(parts[2]),
    12,
    0,
    0
  );
  d.setDate(d.getDate() + deltaDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function CalorieTrackerPage() {
  const {
    snapshot,
    todayIso,
    effectiveMealEntries,
    weightSummary,
    allIndianFoods,
    logMeal,
    updateMeal,
    deleteMeal,
    setActiveModal,
  } = useFitness();
  const { profile, nutritionPreferences } = snapshot;

  const [selectedDateDraft, setSelectedDateDraft] = useState<string | null>(
    null
  );
  const selectedDate = selectedDateDraft ?? todayIso;
  const [editingMealId, setEditingMealId] = useState<string | null>(null);
  const [category, setCategory] = useState<MealCategory>("lunch");
  const [foodName, setFoodName] = useState("");
  const [servingQuantity, setServingQuantity] = useState("1 serving");
  const [calories, setCalories] = useState("");
  const [proteinG, setProteinG] = useState("");
  const [carbsG, setCarbsG] = useState("");
  const [fatG, setFatG] = useState("");
  const [fibreG, setFibreG] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Quick-add from Indian Food DB
  const [dbSearch, setDbSearch] = useState("");
  const [dbServingMult, setDbServingMult] = useState<number>(1);

  const dayEntries = useMemo(
    () => effectiveMealEntries.filter((m) => m.date === selectedDate),
    [effectiveMealEntries, selectedDate]
  );

  const dayOrigin = useMemo(() => {
    const hasUser = snapshot.mealEntries.some((m) => m.date === selectedDate);
    if (hasUser) return "user" as const;
    if (dayEntries.length > 0) return "demo" as const;
    return "empty" as const;
  }, [snapshot.mealEntries, selectedDate, dayEntries.length]);

  const summary = useMemo(
    () =>
      fitnessService.getDailyNutritionSummary(
        selectedDate,
        dayEntries,
        profile,
        weightSummary.latestWeightKg
      ),
    [selectedDate, dayEntries, profile, weightSummary.latestWeightKg]
  );

  const recentLoggedDates = useMemo(() => {
    const unique = Array.from(
      new Set(effectiveMealEntries.map((m) => m.date))
    ).sort((a, b) => b.localeCompare(a));
    return unique.slice(0, 7);
  }, [effectiveMealEntries]);

  const matchingDbFoods = useMemo(() => {
    const q = dbSearch.trim().toLowerCase();
    return allIndianFoods
      .filter((food) =>
        isFoodCompatibleWithPreferences(
          food,
          nutritionPreferences.dietaryPreference,
          nutritionPreferences.allergies,
          nutritionPreferences.intolerances
        )
      )
      .filter(
        (food) =>
          !q ||
          food.name.toLowerCase().includes(q) ||
          food.category.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [allIndianFoods, dbSearch, nutritionPreferences]);

  function startEdit(entry: MealEntry) {
    setEditingMealId(entry.id);
    setSelectedDateDraft(entry.date);
    setCategory(entry.category);
    setFoodName(entry.foodName);
    setServingQuantity(entry.servingQuantity);
    setCalories(String(entry.calories));
    setProteinG(String(entry.proteinG));
    setCarbsG(String(entry.carbsG));
    setFatG(String(entry.fatG));
    setFibreG(String(entry.fibreG ?? 0));
    setFormError(null);
  }

  function resetForm() {
    setEditingMealId(null);
    setFoodName("");
    setServingQuantity("1 serving");
    setCalories("");
    setProteinG("");
    setCarbsG("");
    setFatG("");
    setFibreG("");
    setFormError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setFormError(null);
    setSaving(true);
    const payload = {
      date: selectedDate,
      category,
      foodName,
      servingQuantity,
      calories: Number(calories) || 0,
      proteinG: Number(proteinG) || 0,
      carbsG: Number(carbsG) || 0,
      fatG: Number(fatG) || 0,
      fibreG: Number(fibreG) || 0,
    };

    const res = editingMealId
      ? await updateMeal({ id: editingMealId, ...payload })
      : await logMeal(payload);
    setSaving(false);

    if (!res.ok) {
      setFormError(res.error ?? "Could not save food entry.");
      return;
    }
    resetForm();
  }

  async function handleQuickAddFromDb(food: IndianFoodItem) {
    if (saving) return;
    setSaving(true);
    await logMeal({
      date: selectedDate,
      category: food.category,
      foodName: food.name,
      servingQuantity:
        dbServingMult === 1
          ? food.servingQuantity
          : `${dbServingMult}× (${food.servingQuantity})`,
      calories: Math.round(food.calories * dbServingMult),
      proteinG: Math.round(food.proteinG * dbServingMult),
      carbsG: Math.round(food.carbsG * dbServingMult),
      fatG: Math.round(food.fatG * dbServingMult),
      fibreG: Math.round(food.fibreG * dbServingMult),
      foodItemId: food.id,
    });
    setSaving(false);
  }

  const proteinPct = clampPercentage(
    (summary.totalProteinG / Math.max(1, summary.proteinTargetMinG)) * 100
  );
  const caloriePct =
    summary.calorieTarget !== null
      ? clampPercentage(
          (summary.totalCalories / Math.max(1, summary.calorieTarget)) * 100
        )
      : null;
  const fibrePct = clampPercentage(
    (summary.totalFibreG / Math.max(1, summary.fibreTargetG)) * 100
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Daily Nutrition Tracker"
        title="Calorie & Macro Tracker"
        description="Add verified Indian foods directly from the reference database or log meals manually by date. Tracks calories, protein, carbs, fats, fibre, and remaining daily targets."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              href="/nutrition?tab=foods"
              className="inline-flex h-9 items-center gap-2 rounded-xl border border-[#2a313b] bg-[#1c2026] px-3.5 text-sm font-medium text-[#f2f4f7] hover:bg-[#232831]"
            >
              <Database className="h-4 w-4 text-[#b8f25a]" />
              Full Indian Food DB
            </Link>
            <Button
              variant="secondary"
              onClick={() => setActiveModal("profile")}
            >
              <SlidersHorizontal className="h-4 w-4" />
              Configure Targets
            </Button>
          </div>
        }
      />

      {/* Date Navigation Bar */}
      <Card padding="sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                setSelectedDateDraft((d) => shiftIsoDate(d ?? todayIso, -1))
              }
              aria-label="Previous day"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>

            <div className="relative flex items-center">
              <Calendar className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#8b95a5]" />
              <input
                type="date"
                aria-label="Select meal log date"
                value={selectedDate}
                onChange={(e) => setSelectedDateDraft(e.target.value)}
                className="h-8 rounded-lg border border-[#2a303a] bg-[#101215] pl-8 pr-2.5 text-xs text-[#f2f4f7] tabular-nums focus:border-[#b8f25a]/60 focus:outline-none"
              />
            </div>

            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                setSelectedDateDraft((d) => shiftIsoDate(d ?? todayIso, 1))
              }
              aria-label="Next day"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>

            {selectedDate !== todayIso ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedDateDraft(null)}
              >
                Jump to Today
              </Button>
            ) : (
              <Badge tone="lime">Today</Badge>
            )}
          </div>

          {recentLoggedDates.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-[#727d8d]">History:</span>
              {recentLoggedDates.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setSelectedDateDraft(d)}
                  className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer tabular-nums ${
                    d === selectedDate
                      ? "border-[#b8f25a]/50 bg-[#b8f25a]/10 text-[#b8f25a]"
                      : "border-[#232830] bg-[#111316] text-[#98a2b3] hover:text-[#f2f4f7]"
                  }`}
                >
                  {formatShortDate(d)}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </Card>

      {/* 5 Daily Totals Cards (Calories, Protein, Carbs, Fats, Fibre) */}
      <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
        <Card padding="sm" className="col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#8e98a8]">Calories</span>
            <DataOriginBadge origin={dayOrigin} />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5 tabular-nums">
            <span className="text-2xl font-semibold text-[#f2f4f7]">
              {summary.totalCalories.toLocaleString()}
            </span>
            <span className="text-xs text-[#727d8d]">
              {summary.calorieTarget !== null
                ? `/ ${summary.calorieTarget.toLocaleString()}`
                : "kcal"}
            </span>
          </div>
          {summary.calorieTarget !== null &&
          summary.remainingCalories !== null ? (
            <>
              <ProgressBar
                value={caloriePct ?? 0}
                tone={summary.remainingCalories < 0 ? "amber" : "lime"}
                size="sm"
                className="mt-2.5"
              />
              <div className="mt-1 text-[11px] text-[#8b95a5] tabular-nums">
                {summary.remainingCalories >= 0
                  ? `${summary.remainingCalories} kcal left`
                  : `${Math.abs(summary.remainingCalories)} kcal over`}
              </div>
            </>
          ) : (
            <div className="mt-2 text-[11px] text-[#7b8594]">
              Target unset ·{" "}
              <Link
                href="/nutrition?tab=profile"
                className="font-medium text-[#b8f25a] hover:underline"
              >
                Set up
              </Link>
            </div>
          )}
        </Card>

        <Card padding="sm">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#8e98a8]">Protein</span>
            <span className="font-mono text-[10px] text-[#98a2b3] tabular-nums">
              {summary.proteinTargetMinG}–{summary.proteinTargetMaxG}g
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-1 tabular-nums">
            <span className="text-2xl font-semibold text-[#b8f25a]">
              {summary.totalProteinG}g
            </span>
          </div>
          <ProgressBar
            value={proteinPct}
            tone="lime"
            size="sm"
            className="mt-2.5"
          />
          <div className="mt-1 text-[11px] text-[#7b8594] tabular-nums">
            {summary.totalProteinG >= summary.proteinTargetMinG
              ? "In target range"
              : `${summary.proteinTargetMinG - summary.totalProteinG}g to min`}
          </div>
        </Card>

        <Card padding="sm">
          <div className="text-xs text-[#8e98a8]">Carbs</div>
          <div className="mt-2 flex items-baseline gap-1 tabular-nums">
            <span className="text-2xl font-semibold text-[#f2f4f7]">
              {summary.totalCarbsG}g
            </span>
            {summary.carbsTargetG !== null ? (
              <span className="text-xs text-[#727d8d]">
                / {summary.carbsTargetG}g
              </span>
            ) : null}
          </div>
          <div className="mt-2 text-[11px] text-[#7b8594] tabular-nums">
            {summary.carbsTargetG !== null
              ? `${Math.max(0, summary.carbsTargetG - summary.totalCarbsG)}g remaining`
              : `${summary.totalCarbsG * 4} kcal`}
          </div>
        </Card>

        <Card padding="sm">
          <div className="text-xs text-[#8e98a8]">Fats</div>
          <div className="mt-2 flex items-baseline gap-1 tabular-nums">
            <span className="text-2xl font-semibold text-[#f2f4f7]">
              {summary.totalFatG}g
            </span>
            {summary.fatTargetG !== null ? (
              <span className="text-xs text-[#727d8d]">
                / {summary.fatTargetG}g
              </span>
            ) : null}
          </div>
          <div className="mt-2 text-[11px] text-[#7b8594] tabular-nums">
            {summary.fatTargetG !== null
              ? `${Math.max(0, summary.fatTargetG - summary.totalFatG)}g remaining`
              : `${summary.totalFatG * 9} kcal`}
          </div>
        </Card>

        <Card padding="sm">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#8e98a8]">Fibre</span>
            <span className="font-mono text-[10px] text-[#98a2b3] tabular-nums">
              ~{summary.fibreTargetG}g
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-1 tabular-nums">
            <span className="text-2xl font-semibold text-[#4cd4a9]">
              {summary.totalFibreG}g
            </span>
          </div>
          <ProgressBar
            value={fibrePct}
            tone="mint"
            size="sm"
            className="mt-2.5"
          />
          <div className="mt-1 text-[11px] text-[#7b8594] tabular-nums">
            {Math.max(0, summary.fibreTargetG - summary.totalFibreG)}g remaining
          </div>
        </Card>
      </section>

      {/* Quick Add Directly from Indian Food Database */}
      <Card>
        <CardHeader className="mb-3 flex-col gap-3 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-[#b8f25a]" />
              <CardTitle>Quick Add from Indian Food Database</CardTitle>
            </div>
            <CardSubtitle>
              Filtered automatically to match your dietary preferences &
              allergies · logs to {formatShortDate(selectedDate)}
            </CardSubtitle>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#667085]" />
              <input
                type="text"
                aria-label="Quick search Indian foods"
                placeholder="Search oats, idli, dal, paneer..."
                value={dbSearch}
                onChange={(e) => setDbSearch(e.target.value)}
                className="h-8 w-full rounded-lg border border-[#2a303a] bg-[#101215] pl-8 pr-2.5 text-xs text-[#f2f4f7] placeholder:text-[#5c6675] focus:border-[#b8f25a]/60 focus:outline-none"
              />
            </div>
            <div className="inline-flex rounded-lg border border-[#232830] bg-[#101215] p-0.5 text-[11px]">
              {[0.5, 1, 1.5, 2].map((mult) => (
                <button
                  key={mult}
                  type="button"
                  onClick={() => setDbServingMult(mult)}
                  className={`rounded-md px-2 py-1 font-mono cursor-pointer ${
                    dbServingMult === mult
                      ? "bg-[#b8f25a] text-[#0b0c0e] font-semibold"
                      : "text-[#98a2b3] hover:text-[#f2f4f7]"
                  }`}
                >
                  {mult}×
                </button>
              ))}
            </div>
          </div>
        </CardHeader>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {matchingDbFoods.map((food) => (
            <div
              key={food.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-[#232830] bg-[#111316] px-3 py-2.5 text-xs"
            >
              <div className="min-w-0">
                <div className="truncate font-medium text-[#f2f4f7]">
                  {food.name}
                </div>
                <div className="text-[11px] text-[#7b8594] tabular-nums">
                  {Math.round(food.calories * dbServingMult)} kcal · P{" "}
                  {Math.round(food.proteinG * dbServingMult)}g · Fibre{" "}
                  {Math.round(food.fibreG * dbServingMult)}g
                </div>
              </div>
              <Button
                variant="secondary"
                size="sm"
                disabled={saving}
                onClick={() => handleQuickAddFromDb(food)}
              >
                <Plus className="h-3.5 w-3.5 text-[#b8f25a]" />
                Add
              </Button>
            </div>
          ))}
        </div>
      </Card>

      {/* Manual Meal Form + Date-Based Meal Ledger */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader className="mb-4">
            <div>
              <CardTitle>
                {editingMealId ? "Edit Food Entry" : "Manual Food Entry"}
              </CardTitle>
              <CardSubtitle>
                Log custom nutrition figures for {formatShortDate(selectedDate)}
              </CardSubtitle>
            </div>
            {editingMealId ? (
              <Button variant="ghost" size="sm" onClick={resetForm}>
                <X className="h-3.5 w-3.5" />
                Cancel
              </Button>
            ) : (
              <Flame className="h-4 w-4 text-[#b8f25a]" />
            )}
          </CardHeader>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {formError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-[#e56b6f]/35 bg-[#29171a] px-3 py-2 text-xs text-[#f09ca0]"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{formError}</span>
              </div>
            ) : null}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="ct-category"
                  className="mb-1 block text-xs font-medium text-[#98a2b3]"
                >
                  Meal category
                </label>
                <select
                  id="ct-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as MealCategory)}
                  className={INPUT_CLASS}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="ct-serving"
                  className="mb-1 block text-xs font-medium text-[#98a2b3]"
                >
                  Serving quantity
                </label>
                <input
                  id="ct-serving"
                  type="text"
                  required
                  placeholder="e.g. 150 g / 2 eggs"
                  value={servingQuantity}
                  onChange={(e) => setServingQuantity(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="ct-name"
                className="mb-1 block text-xs font-medium text-[#98a2b3]"
              >
                Food name
              </label>
              <input
                id="ct-name"
                type="text"
                required
                placeholder="e.g. Boiled eggs & multigrain toast"
                value={foodName}
                onChange={(e) => setFoodName(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="ct-kcal"
                  className="mb-1 block text-xs font-medium text-[#98a2b3]"
                >
                  Calories (kcal)
                </label>
                <input
                  id="ct-kcal"
                  type="number"
                  min="0"
                  required
                  placeholder="380"
                  value={calories}
                  onChange={(e) => setCalories(e.target.value)}
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>
              <div>
                <label
                  htmlFor="ct-prot"
                  className="mb-1 block text-xs font-medium text-[#98a2b3]"
                >
                  Protein (g)
                </label>
                <input
                  id="ct-prot"
                  type="number"
                  min="0"
                  required
                  placeholder="28"
                  value={proteinG}
                  onChange={(e) => setProteinG(e.target.value)}
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>
              <div>
                <label
                  htmlFor="ct-carbs"
                  className="mb-1 block text-xs font-medium text-[#98a2b3]"
                >
                  Carbs (g)
                </label>
                <input
                  id="ct-carbs"
                  type="number"
                  min="0"
                  placeholder="34"
                  value={carbsG}
                  onChange={(e) => setCarbsG(e.target.value)}
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>
              <div>
                <label
                  htmlFor="ct-fat"
                  className="mb-1 block text-xs font-medium text-[#98a2b3]"
                >
                  Fats (g)
                </label>
                <input
                  id="ct-fat"
                  type="number"
                  min="0"
                  placeholder="14"
                  value={fatG}
                  onChange={(e) => setFatG(e.target.value)}
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>
              <div>
                <label
                  htmlFor="ct-fibre"
                  className="mb-1 block text-xs font-medium text-[#98a2b3]"
                >
                  Fibre (g)
                </label>
                <input
                  id="ct-fibre"
                  type="number"
                  min="0"
                  placeholder="6"
                  value={fibreG}
                  onChange={(e) => setFibreG(e.target.value)}
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              disabled={saving}
              className="w-full"
            >
              <Plus className="h-4 w-4" />
              {editingMealId ? "Update Food Entry" : "Add Food Entry"}
            </Button>
          </form>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader className="mb-4">
            <div>
              <CardTitle>
                Meal Log · {formatShortDate(selectedDate)}
              </CardTitle>
              <CardSubtitle>
                {summary.mealCount === 0
                  ? "No entries recorded for this date"
                  : `${summary.mealCount} ${summary.mealCount === 1 ? "entry" : "entries"} grouped by meal category`}
              </CardSubtitle>
            </div>
            <DataOriginBadge origin={dayOrigin} />
          </CardHeader>

          {dayEntries.length > 0 ? (
            <div className="space-y-4">
              {CATEGORIES.map((cat) => {
                const items = dayEntries.filter((m) => m.category === cat.id);
                if (items.length === 0) return null;
                const catKcal = items.reduce((s, i) => s + i.calories, 0);
                const catProt = items.reduce((s, i) => s + i.proteinG, 0);

                return (
                  <div
                    key={cat.id}
                    className="rounded-xl border border-[#232830] bg-[#111316] p-3.5"
                  >
                    <div className="mb-2 flex items-center justify-between border-b border-[#1e232a] pb-2">
                      <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[#98a2b3]">
                        {cat.label}
                      </span>
                      <span className="font-mono text-[11px] text-[#8b95a5] tabular-nums">
                        {catKcal} kcal · {catProt}g P
                      </span>
                    </div>

                    <div className="divide-y divide-[#1d2229]">
                      {items.map((item) => (
                        <div
                          key={item.id}
                          className="flex flex-wrap items-center justify-between gap-3 py-2.5"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-medium text-[#f2f4f7]">
                                {item.foodName}
                              </span>
                              <span className="text-xs text-[#7b8594]">
                                ({item.servingQuantity})
                              </span>
                              {item.origin === "demo" ? (
                                <Badge tone="amber">Demo</Badge>
                              ) : null}
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#8b95a5] tabular-nums">
                              <span className="text-[#b8f25a]">
                                P {item.proteinG}g
                              </span>
                              <span>C {item.carbsG}g</span>
                              <span>F {item.fatG}g</span>
                              {item.fibreG ? (
                                <span className="text-[#4cd4a9]">
                                  Fibre {item.fibreG}g
                                </span>
                              ) : null}
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="font-mono text-sm font-semibold text-[#f2f4f7] tabular-nums">
                              {item.calories} kcal
                            </span>
                            {item.origin === "user" ? (
                              confirmDeleteId === item.id ? (
                                <div className="inline-flex items-center gap-1">
                                  <Button
                                    variant="danger"
                                    size="sm"
                                    onClick={async () => {
                                      await deleteMeal(item.id);
                                      setConfirmDeleteId(null);
                                      if (editingMealId === item.id) {
                                        resetForm();
                                      }
                                    }}
                                  >
                                    Delete
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setConfirmDeleteId(null)}
                                  >
                                    Cancel
                                  </Button>
                                </div>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => startEdit(item)}
                                    aria-label={`Edit ${item.foodName}`}
                                    className="rounded-lg p-1.5 text-[#727d8d] transition-colors hover:bg-[#1c2026] hover:text-[#f2f4f7] cursor-pointer"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(item.id)}
                                    aria-label={`Delete ${item.foodName}`}
                                    className="rounded-lg p-1.5 text-[#727d8d] transition-colors hover:bg-[#1c2026] hover:text-[#e56b6f] cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </>
                              )
                            ) : null}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={<Utensils className="h-5 w-5" />}
              title={`No meals logged for ${formatShortDate(selectedDate)}`}
              description="Quick-add from the Indian Food Database above or log a manual entry on the left."
            />
          )}
        </Card>
      </section>
    </div>
  );
}
