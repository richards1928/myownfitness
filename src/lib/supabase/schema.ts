export const SUPABASE_TABLES = {
  profiles: "user_profiles",
  weightLogs: "weight_entries",
  mealEntries: "meal_entries",
  hydrationLogs: "hydration_logs",
  workoutEntries: "workout_entries",
  workoutExercises: "exercise_entries",
  bodyMeasurements: "body_measurements",
  bodyPhotoSessions: "body_photo_sessions",
  aiBodyReports: "ai_body_reports",
  skinRoutineSteps: "skin_routine_steps",
  skinCheckIns: "skin_check_ins",
} as const;

export interface SupabaseIntegrationStatus {
  connected: boolean;
  activeAdapter: "localStorage" | "supabase";
  plannedTables: readonly string[];
}

export const CURRENT_PERSISTENCE_STATUS: SupabaseIntegrationStatus = {
  connected: false,
  activeAdapter: "localStorage",
  plannedTables: Object.values(SUPABASE_TABLES),
};
