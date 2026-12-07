import type {
  MealEntry,
  PlannedWorkout,
  WeightEntry,
  WorkoutEntry,
} from "@/types/fitness";
import { getRelativeIsoDate } from "@/lib/utils";

/**
 * Demo datasets used ONLY when Demo Mode is intentionally enabled by the user.
 * Demo Mode defaults to OFF so real empty states are shown until the user logs
 * actual personal entries.
 */

export function getDemoWeightEntries(): WeightEntry[] {
  const now = new Date().toISOString();
  const offsets: Array<{ daysAgo: number; weightKg: number; note?: string }> = [
    { daysAgo: 28, weightKg: 69.8, note: "Demo week 1 baseline" },
    { daysAgo: 21, weightKg: 69.5 },
    { daysAgo: 14, weightKg: 69.2 },
    { daysAgo: 7, weightKg: 68.9 },
    { daysAgo: 0, weightKg: 68.6, note: "Demo latest weigh-in" },
  ];

  return offsets.map((entry, idx) => ({
    id: `demo-weight-${idx}`,
    date: getRelativeIsoDate(-entry.daysAgo),
    weightKg: entry.weightKg,
    note: entry.note,
    origin: "demo",
    createdAt: now,
    updatedAt: now,
  }));
}

export function getDemoMealEntries(): MealEntry[] {
  const now = new Date().toISOString();
  const today = getRelativeIsoDate(0);
  const yesterday = getRelativeIsoDate(-1);
  const twoDaysAgo = getRelativeIsoDate(-2);

  return [
    {
      id: "demo-meal-1",
      date: today,
      category: "breakfast",
      foodName: "Greek Yogurt, Oats & Berries (Demo Example)",
      servingQuantity: "1 bowl",
      calories: 430,
      proteinG: 34,
      carbsG: 52,
      fatG: 9,
      origin: "demo",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "demo-meal-2",
      date: today,
      category: "lunch",
      foodName: "Grilled Chicken, Rice & Greens (Demo Example)",
      servingQuantity: "1 plate",
      calories: 620,
      proteinG: 52,
      carbsG: 64,
      fatG: 16,
      origin: "demo",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "demo-meal-3",
      date: today,
      category: "snacks",
      foodName: "Protein Shake & Banana (Demo Example)",
      servingQuantity: "1 scoop + 1 medium",
      calories: 270,
      proteinG: 28,
      carbsG: 32,
      fatG: 3,
      origin: "demo",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "demo-meal-4",
      date: yesterday,
      category: "dinner",
      foodName: "Paneer Stir-Fry & Quinoa (Demo Example)",
      servingQuantity: "1 bowl",
      calories: 560,
      proteinG: 36,
      carbsG: 48,
      fatG: 22,
      origin: "demo",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "demo-meal-5",
      date: yesterday,
      category: "lunch",
      foodName: "Egg Bhurji & Whole Wheat Roti (Demo Example)",
      servingQuantity: "3 eggs + 2 roti",
      calories: 510,
      proteinG: 31,
      carbsG: 46,
      fatG: 21,
      origin: "demo",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "demo-meal-6",
      date: twoDaysAgo,
      category: "lunch",
      foodName: "Tofu Rice Bowl (Demo Example)",
      servingQuantity: "1 bowl",
      calories: 540,
      proteinG: 34,
      carbsG: 58,
      fatG: 18,
      origin: "demo",
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function getDemoWorkoutEntries(): WorkoutEntry[] {
  const now = new Date().toISOString();
  return [
    {
      id: "demo-workout-1",
      date: getRelativeIsoDate(-5),
      name: "Home Upper Body Recomp (Demo)",
      environment: "home",
      durationMinutes: 42,
      focusArea: "Chest, Back & Shoulders",
      notes: "Demo session",
      origin: "demo",
      createdAt: now,
      updatedAt: now,
      exercises: [
        {
          id: "demo-ex-1",
          name: "Tempo Push-Ups",
          sets: 4,
          reps: "12",
          weightKg: null,
        },
        {
          id: "demo-ex-2",
          name: "Backpack Rows",
          sets: 4,
          reps: "12",
          weightKg: 10,
        },
      ],
    },
    {
      id: "demo-workout-2",
      date: getRelativeIsoDate(-3),
      name: "Home Lower Body Strength (Demo)",
      environment: "home",
      durationMinutes: 46,
      focusArea: "Quads, Glutes & Hamstrings",
      notes: "Demo session",
      origin: "demo",
      createdAt: now,
      updatedAt: now,
      exercises: [
        {
          id: "demo-ex-3",
          name: "Bulgarian Split Squats",
          sets: 4,
          reps: "10 / leg",
          weightKg: 8,
        },
        {
          id: "demo-ex-4",
          name: "Single-Leg Glute Bridges",
          sets: 3,
          reps: "14 / leg",
          weightKg: null,
        },
      ],
    },
    {
      id: "demo-workout-3",
      date: getRelativeIsoDate(-1),
      name: "Core & Conditioning (Demo)",
      environment: "home",
      durationMinutes: 30,
      focusArea: "Aerobic Base & Core",
      notes: "Demo session",
      origin: "demo",
      createdAt: now,
      updatedAt: now,
      exercises: [
        {
          id: "demo-ex-5",
          name: "Forearm Plank",
          sets: 3,
          reps: "50 sec",
          weightKg: null,
        },
      ],
    },
  ];
}

export const STARTER_HOME_WORKOUT_PLAN: PlannedWorkout[] = [
  {
    id: "plan-home-upper-a",
    dayLabel: "Session 1",
    title: "Home Upper Body Recomp",
    environment: "home",
    focusArea: "Chest, Back, Shoulders & Core",
    estimatedMinutes: 40,
    intensity: "Moderate",
    origin: "demo",
    exercises: [
      {
        name: "Tempo Push-Ups (3s lower)",
        sets: 4,
        reps: "10–14",
        restSeconds: 75,
        focus: "Chest & Triceps",
      },
      {
        name: "Backpack / Towel Inverted Rows",
        sets: 4,
        reps: "10–12",
        restSeconds: 75,
        focus: "Upper Back",
      },
      {
        name: "Pike Push-Ups",
        sets: 3,
        reps: "8–12",
        restSeconds: 75,
        focus: "Deltoids",
      },
      {
        name: "Dead Bug Hold & Extensions",
        sets: 3,
        reps: "12 / side",
        restSeconds: 45,
        focus: "Core Stability",
      },
    ],
  },
  {
    id: "plan-home-lower-a",
    dayLabel: "Session 2",
    title: "Home Lower Body Strength",
    environment: "home",
    focusArea: "Quads, Glutes & Hamstrings",
    estimatedMinutes: 45,
    intensity: "High",
    origin: "demo",
    exercises: [
      {
        name: "Bulgarian Split Squats",
        sets: 4,
        reps: "10 / leg",
        restSeconds: 90,
        focus: "Quads & Glutes",
      },
      {
        name: "Single-Leg Glute Bridges",
        sets: 3,
        reps: "12–15 / leg",
        restSeconds: 60,
        focus: "Glutes & Posterior Chain",
      },
      {
        name: "Slow Eccentric Bodyweight Squats",
        sets: 3,
        reps: "15–18",
        restSeconds: 75,
        focus: "Quads",
      },
      {
        name: "Standing Calf Raises (Elevated)",
        sets: 3,
        reps: "18–20",
        restSeconds: 45,
        focus: "Calves",
      },
    ],
  },
  {
    id: "plan-home-conditioning",
    dayLabel: "Session 3",
    title: "Low-Impact Conditioning & Core",
    environment: "home",
    focusArea: "Cardiovascular Base & Recovery",
    estimatedMinutes: 30,
    intensity: "Low",
    origin: "demo",
    exercises: [
      {
        name: "Brisk Walk / Indoor Intervals",
        sets: 1,
        reps: "20 min",
        restSeconds: 0,
        focus: "Aerobic Base",
      },
      {
        name: "Forearm Plank",
        sets: 3,
        reps: "45–60 sec",
        restSeconds: 45,
        focus: "Core",
      },
      {
        name: "Thoracic & Hip Mobility Flow",
        sets: 1,
        reps: "8 min",
        restSeconds: 0,
        focus: "Joint Health",
      },
    ],
  },
  {
    id: "plan-home-full-b",
    dayLabel: "Session 4",
    title: "Home Full-Body Density",
    environment: "home",
    focusArea: "Full Body Muscle Retention",
    estimatedMinutes: 42,
    intensity: "Moderate",
    origin: "demo",
    exercises: [
      {
        name: "Decline or Standard Push-Ups",
        sets: 3,
        reps: "10–14",
        restSeconds: 60,
        focus: "Upper Push",
      },
      {
        name: "Reverse Lunges",
        sets: 3,
        reps: "12 / leg",
        restSeconds: 60,
        focus: "Lower Body",
      },
      {
        name: "Prone Y-T-W Raises",
        sets: 3,
        reps: "10 each",
        restSeconds: 45,
        focus: "Rear Delts & Posture",
      },
      {
        name: "Hollow Body Hold",
        sets: 3,
        reps: "30–40 sec",
        restSeconds: 45,
        focus: "Core",
      },
    ],
  },
];

export const FUTURE_GYM_TRANSITION_PLAN: PlannedWorkout[] = [
  {
    id: "plan-gym-upper",
    dayLabel: "Gym Phase · Upper A",
    title: "Compound Upper Hypertrophy",
    environment: "gym",
    focusArea: "Progressive Overload Upper",
    estimatedMinutes: 55,
    intensity: "High",
    origin: "demo",
    exercises: [
      {
        name: "Incline Dumbbell Press",
        sets: 4,
        reps: "8–10",
        restSeconds: 120,
        focus: "Upper Chest",
      },
      {
        name: "Lat Pulldown / Assisted Pull-Up",
        sets: 4,
        reps: "8–12",
        restSeconds: 90,
        focus: "Lats",
      },
      {
        name: "Seated Cable Row",
        sets: 3,
        reps: "10–12",
        restSeconds: 90,
        focus: "Mid Back",
      },
      {
        name: "Dumbbell Lateral Raises",
        sets: 3,
        reps: "12–15",
        restSeconds: 60,
        focus: "Side Delts",
      },
    ],
  },
  {
    id: "plan-gym-lower",
    dayLabel: "Gym Phase · Lower A",
    title: "Compound Lower Strength",
    environment: "gym",
    focusArea: "Progressive Overload Lower",
    estimatedMinutes: 55,
    intensity: "High",
    origin: "demo",
    exercises: [
      {
        name: "Goblet / Barbell Back Squat",
        sets: 4,
        reps: "6–10",
        restSeconds: 120,
        focus: "Quads & Glutes",
      },
      {
        name: "Romanian Deadlift",
        sets: 3,
        reps: "8–10",
        restSeconds: 120,
        focus: "Hamstrings & Glutes",
      },
      {
        name: "Walking Lunges",
        sets: 3,
        reps: "10 / leg",
        restSeconds: 90,
        focus: "Unilateral Strength",
      },
    ],
  },
];
