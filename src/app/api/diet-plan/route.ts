import { NextResponse } from "next/server";
import type {
  AiProviderStatus,
  DietaryPreference,
  DietPlanMealSlot,
  NutritionPreferences,
  PlannedDietMeal,
  SavedDietPlan,
} from "@/types/fitness";

interface DietPlanRequestBody {
  mode?: "daily" | "weekly" | "regenerate_meal";
  slotToRegenerate?: DietPlanMealSlot;
  currentMealName?: string;
  targets?: {
    dailyCalorieTarget: number | null;
    proteinMinG: number;
    proteinMaxG: number;
    carbsTargetG: number | null;
    fatTargetG: number | null;
    fibreTargetG: number;
  };
  profile?: {
    age: number;
    heightCm: number;
    currentWeightKg: number;
    targetWeightKg: number;
    primaryGoal: string;
    additionalGoal: string;
    activityLevel: string;
  };
  nutritionPreferences?: NutritionPreferences;
}

const AI_DIET_DISCLAIMER =
  "AI-generated Indian meal plan using approximate nutritional estimates. Verify packaged/cooked quantities against IFCT/USDA reference entries when logging.";

function resolveDietProvider(): AiProviderStatus {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey) {
    return {
      available: true,
      provider: "gemini",
      providerLabel: "Google Gemini",
      model: process.env.GEMINI_TEXT_MODEL?.trim() || "gemini-2.5-flash",
    };
  }

  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  if (openaiKey) {
    return {
      available: true,
      provider: "openai",
      providerLabel: "OpenAI",
      model: process.env.OPENAI_TEXT_MODEL?.trim() || "gpt-4o-mini",
    };
  }

  return {
    available: false,
    provider: null,
    providerLabel: "Not configured",
    model: null,
    reason:
      "No AI provider API key is configured. Add GEMINI_API_KEY or OPENAI_API_KEY to .env.local and restart the server to generate AI diet plans. You can still build and save plans using the verified IFCT/USDA Indian Food Database.",
  };
}

