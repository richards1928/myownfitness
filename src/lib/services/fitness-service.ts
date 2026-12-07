import { localFitnessRepository } from "@/lib/repositories/local-repository";
import type { FitnessRepository } from "@/lib/repositories/types";
import { calculateDailyNutritionTargets } from "@/lib/services/nutrition-calculator";
import { clampPercentage, getRelativeIsoDate, offsetIsoDate } from "@/lib/utils";
import type {
  DailyNutritionSummary,
  DateRangePreset,
  MealEntry,
  UserProfile,
  WeightEntry,
  WeightProgressSummary,
  WorkoutEntry,
  WorkoutOverviewStats,
} from "@/types/fitness";

export interface DailyMacroPoint {
  date: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fibreG: number;
  mealCount: number;
}

export interface WeeklyNutritionReportData {
  loggedDaysCount: number;
  avgDailyCalories: number | null;
  avgDailyProteinG: number | null;
  avgDailyFibreG: number | null;
  calorieConsistencyPct: number | null;
  proteinConsistencyPct: number | null;
  adherenceScorePct: number | null;
  weightTrendKg: number | null;
  weightEntriesInWeek: number;
  recommendations: string[];
}

export interface ExerciseHistoryRecord {
  exerciseName: string;
  workoutId: string;
  workoutName: string;
  date: string;
  sets: number;
  reps: string;
  weightKg: number | null;
}

/**
 * Centralized domain data service.
 * UI components consume this service via FitnessProvider instead of
 * touching browser storage directly.
 */
export class FitnessDataService {
  public readonly repository: FitnessRepository;

  constructor(repository: FitnessRepository) {
    this.repository = repository;
  }

  getDateRangeStart(preset: DateRangePreset, anchorIso?: string): string | null {
    const base = anchorIso ?? getRelativeIsoDate(0);
    switch (preset) {
      case "7d":
        return offsetIsoDate(base, -6);
      case "30d":
        return offsetIsoDate(base, -29);
      case "90d":
        return offsetIsoDate(base, -89);
      case "all":
        return null;
    }
  }

  filterByDateRange<T extends { date: string }>(
    items: T[],
    preset: DateRangePreset,
    anchorIso?: string
  ): T[] {
    const start = this.getDateRangeStart(preset, anchorIso);
    if (!start) return items;
    return items.filter((item) => item.date >= start);
  }

  getWeightSummary(
    profile: UserProfile,
    weightEntries: WeightEntry[]
  ): WeightProgressSummary {
    const sorted = [...weightEntries].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    const hasLoggedWeights = sorted.length > 0;
    const firstEntry = sorted[0];
    const latestEntry = sorted[sorted.length - 1];

    const startingWeightKg = hasLoggedWeights && firstEntry
      ? firstEntry.weightKg
      : profile.startingWeightKg;
    const latestWeightKg = hasLoggedWeights && latestEntry
      ? latestEntry.weightKg
      : profile.currentWeightKg;

    const totalWeightChangeKg = Number(
      (latestWeightKg - startingWeightKg).toFixed(1)
    );
    const remainingToTargetKg = Number(
      Math.max(0, latestWeightKg - profile.targetWeightKg).toFixed(1)
    );

    const totalGoalSpan = Math.abs(
      profile.startingWeightKg - profile.targetWeightKg
    );
    const progressed =
      profile.startingWeightKg >= profile.targetWeightKg
        ? Math.max(0, profile.startingWeightKg - latestWeightKg)
        : Math.max(0, latestWeightKg - profile.startingWeightKg);

    const progressPercent =
      totalGoalSpan > 0
        ? clampPercentage((progressed / totalGoalSpan) * 100)
        : 0;

    return {
      startingWeightKg,
      latestWeightKg,
      targetWeightKg: profile.targetWeightKg,
      totalWeightChangeKg,
      remainingToTargetKg,
      progressPercent,
      hasLoggedWeights,
      latestEntryDate: latestEntry ? latestEntry.date : null,
    };
  }

