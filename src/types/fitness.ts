export type DataOrigin = "user" | "demo";

export type BiologicalSex = "female" | "male";

export type ActivityLevel =
  | "sedentary"
  | "lightly_active"
  | "moderately_active"
  | "very_active";

export type TrainingEnvironment =
  | "home_initial_gym_later"
  | "home_only"
  | "hybrid"
  | "gym";

export type DateRangePreset = "7d" | "30d" | "90d" | "all";

export interface UserProfile {
  id: string;
  displayName: string;
  age: number;
  sex: BiologicalSex | null;
  heightCm: number;
  startingWeightKg: number;
  currentWeightKg: number;
  weightEstimateNote: string;
  targetWeightKg: number;
  activityLevel: ActivityLevel;
  primaryGoal: string;
  workoutPreference: TrainingEnvironment;
  workoutPreferenceLabel: string;
  additionalGoal: string;
  /**
   * Optional user-entered calorie target override.
   * When null, calories are estimated via Mifflin-St Jeor ONLY if `sex` is provided;
   * otherwise daily calorie target stays transparently unset (`null`).
   */
  customCalorieTarget: number | null;
  proteinRangeMinGPerKg: number;
  proteinRangeMaxGPerKg: number;
  dailyWaterTargetMl: number;
  weeklyWorkoutTarget: number;
  updatedAt: string;
}

export interface WeightEntry {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  note?: string;
  origin: DataOrigin;
  createdAt: string;
  updatedAt: string;
}

export type DietaryPreference =
  | "vegetarian"
  | "eggetarian"
  | "non_vegetarian"
  | "vegan";

export type CookingTimePreference =
  | "minimal_15m"
  | "moderate_30m"
  | "flexible_60m";

export type WorkoutSchedulePreference =
  | "morning"
  | "afternoon"
  | "evening"
  | "flexible";

export interface NutritionPreferences {
  dietaryPreference: DietaryPreference | null;
  allergies: string[];
  intolerances: string[];
  preferredCuisine: string;
  foodsLiked: string[];
  foodsDisliked: string[];
  dailyBudgetInr: number | null;
  mealsPerDay: number | null;
  cookingTime: CookingTimePreference | null;
  workoutSchedule: WorkoutSchedulePreference | null;
  preferredMealTimings: string;
  updatedAt: string;
}

export type SkinNutrientTag =
  | "vitamin_c"
  | "vitamin_a"
  | "vitamin_e"
  | "zinc"
  | "omega_3"
  | "protein"
  | "hydrating";

export interface IndianFoodItem {
  id: string;
  name: string;
  category: MealCategory;
  servingQuantity: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fibreG: number;
  dietCompatible: DietaryPreference[];
  allergens: string[];
  skinNutrients: SkinNutrientTag[];
  sourceLabel: string;
  isCustom?: boolean;
}

export type DietPlanMealSlot =
  | "breakfast"
  | "mid_morning_snack"
  | "lunch"
  | "evening_snack"
  | "dinner";

export interface PlannedDietMeal {
  id: string;
  slot: DietPlanMealSlot;
  slotLabel: string;
  foodName: string;
  quantity: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fibreG: number;
  preparation: string;
  sourceFoodId?: string;
}

export interface SavedDietPlan {
  id: string;
  title: string;
  planType: "daily" | "weekly";
  origin: "ai" | "reference_database";
  providerLabel: string;
  createdAt: string;
  targetCalories: number | null;
  dietaryPreference: DietaryPreference | null;
  days: Array<{
    dayLabel: string;
    meals: PlannedDietMeal[];
  }>;
  disclaimer: string;
}

export type MealCategory = "breakfast" | "lunch" | "snacks" | "dinner";

export interface MealEntry {
  id: string;
  date: string; // YYYY-MM-DD
  category: MealCategory;
  foodName: string;
  servingQuantity: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fibreG?: number;
  foodItemId?: string;
  origin: DataOrigin;
  createdAt: string;
  updatedAt: string;
}

export type EquipmentId =
  | "dumbbells"
  | "barbell"
  | "weight_plates"
  | "adjustable_bench"
  | "resistance_bands"
  | "pull_up_bar"
  | "bodyweight"
  | "gym_machines";

