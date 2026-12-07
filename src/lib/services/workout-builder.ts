import {
  EXERCISE_LIBRARY,
  isExerciseSupportedByEquipment,
} from "@/data/exercise-library";
import { createEmptyWeeklySchedule } from "@/data/initial-profile";
import { createId } from "@/lib/utils";
import type {
  EquipmentProfile,
  ExerciseCategory,
  LibraryExercise,
  SavedWorkoutTemplate,
  ScheduledWorkoutExercise,
  ScheduledWorkoutTemplate,
  WeeklyWorkoutDay,
} from "@/types/fitness";

const SPLIT_DEFINITIONS: Record<
  3 | 4 | 5 | 6,
  Array<{
    dayIndex: WeeklyWorkoutDay["dayIndex"];
    name: string;
    focusArea: string;
    categories: ExerciseCategory[];
  }>
> = {
  3: [
    {
      dayIndex: 0,
      name: "Full Body Strength A",
      focusArea: "Chest, Back, Quads & Core",
      categories: ["Chest", "Back", "Quadriceps", "Shoulders", "Abs"],
    },
    {
      dayIndex: 2,
      name: "Full Body Strength B",
      focusArea: "Hamstrings, Glutes, Push & Pull",
      categories: ["Hamstrings", "Glutes", "Chest", "Back", "Biceps"],
    },
    {
      dayIndex: 4,
      name: "Full Body Density & Conditioning",
      focusArea: "Full Body Hypertrophy & Zone 2",
      categories: ["Quadriceps", "Shoulders", "Triceps", "Calves", "Cardio"],
    },
  ],
  4: [
    {
      dayIndex: 0,
      name: "Upper Body Push & Pull A",
      focusArea: "Chest, Back, Shoulders & Core",
      categories: ["Chest", "Back", "Shoulders", "Triceps", "Abs"],
    },
    {
      dayIndex: 1,
      name: "Lower Body Strength A",
      focusArea: "Quads, Hamstrings, Glutes & Calves",
      categories: ["Quadriceps", "Hamstrings", "Glutes", "Calves", "Abs"],
    },
    {
      dayIndex: 3,
      name: "Upper Body Hypertrophy B",
      focusArea: "Back, Chest, Shoulders & Arms",
      categories: ["Back", "Chest", "Shoulders", "Biceps", "Forearms"],
    },
    {
      dayIndex: 5,
      name: "Lower Body & Conditioning B",
      focusArea: "Glutes, Quads, Hamstrings & Cardio",
      categories: ["Glutes", "Quadriceps", "Hamstrings", "Abs", "Cardio"],
    },
  ],
  5: [
    {
      dayIndex: 0,
      name: "Upper Push (Chest & Shoulders)",
      focusArea: "Chest, Shoulders & Triceps",
      categories: ["Chest", "Shoulders", "Triceps", "Abs"],
    },
    {
      dayIndex: 1,
      name: "Lower Quad & Glute Focus",
      focusArea: "Quads, Glutes & Calves",
      categories: ["Quadriceps", "Glutes", "Calves", "Abs"],
    },
    {
      dayIndex: 2,
      name: "Upper Pull (Back & Biceps)",
      focusArea: "Back, Biceps & Forearms",
      categories: ["Back", "Biceps", "Forearms", "Abs"],
    },
    {
      dayIndex: 4,
      name: "Lower Posterior Chain",
      focusArea: "Hamstrings, Glutes & Core",
      categories: ["Hamstrings", "Glutes", "Quadriceps", "Calves"],
    },
    {
      dayIndex: 5,
      name: "Full Body Conditioning & Arms",
      focusArea: "Shoulders, Arms & Zone 2 Cardio",
      categories: ["Shoulders", "Biceps", "Triceps", "Cardio"],
    },
  ],
  6: [
    {
      dayIndex: 0,
      name: "Push A (Chest Focus)",
      focusArea: "Chest, Shoulders & Triceps",
      categories: ["Chest", "Shoulders", "Triceps"],
    },
    {
      dayIndex: 1,
      name: "Pull A (Back Focus)",
      focusArea: "Back, Biceps & Forearms",
      categories: ["Back", "Biceps", "Forearms"],
    },
    {
      dayIndex: 2,
      name: "Legs A (Quad Focus)",
      focusArea: "Quads, Glutes, Calves & Abs",
      categories: ["Quadriceps", "Glutes", "Calves", "Abs"],
    },
    {
      dayIndex: 3,
      name: "Push B (Shoulder Focus)",
      focusArea: "Shoulders, Chest & Triceps",
      categories: ["Shoulders", "Chest", "Triceps"],
    },
    {
      dayIndex: 4,
      name: "Pull B (Width & Core)",
      focusArea: "Back, Biceps & Abs",
      categories: ["Back", "Biceps", "Abs"],
    },
    {
      dayIndex: 5,
      name: "Legs B & Cardio",
      focusArea: "Hamstrings, Glutes & Zone 2",
      categories: ["Hamstrings", "Glutes", "Calves", "Cardio"],
    },
  ],
};

