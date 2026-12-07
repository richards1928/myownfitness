"use client";

import React, { useState } from "react";
import { CheckCircle2, Info, Plus, Sparkles } from "lucide-react";
import {
  Card,
  CardHeader,
  CardSubtitle,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { isFoodCompatibleWithPreferences } from "@/data/indian-foods";
import { useFitness } from "@/providers/fitness-provider";
import type { IndianFoodItem, SkinNutrientTag } from "@/types/fitness";

const SKIN_NUTRIENT_GROUPS: Array<{
  tag: SkinNutrientTag;
  title: string;
  role: string;
}> = [
  {
    tag: "vitamin_c",
    title: "Vitamin C Sources",
    role: "Supports normal collagen synthesis and antioxidant protection.",
  },
  {
    tag: "vitamin_a",
    title: "Vitamin A & Beta-Carotene",
    role: "Supports normal skin cell turnover and barrier integrity.",
  },
  {
    tag: "vitamin_e",
    title: "Vitamin E Sources",
    role: "Fat-soluble antioxidant supporting skin lipid barrier health.",
  },
  {
    tag: "zinc",
    title: "Zinc Sources",
    role: "Essential trace mineral involved in skin repair and immunity.",
  },
  {
    tag: "omega_3",
    title: "Omega-3 Sources",
    role: "Supports balanced fatty-acid intake and skin moisture retention.",
  },
  {
    tag: "protein",
    title: "Adequate Protein",
    role: "Supplies amino acids for both lean muscle and structural skin tissues.",
  },
  {
    tag: "hydrating",
    title: "Hydrating Foods",
    role: "Water-rich staples complementing daily fluid intake.",
  },
];

export function SkinHealthNutritionPanel() {
  const { snapshot, todayIso, allIndianFoods, logMeal } = useFitness();
  const prefs = snapshot.nutritionPreferences;
  const [addedId, setAddedId] = useState<string | null>(null);

  const compatibleFoods = allIndianFoods.filter((food) =>
    isFoodCompatibleWithPreferences(
      food,
      prefs.dietaryPreference,
      prefs.allergies,
      prefs.intolerances
    )
  );

  async function handleAdd(food: IndianFoodItem) {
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
    setAddedId(food.id);
    setTimeout(() => setAddedId(null), 2000);
  }

  return (
    <div className="space-y-6">
      <Card className="border-[#4cd4a9]/25">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#4cd4a9]/30 bg-[#4cd4a9]/10 text-[#4cd4a9]">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold text-[#f2f4f7]">
                Skin-Supportive Indian Nutrition
              </h2>
              <Badge tone="mint">Secondary Goal Aligned</Badge>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#98a2b3]">
              Accessible Indian foods rich in Vitamin C, Vitamin A, Vitamin E,
              Zinc, Omega-3s, protein, and hydration — filtered automatically to
              respect your saved dietary preferences and allergies.
            </p>
            <div className="mt-2.5 flex items-start gap-1.5 text-[11px] text-[#7b8594]">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8b95a5]" />
              <span>
                Balanced micronutrient intake supports overall skin health, but
                no specific food cures acne or clinical dermatological
                conditions, and unnecessary food restrictions are avoided.
              </span>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {SKIN_NUTRIENT_GROUPS.map((group) => {
          const foods = compatibleFoods
            .filter((f) => f.skinNutrients.includes(group.tag))
            .slice(0, 4);

          return (
            <Card key={group.tag}>
              <CardHeader className="mb-3">
                <div>
                  <CardTitle>{group.title}</CardTitle>
                  <CardSubtitle>{group.role}</CardSubtitle>
                </div>
                <Badge tone="neutral">{foods.length} foods</Badge>
              </CardHeader>

              {foods.length > 0 ? (
                <div className="divide-y divide-[#1e232a]">
                  {foods.map((food) => (
                    <div
                      key={`${group.tag}-${food.id}`}
                      className="flex items-center justify-between gap-2 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium text-[#e4e7ec]">
                          {food.name}
                        </div>
                        <div className="text-[11px] text-[#7b8594] tabular-nums">
                          {food.servingQuantity} · {food.calories} kcal · P{" "}
                          {food.proteinG}g
                        </div>
                      </div>
                      <Button
                        variant={addedId === food.id ? "primary" : "secondary"}
                        size="sm"
                        onClick={() => handleAdd(food)}
                      >
                        {addedId === food.id ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Added
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" />
                            Log
                          </>
                        )}
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#727d8d]">
                  No reference foods match your current allergy/diet filters in
                  this nutrient group.
                </p>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