export type ExerciseCategory =
  | "Chest"
  | "Back"
  | "Shoulders"
  | "Biceps"
  | "Triceps"
  | "Forearms"
  | "Quadriceps"
  | "Hamstrings"
  | "Glutes"
  | "Calves"
  | "Abs"
  | "Cardio";

export type TrainingExperience = "beginner" | "intermediate" | "advanced";

export interface EquipmentProfile {
  trainingMode: "home" | "gym";
  experienceLevel: TrainingExperience;
  daysPerWeek: 3 | 4 | 5 | 6;
  sessionDurationMinutes: number;
  homeEquipment: EquipmentId[];
  gymEquipment: EquipmentId[];
  customEquipment: string[];
  targetMuscleGroups: ExerciseCategory[];
  updatedAt: string;
}

export interface LibraryExercise {
  id: string;
  name: string;
  category: ExerciseCategory;
  primaryMuscle: string;
  secondaryMuscles: string[];
  equipmentRequired: EquipmentId[];
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  instructions: string[];
  setsRepsGuidance: string;
  restPeriodSeconds: number;
  alternatives: string[];
  safetyConsiderations: string;
}

export interface ScheduledWorkoutExercise {
  id: string;
  exerciseId?: string;
  name: string;
  category: ExerciseCategory;
  sets: number;
  reps: string;
  restSeconds: number;
  notes?: string;
}

export interface ScheduledWorkoutTemplate {
  id: string;
  name: string;
  environment: "home" | "gym";
  focusArea: string;
  estimatedMinutes: number;
  warmup: string[];
  exercises: ScheduledWorkoutExercise[];
  cooldown: string[];
  rationale?: string;
}

export interface WeeklyWorkoutDay {
  dayIndex: 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Monday ... 6 = Sunday
  dayName: string;
  isRestDay: boolean;
  workout: ScheduledWorkoutTemplate | null;
}

export interface SavedWorkoutTemplate {
  id: string;
  title: string;
  environment: "home" | "gym";
  daysPerWeek: 3 | 4 | 5 | 6;
  origin: "ai" | "library";
  providerLabel: string;
  createdAt: string;
  days: WeeklyWorkoutDay[];
  notes?: string;
}

export type RecoveryStatus = "ready" | "moderate" | "fatigued";

export interface RecoveryLog {
  id: string;
  date: string; // YYYY-MM-DD
  sleepHours: number;
  muscleSoreness: 1 | 2 | 3 | 4 | 5;
  energyLevel: 1 | 2 | 3 | 4 | 5;
  isRestDay: boolean;
  recoveryStatus: RecoveryStatus;
  notes?: string;
  createdAt: string;
}

export interface LiveSetRecord {
  id: string;
  reps: number;
  weightKg: number | null;
  completed: boolean;
}

export interface ExerciseEntry {
  id: string;
  name: string;
  sets: number;
  reps: string;
  weightKg: number | null;
  restSeconds?: number;
  completedSets?: LiveSetRecord[];
  notes?: string;
}

export interface WorkoutEntry {
  id: string;
  date: string; // YYYY-MM-DD
  name: string;
  environment: "home" | "gym";
  durationMinutes: number;
  focusArea: string;
  exercises: ExerciseEntry[];
  notes?: string;
  origin: DataOrigin;
  createdAt: string;
  updatedAt: string;
}

export interface DailyNutritionTargets {
  dailyCalorieTarget: number | null;
  calorieTargetSource: "custom" | "calculated" | "unset";
  bmrEstimate: number | null;
  tdeeEstimate: number | null;
  recompAdjustmentKcal: number | null;
  proteinMinG: number;
  proteinMaxG: number;
  proteinMidpointG: number;
  carbsTargetG: number | null;
  fatTargetG: number | null;
  fibreTargetG: number;
  missingFieldsForCalorieEstimate: string[];
}

export interface DailyNutritionSummary {
  date: string;
  totalCalories: number;
  totalProteinG: number;
  totalCarbsG: number;
  totalFatG: number;
  totalFibreG: number;
  mealCount: number;
  calorieTarget: number | null;
  remainingCalories: number | null;
  proteinTargetMinG: number;
  proteinTargetMaxG: number;
  proteinTargetMidpointG: number;
  carbsTargetG: number | null;
  fatTargetG: number | null;
  fibreTargetG: number;
}

