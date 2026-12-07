"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Download,
  RotateCcw,
  Save,
  User,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import {
  Card,
  CardHeader,
  CardSubtitle,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useFitness } from "@/providers/fitness-provider";
import { calculateDailyNutritionTargets } from "@/lib/services/nutrition-calculator";
import { CURRENT_PERSISTENCE_STATUS } from "@/lib/supabase/schema";
import { formatTrainingEnvironment } from "@/lib/utils";
import type {
  ActivityLevel,
  BiologicalSex,
  TrainingEnvironment,
  UserProfile,
} from "@/types/fitness";

const INPUT_CLASS =
  "w-full rounded-xl border border-[#2a303a] bg-[#101215] px-3 py-2 text-sm text-[#f2f4f7] placeholder:text-[#5c6675] focus:border-[#b8f25a]/60 focus:outline-none";
const LABEL_CLASS = "mb-1.5 block text-xs font-medium text-[#98a2b3]";

function ProfileSettingsForm({
  initialProfile,
  onSave,
}: {
  initialProfile: UserProfile;
  onSave: (profile: UserProfile) => Promise<{ ok: boolean; error?: string }>;
}) {
  const [form, setForm] = useState<UserProfile>(initialProfile);
  const [customCalInput, setCustomCalInput] = useState(
    initialProfile.customCalorieTarget !== null
      ? String(initialProfile.customCalorieTarget)
      : ""
  );
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const candidateProfile: UserProfile = {
    ...form,
    customCalorieTarget:
      customCalInput.trim() !== "" ? Number(customCalInput) : null,
  };
  const computedTargets = calculateDailyNutritionTargets(candidateProfile);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await onSave({
      ...candidateProfile,
      workoutPreferenceLabel: formatTrainingEnvironment(form.workoutPreference),
    });
    if (!res.ok) {
      setError(res.error ?? "Unable to save profile.");
      return;
    }
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  }

  return (
    <Card className="xl:col-span-8">
      <CardHeader className="mb-5">
        <div>
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-[#b8f25a]" />
            <CardTitle>Personal Fitness Profile & Goals</CardTitle>
          </div>
          <CardSubtitle>
            All profile details persist locally and drive dashboard metrics and
            nutrition estimates
          </CardSubtitle>
        </div>
        {savedNotice ? (
          <Badge tone="lime">
            <CheckCircle2 className="h-3 w-3" />
            Saved locally
          </Badge>
        ) : null}
      </CardHeader>

      <form onSubmit={handleSaveProfile} className="space-y-5">
        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-[#e56b6f]/35 bg-[#29171a] px-3.5 py-2.5 text-xs text-[#f09ca0]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="set-name" className={LABEL_CLASS}>
              Display name
            </label>
            <input
              id="set-name"
              type="text"
              required
              value={form.displayName}
              onChange={(e) =>
                setForm((p) => ({ ...p, displayName: e.target.value }))
              }
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="set-age" className={LABEL_CLASS}>
              Age
            </label>
            <input
              id="set-age"
              type="number"
              min="13"
              max="100"
              required
              value={form.age}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  age: Number(e.target.value) || 0,
                }))
              }
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="set-sex" className={LABEL_CLASS}>
              Sex (optional, for calorie formula)
            </label>
            <select
              id="set-sex"
              value={form.sex ?? ""}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  sex: (e.target.value || null) as BiologicalSex | null,
                }))
              }
              className={INPUT_CLASS}
            >
              <option value="">Not specified (keep calorie target unset)</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div>
            <label htmlFor="set-height" className={LABEL_CLASS}>
              Height (cm)
            </label>
            <input
              id="set-height"
              type="number"
              step="0.01"
              required
              value={form.heightCm}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  heightCm: Number(e.target.value) || 0,
                }))
              }
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="set-start-wt" className={LABEL_CLASS}>
              Starting weight (kg)
            </label>
            <input
              id="set-start-wt"
              type="number"
              step="0.1"
              required
              value={form.startingWeightKg}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  startingWeightKg: Number(e.target.value) || 0,
                }))
              }
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="set-curr-wt" className={LABEL_CLASS}>
              Current weight (kg)
            </label>
            <input
              id="set-curr-wt"
              type="number"
              step="0.1"
              required
              value={form.currentWeightKg}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  currentWeightKg: Number(e.target.value) || 0,
                }))
              }
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="set-target-wt" className={LABEL_CLASS}>
              Target weight (kg)
            </label>
            <input
              id="set-target-wt"
              type="number"
              step="0.1"
              required
              value={form.targetWeightKg}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  targetWeightKg: Number(e.target.value) || 0,
                }))
              }
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="set-activity" className={LABEL_CLASS}>
              Activity level
            </label>
            <select
              id="set-activity"
              value={form.activityLevel}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  activityLevel: e.target.value as ActivityLevel,
                }))
              }
              className={INPUT_CLASS}
            >
              <option value="sedentary">Sedentary</option>
              <option value="lightly_active">Lightly active</option>
              <option value="moderately_active">Moderately active</option>
              <option value="very_active">Very active</option>
            </select>
          </div>
          <div>
            <label htmlFor="set-env" className={LABEL_CLASS}>
              Workout preference
            </label>
            <select
              id="set-env"
              value={form.workoutPreference}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  workoutPreference: e.target.value as TrainingEnvironment,
                }))
              }
              className={INPUT_CLASS}
            >
              <option value="home_initial_gym_later">
                Home workouts initially, gym later
              </option>
              <option value="home_only">Home workouts</option>
              <option value="hybrid">Home + Gym hybrid</option>
              <option value="gym">Gym focused</option>
            </select>
          </div>
          <div>
            <label htmlFor="set-wk" className={LABEL_CLASS}>
              Weekly workout frequency
            </label>
            <input
              id="set-wk"
              type="number"
              min="1"
              max="14"
              required
              value={form.weeklyWorkoutTarget}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  weeklyWorkoutTarget: Number(e.target.value) || 1,
                }))
              }
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="set-primary" className={LABEL_CLASS}>
              Fitness goal
            </label>
            <input
              id="set-primary"
              type="text"
              required
              value={form.primaryGoal}
              onChange={(e) =>
                setForm((p) => ({ ...p, primaryGoal: e.target.value }))
              }
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="set-additional" className={LABEL_CLASS}>
              Secondary goal
            </label>
            <input
              id="set-additional"
              type="text"
              value={form.additionalGoal}
              onChange={(e) =>
                setForm((p) => ({ ...p, additionalGoal: e.target.value }))
              }
              className={INPUT_CLASS}
            />
          </div>
        </div>

        {/* Nutrition Calculation Section */}
        <div className="space-y-4 border-t border-[#232830] pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold uppercase tracking-[0.1em] text-[#7b8594]">
              Nutritional Calculations & Configurable Targets
            </div>
            <Badge
              tone={
                computedTargets.dailyCalorieTarget !== null ? "lime" : "neutral"
              }
            >
              {computedTargets.dailyCalorieTarget !== null
                ? `${computedTargets.dailyCalorieTarget} kcal/day (${computedTargets.calorieTargetSource})`
                : "Calorie target unset"}
            </Badge>
          </div>

          <div className="rounded-xl border border-[#232830] bg-[#111316] p-3.5 text-xs leading-relaxed text-[#98a2b3]">
            {computedTargets.calorieTargetSource === "unset" ? (
              <span>
                No calorie target is assumed by default. Provide{" "}
                <strong className="text-[#f2f4f7]">Sex</strong> above to
                calculate a Mifflin-St Jeor estimate, or enter an explicit custom
                calorie target below.
              </span>
            ) : computedTargets.bmrEstimate && computedTargets.tdeeEstimate ? (
              <span className="tabular-nums">
                Estimated BMR:{" "}
                <strong className="text-[#f2f4f7]">
                  {computedTargets.bmrEstimate} kcal
                </strong>{" "}
                · Estimated TDEE:{" "}
                <strong className="text-[#f2f4f7]">
                  {computedTargets.tdeeEstimate} kcal
                </strong>{" "}
                · Recomp adjustment:{" "}
                <strong className="text-[#b8f25a]">
                  {computedTargets.recompAdjustmentKcal} kcal
                </strong>
                . Protein target range:{" "}
                <strong className="text-[#f2f4f7]">
                  {computedTargets.proteinMinG}–{computedTargets.proteinMaxG}g/day
                </strong>
                .
              </span>
            ) : (
              <span className="tabular-nums">
                Using your explicit custom calorie target (
                <strong className="text-[#f2f4f7]">
                  {computedTargets.dailyCalorieTarget} kcal/day
                </strong>
                ). Protein range:{" "}
                <strong className="text-[#f2f4f7]">
                  {computedTargets.proteinMinG}–{computedTargets.proteinMaxG}g/day
                </strong>
                .
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div>
              <label htmlFor="set-custom-kcal" className={LABEL_CLASS}>
                Custom calorie target (optional)
              </label>
              <input
                id="set-custom-kcal"
                type="number"
                min="1000"
                max="6000"
                placeholder="Leave blank for auto/unset"
                value={customCalInput}
                onChange={(e) => setCustomCalInput(e.target.value)}
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
            <div>
              <label htmlFor="set-pmin" className={LABEL_CLASS}>
                Protein min (g/kg)
              </label>
              <input
                id="set-pmin"
                type="number"
                step="0.1"
                min="0.8"
                max="3.0"
                value={form.proteinRangeMinGPerKg}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    proteinRangeMinGPerKg: Number(e.target.value) || 1.6,
                  }))
                }
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
            <div>
              <label htmlFor="set-pmax" className={LABEL_CLASS}>
                Protein max (g/kg)
              </label>
              <input
                id="set-pmax"
                type="number"
                step="0.1"
                min="0.8"
                max="3.2"
                value={form.proteinRangeMaxGPerKg}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    proteinRangeMaxGPerKg: Number(e.target.value) || 2.2,
                  }))
                }
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
            <div>
              <label htmlFor="set-water" className={LABEL_CLASS}>
                Water target (ml)
              </label>
              <input
                id="set-water"
                type="number"
                step="50"
                value={form.dailyWaterTargetMl}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    dailyWaterTargetMl: Number(e.target.value) || 2750,
                  }))
                }
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <Button type="submit" variant="primary">
            <Save className="h-4 w-4" />
            Save Personal Profile
          </Button>
        </div>
      </form>
    </Card>
  );
}