function pickExerciseForCategory(
  category: ExerciseCategory,
  pool: LibraryExercise[],
  seedOffset: number
): LibraryExercise | null {
  const matches = pool.filter((e) => e.category === category);
  if (matches.length > 0) {
    return matches[seedOffset % matches.length] ?? matches[0]!;
  }
  // Fallback to bodyweight exercise in the same category so every day stays safe
  const bwFallback = EXERCISE_LIBRARY.filter(
    (e) =>
      e.category === category && e.equipmentRequired.includes("bodyweight")
  );
  return bwFallback[0] ?? null;
}

export function buildSingleDayFromLibrary(
  profile: EquipmentProfile,
  name: string,
  focusArea: string,
  categories: ExerciseCategory[],
  seedOffset = 0
): ScheduledWorkoutTemplate {
  const activeEquipment =
    profile.trainingMode === "home"
      ? profile.homeEquipment
      : profile.gymEquipment;

  const supportedPool = EXERCISE_LIBRARY.filter((ex) =>
    isExerciseSupportedByEquipment(ex, activeEquipment)
  );

  // Cap working exercises sensibly based on session duration to avoid excessive volume
  const maxExercises =
    profile.sessionDurationMinutes <= 35
      ? 4
      : profile.sessionDurationMinutes <= 50
        ? 5
        : 6;

  const picked: ScheduledWorkoutExercise[] = [];
  const usedIds = new Set<string>();

  for (const cat of categories.slice(0, maxExercises)) {
    const ex = pickExerciseForCategory(cat, supportedPool, seedOffset);
    if (!ex || usedIds.has(ex.id)) continue;
    usedIds.add(ex.id);
    picked.push({
      id: createId("swe"),
      exerciseId: ex.id,
      name: ex.name,
      category: ex.category,
      sets:
        ex.category === "Cardio"
          ? 1
          : profile.experienceLevel === "beginner"
            ? 3
            : 4,
      reps: ex.category === "Cardio" ? "20 min" : "10–12",
      restSeconds: ex.restPeriodSeconds,
    });
  }

  return {
    id: createId("swt"),
    name,
    environment: profile.trainingMode,
    focusArea,
    estimatedMinutes: profile.sessionDurationMinutes,
    warmup: [
      "3 min brisk marching or easy dynamic movement",
      "Shoulder circles, hip hinges & bodyweight mobility (2–3 min)",
      "1 light ramp-up set on the first compound exercise",
    ],
    exercises: picked,
    cooldown: [
      "2 min slow nasal breathing to lower heart rate",
      "Gentle static stretches for primary muscles trained (3 min)",
    ],
    rationale: `Built deterministically from verified Exercise Library entries matching your ${profile.trainingMode.toUpperCase()} equipment without excessive volume.`,
  };
}

/**
 * Generates a balanced 3/4/5/6-day weekly routine strictly from the verified
 * Exercise Library matching the user's active Home/Gym equipment.
 */
export function buildLibraryWeeklyRoutine(
  profile: EquipmentProfile,
  seedOffset = 0
): SavedWorkoutTemplate {
  const days = createEmptyWeeklySchedule();
  const split = SPLIT_DEFINITIONS[profile.daysPerWeek];

  for (let i = 0; i < split.length; i++) {
    const def = split[i]!;
    const targetDay = days[def.dayIndex];
    if (!targetDay) continue;
    targetDay.isRestDay = false;
    targetDay.workout = buildSingleDayFromLibrary(
      profile,
      `${profile.trainingMode === "home" ? "Home" : "Gym"} · ${def.name}`,
      def.focusArea,
      def.categories,
      seedOffset + i
    );
  }

  return {
    id: createId("tpl"),
    title: `${profile.daysPerWeek}-Day ${profile.trainingMode === "home" ? "Home" : "Gym"} Recomp Split (Library)`,
    environment: profile.trainingMode,
    daysPerWeek: profile.daysPerWeek,
    origin: "library",
    providerLabel: "Equipment-Matched Library Builder (Not AI)",
    createdAt: new Date().toISOString(),
    days,
    notes: `Designed for ${profile.experienceLevel} experience, ~${profile.sessionDurationMinutes} min/session.`,
  };
}