  getDailyNutritionSummary(
    date: string,
    mealEntries: MealEntry[],
    profile: UserProfile,
    latestWeightKg?: number
  ): DailyNutritionSummary {
    const dayMeals = mealEntries.filter((m) => m.date === date);
    const targets = calculateDailyNutritionTargets(profile, latestWeightKg);

    const totals = dayMeals.reduce(
      (acc, meal) => ({
        calories: acc.calories + meal.calories,
        proteinG: acc.proteinG + meal.proteinG,
        carbsG: acc.carbsG + meal.carbsG,
        fatG: acc.fatG + meal.fatG,
        fibreG: acc.fibreG + (meal.fibreG ?? 0),
      }),
      { calories: 0, proteinG: 0, carbsG: 0, fatG: 0, fibreG: 0 }
    );

    const remainingCalories =
      targets.dailyCalorieTarget !== null
        ? Math.round(targets.dailyCalorieTarget - totals.calories)
        : null;

    return {
      date,
      totalCalories: Math.round(totals.calories),
      totalProteinG: Math.round(totals.proteinG),
      totalCarbsG: Math.round(totals.carbsG),
      totalFatG: Math.round(totals.fatG),
      totalFibreG: Math.round(totals.fibreG),
      mealCount: dayMeals.length,
      calorieTarget: targets.dailyCalorieTarget,
      remainingCalories,
      proteinTargetMinG: targets.proteinMinG,
      proteinTargetMaxG: targets.proteinMaxG,
      proteinTargetMidpointG: targets.proteinMidpointG,
      carbsTargetG: targets.carbsTargetG,
      fatTargetG: targets.fatTargetG,
      fibreTargetG: targets.fibreTargetG,
    };
  }

  getDailyMacroSeries(
    mealEntries: MealEntry[],
    preset: DateRangePreset,
    anchorIso?: string
  ): DailyMacroPoint[] {
    const filtered = this.filterByDateRange(mealEntries, preset, anchorIso);
    const byDate = new Map<string, DailyMacroPoint>();

    for (const meal of filtered) {
      const existing = byDate.get(meal.date);
      if (existing) {
        existing.calories += meal.calories;
        existing.proteinG += meal.proteinG;
        existing.carbsG += meal.carbsG;
        existing.fatG += meal.fatG;
        existing.fibreG += meal.fibreG ?? 0;
        existing.mealCount += 1;
      } else {
        byDate.set(meal.date, {
          date: meal.date,
          calories: meal.calories,
          proteinG: meal.proteinG,
          carbsG: meal.carbsG,
          fatG: meal.fatG,
          fibreG: meal.fibreG ?? 0,
          mealCount: 1,
        });
      }
    }

    return Array.from(byDate.values()).sort((a, b) =>
      a.date.localeCompare(b.date)
    );
  }