function buildDietPrompt(body: DietPlanRequestBody): string {
  const prefs = body.nutritionPreferences;
  const t = body.targets;
  const p = body.profile;

  const restrictionLines = [
    `Dietary preference: ${prefs?.dietaryPreference ?? "Not specified — default to balanced vegetarian-friendly Indian staples"}.`,
    `STRICT Allergies (NEVER include): ${prefs?.allergies?.length ? prefs.allergies.join(", ") : "None specified"}.`,
    `STRICT Intolerances (AVOID): ${prefs?.intolerances?.length ? prefs.intolerances.join(", ") : "None specified"}.`,
    `Preferred Indian cuisine: ${prefs?.preferredCuisine || "Accessible homestyle Indian"}.`,
    `Foods liked: ${prefs?.foodsLiked?.length ? prefs.foodsLiked.join(", ") : "No specific list"}.`,
    `Foods disliked (AVOID): ${prefs?.foodsDisliked?.length ? prefs.foodsDisliked.join(", ") : "None"}.`,
    `Daily budget: ${prefs?.dailyBudgetInr ? `₹${prefs.dailyBudgetInr}/day` : "Affordable everyday Indian ingredients"}.`,
    `Cooking time: ${prefs?.cookingTime || "Moderate (20–30 min)"}.`,
    `Workout schedule: ${prefs?.workoutSchedule || "Flexible"}.`,
    `Preferred meal timings: ${prefs?.preferredMealTimings || "Standard Indian meal timings"}.`,
  ].join("\n");

  const targetLine = `Daily targets: ~${t?.dailyCalorieTarget ?? "unset"} kcal, Protein ${t?.proteinMinG ?? 110}–${t?.proteinMaxG ?? 150}g, Carbs ~${t?.carbsTargetG ?? 180}g, Fat ~${t?.fatTargetG ?? 55}g, Fibre ~${t?.fibreTargetG ?? 28}g.`;

  if (body.mode === "regenerate_meal") {
    return [
      "Generate ONE replacement Indian meal strictly matching the user's restrictions and macro targets.",
      `Slot to replace: ${body.slotToRegenerate ?? "lunch"} (avoid repeating "${body.currentMealName ?? ""}").`,
      targetLine,
      restrictionLines,
      "Return ONLY valid JSON (no markdown) matching:",
      JSON.stringify({
        slot: body.slotToRegenerate ?? "lunch",
        slotLabel: "Lunch",
        foodName: "Indian dish name",
        quantity: "Exact grams or household measure",
        calories: 450,
        proteinG: 32,
        carbsG: 48,
        fatG: 12,
        fibreG: 7,
        preparation: "Concise 1-2 sentence home cooking instructions",
      }),
    ].join("\n\n");
  }

  const dayCount = body.mode === "weekly" ? 7 : 1;
  return [
    `You are an evidence-based Indian sports nutrition assistant designing a ${dayCount === 7 ? "7-day weekly" : "complete 1-day"} Indian body-recomposition meal plan.`,
    `User context: Age ${p?.age ?? 20}, Height ${p?.heightCm ?? 162.56} cm, Weight ${p?.currentWeightKg ?? 69} kg → Target ${p?.targetWeightKg ?? 60} kg. Goal: ${p?.primaryGoal ?? "Body recomposition"}. Secondary goal: ${p?.additionalGoal ?? "Overall skin health"}.`,
    targetLine,
    restrictionLines,
    "Rules:",
    "- Every day MUST have exactly 5 slots: breakfast, mid_morning_snack, lunch, evening_snack, dinner.",
    "- Prioritize affordable, accessible Indian staples (oats, idli, dosa, poha, upma, eggs, dal, roti, rice, paneer, chicken, curd, sprouts, fruits, almonds, buttermilk, vegetables).",
    "- Include nutrient-dense foods supporting general skin health (Vitamin C, Vitamin A, Vitamin E, Zinc, Omega-3, hydrating foods) without making medical/acne-cure claims.",
    "- Strictly obey dietary preference, allergies, intolerances, and disliked foods.",
    "Return ONLY valid JSON (no markdown) matching:",
    JSON.stringify({
      title: dayCount === 7 ? "7-Day Indian Recomp Plan" : "Daily Indian Recomp Plan",
      days: [
        {
          dayLabel: dayCount === 7 ? "Day 1 · Monday" : "Daily Plan",
          meals: [
            {
              slot: "breakfast",
              slotLabel: "Breakfast",
              foodName: "Dish name",
              quantity: "Grams or household serving",
              calories: 380,
              proteinG: 26,
              carbsG: 45,
              fatG: 10,
              fibreG: 6,
              preparation: "Brief practical prep instruction",
            },
          ],
        },
      ],
    }),
  ].join("\n\n");
}

async function invokeTextProvider(
  provider: "gemini" | "openai",
  model: string,
  prompt: string
): Promise<string> {
  if (provider === "gemini") {
    const key = process.env.GEMINI_API_KEY!.trim();
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.4,
            responseMimeType: "application/json",
          },
        }),
      }
    );
    if (!res.ok) throw new Error(`Gemini API returned HTTP ${res.status}`);
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error("Gemini API returned empty content.");
    return text;
  }

  const key = process.env.OPENAI_API_KEY!.trim();
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.4,
      response_format: { type: "json_object" },
      messages: [{ role: "user", content: prompt }],
    }),
  });
  if (!res.ok) throw new Error(`OpenAI API returned HTTP ${res.status}`);
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error("OpenAI API returned empty content.");
  return text;
}

