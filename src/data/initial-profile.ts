import type {
  EquipmentProfile,
  NutritionPreferences,
  SkinRoutineStep,
  UserProfile,
  WeeklyWorkoutDay,
} from "@/types/fitness";

export const INITIAL_EQUIPMENT_PROFILE: EquipmentProfile = {
  trainingMode: "home",
  experienceLevel: "beginner",
  daysPerWeek: 4,
  sessionDurationMinutes: 45,
  homeEquipment: ["bodyweight", "dumbbells", "resistance_bands"],
  gymEquipment: [
    "bodyweight",
    "dumbbells",
    "barbell",
    "weight_plates",
    "adjustable_bench",
    "pull_up_bar",
    "gym_machines",
  ],
  customEquipment: [],
  targetMuscleGroups: ["Chest", "Back", "Shoulders", "Quadriceps", "Glutes", "Abs"],
  updatedAt: "2026-12-08T00:00:00.000Z",
};

const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export function createEmptyWeeklySchedule(): WeeklyWorkoutDay[] {
  return WEEKDAYS.map((dayName, idx) => ({
    dayIndex: idx as WeeklyWorkoutDay["dayIndex"],
    dayName,
    isRestDay: true,
    workout: null,
  }));
}

export const INITIAL_NUTRITION_PREFERENCES: NutritionPreferences = {
  dietaryPreference: null,
  allergies: [],
  intolerances: [],
  preferredCuisine: "",
  foodsLiked: [],
  foodsDisliked: [],
  dailyBudgetInr: null,
  mealsPerDay: null,
  cookingTime: null,
  workoutSchedule: null,
  preferredMealTimings: "",
  updatedAt: "2026-12-08T00:00:00.000Z",
};

export const INITIAL_USER_PROFILE: UserProfile = {
  id: "local-primary-user",
  displayName: "Athlete",
  age: 20,
  sex: null,
  heightCm: 162.56,
  startingWeightKg: 69,
  currentWeightKg: 69,
  weightEstimateNote: "Initial baseline (midpoint of 68–70 kg)",
  targetWeightKg: 60,
  activityLevel: "moderately_active",
  primaryGoal: "Build muscle while losing fat",
  workoutPreference: "home_initial_gym_later",
  workoutPreferenceLabel: "Home workouts initially",
  additionalGoal: "Overall skin health",
  customCalorieTarget: null,
  proteinRangeMinGPerKg: 1.6,
  proteinRangeMaxGPerKg: 2.2,
  dailyWaterTargetMl: 2750,
  weeklyWorkoutTarget: 4,
  updatedAt: "2026-12-07T00:00:00.000Z",
};

export const INITIAL_SKIN_ROUTINE_STEPS: SkinRoutineStep[] = [
  {
    id: "am-cleanse",
    period: "AM",
    title: "Gentle Cleanser",
    detail:
      "Lukewarm water wash to remove overnight oil without stripping barrier",
    completedDates: [],
  },
  {
    id: "am-moisturize",
    period: "AM",
    title: "Lightweight Moisturizer",
    detail: "Non-comedogenic barrier hydration",
    completedDates: [],
  },
  {
    id: "am-spf",
    period: "AM",
    title: "Broad-Spectrum SPF 30+",
    detail: "Daily UV protection for tone evenness and collagen health",
    completedDates: [],
  },
  {
    id: "pm-cleanse",
    period: "PM",
    title: "Post-Workout / Evening Cleanse",
    detail: "Clear sweat, sunscreen, and daily buildup promptly",
    completedDates: [],
  },
  {
    id: "pm-hydrate",
    period: "PM",
    title: "Barrier Recovery Moisturizer",
    detail: "Overnight hydration and recovery support",
    completedDates: [],
  },
];