  getWeeklyNutritionReport(
    mealEntries: MealEntry[],
    weightEntries: WeightEntry[],
    profile: UserProfile,
    anchorIso: string
  ): WeeklyNutritionReportData {
    const dailySeries = this.getDailyMacroSeries(mealEntries, "7d", anchorIso);
    const weekWeights = this.filterByDateRange(weightEntries, "7d", anchorIso);
    const latestWeight =
      weightEntries[weightEntries.length - 1]?.weightKg ??
      profile.currentWeightKg;
    const targets = calculateDailyNutritionTargets(profile, latestWeight);

    const loggedDaysCount = dailySeries.length;
    const avgDailyCalories =
      loggedDaysCount > 0
        ? Math.round(
            dailySeries.reduce((s, d) => s + d.calories, 0) / loggedDaysCount
          )
        : null;
    const avgDailyProteinG =
      loggedDaysCount > 0
        ? Math.round(
            dailySeries.reduce((s, d) => s + d.proteinG, 0) / loggedDaysCount
          )
        : null;
    const avgDailyFibreG =
      loggedDaysCount > 0
        ? Math.round(
            dailySeries.reduce((s, d) => s + d.fibreG, 0) / loggedDaysCount
          )
        : null;

    const calorieConsistentDays =
      targets.dailyCalorieTarget !== null && loggedDaysCount > 0
        ? dailySeries.filter(
            (d) =>
              Math.abs(d.calories - targets.dailyCalorieTarget!) <=
              targets.dailyCalorieTarget! * 0.12
          ).length
        : null;

    const calorieConsistencyPct =
      calorieConsistentDays !== null && loggedDaysCount > 0
        ? clampPercentage((calorieConsistentDays / loggedDaysCount) * 100)
        : null;

    const proteinConsistentDays =
      loggedDaysCount > 0
        ? dailySeries.filter((d) => d.proteinG >= targets.proteinMinG).length
        : null;

    const proteinConsistencyPct =
      proteinConsistentDays !== null && loggedDaysCount > 0
        ? clampPercentage((proteinConsistentDays / loggedDaysCount) * 100)
        : null;

    const adherenceScorePct =
      loggedDaysCount === 0
        ? null
        : calorieConsistencyPct !== null && proteinConsistencyPct !== null
          ? Math.round((calorieConsistencyPct + proteinConsistencyPct) / 2)
          : proteinConsistencyPct;

    const weightTrendKg =
      weekWeights.length >= 2
        ? Number(
            (
              weekWeights[weekWeights.length - 1]!.weightKg -
              weekWeights[0]!.weightKg
            ).toFixed(1)
          )
        : null;

    const recommendations: string[] = [];
    if (loggedDaysCount === 0) {
      recommendations.push(
        "Log your meals consistently for at least 4–5 days this week to generate adherence insights."
      );
    } else {
      if (targets.dailyCalorieTarget === null) {
        recommendations.push(
          "Complete Sex (or a custom calorie target) in Nutrition Profile so weekly calorie consistency can be evaluated."
        );
      } else if (
        avgDailyCalories !== null &&
        avgDailyCalories < targets.dailyCalorieTarget - 300
      ) {
        recommendations.push(
          `Your 7-day average (${avgDailyCalories} kcal) is noticeably below your moderate target (${targets.dailyCalorieTarget} kcal). Avoid steep restriction to protect lean muscle mass.`
        );
      } else if (
        avgDailyCalories !== null &&
        avgDailyCalories > targets.dailyCalorieTarget + 250
      ) {
        recommendations.push(
          `Your 7-day average (${avgDailyCalories} kcal) is slightly above target (${targets.dailyCalorieTarget} kcal). Consider swapping calorie-dense snacks for sprouts, fruit, or buttermilk.`
        );
      }

      if (avgDailyProteinG !== null && avgDailyProteinG < targets.proteinMinG) {
        recommendations.push(
          `Average protein (${avgDailyProteinG}g) is below your ${targets.proteinMinG}–${targets.proteinMaxG}g recomp target. Anchor each meal with dal, paneer, curd, eggs, tofu, soya, or chicken.`
        );
      } else if (avgDailyProteinG !== null) {
        recommendations.push(
          `Strong protein pacing (${avgDailyProteinG}g/day average) supporting lean muscle retention during recomposition.`
        );
      }

      if (avgDailyFibreG !== null && avgDailyFibreG < targets.fibreTargetG - 6) {
        recommendations.push(
          `Average fibre (${avgDailyFibreG}g) is below ~${targets.fibreTargetG}g. Adding kachumber salad, sprouts, oats, or guava helps satiety and digestion.`
        );
      }
    }

    recommendations.push(
      "Calorie targets are never adjusted automatically from a single weigh-in. Evaluate trends across 2–3 consecutive weeks before changing intake."
    );

    return {
      loggedDaysCount,
      avgDailyCalories,
      avgDailyProteinG,
      avgDailyFibreG,
      calorieConsistencyPct,
      proteinConsistencyPct,
      adherenceScorePct,
      weightTrendKg,
      weightEntriesInWeek: weekWeights.length,
      recommendations,
    };
  }