function cleanJson(raw: string): string {
  return raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

export async function GET() {
  return NextResponse.json(resolveDietProvider(), { status: 200 });
}

export async function POST(request: Request) {
  let body: DietPlanRequestBody;
  try {
    body = (await request.json()) as DietPlanRequestBody;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  if (!body.targets?.dailyCalorieTarget) {
    return NextResponse.json(
      {
        error:
          "Complete your Nutrition Profile (provide Sex or a custom calorie target) before generating a personalized diet plan.",
      },
      { status: 400 }
    );
  }

  const status = resolveDietProvider();
  if (!status.available || !status.provider || !status.model) {
    return NextResponse.json(
      {
        available: false,
        error:
          status.reason ??
          "No AI provider API key is configured. No fabricated diet plan was generated.",
      },
      { status: 503 }
    );
  }

  try {
    const raw = await invokeTextProvider(
      status.provider,
      status.model,
      buildDietPrompt(body)
    );
    const parsed = JSON.parse(cleanJson(raw)) as Record<string, unknown>;

    if (body.mode === "regenerate_meal") {
      const meal: PlannedDietMeal = {
        id: `ai-meal-${Date.now().toString(36)}`,
        slot: (body.slotToRegenerate ?? "lunch") as DietPlanMealSlot,
        slotLabel: String(parsed.slotLabel ?? "Meal"),
        foodName: String(parsed.foodName ?? "Indian Balanced Meal"),
        quantity: String(parsed.quantity ?? "1 serving"),
        calories: Math.max(0, Math.round(Number(parsed.calories) || 0)),
        proteinG: Math.max(0, Math.round(Number(parsed.proteinG) || 0)),
        carbsG: Math.max(0, Math.round(Number(parsed.carbsG) || 0)),
        fatG: Math.max(0, Math.round(Number(parsed.fatG) || 0)),
        fibreG: Math.max(0, Math.round(Number(parsed.fibreG) || 0)),
        preparation: String(parsed.preparation ?? "Prepare fresh with minimal oil."),
      };
      return NextResponse.json({ meal }, { status: 200 });
    }

    const rawDays = Array.isArray(parsed.days)
      ? (parsed.days as Array<{
          dayLabel?: string;
          meals?: Array<Partial<PlannedDietMeal>>;
        }>)
      : [];

    const plan: SavedDietPlan = {
      id: `plan-${Date.now().toString(36)}`,
      title: String(
        parsed.title ??
          (body.mode === "weekly"
            ? "7-Day AI Indian Diet Plan"
            : "Daily AI Indian Diet Plan")
      ),
      planType: body.mode === "weekly" ? "weekly" : "daily",
      origin: "ai",
      providerLabel: `${status.providerLabel} · ${status.model}`,
      createdAt: new Date().toISOString(),
      targetCalories: body.targets.dailyCalorieTarget,
      dietaryPreference:
        (body.nutritionPreferences?.dietaryPreference as DietaryPreference | null) ??
        null,
      days: rawDays.map((d, dIdx) => ({
        dayLabel: d.dayLabel || `Day ${dIdx + 1}`,
        meals: (d.meals ?? []).map((m, mIdx) => ({
          id: `m-${dIdx}-${mIdx}-${Date.now().toString(36)}`,
          slot: (m.slot ?? "lunch") as DietPlanMealSlot,
          slotLabel: m.slotLabel ?? "Meal",
          foodName: m.foodName ?? "Balanced Indian Meal",
          quantity: m.quantity ?? "1 serving",
          calories: Math.max(0, Math.round(Number(m.calories) || 0)),
          proteinG: Math.max(0, Math.round(Number(m.proteinG) || 0)),
          carbsG: Math.max(0, Math.round(Number(m.carbsG) || 0)),
          fatG: Math.max(0, Math.round(Number(m.fatG) || 0)),
          fibreG: Math.max(0, Math.round(Number(m.fibreG) || 0)),
          preparation: m.preparation ?? "Cook with light oil and fresh spices.",
        })),
      })),
      disclaimer: AI_DIET_DISCLAIMER,
    };

    return NextResponse.json({ plan }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "External AI provider failed to generate a diet plan.",
      },
      { status: 502 }
    );
  }
}
