"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  getDemoMealEntries,
  getDemoWeightEntries,
  getDemoWorkoutEntries,
} from "@/data/sample-data";
import { INDIAN_FOOD_DATABASE } from "@/data/indian-foods";
import { createDefaultSnapshot } from "@/lib/repositories/local-repository";
import { fitnessService } from "@/lib/services/fitness-service";
import { calculateDailyNutritionTargets } from "@/lib/services/nutrition-calculator";
import { photoStorageRepository } from "@/lib/storage/photo-storage";
import { createId, getRelativeIsoDate } from "@/lib/utils";
import type {
  AiBodyReport,
  BodyMeasurement,
  BodyPhotoSession,
  DailyNutritionSummary,
  DailyNutritionTargets,
  DataOrigin,
  EquipmentProfile,
  ExerciseEntry,
  FitnessStoreSnapshot,
  IndianFoodItem,
  MealCategory,
  MealEntry,
  NutritionPreferences,
  RecoveryLog,
  RecoveryStatus,
  SavedDietPlan,
  SavedWorkoutTemplate,
  SkinCheckIn,
  SkinRoutineStep,
  UserProfile,
  WeeklyWorkoutDay,
  WeightEntry,
  WeightProgressSummary,
  WorkoutEntry,
  WorkoutOverviewStats,
} from "@/types/fitness";

export type QuickModalType = "weight" | "meal" | "workout" | "profile" | null;

export interface ActionResult {
  ok: boolean;
  error?: string;
}

interface FitnessContextValue {
  isHydrated: boolean;
  todayIso: string;
  snapshot: FitnessStoreSnapshot;
  activeModal: QuickModalType;
  setActiveModal: (modal: QuickModalType) => void;
  // Transparent effective datasets (Demo Mode defaults OFF)
  effectiveWeightEntries: WeightEntry[];
  weightOrigin: DataOrigin | "empty";
  weightSummary: WeightProgressSummary;
  effectiveMealEntries: MealEntry[];
  todayNutritionOrigin: DataOrigin | "empty";
  nutritionTargets: DailyNutritionTargets;
  todayNutritionSummary: DailyNutritionSummary;
  todayWaterMl: number;
  effectiveWorkoutEntries: WorkoutEntry[];
  workoutOrigin: DataOrigin | "empty";
  workoutStats: WorkoutOverviewStats;
  // Preferences & Profile
  toggleDemoMode: (enabled: boolean) => Promise<void>;
  updateProfile: (profile: UserProfile) => Promise<ActionResult>;
  saveNutritionPreferences: (prefs: NutritionPreferences) => Promise<void>;
  allIndianFoods: IndianFoodItem[];
  addCustomFood: (
    food: Omit<IndianFoodItem, "id" | "sourceLabel" | "isCustom">
  ) => Promise<ActionResult>;
  deleteCustomFood: (id: string) => Promise<void>;
  saveDietPlan: (plan: SavedDietPlan) => Promise<void>;
  deleteDietPlan: (id: string) => Promise<void>;
  // Weight CRUD
  logWeight: (input: {
    weightKg: number;
    date: string;
    note?: string;
    allowDuplicateDate?: boolean;
  }) => Promise<ActionResult>;
  updateWeight: (entry: {
    id: string;
    weightKg: number;
    date: string;
    note?: string;
  }) => Promise<ActionResult>;
  deleteWeight: (id: string) => Promise<void>;
  // Meal CRUD
  logMeal: (input: {
    foodName: string;
    servingQuantity: string;
    category: MealCategory;
    calories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
    fibreG?: number;
    foodItemId?: string;
    date?: string;
  }) => Promise<ActionResult>;
  updateMeal: (input: {
    id: string;
    foodName: string;
    servingQuantity: string;
    category: MealCategory;
    calories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
    fibreG?: number;
    date: string;
  }) => Promise<ActionResult>;
  deleteMeal: (id: string) => Promise<void>;
  // Hydration
  addWater: (deltaMl: number) => Promise<void>;
  // Workout CRUD
  logWorkout: (input: {
    name: string;
    environment: "home" | "gym";
    durationMinutes: number;
    focusArea: string;
    exercises: ExerciseEntry[];
    date?: string;
    notes?: string;
  }) => Promise<ActionResult>;
  updateWorkout: (entry: WorkoutEntry) => Promise<ActionResult>;
  deleteWorkout: (id: string) => Promise<void>;
  saveEquipmentProfile: (profile: EquipmentProfile) => Promise<void>;
  switchTrainingMode: (mode: "home" | "gym") => Promise<void>;
  saveWeeklySchedule: (days: WeeklyWorkoutDay[]) => Promise<void>;
  saveWorkoutTemplate: (template: SavedWorkoutTemplate) => Promise<void>;
  deleteWorkoutTemplate: (id: string) => Promise<void>;
  logRecovery: (input: {
    date: string;
    sleepHours: number;
    muscleSoreness: 1 | 2 | 3 | 4 | 5;
    energyLevel: 1 | 2 | 3 | 4 | 5;
    isRestDay: boolean;
    recoveryStatus: RecoveryStatus;
    notes?: string;
  }) => Promise<void>;
  deleteRecovery: (id: string) => Promise<void>;
  // Body & Skin
  photoSessions: BodyPhotoSession[];
  aiBodyReports: AiBodyReport[];
  savePhotoSession: (
    session: BodyPhotoSession,
    blobsById: Record<string, Blob>
  ) => Promise<void>;
  deletePhotoSession: (session: BodyPhotoSession) => Promise<void>;
  saveAiBodyReport: (report: AiBodyReport) => Promise<void>;
  deleteAiBodyReport: (id: string) => Promise<void>;
  logBodyMeasurement: (input: {
    date: string;
    waistCm?: number;
    chestCm?: number;
    hipsCm?: number;
    leftArmCm?: number;
    rightArmCm?: number;
    leftThighCm?: number;
    rightThighCm?: number;
    notes?: string;
  }) => Promise<ActionResult>;
  updateBodyMeasurement: (entry: BodyMeasurement) => Promise<ActionResult>;
  deleteBodyMeasurement: (id: string) => Promise<void>;
  toggleSkinRoutineStep: (stepId: string, date?: string) => Promise<void>;
  logSkinCheckIn: (input: {
    date: string;
    clarityScore: 1 | 2 | 3 | 4 | 5;
    sleepHours: number;
    hydrationMet: boolean;
    notes?: string;
  }) => Promise<void>;
  resetAllData: () => Promise<void>;
}