export default function SettingsPage() {
  const {
    snapshot,
    photoSessions,
    aiBodyReports,
    updateProfile,
    toggleDemoMode,
    resetAllData,
  } = useFitness();
  const [confirmReset, setConfirmReset] = useState(false);

  function handleExportJson() {
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "myownfitness-local-backup.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Profile & Workspace"
        title="Settings"
        description="Manage your personal fitness profile, recomposition goals, nutrition calculation inputs, and local persistence settings."
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <ProfileSettingsForm
          key={snapshot.profile.updatedAt}
          initialProfile={snapshot.profile}
          onSave={updateProfile}
        />

        {/* Data Controls & Supabase Readiness */}
        <div className="space-y-5 xl:col-span-4">
          <Card>
            <CardHeader className="mb-4">
              <div>
                <CardTitle>Demo Mode & Local Records</CardTitle>
                <CardSubtitle>
                  Demo mode is off by default so only real personal records
                  appear
                </CardSubtitle>
              </div>
            </CardHeader>

            <div className="flex items-center justify-between rounded-xl border border-[#232830] bg-[#111316] p-3.5">
              <div>
                <div className="text-xs font-semibold text-[#f2f4f7]">
                  Demo Data Mode
                </div>
                <div className="mt-0.5 text-[11px] text-[#7b8594]">
                  {snapshot.preferences.demoMode
                    ? "Enabled — demo items clearly tagged"
                    : "Off — showing only your real entries"}
                </div>
              </div>
              <Button
                variant={snapshot.preferences.demoMode ? "primary" : "secondary"}
                size="sm"
                onClick={() => toggleDemoMode(!snapshot.preferences.demoMode)}
              >
                {snapshot.preferences.demoMode ? "On" : "Off"}
              </Button>
            </div>

            <div className="mt-4 space-y-2 rounded-xl border border-[#232830] bg-[#111316] p-3.5 text-xs">
              <div className="font-medium text-[#d0d5dd]">
                Saved Personal Records
              </div>
              <div className="flex justify-between text-[#8b95a5] tabular-nums">
                <span>Weight entries</span>
                <span>{snapshot.weightEntries.length}</span>
              </div>
              <div className="flex justify-between text-[#8b95a5] tabular-nums">
                <span>Meal entries</span>
                <span>{snapshot.mealEntries.length}</span>
              </div>
              <div className="flex justify-between text-[#8b95a5] tabular-nums">
                <span>Logged workouts</span>
                <span>{snapshot.workoutEntries.length}</span>
              </div>
              <div className="flex justify-between text-[#8b95a5] tabular-nums">
                <span>Body measurements</span>
                <span>{snapshot.bodyMeasurements.length}</span>
              </div>
              <div className="flex justify-between text-[#8b95a5] tabular-nums">
                <span>Photo sessions (IndexedDB)</span>
                <span>{photoSessions.length}</span>
              </div>
              <div className="flex justify-between text-[#8b95a5] tabular-nums">
                <span>Saved AI reports</span>
                <span>{aiBodyReports.length}</span>
              </div>
              <div className="flex justify-between text-[#8b95a5] tabular-nums">
                <span>Skin check-ins</span>
                <span>{snapshot.skinCheckIns.length}</span>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={handleExportJson}
                className="w-full"
              >
                <Download className="h-3.5 w-3.5" />
                Export JSON Backup
              </Button>

              {confirmReset ? (
                <div className="rounded-xl border border-[#e56b6f]/35 bg-[#29171a] p-3 text-xs">
                  <div className="font-medium text-[#f09ca0]">
                    Erase all locally saved entries and reset profile?
                  </div>
                  <div className="mt-2.5 flex gap-2">
                    <Button
                      variant="danger"
                      size="sm"
                      className="flex-1"
                      onClick={async () => {
                        await resetAllData();
                        setConfirmReset(false);
                      }}
                    >
                      Confirm Reset
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="flex-1"
                      onClick={() => setConfirmReset(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => setConfirmReset(true)}
                  className="w-full"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset All Local Data
                </Button>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader className="mb-3">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-[#98a2b3]" />
                <CardTitle>Persistence Architecture</CardTitle>
              </div>
              <Badge tone="lime">Supabase Ready</Badge>
            </CardHeader>
            <p className="text-xs leading-relaxed text-[#8b95a5]">
              Active adapter:{" "}
              <span className="font-mono text-[#f2f4f7]">
                {CURRENT_PERSISTENCE_STATUS.activeAdapter}
              </span>
              . All screens read and write exclusively through{" "}
              <span className="font-mono text-[#d0d5dd]">
                FitnessDataService
              </span>{" "}
              and{" "}
              <span className="font-mono text-[#d0d5dd]">
                FitnessRepository
              </span>{" "}
              so Supabase can drop in seamlessly later.
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {CURRENT_PERSISTENCE_STATUS.plannedTables.map((table) => (
                <span
                  key={table}
                  className="rounded-md border border-[#232830] bg-[#111316] px-2 py-0.5 font-mono text-[10px] text-[#8b95a5]"
                >
                  {table}
                </span>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