export interface WeightProgressSummary {
  startingWeightKg: number;
  latestWeightKg: number;
  targetWeightKg: number;
  totalWeightChangeKg: number;
  remainingToTargetKg: number;
  progressPercent: number;
  hasLoggedWeights: boolean;
  latestEntryDate: string | null;
}

export interface WorkoutOverviewStats {
  totalWorkouts: number;
  workoutsLast7Days: number;
  weeklyWorkoutTarget: number;
  totalActiveMinutes: number;
  activeMinutesLast7Days: number;
  weeklyAdherencePercent: number;
}

export interface HydrationLog {
  date: string; // YYYY-MM-DD
  waterMl: number;
  origin: DataOrigin;
}

export interface PlannedWorkoutExercise {
  name: string;
  sets: number;
  reps: string;
  restSeconds: number;
  focus: string;
}

export interface PlannedWorkout {
  id: string;
  dayLabel: string;
  title: string;
  environment: "home" | "gym";
  focusArea: string;
  estimatedMinutes: number;
  intensity: "Low" | "Moderate" | "High";
  exercises: PlannedWorkoutExercise[];
  origin: DataOrigin;
}

export interface BodyMeasurement {
  id: string;
  date: string; // YYYY-MM-DD
  waistCm?: number;
  chestCm?: number;
  hipsCm?: number;
  leftArmCm?: number;
  rightArmCm?: number;
  leftThighCm?: number;
  rightThighCm?: number;
  /** Legacy Phase 1/2 combined arm field kept optional for backward compatibility */
  armsCm?: number;
  notes?: string;
  origin: DataOrigin;
  createdAt?: string;
  updatedAt?: string;
}

export type PhotoAngle = "front" | "side" | "back";

export interface StoredPhotoMeta {
  blobId: string;
  angle: PhotoAngle;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  capturedAt: string;
}

export interface BodyPhotoSession {
  id: string;
  date: string; // YYYY-MM-DD
  notes?: string;
  associatedWeightKg: number | null;
  photos: Partial<Record<PhotoAngle, StoredPhotoMeta>>;
  createdAt: string;
  updatedAt: string;
}

export interface AiBodyReportSections {
  bodyOverview: string;
  observablePosture: string;
  visibleMuscleDevelopment: string;
  areasToMonitor: string;
  progressBaseline: string;
  trainingPriorities: string[];
  recommendedTrackingFocus: string[];
  futureComparisonSuggestions: string[];
}

export interface AiBodyReport {
  id: string;
  sessionId: string;
  sessionDate: string;
  anglesAnalyzed: PhotoAngle[];
  provider: string;
  model: string;
  consentConfirmedAt: string;
  createdAt: string;
  disclaimer: string;
  sections: AiBodyReportSections;
}

export interface AiProviderStatus {
  available: boolean;
  provider: "gemini" | "openai" | null;
  providerLabel: string;
  model: string | null;
  reason?: string;
}

export interface SkinRoutineStep {
  id: string;
  period: "AM" | "PM";
  title: string;
  detail: string;
  completedDates: string[]; // YYYY-MM-DD
}

export interface SkinCheckIn {
  id: string;
  date: string; // YYYY-MM-DD
  clarityScore: 1 | 2 | 3 | 4 | 5;
  sleepHours: number;
  hydrationMet: boolean;
  notes?: string;
  origin: DataOrigin;
}

export interface AppPreferences {
  demoMode: boolean;
}

export interface FitnessStoreSnapshot {
  version: 2;
  profile: UserProfile;
  preferences: AppPreferences;
  nutritionPreferences: NutritionPreferences;
  customFoods: IndianFoodItem[];
  savedDietPlans: SavedDietPlan[];
  equipmentProfile: EquipmentProfile;
  weeklySchedule: WeeklyWorkoutDay[];
  savedWorkoutTemplates: SavedWorkoutTemplate[];
  recoveryLogs: RecoveryLog[];
  weightEntries: WeightEntry[];
  mealEntries: MealEntry[];
  hydrationLogs: HydrationLog[];
  workoutEntries: WorkoutEntry[];
  bodyMeasurements: BodyMeasurement[];
  skinRoutineSteps: SkinRoutineStep[];
  skinCheckIns: SkinCheckIn[];
}