const DEFAULT_SNAPSHOT = createDefaultSnapshot();
const FitnessContext = createContext<FitnessContextValue | null>(null);

export function FitnessProvider({ children }: { children: React.ReactNode }) {
  const [snapshot, setSnapshot] =
    useState<FitnessStoreSnapshot>(DEFAULT_SNAPSHOT);
  const [photoSessions, setPhotoSessions] = useState<BodyPhotoSession[]>([]);
  const [aiBodyReports, setAiBodyReports] = useState<AiBodyReport[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);
  const [todayIso, setTodayIso] = useState<string>("2026-12-07");
  const [activeModal, setActiveModal] = useState<QuickModalType>(null);

  useEffect(() => {
    let mounted = true;
    const currentLocalDate = getRelativeIsoDate(0);
    Promise.all([
      fitnessService.repository.loadSnapshot(),
      photoStorageRepository.listSessions().catch(() => []),
      photoStorageRepository.listReports().catch(() => []),
    ]).then(([loaded, sessions, reports]) => {
      if (mounted) {
        setTodayIso(currentLocalDate);
        setSnapshot(loaded);
        setPhotoSessions(sessions);
        setAiBodyReports(reports);
        setIsHydrated(true);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const demoMode = snapshot.preferences.demoMode;

  const demoWeights = useMemo(
    () => (isHydrated && demoMode ? getDemoWeightEntries() : []),
    [isHydrated, demoMode]
  );
  const demoMeals = useMemo(
    () => (isHydrated && demoMode ? getDemoMealEntries() : []),
    [isHydrated, demoMode]
  );
  const demoWorkouts = useMemo(
    () => (isHydrated && demoMode ? getDemoWorkoutEntries() : []),
    [isHydrated, demoMode]
  );

  // Weight resolution: real user data ALWAYS wins; demo only when demoMode is intentionally ON
  const effectiveWeightEntries = useMemo<WeightEntry[]>(() => {
    if (snapshot.weightEntries.length > 0) return snapshot.weightEntries;
    return demoMode ? demoWeights : [];
  }, [snapshot.weightEntries, demoMode, demoWeights]);

  const weightOrigin: DataOrigin | "empty" =
    snapshot.weightEntries.length > 0
      ? "user"
      : demoMode
        ? "demo"
        : "empty";

  const weightSummary = useMemo(
    () =>
      fitnessService.getWeightSummary(snapshot.profile, effectiveWeightEntries),
    [snapshot.profile, effectiveWeightEntries]
  );

  // Meal resolution
  const effectiveMealEntries = useMemo<MealEntry[]>(() => {
    if (snapshot.mealEntries.length > 0) return snapshot.mealEntries;
    return demoMode ? demoMeals : [];
  }, [snapshot.mealEntries, demoMode, demoMeals]);

  const userMealsToday = useMemo(
    () => snapshot.mealEntries.filter((m) => m.date === todayIso),
    [snapshot.mealEntries, todayIso]
  );

  const effectiveMealsToday = useMemo(() => {
    if (userMealsToday.length > 0) return userMealsToday;
    if (snapshot.mealEntries.length === 0 && demoMode) {
      return demoMeals.filter((m) => m.date === todayIso);
    }
    return [];
  }, [userMealsToday, snapshot.mealEntries.length, demoMode, demoMeals, todayIso]);

  const todayNutritionOrigin: DataOrigin | "empty" =
    userMealsToday.length > 0
      ? "user"
      : effectiveMealsToday.length > 0
        ? "demo"
        : "empty";

  const nutritionTargets = useMemo(
    () =>
      calculateDailyNutritionTargets(
        snapshot.profile,
        weightSummary.latestWeightKg
      ),
    [snapshot.profile, weightSummary.latestWeightKg]
  );

  const todayNutritionSummary = useMemo(
    () =>
      fitnessService.getDailyNutritionSummary(
        todayIso,
        effectiveMealsToday,
        snapshot.profile,
        weightSummary.latestWeightKg
      ),
    [todayIso, effectiveMealsToday, snapshot.profile, weightSummary.latestWeightKg]
  );

  const todayWaterMl = useMemo(() => {
    const found = snapshot.hydrationLogs.find((item) => item.date === todayIso);
    return found ? found.waterMl : 0;
  }, [snapshot.hydrationLogs, todayIso]);

  // Workout resolution
  const effectiveWorkoutEntries = useMemo<WorkoutEntry[]>(() => {
    if (snapshot.workoutEntries.length > 0) return snapshot.workoutEntries;
    return demoMode ? demoWorkouts : [];
  }, [snapshot.workoutEntries, demoMode, demoWorkouts]);

  const workoutOrigin: DataOrigin | "empty" =
    snapshot.workoutEntries.length > 0
      ? "user"
      : demoMode
        ? "demo"
        : "empty";

  const workoutStats = useMemo(
    () =>
      fitnessService.getWorkoutStats(
        effectiveWorkoutEntries,
        snapshot.profile,
        todayIso
      ),
    [effectiveWorkoutEntries, snapshot.profile, todayIso]
  );

  // Actions
  const toggleDemoMode = useCallback(async (enabled: boolean) => {
    const updated = await fitnessService.repository.savePreferences({
      demoMode: enabled,
    });
    setSnapshot((prev) => ({ ...prev, preferences: updated }));
  }, []);

  const allIndianFoods = useMemo<IndianFoodItem[]>(
    () => [...snapshot.customFoods, ...INDIAN_FOOD_DATABASE],
    [snapshot.customFoods]
  );

  const saveNutritionPreferences = useCallback(
    async (prefs: NutritionPreferences) => {
      const saved =
        await fitnessService.repository.saveNutritionPreferences(prefs);
      setSnapshot((prev) => ({ ...prev, nutritionPreferences: saved }));
    },
    []
  );

  const addCustomFood = useCallback(
    async (
      input: Omit<IndianFoodItem, "id" | "sourceLabel" | "isCustom">
    ): Promise<ActionResult> => {
      if (!input.name.trim()) {
        return { ok: false, error: "Food name is required." };
      }
      if (!input.servingQuantity.trim()) {
        return { ok: false, error: "Serving quantity is required." };
      }
      if (
        input.calories < 0 ||
        input.proteinG < 0 ||
        input.carbsG < 0 ||
        input.fatG < 0 ||
        input.fibreG < 0
      ) {
        return { ok: false, error: "Nutritional values cannot be negative." };
      }
      const food: IndianFoodItem = {
        ...input,
        id: createId("cfood"),
        name: input.name.trim(),
        servingQuantity: input.servingQuantity.trim(),
        calories: Math.round(input.calories),
        proteinG: Math.round(input.proteinG),
        carbsG: Math.round(input.carbsG),
        fatG: Math.round(input.fatG),
        fibreG: Math.round(input.fibreG),
        sourceLabel: "User Custom Entry",
        isCustom: true,
      };
      const next = await fitnessService.repository.addCustomFood(food);
      setSnapshot((prev) => ({ ...prev, customFoods: next }));
      return { ok: true };
    },
    []
  );

  const deleteCustomFood = useCallback(async (id: string) => {
    const next = await fitnessService.repository.deleteCustomFood(id);
    setSnapshot((prev) => ({ ...prev, customFoods: next }));
  }, []);

  const saveDietPlan = useCallback(async (plan: SavedDietPlan) => {
    const next = await fitnessService.repository.saveDietPlan(plan);
    setSnapshot((prev) => ({ ...prev, savedDietPlans: next }));
  }, []);

  const deleteDietPlan = useCallback(async (id: string) => {
    const next = await fitnessService.repository.deleteDietPlan(id);
    setSnapshot((prev) => ({ ...prev, savedDietPlans: next }));
  }, []);

  const updateProfile = useCallback(
    async (profile: UserProfile): Promise<ActionResult> => {
      const validationError = fitnessService.validateProfile(profile);
      if (validationError) return { ok: false, error: validationError };
      const saved = await fitnessService.repository.saveProfile(profile);
      setSnapshot((prev) => ({ ...prev, profile: saved }));
      return { ok: true };
    },
    []
  );

  const logWeight = useCallback(
    async (input: {
      weightKg: number;
      date: string;
      note?: string;
      allowDuplicateDate?: boolean;
    }): Promise<ActionResult> => {
      const validationError = fitnessService.validateWeightInput(
        input.weightKg,
        input.date
      );
      if (validationError) return { ok: false, error: validationError };

      const duplicate = snapshot.weightEntries.find(
        (item) => item.date === input.date
      );
      if (duplicate && !input.allowDuplicateDate) {
        return {
          ok: false,
          error: `An entry (${duplicate.weightKg.toFixed(1)} kg) already exists for ${input.date}. Enable "Allow duplicate date" or edit the existing entry.`,
        };
      }

      const now = new Date().toISOString();
      const entry: WeightEntry = {
        id: createId("wt"),
        date: input.date,
        weightKg: Number(input.weightKg.toFixed(1)),
        note: input.note?.trim() || undefined,
        origin: "user",
        createdAt: now,
        updatedAt: now,
      };
      await fitnessService.repository.addWeightEntry(entry);
      const reloaded = await fitnessService.repository.loadSnapshot();
      setSnapshot(reloaded);
      return { ok: true };
    },
    [snapshot.weightEntries]
  );

  const updateWeight = useCallback(
    async (input: {
      id: string;
      weightKg: number;
      date: string;
      note?: string;
    }): Promise<ActionResult> => {
      const validationError = fitnessService.validateWeightInput(
        input.weightKg,
        input.date
      );
      if (validationError) return { ok: false, error: validationError };

      const existing = snapshot.weightEntries.find((w) => w.id === input.id);
      if (!existing) return { ok: false, error: "Weight entry not found." };

      const updated: WeightEntry = {
        ...existing,
        date: input.date,
        weightKg: Number(input.weightKg.toFixed(1)),
        note: input.note?.trim() || undefined,
        updatedAt: new Date().toISOString(),
      };
      await fitnessService.repository.updateWeightEntry(updated);
      const reloaded = await fitnessService.repository.loadSnapshot();
      setSnapshot(reloaded);
      return { ok: true };
    },
    [snapshot.weightEntries]
  );

  const deleteWeight = useCallback(async (id: string) => {
    await fitnessService.repository.deleteWeightEntry(id);
    const reloaded = await fitnessService.repository.loadSnapshot();
    setSnapshot(reloaded);
  }, []);

  const logMeal = useCallback(
    async (input: {
      foodName: string;
      servingQuantity: string;
      category: MealCategory;
      calories: number;
      proteinG: number;
      carbsG: number;
      fatG: number;
      fibreG?: number;
      foodItemId?: string;
      date?: string;
    }): Promise<ActionResult> => {
      const date = input.date ?? todayIso;
      const validationError = fitnessService.validateMealInput({
        foodName: input.foodName,
        servingQuantity: input.servingQuantity,
        calories: input.calories,
        proteinG: input.proteinG,
        carbsG: input.carbsG,
        fatG: input.fatG,
        date,
      });
      if (validationError) return { ok: false, error: validationError };

      const now = new Date().toISOString();
      const entry: MealEntry = {
        id: createId("meal"),
        date,
        category: input.category,
        foodName: input.foodName.trim(),
        servingQuantity: input.servingQuantity.trim(),
        calories: Math.round(input.calories),
        proteinG: Math.round(input.proteinG),
        carbsG: Math.round(input.carbsG),
        fatG: Math.round(input.fatG),
        fibreG: Math.max(0, Math.round(input.fibreG ?? 0)),
        foodItemId: input.foodItemId,
        origin: "user",
        createdAt: now,
        updatedAt: now,
      };
      const next = await fitnessService.repository.addMealEntry(entry);
      setSnapshot((prev) => ({ ...prev, mealEntries: next }));
      return { ok: true };
    },
    [todayIso]
  );

  const updateMeal = useCallback(
    async (input: {
      id: string;
      foodName: string;
      servingQuantity: string;
      category: MealCategory;
      calories: number;
      proteinG: number;
      carbsG: number;
      fatG: number;
      fibreG?: number;
      date: string;
    }): Promise<ActionResult> => {
      const validationError = fitnessService.validateMealInput(input);
      if (validationError) return { ok: false, error: validationError };

      const existing = snapshot.mealEntries.find((m) => m.id === input.id);
      if (!existing) return { ok: false, error: "Meal entry not found." };

      const updated: MealEntry = {
        ...existing,
        date: input.date,
        category: input.category,
        foodName: input.foodName.trim(),
        servingQuantity: input.servingQuantity.trim(),
        calories: Math.round(input.calories),
        proteinG: Math.round(input.proteinG),
        carbsG: Math.round(input.carbsG),
        fatG: Math.round(input.fatG),
        fibreG: Math.max(0, Math.round(input.fibreG ?? existing.fibreG ?? 0)),
        updatedAt: new Date().toISOString(),
      };
      const next = await fitnessService.repository.updateMealEntry(updated);
      setSnapshot((prev) => ({ ...prev, mealEntries: next }));
      return { ok: true };
    },
    [snapshot.mealEntries]
  );

  const deleteMeal = useCallback(async (id: string) => {
    const next = await fitnessService.repository.deleteMealEntry(id);
    setSnapshot((prev) => ({ ...prev, mealEntries: next }));
  }, []);

  const addWater = useCallback(
    async (deltaMl: number) => {
      const nextAmount = Math.max(0, todayWaterMl + deltaMl);
      const next = await fitnessService.repository.upsertHydrationLog({
        date: todayIso,
        waterMl: nextAmount,
        origin: "user",
      });
      setSnapshot((prev) => ({ ...prev, hydrationLogs: next }));
    },
    [todayWaterMl, todayIso]
  );

  const logWorkout = useCallback(
    async (input: {
      name: string;
      environment: "home" | "gym";
      durationMinutes: number;
      focusArea: string;
      exercises: ExerciseEntry[];
      date?: string;
      notes?: string;
    }): Promise<ActionResult> => {
      if (!input.name.trim()) {
        return { ok: false, error: "Workout name is required." };
      }
      if (!Number.isFinite(input.durationMinutes) || input.durationMinutes < 1) {
        return { ok: false, error: "Duration must be at least 1 minute." };
      }
      const date = input.date ?? todayIso;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return { ok: false, error: "Please select a valid workout date." };
      }

      const now = new Date().toISOString();
      const cleanedExercises = input.exercises
        .filter((ex) => ex.name.trim().length > 0)
        .map((ex) => ({
          ...ex,
          id: ex.id || createId("ex"),
          name: ex.name.trim(),
          sets: Math.max(1, Math.round(ex.sets || 1)),
          reps: ex.reps.trim() || "10",
          weightKg:
            ex.weightKg !== null && Number.isFinite(ex.weightKg) && ex.weightKg >= 0
              ? Number(ex.weightKg)
              : null,
        }));

      const entry: WorkoutEntry = {
        id: createId("wk"),
        date,
        name: input.name.trim(),
        environment: input.environment,
        durationMinutes: Math.round(input.durationMinutes),
        focusArea: input.focusArea.trim() || "General Training",
        exercises: cleanedExercises,
        notes: input.notes?.trim() || undefined,
        origin: "user",
        createdAt: now,
        updatedAt: now,
      };
      const next = await fitnessService.repository.addWorkoutEntry(entry);
      setSnapshot((prev) => ({ ...prev, workoutEntries: next }));
      return { ok: true };
    },
    [todayIso]
  );

  const updateWorkout = useCallback(
    async (entry: WorkoutEntry): Promise<ActionResult> => {
      if (!entry.name.trim()) {
        return { ok: false, error: "Workout name is required." };
      }
      const next = await fitnessService.repository.updateWorkoutEntry({
        ...entry,
        updatedAt: new Date().toISOString(),
      });
      setSnapshot((prev) => ({ ...prev, workoutEntries: next }));
      return { ok: true };
    },
    []
  );

  const deleteWorkout = useCallback(async (id: string) => {
    const next = await fitnessService.repository.deleteWorkoutEntry(id);
    setSnapshot((prev) => ({ ...prev, workoutEntries: next }));
  }, []);

  const saveEquipmentProfile = useCallback(async (ep: EquipmentProfile) => {
    const saved = await fitnessService.repository.saveEquipmentProfile(ep);
    setSnapshot((prev) => ({ ...prev, equipmentProfile: saved }));
  }, []);

  const switchTrainingMode = useCallback(
    async (mode: "home" | "gym") => {
      const updated = await fitnessService.repository.saveEquipmentProfile({
        ...snapshot.equipmentProfile,
        trainingMode: mode,
      });
      setSnapshot((prev) => ({ ...prev, equipmentProfile: updated }));
    },
    [snapshot.equipmentProfile]
  );

  const saveWeeklySchedule = useCallback(async (days: WeeklyWorkoutDay[]) => {
    const saved = await fitnessService.repository.saveWeeklySchedule(days);
    setSnapshot((prev) => ({ ...prev, weeklySchedule: saved }));
  }, []);

  const saveWorkoutTemplate = useCallback(
    async (template: SavedWorkoutTemplate) => {
      const next =
        await fitnessService.repository.saveWorkoutTemplate(template);
      setSnapshot((prev) => ({ ...prev, savedWorkoutTemplates: next }));
    },
    []
  );

  const deleteWorkoutTemplate = useCallback(async (id: string) => {
    const next = await fitnessService.repository.deleteWorkoutTemplate(id);
    setSnapshot((prev) => ({ ...prev, savedWorkoutTemplates: next }));
  }, []);

  const logRecovery = useCallback(
    async (input: {
      date: string;
      sleepHours: number;
      muscleSoreness: 1 | 2 | 3 | 4 | 5;
      energyLevel: 1 | 2 | 3 | 4 | 5;
      isRestDay: boolean;
      recoveryStatus: RecoveryStatus;
      notes?: string;
    }) => {
      const log: RecoveryLog = {
        id: createId("rec"),
        date: input.date,
        sleepHours: Number(input.sleepHours.toFixed(1)),
        muscleSoreness: input.muscleSoreness,
        energyLevel: input.energyLevel,
        isRestDay: input.isRestDay,
        recoveryStatus: input.recoveryStatus,
        notes: input.notes?.trim() || undefined,
        createdAt: new Date().toISOString(),
      };
      const next = await fitnessService.repository.addRecoveryLog(log);
      setSnapshot((prev) => ({ ...prev, recoveryLogs: next }));
    },
    []
  );

  const deleteRecovery = useCallback(async (id: string) => {
    const next = await fitnessService.repository.deleteRecoveryLog(id);
    setSnapshot((prev) => ({ ...prev, recoveryLogs: next }));
  }, []);

  const savePhotoSession = useCallback(
    async (session: BodyPhotoSession, blobsById: Record<string, Blob>) => {
      await photoStorageRepository.saveSession(session, blobsById);
      const sessions = await photoStorageRepository.listSessions();
      setPhotoSessions(sessions);
    },
    []
  );

  const deletePhotoSession = useCallback(async (session: BodyPhotoSession) => {
    await photoStorageRepository.deleteSession(session);
    const sessions = await photoStorageRepository.listSessions();
    setPhotoSessions(sessions);
  }, []);

  const saveAiBodyReport = useCallback(async (report: AiBodyReport) => {
    await photoStorageRepository.saveReport(report);
    const reports = await photoStorageRepository.listReports();
    setAiBodyReports(reports);
  }, []);

  const deleteAiBodyReport = useCallback(async (id: string) => {
    await photoStorageRepository.deleteReport(id);
    const reports = await photoStorageRepository.listReports();
    setAiBodyReports(reports);
  }, []);

  const logBodyMeasurement = useCallback(
    async (input: {
      date: string;
      waistCm?: number;
      chestCm?: number;
      hipsCm?: number;
      leftArmCm?: number;
      rightArmCm?: number;
      leftThighCm?: number;
      rightThighCm?: number;
      notes?: string;
    }): Promise<ActionResult> => {
      const hasAny = [
        input.waistCm,
        input.chestCm,
        input.hipsCm,
        input.leftArmCm,
        input.rightArmCm,
        input.leftThighCm,
        input.rightThighCm,
      ].some((v) => typeof v === "number" && Number.isFinite(v) && v > 0);
      if (!hasAny) {
        return {
          ok: false,
          error: "Enter at least one positive measurement value.",
        };
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
        return { ok: false, error: "Please select a valid date." };
      }

      const now = new Date().toISOString();
      const next = await fitnessService.repository.addBodyMeasurement({
        id: createId("bm"),
        date: input.date,
        waistCm: input.waistCm,
        chestCm: input.chestCm,
        hipsCm: input.hipsCm,
        leftArmCm: input.leftArmCm,
        rightArmCm: input.rightArmCm,
        leftThighCm: input.leftThighCm,
        rightThighCm: input.rightThighCm,
        notes: input.notes?.trim() || undefined,
        origin: "user",
        createdAt: now,
        updatedAt: now,
      });
      setSnapshot((prev) => ({ ...prev, bodyMeasurements: next }));
      return { ok: true };
    },
    []
  );

  const updateBodyMeasurement = useCallback(
    async (entry: BodyMeasurement): Promise<ActionResult> => {
      const hasAny = [
        entry.waistCm,
        entry.chestCm,
        entry.hipsCm,
        entry.leftArmCm,
        entry.rightArmCm,
        entry.leftThighCm,
        entry.rightThighCm,
      ].some((v) => typeof v === "number" && Number.isFinite(v) && v > 0);
      if (!hasAny) {
        return {
          ok: false,
          error: "Enter at least one positive measurement value.",
        };
      }
      const next = await fitnessService.repository.updateBodyMeasurement({
        ...entry,
        updatedAt: new Date().toISOString(),
      });
      setSnapshot((prev) => ({ ...prev, bodyMeasurements: next }));
      return { ok: true };
    },
    []
  );

  const deleteBodyMeasurement = useCallback(async (id: string) => {
    const next = await fitnessService.repository.deleteBodyMeasurement(id);
    setSnapshot((prev) => ({ ...prev, bodyMeasurements: next }));
  }, []);

  const toggleSkinRoutineStep = useCallback(
    async (stepId: string, date?: string) => {
      const targetDate = date ?? todayIso;
      const nextSteps: SkinRoutineStep[] = snapshot.skinRoutineSteps.map(
        (step) => {
          if (step.id !== stepId) return step;
          const exists = step.completedDates.includes(targetDate);
          return {
            ...step,
            completedDates: exists
              ? step.completedDates.filter((d) => d !== targetDate)
              : [...step.completedDates, targetDate],
          };
        }
      );
      const saved =
        await fitnessService.repository.saveSkinRoutineSteps(nextSteps);
      setSnapshot((prev) => ({ ...prev, skinRoutineSteps: saved }));
    },
    [snapshot.skinRoutineSteps, todayIso]
  );

  const logSkinCheckIn = useCallback(
    async (input: {
      date: string;
      clarityScore: 1 | 2 | 3 | 4 | 5;
      sleepHours: number;
      hydrationMet: boolean;
      notes?: string;
    }) => {
      const checkIn: SkinCheckIn = {
        id: createId("skin"),
        date: input.date,
        clarityScore: input.clarityScore,
        sleepHours: Number(input.sleepHours.toFixed(1)),
        hydrationMet: input.hydrationMet,
        notes: input.notes?.trim() || undefined,
        origin: "user",
      };
      const next = await fitnessService.repository.addSkinCheckIn(checkIn);
      setSnapshot((prev) => ({ ...prev, skinCheckIns: next }));
    },
    []
  );

  const resetAllData = useCallback(async () => {
    const fresh = await fitnessService.repository.resetUserLogs();
    await photoStorageRepository.clearAll().catch(() => undefined);
    setSnapshot(fresh);
    setPhotoSessions([]);
    setAiBodyReports([]);
  }, []);

  const value = useMemo<FitnessContextValue>(
    () => ({
      isHydrated,
      todayIso,
      snapshot,
      activeModal,
      setActiveModal,
      effectiveWeightEntries,
      weightOrigin,
      weightSummary,
      effectiveMealEntries,
      todayNutritionOrigin,
      nutritionTargets,
      todayNutritionSummary,
      todayWaterMl,
      effectiveWorkoutEntries,
      workoutOrigin,
      workoutStats,
      toggleDemoMode,
      updateProfile,
      saveNutritionPreferences,
      allIndianFoods,
      addCustomFood,
      deleteCustomFood,
      saveDietPlan,
      deleteDietPlan,
      logWeight,
      updateWeight,
      deleteWeight,
      logMeal,
      updateMeal,
      deleteMeal,
      addWater,
      logWorkout,
      updateWorkout,
      deleteWorkout,
      saveEquipmentProfile,
      switchTrainingMode,
      saveWeeklySchedule,
      saveWorkoutTemplate,
      deleteWorkoutTemplate,
      logRecovery,
      deleteRecovery,
      photoSessions,
      aiBodyReports,
      savePhotoSession,
      deletePhotoSession,
      saveAiBodyReport,
      deleteAiBodyReport,
      logBodyMeasurement,
      updateBodyMeasurement,
      deleteBodyMeasurement,
      toggleSkinRoutineStep,
      logSkinCheckIn,
      resetAllData,
    }),
    [
      isHydrated,
      todayIso,
      snapshot,
      activeModal,
      effectiveWeightEntries,
      weightOrigin,
      weightSummary,
      effectiveMealEntries,
      todayNutritionOrigin,
      nutritionTargets,
      todayNutritionSummary,
      todayWaterMl,
      effectiveWorkoutEntries,
      workoutOrigin,
      workoutStats,
      toggleDemoMode,
      updateProfile,
      saveNutritionPreferences,
      allIndianFoods,
      addCustomFood,
      deleteCustomFood,
      saveDietPlan,
      deleteDietPlan,
      logWeight,
      updateWeight,
      deleteWeight,
      logMeal,
      updateMeal,
      deleteMeal,
      addWater,
      logWorkout,
      updateWorkout,
      deleteWorkout,
      saveEquipmentProfile,
      switchTrainingMode,
      saveWeeklySchedule,
      saveWorkoutTemplate,
      deleteWorkoutTemplate,
      logRecovery,
      deleteRecovery,
      photoSessions,
      aiBodyReports,
      savePhotoSession,
      deletePhotoSession,
      saveAiBodyReport,
      deleteAiBodyReport,
      logBodyMeasurement,
      updateBodyMeasurement,
      deleteBodyMeasurement,
      toggleSkinRoutineStep,
      logSkinCheckIn,
      resetAllData,
    ]
  );

  return (
    <FitnessContext.Provider value={value}>{children}</FitnessContext.Provider>
  );
}

export function useFitness(): FitnessContextValue {
  const ctx = useContext(FitnessContext);
  if (!ctx) {
    throw new Error("useFitness must be used inside FitnessProvider");
  }
  return ctx;
}
