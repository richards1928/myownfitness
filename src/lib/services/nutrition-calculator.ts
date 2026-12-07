import type {
  ActivityLevel,
  DailyNutritionTargets,
  UserProfile,
} from "@/types/fitness";

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  lightly_active: 1.375,
  moderately_active: 1.55,
  very_active: 1.725,
};

/**
 * Deterministic nutrition target calculator grounded in Mifflin-St Jeor.
 * - Never hardcodes 1,950 kcal or assumes sex when unset.
 * - Accounts for activity level and weekly workout frequency.
 * - Uses a moderate body-recomposition deficit (~14%, capped 250–380 kcal)
 *   with a safe energy floor to avoid excessive calorie restriction.
 * - Computes Protein, Fat, Carbohydrate, and Fibre estimates transparently.
 */
export function calculateDailyNutritionTargets(
  profile: UserProfile,
  referenceWeightKg?: number
): DailyNutritionTargets {
  const weightKg = referenceWeightKg ?? profile.currentWeightKg;

  const minFactor = Math.max(0.8, Math.min(3.0, profile.proteinRangeMinGPerKg));
  const maxFactor = Math.max(
    minFactor,
    Math.min(3.2, profile.proteinRangeMaxGPerKg)
  );
  const proteinMinG = Math.round(weightKg * minFactor);
  const proteinMaxG = Math.round(weightKg * maxFactor);
  const proteinMidpointG = Math.round((proteinMinG + proteinMaxG) / 2);

  const missingFields: string[] = [];
  if (!profile.sex) missingFields.push("Sex");
  if (!Number.isFinite(profile.age) || profile.age <= 0)
    missingFields.push("Age");
  if (!Number.isFinite(profile.heightCm) || profile.heightCm <= 0)
    missingFields.push("Height");
  if (!Number.isFinite(weightKg) || weightKg <= 0)
    missingFields.push("Current weight");

  let bmrEstimate: number | null = null;
  let tdeeEstimate: number | null = null;
  let recompAdjustmentKcal: number | null = null;

  if (missingFields.length === 0 && profile.sex) {
    const sexOffset = profile.sex === "male" ? 5 : -161;
    bmrEstimate = Math.round(
      10 * weightKg + 6.25 * profile.heightCm - 5 * profile.age + sexOffset
    );

    // Base multiplier refined subtly by weekly workout frequency relative to 4/wk baseline
    const baseMultiplier = ACTIVITY_MULTIPLIERS[profile.activityLevel];
    const freqDelta = Math.max(-3, Math.min(4, profile.weeklyWorkoutTarget - 4));
    const adjustedMultiplier = Math.max(
      1.2,
      Math.min(1.85, baseMultiplier + freqDelta * 0.025)
    );

    tdeeEstimate = Math.round(bmrEstimate * adjustedMultiplier);

    if (weightKg > profile.targetWeightKg + 0.5) {
      // Moderate deficit for sustainable body recomposition (250 to 380 kcal)
      recompAdjustmentKcal = -Math.min(
        380,
        Math.max(250, Math.round(tdeeEstimate * 0.14))
      );
    } else if (weightKg < profile.targetWeightKg - 0.5) {
      recompAdjustmentKcal = 200;
    } else {
      recompAdjustmentKcal = 0;
    }
  }

  let dailyCalorieTarget: number | null = null;
  let calorieTargetSource: "custom" | "calculated" | "unset" = "unset";

  if (
    profile.customCalorieTarget !== null &&
    Number.isFinite(profile.customCalorieTarget) &&
    profile.customCalorieTarget >= 1200
  ) {
    dailyCalorieTarget = Math.round(profile.customCalorieTarget);
    calorieTargetSource = "custom";
  } else if (
    bmrEstimate !== null &&
    tdeeEstimate !== null &&
    recompAdjustmentKcal !== null &&
    profile.sex
  ) {
    // Safe floor prevents excessive restriction
    const safeFloor = Math.max(
      Math.round(bmrEstimate * 1.05),
      profile.sex === "male" ? 1500 : 1350
    );
    dailyCalorieTarget = Math.max(
      safeFloor,
      tdeeEstimate + recompAdjustmentKcal
    );
    calorieTargetSource = "calculated";
  }

  let fatTargetG: number | null = null;
  let carbsTargetG: number | null = null;
  let fibreTargetG = 28; // Evidence-based baseline when calories are unset

  if (dailyCalorieTarget !== null) {
    // Healthy fat floor ~0.8 g/kg or ~26% of daily calories
    const fatFromRatio = Math.round((dailyCalorieTarget * 0.26) / 9);
    const fatFloor = Math.max(45, Math.round(weightKg * 0.75));
    fatTargetG = Math.max(fatFloor, fatFromRatio);

    const remainingForCarbs = Math.max(
      0,
      dailyCalorieTarget - proteinMidpointG * 4 - fatTargetG * 9
    );
    carbsTargetG = Math.round(remainingForCarbs / 4);
    // Standard 14g fibre per 1,000 kcal
    fibreTargetG = Math.max(24, Math.round((dailyCalorieTarget / 1000) * 14));
  }

  return {
    dailyCalorieTarget,
    calorieTargetSource,
    bmrEstimate,
    tdeeEstimate,
    recompAdjustmentKcal,
    proteinMinG,
    proteinMaxG,
    proteinMidpointG,
    carbsTargetG,
    fatTargetG,
    fibreTargetG,
    missingFieldsForCalorieEstimate: missingFields,
  };
}
