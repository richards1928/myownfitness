"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Plus,
  Search,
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
import { EmptyState } from "@/components/ui/empty-state";
import { isFoodCompatibleWithPreferences } from "@/data/indian-foods";
import { useFitness } from "@/providers/fitness-provider";
import type {
  DietaryPreference,
  IndianFoodItem,
  MealCategory,
} from "@/types/fitness";

const INPUT_CLASS =
  "w-full rounded-xl border border-[#2a303a] bg-[#101215] px-3 py-2 text-sm text-[#f2f4f7] placeholder:text-[#5c6675] focus:border-[#b8f25a]/60 focus:outline-none";

const CATEGORIES: Array<{ id: MealCategory | "all"; label: string }> = [
  { id: "all", label: "All Meals" },
  { id: "breakfast", label: "Breakfast" },
  { id: "lunch", label: "Lunch" },
  { id: "snacks", label: "Snacks" },
  { id: "dinner", label: "Dinner" },
];

export function IndianFoodDatabasePanel() {
  const {
    snapshot,
    todayIso,
    allIndianFoods,
    addCustomFood,
    deleteCustomFood,
    logMeal,
  } = useFitness();
  const prefs = snapshot.nutritionPreferences;

  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<MealCategory | "all">(
    "all"
  );
  const [respectDietOnly, setRespectDietOnly] = useState(true);
  const [loggedFoodId, setLoggedFoodId] = useState<string | null>(null);

  // Custom Food form
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customCategory, setCustomCategory] = useState<MealCategory>("lunch");
  const [customServing, setCustomServing] = useState("1 serving");
  const [customKcal, setCustomKcal] = useState("");
  const [customProt, setCustomProt] = useState("");
  const [customCarbs, setCustomCarbs] = useState("");
  const [customFat, setCustomFat] = useState("");
  const [customFibre, setCustomFibre] = useState("");
  const [customError, setCustomError] = useState<string | null>(null);

  const filteredFoods = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allIndianFoods.filter((food) => {
      if (categoryFilter !== "all" && food.category !== categoryFilter) {
        return false;
      }
      if (
        respectDietOnly &&
        !isFoodCompatibleWithPreferences(
          food,
          prefs.dietaryPreference,
          prefs.allergies,
          prefs.intolerances
        )
      ) {
        return false;
      }
      if (!q) return true;
      return (
        food.name.toLowerCase().includes(q) ||
        food.category.toLowerCase().includes(q) ||
        food.servingQuantity.toLowerCase().includes(q)
      );
    });
  }, [allIndianFoods, categoryFilter, query, respectDietOnly, prefs]);

  async function handleQuickLog(food: IndianFoodItem) {
    await logMeal({
      date: todayIso,
      category: food.category,
      foodName: food.name,
      servingQuantity: food.servingQuantity,
      calories: food.calories,
      proteinG: food.proteinG,
      carbsG: food.carbsG,
      fatG: food.fatG,
      fibreG: food.fibreG,
      foodItemId: food.id,
    });
    setLoggedFoodId(food.id);
    setTimeout(() => setLoggedFoodId(null), 2000);
  }

  async function handleAddCustomFood(e: React.FormEvent) {
    e.preventDefault();
    setCustomError(null);
    const compatible: DietaryPreference[] = prefs.dietaryPreference
      ? [prefs.dietaryPreference]
      : ["vegetarian", "eggetarian", "non_vegetarian", "vegan"];

    const res = await addCustomFood({
      name: customName,
      category: customCategory,
      servingQuantity: customServing,
      calories: Number(customKcal) || 0,
      proteinG: Number(customProt) || 0,
      carbsG: Number(customCarbs) || 0,
      fatG: Number(customFat) || 0,
      fibreG: Number(customFibre) || 0,
      dietCompatible: compatible,
      allergens: [],
      skinNutrients: [],
    });
    if (!res.ok) {
      setCustomError(res.error ?? "Unable to save custom food.");
      return;
    }
    setCustomName("");
    setCustomServing("1 serving");
    setCustomKcal("");
    setCustomProt("");
    setCustomCarbs("");
    setCustomFat("");
    setCustomFibre("");
    setShowCustomForm(false);
  }

  return (
    <div className="space-y-5">
      {/* Header & Search Controls */}
      <Card>
        <CardHeader className="mb-4 flex-col gap-3 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Database className="h-4 w-4 text-[#b8f25a]" />
              <CardTitle>Indian Food Reference Database</CardTitle>
              <Badge tone="neutral">IFCT 2017 / USDA Reference</Badge>
            </div>
            <CardSubtitle>
              Verified staple Indian nutritional values (never AI guesses). Log
              directly to today&apos;s nutrition tracker or add custom foods.
            </CardSubtitle>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowCustomForm((prev) => !prev)}
          >
            <Plus className="h-3.5 w-3.5 text-[#b8f25a]" />
            {showCustomForm ? "Close Custom Form" : "Add Custom Food"}
          </Button>
        </CardHeader>

        {/* Custom Food Creator */}
        {showCustomForm ? (
          <form
            onSubmit={handleAddCustomFood}
            className="mb-5 space-y-3.5 rounded-2xl border border-[#2a313c] bg-[#111316] p-4"
          >
            <div className="text-xs font-semibold text-[#f2f4f7]">
              Add Custom Food (Manual Verified Label)
            </div>
            {customError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-[#e56b6f]/35 bg-[#29171a] px-3 py-2 text-xs text-[#f09ca0]"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{customError}</span>
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="cf-name"
                  className="mb-1 block text-xs text-[#98a2b3]"
                >
                  Food name
                </label>
                <input
                  id="cf-name"
                  type="text"
                  required
                  placeholder="e.g. Homemade Besan Chilla"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label
                  htmlFor="cf-cat"
                  className="mb-1 block text-xs text-[#98a2b3]"
                >
                  Category
                </label>
                <select
                  id="cf-cat"
                  value={customCategory}
                  onChange={(e) =>
                    setCustomCategory(e.target.value as MealCategory)
                  }
                  className={INPUT_CLASS}
                >
                  <option value="breakfast">Breakfast</option>
                  <option value="lunch">Lunch</option>
                  <option value="snacks">Snacks</option>
                  <option value="dinner">Dinner</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="cf-serving"
                  className="mb-1 block text-xs text-[#98a2b3]"
                >
                  Serving quantity
                </label>
                <input
                  id="cf-serving"
                  type="text"
                  required
                  placeholder="e.g. 2 medium (120 g)"
                  value={customServing}
                  onChange={(e) => setCustomServing(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <div>
                <label
                  htmlFor="cf-kcal"
                  className="mb-1 block text-xs text-[#98a2b3]"
                >
                  Calories
                </label>
                <input
                  id="cf-kcal"
                  type="number"
                  min="0"
                  required
                  placeholder="240"
                  value={customKcal}
                  onChange={(e) => setCustomKcal(e.target.value)}
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>
              <div>
                <label
                  htmlFor="cf-prot"
                  className="mb-1 block text-xs text-[#98a2b3]"
                >
                  Protein (g)
                </label>
                <input
                  id="cf-prot"
                  type="number"
                  min="0"
                  required
                  placeholder="12"
                  value={customProt}
                  onChange={(e) => setCustomProt(e.target.value)}
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>
              <div>
                <label
                  htmlFor="cf-carbs"
                  className="mb-1 block text-xs text-[#98a2b3]"
                >
                  Carbs (g)
                </label>
                <input
                  id="cf-carbs"
                  type="number"
                  min="0"
                  placeholder="30"
                  value={customCarbs}
                  onChange={(e) => setCustomCarbs(e.target.value)}
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>
              <div>
                <label
                  htmlFor="cf-fat"
                  className="mb-1 block text-xs text-[#98a2b3]"
                >
                  Fat (g)
                </label>
                <input
                  id="cf-fat"
                  type="number"
                  min="0"
                  placeholder="7"
                  value={customFat}
                  onChange={(e) => setCustomFat(e.target.value)}
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>
              <div>
                <label
                  htmlFor="cf-fibre"
                  className="mb-1 block text-xs text-[#98a2b3]"
                >
                  Fibre (g)
                </label>
                <input
                  id="cf-fibre"
                  type="number"
                  min="0"
                  placeholder="5"
                  value={customFibre}
                  onChange={(e) => setCustomFibre(e.target.value)}
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Button type="submit" variant="primary" size="sm">
                Save Custom Food
              </Button>
            </div>
          </form>
        ) : null}

        {/* Search & Filter Strip */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#667085]" />
            <input
              type="text"
              aria-label="Search Indian food database"
              placeholder="Search oats, idli, paneer, dal, chicken, sprouts..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-9 w-full rounded-xl border border-[#2a303a] bg-[#101215] pl-9 pr-3 text-xs text-[#f2f4f7] placeholder:text-[#5c6675] focus:border-[#b8f25a]/60 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex flex-wrap rounded-xl border border-[#232830] bg-[#101215] p-1">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    categoryFilter === cat.id
                      ? "bg-[#b8f25a] text-[#0b0c0e] font-semibold"
                      : "text-[#98a2b3] hover:text-[#f2f4f7]"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#232830] bg-[#111316] px-3 py-1.5 text-[11px] text-[#d0d5dd]">
              <input
                type="checkbox"
                checked={respectDietOnly}
                onChange={(e) => setRespectDietOnly(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#b8f25a]"
              />
              <span>Match my diet & allergies</span>
            </label>
          </div>
        </div>
      </Card>

      {/* Food Cards Grid */}
      {filteredFoods.length > 0 ? (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {filteredFoods.map((food) => {
            const justLogged = loggedFoodId === food.id;
            return (
              <Card
                key={food.id}
                padding="sm"
                className="flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-[#f2f4f7]">
                        {food.name}
                      </h3>
                      <div className="mt-0.5 text-[11px] text-[#8b95a5]">
                        {food.servingQuantity}
                      </div>
                    </div>
                    <Badge
                      tone={food.isCustom ? "mint" : "neutral"}
                      className="capitalize"
                    >
                      {food.isCustom ? "Custom" : food.category}
                    </Badge>
                  </div>

                  <div className="mt-3 grid grid-cols-5 gap-1.5 rounded-xl border border-[#222730] bg-[#111316] p-2 text-center tabular-nums">
                    <div>
                      <div className="text-[9px] uppercase text-[#6d7787]">
                        Kcal
                      </div>
                      <div className="text-xs font-semibold text-[#f2f4f7]">
                        {food.calories}
                      </div>
                    </div>
                    <div>
                      <div className="text-[9px] uppercase text-[#6d7787]">
                        Prot
                      </div>
                      <div className="text-xs font-semibold text-[#b8f25a]">
                        {food.proteinG}g
                      </div>
                    </div>
                    <div>
                      <div className="text-[9px] uppercase text-[#6d7787]">
                        Carb
                      </div>
                      <div className="text-xs font-semibold text-[#d0d5dd]">
                        {food.carbsG}g
                      </div>
                    </div>
                    <div>
                      <div className="text-[9px] uppercase text-[#6d7787]">
                        Fat
                      </div>
                      <div className="text-xs font-semibold text-[#d0d5dd]">
                        {food.fatG}g
                      </div>
                    </div>
                    <div>
                      <div className="text-[9px] uppercase text-[#6d7787]">
                        Fibre
                      </div>
                      <div className="text-xs font-semibold text-[#4cd4a9]">
                        {food.fibreG}g
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 pt-1">
                  <span className="truncate text-[10px] text-[#667085]">
                    {food.sourceLabel}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {food.isCustom ? (
                      <button
                        type="button"
                        onClick={() => deleteCustomFood(food.id)}
                        aria-label={`Delete custom food ${food.name}`}
                        className="rounded-lg p-1.5 text-[#727d8d] hover:bg-[#1c2026] hover:text-[#e56b6f] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                    <Button
                      variant={justLogged ? "primary" : "secondary"}
                      size="sm"
                      onClick={() => handleQuickLog(food)}
                    >
                      {justLogged ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Added
                        </>
                      ) : (
                        <>
                          <Plus className="h-3.5 w-3.5" />
                          Log Today
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={<Search className="h-5 w-5" />}
            title="No matching Indian foods found"
            description="Adjust your search term, category filter, or dietary restriction filter, or add a custom food item."
          />
        </Card>
      )}
    </div>
  );
}
