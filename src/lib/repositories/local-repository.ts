import {
  createEmptyWeeklySchedule,
  INITIAL_EQUIPMENT_PROFILE,
  INITIAL_NUTRITION_PREFERENCES,
  INITIAL_SKIN_ROUTINE_STEPS,
  INITIAL_USER_PROFILE,
} from "@/data/initial-profile";
import type { FitnessRepository } from "@/lib/repositories/types";
import type {
  AppPreferences,
  BodyMeasurement,
  EquipmentProfile,
  FitnessStoreSnapshot,
  HydrationLog,
  IndianFoodItem,
  MealEntry,
  NutritionPreferences,
  RecoveryLog,
  SavedDietPlan,
  SavedWorkoutTemplate,
  SkinCheckIn,
  SkinRoutineStep,
  UserProfile,
  WeeklyWorkoutDay,
  WeightEntry,
  WorkoutEntry,
} from "@/types/fitness";

const STORAGE_KEY_V2 = "myownfitness:v2:store";
const STORAGE_KEY_V1 = "myownfitness:v1:store";

export function createDefaultSnapshot(): FitnessStoreSnapshot {
  return {
    version: 2,
    profile: { ...INITIAL_USER_PROFILE },
    preferences: {
      demoMode: false,
    },
    nutritionPreferences: { ...INITIAL_NUTRITION_PREFERENCES },
    customFoods: [],
    savedDietPlans: [],
    equipmentProfile: { ...INITIAL_EQUIPMENT_PROFILE },
    weeklySchedule: createEmptyWeeklySchedule(),
    savedWorkoutTemplates: [],
    recoveryLogs: [],
    weightEntries: [],
    mealEntries: [],
    hydrationLogs: [],
    workoutEntries: [],
    bodyMeasurements: [],
    skinRoutineSteps: INITIAL_SKIN_ROUTINE_STEPS.map((step) => ({
      ...step,
      completedDates: [...step.completedDates],
    })),
    skinCheckIns: [],
  };
}

function sortWeightEntries(entries: WeightEntry[]): WeightEntry[] {
  return [...entries].sort((a, b) => {
    const byDate = a.date.localeCompare(b.date);
    if (byDate !== 0) return byDate;
    return a.createdAt.localeCompare(b.createdAt);
  });
}