  getWorkoutStats(
    workoutEntries: WorkoutEntry[],
    profile: UserProfile,
    anchorIso?: string
  ): WorkoutOverviewStats {
    const today = anchorIso ?? getRelativeIsoDate(0);
    const sevenDaysAgo = offsetIsoDate(today, -6);

    const last7Days = workoutEntries.filter(
      (w) => w.date >= sevenDaysAgo && w.date <= today
    );
    const totalActiveMinutes = workoutEntries.reduce(
      (sum, w) => sum + w.durationMinutes,
      0
    );
    const activeMinutesLast7Days = last7Days.reduce(
      (sum, w) => sum + w.durationMinutes,
      0
    );
    const weeklyAdherencePercent = clampPercentage(
      (last7Days.length / Math.max(1, profile.weeklyWorkoutTarget)) * 100
    );

    return {
      totalWorkouts: workoutEntries.length,
      workoutsLast7Days: last7Days.length,
      weeklyWorkoutTarget: profile.weeklyWorkoutTarget,
      totalActiveMinutes,
      activeMinutesLast7Days,
      weeklyAdherencePercent,
    };
  }

  getExerciseHistory(workoutEntries: WorkoutEntry[]): ExerciseHistoryRecord[] {
    const records: ExerciseHistoryRecord[] = [];
    for (const workout of workoutEntries) {
      for (const ex of workout.exercises) {
        records.push({
          exerciseName: ex.name,
          workoutId: workout.id,
          workoutName: workout.name,
          date: workout.date,
          sets: ex.sets,
          reps: ex.reps,
          weightKg: ex.weightKg,
        });
      }
    }
    return records.sort((a, b) => b.date.localeCompare(a.date));
  }

  validateProfile(profile: UserProfile): string | null {
    if (!profile.displayName.trim()) return "Display name is required.";
    if (!Number.isFinite(profile.age) || profile.age < 13 || profile.age > 100) {
      return "Age must be between 13 and 100.";
    }
    if (
      !Number.isFinite(profile.heightCm) ||
      profile.heightCm < 100 ||
      profile.heightCm > 250
    ) {
      return "Height must be between 100 cm and 250 cm.";
    }
    if (
      !Number.isFinite(profile.currentWeightKg) ||
      profile.currentWeightKg < 25 ||
      profile.currentWeightKg > 300
    ) {
      return "Current weight must be between 25 kg and 300 kg.";
    }
    if (
      !Number.isFinite(profile.targetWeightKg) ||
      profile.targetWeightKg < 25 ||
      profile.targetWeightKg > 300
    ) {
      return "Target weight must be between 25 kg and 300 kg.";
    }
    if (
      profile.weeklyWorkoutTarget < 1 ||
      profile.weeklyWorkoutTarget > 14
    ) {
      return "Weekly workout frequency must be between 1 and 14.";
    }
    if (
      profile.customCalorieTarget !== null &&
      (profile.customCalorieTarget < 1000 || profile.customCalorieTarget > 6000)
    ) {
      return "Custom calorie target must be between 1,000 and 6,000 kcal.";
    }
    if (
      profile.proteinRangeMinGPerKg < 0.8 ||
      profile.proteinRangeMaxGPerKg > 3.2 ||
      profile.proteinRangeMinGPerKg > profile.proteinRangeMaxGPerKg
    ) {
      return "Protein range must be between 0.8 and 3.2 g/kg with min ≤ max.";
    }
    return null;
  }

  validateWeightInput(weightKg: number, date: string): string | null {
    if (!Number.isFinite(weightKg) || weightKg < 25 || weightKg > 300) {
      return "Please enter a valid weight between 25 kg and 300 kg.";
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return "Please select a valid date.";
    }
    return null;
  }

  validateMealInput(input: {
    foodName: string;
    servingQuantity: string;
    calories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
    date: string;
  }): string | null {
    if (!input.foodName.trim()) return "Food name is required.";
    if (!input.servingQuantity.trim()) return "Serving quantity is required.";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) return "Valid date required.";
    if (
      input.calories < 0 ||
      input.proteinG < 0 ||
      input.carbsG < 0 ||
      input.fatG < 0
    ) {
      return "Calories and macros cannot be negative.";
    }
    return null;
  }
}

export const fitnessService = new FitnessDataService(localFitnessRepository);
