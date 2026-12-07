import type {
  RecoveryLog,
  RecoveryStatus,
  WorkoutEntry,
} from "@/types/fitness";

export interface ExerciseOverloadInsight {
  exerciseName: string;
  sessionsCount: number;
  previousSession: {
    date: string;
    sets: number;
    reps: string;
    weightKg: number | null;
    volumeKg: number | null;
  } | null;
  currentSession: {
    date: string;
    sets: number;
    reps: string;
    weightKg: number | null;
    volumeKg: number | null;
  };
  personalRecordWeightKg: number | null;
  personalRecordVolumeKg: number | null;
  bestRepsNumeric: number;
  weightDeltaKg: number | null;
  repDelta: number | null;
  recommendation: string;
}

export interface PersonalRecordItem {
  exerciseName: string;
  date: string;
  weightKg: number | null;
  sets: number;
  reps: string;
  volumeKg: number | null;
}

export function parseNumericReps(repsText: string): number {
  const match = repsText.match(/\d+/);
  if (!match) return 0;
  const parsed = Number.parseInt(match[0], 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

/**
 * Computes training volume (`sets * reps * weight`) where weight is logged,
 * or sums completed set volumes when detailed per-set logs exist.
 */
export function calculateExerciseVolumeKg(
  sets: number,
  repsText: string,
  weightKg: number | null,
  completedSets?: Array<{ reps: number; weightKg: number | null; completed: boolean }>
): number | null {
  if (completedSets && completedSets.length > 0) {
    const done = completedSets.filter((s) => s.completed);
    const weighted = done.filter(
      (s) => s.weightKg !== null && s.weightKg > 0
    );
    if (weighted.length === 0) return null;
    return Math.round(
      weighted.reduce((sum, s) => sum + s.reps * (s.weightKg ?? 0), 0)
    );
  }

  if (weightKg === null || weightKg <= 0) return null;
  const numericReps = parseNumericReps(repsText);
  if (numericReps <= 0) return null;
  return Math.round(sets * numericReps * weightKg);
}

export function deriveRecoveryStatus(
  sleepHours: number,
  soreness: number,
  energy: number
): RecoveryStatus {
  if (sleepHours < 6 || soreness >= 4 || energy <= 2) {
    return "fatigued";
  }
  if (sleepHours >= 7 && soreness <= 2 && energy >= 4) {
    return "ready";
  }
  return "moderate";
}

export function getRecoveryRecommendation(latest: RecoveryLog | null): string {
  if (!latest) {
    return "Log daily sleep, muscle soreness, and energy to tailor session intensity responsibly.";
  }
  if (latest.isRestDay) {
    return "Rest day logged. Focus on light walking, gentle mobility, hydration, and hitting your daily protein range.";
  }
  if (latest.recoveryStatus === "fatigued") {
    return "Recovery signals look low (reduced sleep, high soreness, or low energy). Hold weights steady, reduce working sets by 1–2, or swap for light mobility/walking — do not push load increases today.";
  }
  if (latest.recoveryStatus === "moderate") {
    return "Moderate recovery logged. Complete your planned working sets focusing on smooth tempo and clean technique before considering any weight increase.";
  }
  return "Self-reported recovery looks solid. Proceed with your planned workout and consider a small rep or load progression on exercises where prior form felt crisp.";
}

/**
 * Computes exercise-by-exercise progressive overload metrics from actual
 * logged WorkoutEntry records, gating load-increase suggestions by recovery.
 */
export function buildProgressiveOverloadInsights(
  workouts: WorkoutEntry[],
  latestRecovery: RecoveryLog | null
): ExerciseOverloadInsight[] {
  const byExercise = new Map<
    string,
    Array<{
      displayName: string;
      date: string;
      sets: number;
      reps: string;
      repsNum: number;
      weightKg: number | null;
      volumeKg: number | null;
    }>
  >();

  // Chronological oldest -> newest
  const chronological = [...workouts].sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  for (const w of chronological) {
    for (const ex of w.exercises) {
      const key = ex.name.trim().toLowerCase();
      if (!key) continue;
      const list = byExercise.get(key) ?? [];
      list.push({
        displayName: ex.name.trim(),
        date: w.date,
        sets: ex.sets,
        reps: ex.reps,
        repsNum: parseNumericReps(ex.reps),
        weightKg: ex.weightKg,
        volumeKg: calculateExerciseVolumeKg(
          ex.sets,
          ex.reps,
          ex.weightKg,
          ex.completedSets
        ),
      });
      byExercise.set(key, list);
    }
  }

  const recoveryBlocked =
    latestRecovery?.recoveryStatus === "fatigued" ||
    (latestRecovery?.muscleSoreness ?? 0) >= 4 ||
    (latestRecovery?.sleepHours ?? 8) < 6;

  const insights: ExerciseOverloadInsight[] = [];

  for (const entries of byExercise.values()) {
    const current = entries[entries.length - 1]!;
    const previous = entries.length >= 2 ? entries[entries.length - 2]! : null;

    const weights = entries
      .map((e) => e.weightKg)
      .filter((v): v is number => v !== null && v > 0);
    const volumes = entries
      .map((e) => e.volumeKg)
      .filter((v): v is number => v !== null && v > 0);

    const prWeight = weights.length > 0 ? Math.max(...weights) : null;
    const prVolume = volumes.length > 0 ? Math.max(...volumes) : null;
    const bestRepsNumeric = Math.max(...entries.map((e) => e.repsNum), 0);

    const weightDeltaKg =
      previous &&
      current.weightKg !== null &&
      previous.weightKg !== null
        ? Number((current.weightKg - previous.weightKg).toFixed(1))
        : null;

    const repDelta =
      previous && current.repsNum > 0 && previous.repsNum > 0
        ? current.repsNum - previous.repsNum
        : null;

    let recommendation: string;
    if (recoveryBlocked) {
      recommendation =
        "Hold current weight and prioritize crisp technique — avoid load increases while recovery is low.";
    } else if (entries.length === 1) {
      recommendation =
        "Baseline recorded. Repeat this weight/rep target next session to confirm consistent technique before progressing.";
    } else if (current.weightKg !== null && current.weightKg > 0) {
      if (current.repsNum >= 12) {
        recommendation =
          "Top of hypertrophy rep range reached. If all sets felt controlled with clean form, consider +1 to +2.5 kg next session.";
      } else {
        recommendation =
          "Keep current load and aim to add +1 rep per set with steady tempo before raising weight.";
      }
    } else {
      recommendation =
        "Bodyweight exercise: progress gradually by adding +1–2 controlled reps or slowing the lowering tempo.";
    }

    insights.push({
      exerciseName: current.displayName,
      sessionsCount: entries.length,
      previousSession: previous
        ? {
            date: previous.date,
            sets: previous.sets,
            reps: previous.reps,
            weightKg: previous.weightKg,
            volumeKg: previous.volumeKg,
          }
        : null,
      currentSession: {
        date: current.date,
        sets: current.sets,
        reps: current.reps,
        weightKg: current.weightKg,
        volumeKg: current.volumeKg,
      },
      personalRecordWeightKg: prWeight,
      personalRecordVolumeKg: prVolume,
      bestRepsNumeric,
      weightDeltaKg,
      repDelta,
      recommendation,
    });
  }

  return insights.sort((a, b) =>
    b.currentSession.date.localeCompare(a.currentSession.date)
  );
}

export function getRecentPersonalRecords(
  workouts: WorkoutEntry[]
): PersonalRecordItem[] {
  const insights = buildProgressiveOverloadInsights(workouts, null);
  return insights
    .filter(
      (i) => i.personalRecordWeightKg !== null || i.bestRepsNumeric > 0
    )
    .slice(0, 4)
    .map((i) => ({
      exerciseName: i.exerciseName,
      date: i.currentSession.date,
      weightKg: i.personalRecordWeightKg,
      sets: i.currentSession.sets,
      reps: i.currentSession.reps,
      volumeKg: i.personalRecordVolumeKg,
    }));
}