function sortMealEntries(entries: MealEntry[]): MealEntry[] {
  return [...entries].sort((a, b) => {
    const byDate = b.date.localeCompare(a.date);
    if (byDate !== 0) return byDate;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

function sortWorkoutEntries(entries: WorkoutEntry[]): WorkoutEntry[] {
  return [...entries].sort((a, b) => {
    const byDate = b.date.localeCompare(a.date);
    if (byDate !== 0) return byDate;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

function syncProfileLatestWeight(snapshot: FitnessStoreSnapshot): void {
  const sorted = sortWeightEntries(snapshot.weightEntries);
  const latest = sorted[sorted.length - 1];
  if (latest) {
    snapshot.profile = {
      ...snapshot.profile,
      currentWeightKg: latest.weightKg,
      weightEstimateNote: `Updated from logged weigh-in (${latest.date})`,
      updatedAt: new Date().toISOString(),
    };
  }
}

interface LegacyV1Snapshot {
  profile?: Partial<UserProfile>;
  weightEntries?: Array<{
    id: string;
    date: string;
    weightKg: number;
    note?: string;
  }>;
  nutritionEntries?: Array<{
    id: string;
    date: string;
    mealName: string;
    category: string;
    calories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
  }>;
  hydrationLogs?: HydrationLog[];
  workoutLogs?: Array<{
    id: string;
    date: string;
    title: string;
    environment: "home" | "gym";
    durationMinutes: number;
    focusArea: string;
    notes?: string;
  }>;
  bodyMeasurements?: BodyMeasurement[];
  skinRoutineSteps?: SkinRoutineStep[];
  skinCheckIns?: SkinCheckIn[];
}

function migrateV1ToV2(rawV1: string): FitnessStoreSnapshot {
  const defaults = createDefaultSnapshot();
  try {
    const parsed = JSON.parse(rawV1) as LegacyV1Snapshot;
    const now = new Date().toISOString();

    const migratedWeights: WeightEntry[] = Array.isArray(parsed.weightEntries)
      ? parsed.weightEntries.map((w) => ({
          id: w.id,
          date: w.date,
          weightKg: w.weightKg,
          note: w.note,
          origin: "user",
          createdAt: now,
          updatedAt: now,
        }))
      : [];

    const migratedMeals: MealEntry[] = Array.isArray(parsed.nutritionEntries)
      ? parsed.nutritionEntries.map((m) => ({
          id: m.id,
          date: m.date,
          category:
            m.category === "snack"
              ? "snacks"
              : (m.category as MealEntry["category"]),
          foodName: m.mealName,
          servingQuantity: "1 serving",
          calories: m.calories,
          proteinG: m.proteinG,
          carbsG: m.carbsG,
          fatG: m.fatG,
          origin: "user",
          createdAt: now,
          updatedAt: now,
        }))
      : [];

    const migratedWorkouts: WorkoutEntry[] = Array.isArray(parsed.workoutLogs)
      ? parsed.workoutLogs.map((w) => ({
          id: w.id,
          date: w.date,
          name: w.title,
          environment: w.environment,
          durationMinutes: w.durationMinutes,
          focusArea: w.focusArea,
          exercises: [],
          notes: w.notes,
          origin: "user",
          createdAt: now,
          updatedAt: now,
        }))
      : [];

    return {
      ...defaults,
      profile: {
        ...defaults.profile,
        ...(parsed.profile ?? {}),
        // Ensure Phase 2 honest defaults unless explicitly configured in v2
        sex: parsed.profile?.sex ?? null,
        customCalorieTarget: parsed.profile?.customCalorieTarget ?? null,
      },
      preferences: { demoMode: false },
      weightEntries: sortWeightEntries(migratedWeights),
      mealEntries: sortMealEntries(migratedMeals),
      hydrationLogs: Array.isArray(parsed.hydrationLogs)
        ? parsed.hydrationLogs
        : [],
      workoutEntries: sortWorkoutEntries(migratedWorkouts),
      bodyMeasurements: Array.isArray(parsed.bodyMeasurements)
        ? parsed.bodyMeasurements
        : [],
      skinRoutineSteps:
        Array.isArray(parsed.skinRoutineSteps) &&
        parsed.skinRoutineSteps.length > 0
          ? parsed.skinRoutineSteps
          : defaults.skinRoutineSteps,
      skinCheckIns: Array.isArray(parsed.skinCheckIns)
        ? parsed.skinCheckIns
        : [],
    };
  } catch {
    return defaults;
  }
}

function readFromStorage(): FitnessStoreSnapshot {
  if (typeof window === "undefined") {
    return createDefaultSnapshot();
  }

  try {
    const rawV2 = window.localStorage.getItem(STORAGE_KEY_V2);
    if (!rawV2) {
      const rawV1 = window.localStorage.getItem(STORAGE_KEY_V1);
      if (rawV1) {
        const migrated = migrateV1ToV2(rawV1);
        writeToStorage(migrated);
        return migrated;
      }
      return createDefaultSnapshot();
    }

    const parsed = JSON.parse(rawV2) as Partial<FitnessStoreSnapshot>;
    const defaults = createDefaultSnapshot();

    return {
      version: 2,
      profile: {
        ...defaults.profile,
        ...(parsed.profile ?? {}),
      },
      preferences: {
        demoMode: Boolean(parsed.preferences?.demoMode ?? false),
      },
      nutritionPreferences: {
        ...defaults.nutritionPreferences,
        ...(parsed.nutritionPreferences ?? {}),
      },
      customFoods: Array.isArray(parsed.customFoods) ? parsed.customFoods : [],
      savedDietPlans: Array.isArray(parsed.savedDietPlans)
        ? parsed.savedDietPlans
        : [],
      equipmentProfile: {
        ...defaults.equipmentProfile,
        ...(parsed.equipmentProfile ?? {}),
      },
      weeklySchedule:
        Array.isArray(parsed.weeklySchedule) &&
        parsed.weeklySchedule.length === 7
          ? parsed.weeklySchedule
          : defaults.weeklySchedule,
      savedWorkoutTemplates: Array.isArray(parsed.savedWorkoutTemplates)
        ? parsed.savedWorkoutTemplates
        : [],
      recoveryLogs: Array.isArray(parsed.recoveryLogs)
        ? [...parsed.recoveryLogs].sort((a, b) => b.date.localeCompare(a.date))
        : [],
      weightEntries: Array.isArray(parsed.weightEntries)
        ? sortWeightEntries(parsed.weightEntries)
        : [],
      mealEntries: Array.isArray(parsed.mealEntries)
        ? sortMealEntries(parsed.mealEntries)
        : [],
      hydrationLogs: Array.isArray(parsed.hydrationLogs)
        ? parsed.hydrationLogs
        : [],
      workoutEntries: Array.isArray(parsed.workoutEntries)
        ? sortWorkoutEntries(parsed.workoutEntries)
        : [],
      bodyMeasurements: Array.isArray(parsed.bodyMeasurements)
        ? parsed.bodyMeasurements
        : [],
      skinRoutineSteps:
        Array.isArray(parsed.skinRoutineSteps) &&
        parsed.skinRoutineSteps.length > 0
          ? parsed.skinRoutineSteps
          : defaults.skinRoutineSteps,
      skinCheckIns: Array.isArray(parsed.skinCheckIns)
        ? parsed.skinCheckIns
        : [],
    };
  } catch {
    return createDefaultSnapshot();
  }
}

function writeToStorage(snapshot: FitnessStoreSnapshot): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(snapshot));
  } catch {
    // Gracefully handle storage quota errors
  }
}

export class LocalStorageFitnessRepository implements FitnessRepository {
  public readonly adapterName = "localStorage" as const;

  async loadSnapshot(): Promise<FitnessStoreSnapshot> {
    return readFromStorage();
  }

  async saveProfile(profile: UserProfile): Promise<UserProfile> {
    const snapshot = readFromStorage();
    const weightChanged =
      profile.currentWeightKg !== snapshot.profile.currentWeightKg;
    const updated: UserProfile = {
      ...profile,
      weightEstimateNote:
        weightChanged && snapshot.weightEntries.length === 0
          ? "Saved in your personal profile"
          : profile.weightEstimateNote,
      updatedAt: new Date().toISOString(),
    };
    snapshot.profile = updated;
    writeToStorage(snapshot);
    return updated;
  }

  async savePreferences(preferences: AppPreferences): Promise<AppPreferences> {
    const snapshot = readFromStorage();
    snapshot.preferences = { ...preferences };
    writeToStorage(snapshot);
    return snapshot.preferences;
  }

  async saveNutritionPreferences(
    prefs: NutritionPreferences
  ): Promise<NutritionPreferences> {
    const snapshot = readFromStorage();
    const updated: NutritionPreferences = {
      ...prefs,
      updatedAt: new Date().toISOString(),
    };
    snapshot.nutritionPreferences = updated;
    writeToStorage(snapshot);
    return updated;
  }

  async addCustomFood(food: IndianFoodItem): Promise<IndianFoodItem[]> {
    const snapshot = readFromStorage();
    const next = [food, ...snapshot.customFoods];
    snapshot.customFoods = next;
    writeToStorage(snapshot);
    return next;
  }

  async deleteCustomFood(id: string): Promise<IndianFoodItem[]> {
    const snapshot = readFromStorage();
    const next = snapshot.customFoods.filter((f) => f.id !== id);
    snapshot.customFoods = next;
    writeToStorage(snapshot);
    return next;
  }

  async saveDietPlan(plan: SavedDietPlan): Promise<SavedDietPlan[]> {
    const snapshot = readFromStorage();
    const exists = snapshot.savedDietPlans.some((p) => p.id === plan.id);
    const next = exists
      ? snapshot.savedDietPlans.map((p) => (p.id === plan.id ? plan : p))
      : [plan, ...snapshot.savedDietPlans];
    snapshot.savedDietPlans = next;
    writeToStorage(snapshot);
    return next;
  }

  async deleteDietPlan(id: string): Promise<SavedDietPlan[]> {
    const snapshot = readFromStorage();
    const next = snapshot.savedDietPlans.filter((p) => p.id !== id);
    snapshot.savedDietPlans = next;
    writeToStorage(snapshot);
    return next;
  }

  async addWeightEntry(entry: WeightEntry): Promise<WeightEntry[]> {
    const snapshot = readFromStorage();
    snapshot.weightEntries = sortWeightEntries([
      ...snapshot.weightEntries,
      entry,
    ]);
    syncProfileLatestWeight(snapshot);
    writeToStorage(snapshot);
    return snapshot.weightEntries;
  }

  async updateWeightEntry(entry: WeightEntry): Promise<WeightEntry[]> {
    const snapshot = readFromStorage();
    snapshot.weightEntries = sortWeightEntries(
      snapshot.weightEntries.map((item) =>
        item.id === entry.id ? entry : item
      )
    );
    syncProfileLatestWeight(snapshot);
    writeToStorage(snapshot);
    return snapshot.weightEntries;
  }

  async deleteWeightEntry(id: string): Promise<WeightEntry[]> {
    const snapshot = readFromStorage();
    snapshot.weightEntries = sortWeightEntries(
      snapshot.weightEntries.filter((item) => item.id !== id)
    );
    if (snapshot.weightEntries.length > 0) {
      syncProfileLatestWeight(snapshot);
    } else {
      snapshot.profile = {
        ...snapshot.profile,
        currentWeightKg: snapshot.profile.startingWeightKg,
        weightEstimateNote: "Initial baseline (no weigh-ins logged yet)",
        updatedAt: new Date().toISOString(),
      };
    }
    writeToStorage(snapshot);
    return snapshot.weightEntries;
  }

  async addMealEntry(entry: MealEntry): Promise<MealEntry[]> {
    const snapshot = readFromStorage();
    snapshot.mealEntries = sortMealEntries([entry, ...snapshot.mealEntries]);
    writeToStorage(snapshot);
    return snapshot.mealEntries;
  }

  async updateMealEntry(entry: MealEntry): Promise<MealEntry[]> {
    const snapshot = readFromStorage();
    snapshot.mealEntries = sortMealEntries(
      snapshot.mealEntries.map((item) => (item.id === entry.id ? entry : item))
    );
    writeToStorage(snapshot);
    return snapshot.mealEntries;
  }

  async deleteMealEntry(id: string): Promise<MealEntry[]> {
    const snapshot = readFromStorage();
    snapshot.mealEntries = sortMealEntries(
      snapshot.mealEntries.filter((item) => item.id !== id)
    );
    writeToStorage(snapshot);
    return snapshot.mealEntries;
  }

  async upsertHydrationLog(log: HydrationLog): Promise<HydrationLog[]> {
    const snapshot = readFromStorage();
    const idx = snapshot.hydrationLogs.findIndex(
      (item) => item.date === log.date
    );
    const next = [...snapshot.hydrationLogs];
    if (idx >= 0) {
      next[idx] = log;
    } else {
      next.push(log);
    }
    snapshot.hydrationLogs = next;
    writeToStorage(snapshot);
    return next;
  }

  async addWorkoutEntry(entry: WorkoutEntry): Promise<WorkoutEntry[]> {
    const snapshot = readFromStorage();
    snapshot.workoutEntries = sortWorkoutEntries([
      entry,
      ...snapshot.workoutEntries,
    ]);
    writeToStorage(snapshot);
    return snapshot.workoutEntries;
  }

  async updateWorkoutEntry(entry: WorkoutEntry): Promise<WorkoutEntry[]> {
    const snapshot = readFromStorage();
    snapshot.workoutEntries = sortWorkoutEntries(
      snapshot.workoutEntries.map((item) =>
        item.id === entry.id ? entry : item
      )
    );
    writeToStorage(snapshot);
    return snapshot.workoutEntries;
  }

  async deleteWorkoutEntry(id: string): Promise<WorkoutEntry[]> {
    const snapshot = readFromStorage();
    snapshot.workoutEntries = sortWorkoutEntries(
      snapshot.workoutEntries.filter((item) => item.id !== id)
    );
    writeToStorage(snapshot);
    return snapshot.workoutEntries;
  }

  async saveEquipmentProfile(
    profile: EquipmentProfile
  ): Promise<EquipmentProfile> {
    const snapshot = readFromStorage();
    const updated: EquipmentProfile = {
      ...profile,
      updatedAt: new Date().toISOString(),
    };
    snapshot.equipmentProfile = updated;
    writeToStorage(snapshot);
    return updated;
  }

  async saveWeeklySchedule(
    days: WeeklyWorkoutDay[]
  ): Promise<WeeklyWorkoutDay[]> {
    const snapshot = readFromStorage();
    snapshot.weeklySchedule = days;
    writeToStorage(snapshot);
    return days;
  }

  async saveWorkoutTemplate(
    template: SavedWorkoutTemplate
  ): Promise<SavedWorkoutTemplate[]> {
    const snapshot = readFromStorage();
    const exists = snapshot.savedWorkoutTemplates.some(
      (t) => t.id === template.id
    );
    const next = exists
      ? snapshot.savedWorkoutTemplates.map((t) =>
          t.id === template.id ? template : t
        )
      : [template, ...snapshot.savedWorkoutTemplates];
    snapshot.savedWorkoutTemplates = next;
    writeToStorage(snapshot);
    return next;
  }

  async deleteWorkoutTemplate(id: string): Promise<SavedWorkoutTemplate[]> {
    const snapshot = readFromStorage();
    const next = snapshot.savedWorkoutTemplates.filter((t) => t.id !== id);
    snapshot.savedWorkoutTemplates = next;
    writeToStorage(snapshot);
    return next;
  }

  async addRecoveryLog(log: RecoveryLog): Promise<RecoveryLog[]> {
    const snapshot = readFromStorage();
    // Upsert by date cleanly so updating today's recovery avoids duplicates
    const withoutDate = snapshot.recoveryLogs.filter(
      (item) => item.date !== log.date
    );
    const next = [log, ...withoutDate].sort((a, b) =>
      b.date.localeCompare(a.date)
    );
    snapshot.recoveryLogs = next;
    writeToStorage(snapshot);
    return next;
  }

  async deleteRecoveryLog(id: string): Promise<RecoveryLog[]> {
    const snapshot = readFromStorage();
    const next = snapshot.recoveryLogs.filter((item) => item.id !== id);
    snapshot.recoveryLogs = next;
    writeToStorage(snapshot);
    return next;
  }

  async addBodyMeasurement(
    measurement: BodyMeasurement
  ): Promise<BodyMeasurement[]> {
    const snapshot = readFromStorage();
    snapshot.bodyMeasurements = [
      measurement,
      ...snapshot.bodyMeasurements,
    ].sort((a, b) => b.date.localeCompare(a.date));
    writeToStorage(snapshot);
    return snapshot.bodyMeasurements;
  }

  async updateBodyMeasurement(
    measurement: BodyMeasurement
  ): Promise<BodyMeasurement[]> {
    const snapshot = readFromStorage();
    snapshot.bodyMeasurements = snapshot.bodyMeasurements
      .map((item) => (item.id === measurement.id ? measurement : item))
      .sort((a, b) => b.date.localeCompare(a.date));
    writeToStorage(snapshot);
    return snapshot.bodyMeasurements;
  }

  async deleteBodyMeasurement(id: string): Promise<BodyMeasurement[]> {
    const snapshot = readFromStorage();
    snapshot.bodyMeasurements = snapshot.bodyMeasurements.filter(
      (item) => item.id !== id
    );
    writeToStorage(snapshot);
    return snapshot.bodyMeasurements;
  }

  async saveSkinRoutineSteps(
    steps: SkinRoutineStep[]
  ): Promise<SkinRoutineStep[]> {
    const snapshot = readFromStorage();
    snapshot.skinRoutineSteps = steps;
    writeToStorage(snapshot);
    return steps;
  }

  async addSkinCheckIn(checkIn: SkinCheckIn): Promise<SkinCheckIn[]> {
    const snapshot = readFromStorage();
    snapshot.skinCheckIns = [checkIn, ...snapshot.skinCheckIns].sort((a, b) =>
      b.date.localeCompare(a.date)
    );
    writeToStorage(snapshot);
    return snapshot.skinCheckIns;
  }

  async resetUserLogs(): Promise<FitnessStoreSnapshot> {
    const defaults = createDefaultSnapshot();
    writeToStorage(defaults);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(STORAGE_KEY_V1);
      } catch {
        // Ignore storage errors
      }
    }
    return defaults;
  }
}

export const localFitnessRepository = new LocalStorageFitnessRepository();
