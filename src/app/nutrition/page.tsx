"use client";

import React, { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  BarChart3,
  Calculator,
  Database,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { NutritionProfilePanel } from "@/components/nutrition/nutrition-profile-panel";
import { IndianFoodDatabasePanel } from "@/components/nutrition/indian-food-database-panel";
import { AiDietGeneratorPanel } from "@/components/nutrition/ai-diet-generator-panel";
import { WeeklyNutritionReportPanel } from "@/components/nutrition/weekly-nutrition-report";
import { SkinHealthNutritionPanel } from "@/components/nutrition/skin-health-nutrition";
import { useFitness } from "@/providers/fitness-provider";

type NutritionTab = "profile" | "foods" | "planner" | "report" | "skin";

function isValidTab(value: string | null): value is NutritionTab {
  return (
    value === "profile" ||
    value === "foods" ||
    value === "planner" ||
    value === "report" ||
    value === "skin"
  );
}

function NutritionPageContent() {
  const searchParams = useSearchParams();
  const urlTab = searchParams.get("tab");
  const { allIndianFoods, snapshot } = useFitness();

  const [tabDraft, setTabDraft] = useState<NutritionTab | null>(null);
  const activeTab: NutritionTab =
    tabDraft ?? (isValidTab(urlTab) ? urlTab : "profile");

  const tabs: Array<{
    id: NutritionTab;
    label: string;
    icon: React.ReactNode;
    count?: number;
  }> = [
    {
      id: "profile",
      label: "Profile & Calculator",
      icon: <Calculator className="h-3.5 w-3.5" />,
    },
    {
      id: "foods",
      label: "Indian Food DB",
      icon: <Database className="h-3.5 w-3.5" />,
      count: allIndianFoods.length,
    },
    {
      id: "planner",
      label: "AI Diet Planner",
      icon: <UtensilsCrossed className="h-3.5 w-3.5" />,
      count: snapshot.savedDietPlans.length,
    },
    {
      id: "report",
      label: "Weekly Report",
      icon: <BarChart3 className="h-3.5 w-3.5" />,
    },
    {
      id: "skin",
      label: "Skin Nutrition",
      icon: <Sparkles className="h-3.5 w-3.5" />,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Indian Body Recomposition Nutrition"
        title="Nutrition & Diet Planner"
        description="Deterministic Mifflin-St Jeor calorie and macro calculator, searchable IFCT/USDA Indian food database, AI diet generation with smart meal replacement, weekly adherence reports, and skin-supportive nutrition."
      />

      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-[#232830] bg-[#15181c] p-1.5">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTabDraft(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                isActive
                  ? "bg-[#b8f25a] text-[#0b0c0e] font-semibold"
                  : "text-[#98a2b3] hover:bg-[#1c2026] hover:text-[#f2f4f7]"
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {typeof tab.count === "number" && tab.count > 0 ? (
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                    isActive
                      ? "bg-[#0b0c0e]/15 text-[#0b0c0e]"
                      : "bg-[#232830] text-[#d0d5dd]"
                  }`}
                >
                  {tab.count}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {activeTab === "profile" ? <NutritionProfilePanel /> : null}
      {activeTab === "foods" ? <IndianFoodDatabasePanel /> : null}
      {activeTab === "planner" ? (
        <AiDietGeneratorPanel onGoToProfile={() => setTabDraft("profile")} />
      ) : null}
      {activeTab === "report" ? <WeeklyNutritionReportPanel /> : null}
      {activeTab === "skin" ? <SkinHealthNutritionPanel /> : null}
    </div>
  );
}

export default function NutritionPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-16 rounded-2xl border border-[#232830] bg-[#15181c]" />
        </div>
      }
    >
      <NutritionPageContent />
    </Suspense>
  );
}
