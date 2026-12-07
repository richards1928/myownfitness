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

/**
 * Centralized persistence contract.
 * Currently backed by browser localStorage; structured as async CRUD methods
 * so a SupabaseRepository adapter can replace it later with zero UI changes.
 */
export interface FitnessRepository {
  readonly adapterName: "localStorage" | "supabase";
  loadSnapshot(): Promise<FitnessStoreSnapshot>;
  saveProfile(profile: UserProfile): Promise<UserProfile>;
  savePreferences(preferences: AppPreferences): Promise<AppPreferences>;
  saveNutritionPreferences(
    prefs: NutritionPreferences
  ): Promise<NutritionPreferences>;
  addCustomFood(food: IndianFoodItem): Promise<IndianFoodItem[]>;
  deleteCustomFood(id: string): Promise<IndianFoodItem[]>;
  saveDietPlan(plan: SavedDietPlan): Promise<SavedDietPlan[]>;
  deleteDietPlan(id: string): Promise<SavedDietPlan[]>;
  // Weight CRUD
  addWeightEntry(entry: WeightEntry): Promise<WeightEntry[]>;
  updateWeightEntry(entry: WeightEntry): Promise<WeightEntry[]>;
  deleteWeightEntry(id: string): Promise<WeightEntry[]>;
  // Meal / Nutrition CRUD
  addMealEntry(entry: MealEntry): Promise<MealEntry[]>;
  updateMealEntry(entry: MealEntry): Promise<MealEntry[]>;
  deleteMealEntry(id: string): Promise<MealEntry[]>;
  // Hydration
  upsertHydrationLog(log: HydrationLog): Promise<HydrationLog[]>;
  // Workout CRUD & Intelligence
  addWorkoutEntry(entry: WorkoutEntry): Promise<WorkoutEntry[]>;
  updateWorkoutEntry(entry: WorkoutEntry): Promise<WorkoutEntry[]>;
  deleteWorkoutEntry(id: string): Promise<WorkoutEntry[]>;
  saveEquipmentProfile(profile: EquipmentProfile): Promise<EquipmentProfile>;
  saveWeeklySchedule(days: WeeklyWorkoutDay[]): Promise<WeeklyWorkoutDay[]>;
  saveWorkoutTemplate(
    template: SavedWorkoutTemplate
  ): Promise<SavedWorkoutTemplate[]>;
  deleteWorkoutTemplate(id: string): Promise<SavedWorkoutTemplate[]>;
  addRecoveryLog(log: RecoveryLog): Promise<RecoveryLog[]>;
  deleteRecoveryLog(id: string): Promise<RecoveryLog[]>;
  // Body & Skin
  addBodyMeasurement(measurement: BodyMeasurement): Promise<BodyMeasurement[]>;
  updateBodyMeasurement(measurement: BodyMeasurement): Promise<BodyMeasurement[]>;
  deleteBodyMeasurement(id: string): Promise<BodyMeasurement[]>;
  saveSkinRoutineSteps(steps: SkinRoutineStep[]): Promise<SkinRoutineStep[]>;
  addSkinCheckIn(checkIn: SkinCheckIn): Promise<SkinCheckIn[]>;
  // Reset
  resetUserLogs(): Promise<FitnessStoreSnapshot>;
}
