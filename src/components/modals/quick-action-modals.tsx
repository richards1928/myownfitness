"use client";

import React, { useState } from "react";
import { AlertCircle, Plus, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { useFitness } from "@/providers/fitness-provider";
import { calculateDailyNutritionTargets } from "@/lib/services/nutrition-calculator";
import { createId, formatTrainingEnvironment } from "@/lib/utils";
import type {
  ActivityLevel,
  BiologicalSex,
  ExerciseEntry,
  MealCategory,
  TrainingEnvironment,
  UserProfile,
} from "@/types/fitness";

const INPUT_CLASS =
  "w-full rounded-xl border border-[#2a303a] bg-[#101215] px-3 py-2 text-sm text-[#f2f4f7] placeholder:text-[#5c6675] focus:border-[#b8f25a]/60 focus:outline-none";
const LABEL_CLASS = "mb-1.5 block text-xs font-medium text-[#98a2b3]";

function ErrorBanner({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-xl border border-[#e56b6f]/35 bg-[#29171a] px-3 py-2.5 text-xs text-[#f09ca0]"
    >
      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

function LogWeightModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { snapshot, todayIso, logWeight } = useFitness();
  const [weight, setWeight] = useState(
    String(snapshot.profile.currentWeightKg)
  );
  const [date, setDate] = useState(todayIso);
  const [note, setNote] = useState("");
  const [allowDuplicate, setAllowDuplicate] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const existingForDate = snapshot.weightEntries.find((w) => w.date === date);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const numericWeight = Number.parseFloat(weight);
    setSubmitting(true);
    const result = await logWeight({
      weightKg: numericWeight,
      date,
      note,
      allowDuplicateDate: allowDuplicate,
    });
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error ?? "Unable to save weight entry.");
      return;
    }
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Log Body Weight"
      description="Persists locally and updates your weight progression chart immediately."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <ErrorBanner message={error} />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="modal-weight-kg" className={LABEL_CLASS}>
              Weight (kg)
            </label>
            <input
              id="modal-weight-kg"
              type="number"
              step="0.1"
              min="25"
              max="300"
              required
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="modal-weight-date" className={LABEL_CLASS}>
              Date
            </label>
            <input
              id="modal-weight-date"
              type="date"
              required
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setAllowDuplicate(false);
                setError(null);
              }}
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>
        </div>

        {existingForDate ? (
          <div className="rounded-xl border border-[#e9b34c]/30 bg-[#e9b34c]/5 p-3 text-xs text-[#e9b34c]">
            <div>
              An entry ({existingForDate.weightKg.toFixed(1)} kg) already exists
              for {date}.
            </div>
            <label className="mt-2 flex cursor-pointer items-center gap-2 text-[#e4e7ec]">
              <input
                type="checkbox"
                checked={allowDuplicate}
                onChange={(e) => setAllowDuplicate(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#b8f25a]"
              />
              <span>Explicitly allow a second weigh-in on {date}</span>
            </label>
          </div>
        ) : null}

        <div>
          <label htmlFor="modal-weight-note" className={LABEL_CLASS}>
            Optional notes
          </label>
          <input
            id="modal-weight-note"
            type="text"
            placeholder="e.g. Fasted morning weigh-in"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={submitting}>
            {submitting ? "Saving..." : "Save Weigh-In"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function LogMealModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { todayIso, logMeal } = useFitness();
  const [date, setDate] = useState(todayIso);
  const [category, setCategory] = useState<MealCategory>("lunch");
  const [foodName, setFoodName] = useState("");
  const [servingQuantity, setServingQuantity] = useState("1 serving");
  const [calories, setCalories] = useState("");
  const [proteinG, setProteinG] = useState("");
  const [carbsG, setCarbsG] = useState("");
  const [fatG, setFatG] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const result = await logMeal({
      date,
      category,
      foodName,
      servingQuantity,
      calories: Number(calories) || 0,
      proteinG: Number(proteinG) || 0,
      carbsG: Number(carbsG) || 0,
      fatG: Number(fatG) || 0,
    });
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error ?? "Unable to save meal.");
      return;
    }
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Log Nutrition Entry"
      description="Enter actual food and macro figures for your daily nutrition log."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <ErrorBanner message={error} />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="modal-meal-date" className={LABEL_CLASS}>
              Date
            </label>
            <input
              id="modal-meal-date"
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="modal-meal-cat" className={LABEL_CLASS}>
              Meal category
            </label>
            <select
              id="modal-meal-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as MealCategory)}
              className={INPUT_CLASS}
            >
              <option value="breakfast">Breakfast</option>
              <option value="lunch">Lunch</option>
              <option value="snacks">Snacks</option>
              <option value="dinner">Dinner</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label htmlFor="modal-meal-name" className={LABEL_CLASS}>
              Food name
            </label>
            <input
              id="modal-meal-name"
              type="text"
              required
              placeholder="e.g. Grilled chicken breast & rice"
              value={foodName}
              onChange={(e) => setFoodName(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="modal-meal-serving" className={LABEL_CLASS}>
              Serving quantity
            </label>
            <input
              id="modal-meal-serving"
              type="text"
              required
              placeholder="e.g. 200 g"
              value={servingQuantity}
              onChange={(e) => setServingQuantity(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label htmlFor="modal-meal-kcal" className={LABEL_CLASS}>
              Calories
            </label>
            <input
              id="modal-meal-kcal"
              type="number"
              min="0"
              required
              placeholder="450"
              value={calories}
              onChange={(e) => setCalories(e.target.value)}
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="modal-meal-prot" className={LABEL_CLASS}>
              Protein (g)
            </label>
            <input
              id="modal-meal-prot"
              type="number"
              min="0"
              required
              placeholder="38"
              value={proteinG}
              onChange={(e) => setProteinG(e.target.value)}
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="modal-meal-carbs" className={LABEL_CLASS}>
              Carbs (g)
            </label>
            <input
              id="modal-meal-carbs"
              type="number"
              min="0"
              placeholder="42"
              value={carbsG}
              onChange={(e) => setCarbsG(e.target.value)}
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="modal-meal-fat" className={LABEL_CLASS}>
              Fat (g)
            </label>
            <input
              id="modal-meal-fat"
              type="number"
              min="0"
              placeholder="12"
              value={fatG}
              onChange={(e) => setFatG(e.target.value)}
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={submitting}>
            {submitting ? "Saving..." : "Save Meal"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

interface DraftExercise {
  id: string;
  name: string;
  sets: string;
  reps: string;
  weightKg: string;
}

function LogWorkoutModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { todayIso, logWorkout } = useFitness();
  const [name, setName] = useState("Home Upper Body Recomp");
  const [date, setDate] = useState(todayIso);
  const [environment, setEnvironment] = useState<"home" | "gym">("home");
  const [durationMinutes, setDurationMinutes] = useState("40");
  const [focusArea, setFocusArea] = useState("Upper Body & Core");
  const [notes, setNotes] = useState("");
  const [exercises, setExercises] = useState<DraftExercise[]>([
    { id: createId("ex"), name: "Push-Ups", sets: "4", reps: "12", weightKg: "" },
  ]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function addExerciseRow() {
    setExercises((prev) => [
      ...prev,
      { id: createId("ex"), name: "", sets: "3", reps: "10", weightKg: "" },
    ]);
  }

  function removeExerciseRow(id: string) {
    setExercises((prev) => prev.filter((item) => item.id !== id));
  }

  function updateExerciseRow(
    id: string,
    field: keyof DraftExercise,
    value: string
  ) {
    setExercises((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const parsedExercises: ExerciseEntry[] = exercises
      .filter((ex) => ex.name.trim().length > 0)
      .map((ex) => ({
        id: ex.id,
        name: ex.name.trim(),
        sets: Math.max(1, Number.parseInt(ex.sets, 10) || 1),
        reps: ex.reps.trim() || "10",
        weightKg:
          ex.weightKg.trim() !== "" ? Number.parseFloat(ex.weightKg) : null,
      }));

    setSubmitting(true);
    const result = await logWorkout({
      name,
      date,
      environment,
      durationMinutes: Number(durationMinutes) || 0,
      focusArea,
      exercises: parsedExercises,
      notes,
    });
    setSubmitting(false);

    if (!result.ok) {
      setError(result.error ?? "Unable to save workout.");
      return;
    }
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Log Workout Session"
      description="Record workout details, exercises, sets, reps, and weights lifted."
    >
      <form
        onSubmit={handleSubmit}
        className="max-h-[72vh] space-y-4 overflow-y-auto pr-1"
      >
        <ErrorBanner message={error} />

        <div>
          <label htmlFor="modal-wk-name" className={LABEL_CLASS}>
            Workout name
          </label>
          <input
            id="modal-wk-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="modal-wk-date" className={LABEL_CLASS}>
              Date
            </label>
            <input
              id="modal-wk-date"
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="modal-wk-mins" className={LABEL_CLASS}>
              Duration (min)
            </label>
            <input
              id="modal-wk-mins"
              type="number"
              min="1"
              max="300"
              required
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="modal-wk-env" className={LABEL_CLASS}>
              Setting
            </label>
            <select
              id="modal-wk-env"
              value={environment}
              onChange={(e) =>
                setEnvironment(e.target.value as "home" | "gym")
              }
              className={INPUT_CLASS}
            >
              <option value="home">Home</option>
              <option value="gym">Gym</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="modal-wk-focus" className={LABEL_CLASS}>
            Focus area
          </label>
          <input
            id="modal-wk-focus"
            type="text"
            value={focusArea}
            onChange={(e) => setFocusArea(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>

        <div className="space-y-2.5 border-t border-[#232830] pt-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#d0d5dd]">
              Exercises ({exercises.length})
            </span>
            <Button variant="secondary" size="sm" onClick={addExerciseRow}>
              <Plus className="h-3.5 w-3.5" />
              Add Exercise
            </Button>
          </div>

          {exercises.map((ex, idx) => (
            <div
              key={ex.id}
              className="grid grid-cols-12 items-end gap-2 rounded-xl border border-[#232830] bg-[#111316] p-2.5"
            >
              <div className="col-span-12 sm:col-span-5">
                <label className="mb-1 block text-[10px] text-[#7b8594]">
                  Exercise #{idx + 1}
                </label>
                <input
                  type="text"
                  placeholder="e.g. Bulgarian Split Squat"
                  value={ex.name}
                  onChange={(e) =>
                    updateExerciseRow(ex.id, "name", e.target.value)
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div className="col-span-3 sm:col-span-2">
                <label className="mb-1 block text-[10px] text-[#7b8594]">
                  Sets
                </label>
                <input
                  type="number"
                  min="1"
                  value={ex.sets}
                  onChange={(e) =>
                    updateExerciseRow(ex.id, "sets", e.target.value)
                  }
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>
              <div className="col-span-4 sm:col-span-2">
                <label className="mb-1 block text-[10px] text-[#7b8594]">
                  Reps
                </label>
                <input
                  type="text"
                  placeholder="10"
                  value={ex.reps}
                  onChange={(e) =>
                    updateExerciseRow(ex.id, "reps", e.target.value)
                  }
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>
              <div className="col-span-3 sm:col-span-2">
                <label className="mb-1 block text-[10px] text-[#7b8594]">
                  kg
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  placeholder="BW"
                  value={ex.weightKg}
                  onChange={(e) =>
                    updateExerciseRow(ex.id, "weightKg", e.target.value)
                  }
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>
              <div className="col-span-2 flex justify-end sm:col-span-1">
                <button
                  type="button"
                  onClick={() => removeExerciseRow(ex.id)}
                  aria-label="Remove exercise"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#727d8d] hover:bg-[#1c2026] hover:text-[#e56b6f] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div>
          <label htmlFor="modal-wk-notes" className={LABEL_CLASS}>
            Optional notes
          </label>
          <input
            id="modal-wk-notes"
            type="text"
            placeholder="Energy, tempo, progression notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={submitting}>
            {submitting ? "Saving..." : "Log Workout"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function EditProfileModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { snapshot, updateProfile } = useFitness();
  const [form, setForm] = useState<UserProfile>(snapshot.profile);
  const [customCalInput, setCustomCalInput] = useState(
    snapshot.profile.customCalorieTarget !== null
      ? String(snapshot.profile.customCalorieTarget)
      : ""
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const previewProfile: UserProfile = {
    ...form,
    customCalorieTarget:
      customCalInput.trim() !== "" ? Number(customCalInput) : null,
  };
  const previewTargets = calculateDailyNutritionTargets(previewProfile);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const result = await updateProfile({
      ...previewProfile,
      workoutPreferenceLabel: formatTrainingEnvironment(form.workoutPreference),
    });
    setSaving(false);
    if (!result.ok) {
      setError(result.error ?? "Unable to save profile.");
      return;
    }
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Edit Personal Profile & Goals"
      description="Changes save persistently and immediately update your dashboard and calorie/protein calculations."
    >
      <form
        onSubmit={handleSubmit}
        className="max-h-[72vh] space-y-4 overflow-y-auto pr-1"
      >
        <ErrorBanner message={error} />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="prof-name" className={LABEL_CLASS}>
              Display name
            </label>
            <input
              id="prof-name"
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
            <label htmlFor="prof-age" className={LABEL_CLASS}>
              Age
            </label>
            <input
              id="prof-age"
              type="number"
              min="13"
              max="100"
              required
              value={form.age}
              onChange={(e) =>
                setForm((p) => ({ ...p, age: Number(e.target.value) || 0 }))
              }
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="prof-sex" className={LABEL_CLASS}>
              Sex (optional)
            </label>
            <select
              id="prof-sex"
              value={form.sex ?? ""}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  sex: (e.target.value || null) as BiologicalSex | null,
                }))
              }
              className={INPUT_CLASS}
            >
              <option value="">Not specified</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="prof-height" className={LABEL_CLASS}>
              Height (cm)
            </label>
            <input
              id="prof-height"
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
            <label htmlFor="prof-current" className={LABEL_CLASS}>
              Current weight (kg)
            </label>
            <input
              id="prof-current"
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
            <label htmlFor="prof-target" className={LABEL_CLASS}>
              Target weight (kg)
            </label>
            <input
              id="prof-target"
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

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="prof-activity" className={LABEL_CLASS}>
              Activity level
            </label>
            <select
              id="prof-activity"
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
            <label htmlFor="prof-env" className={LABEL_CLASS}>
              Workout preference
            </label>
            <select
              id="prof-env"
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
                Home workouts initially
              </option>
              <option value="home_only">Home workouts only</option>
              <option value="hybrid">Home + Gym hybrid</option>
              <option value="gym">Gym focused</option>
            </select>
          </div>
          <div>
            <label htmlFor="prof-freq" className={LABEL_CLASS}>
              Workouts / week
            </label>
            <input
              id="prof-freq"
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

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="prof-goal" className={LABEL_CLASS}>
              Fitness goal
            </label>
            <input
              id="prof-goal"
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
            <label htmlFor="prof-extra" className={LABEL_CLASS}>
              Secondary goal
            </label>
            <input
              id="prof-extra"
              type="text"
              value={form.additionalGoal}
              onChange={(e) =>
                setForm((p) => ({ ...p, additionalGoal: e.target.value }))
              }
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="rounded-xl border border-[#232830] bg-[#111316] p-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-medium text-[#d0d5dd]">
              Calorie Estimate Status
            </span>
            <span className="font-mono text-[#b8f25a] tabular-nums">
              {previewTargets.dailyCalorieTarget !== null
                ? `${previewTargets.dailyCalorieTarget} kcal/day (${previewTargets.calorieTargetSource})`
                : "Unset"}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-[#7b8594]">
            {previewTargets.calorieTargetSource === "unset"
              ? "Select Sex above to calculate a Mifflin-St Jeor estimate, or set an optional custom calorie target below."
              : previewTargets.bmrEstimate && previewTargets.tdeeEstimate
                ? `Mifflin-St Jeor BMR ~${previewTargets.bmrEstimate} kcal · TDEE ~${previewTargets.tdeeEstimate} kcal · Protein range ${previewTargets.proteinMinG}–${previewTargets.proteinMaxG}g/day.`
                : `Using your custom calorie target · Protein range ${previewTargets.proteinMinG}–${previewTargets.proteinMaxG}g/day.`}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="prof-custom-kcal" className={LABEL_CLASS}>
              Custom calories (optional)
            </label>
            <input
              id="prof-custom-kcal"
              type="number"
              min="1000"
              max="6000"
              placeholder="Auto / Unset"
              value={customCalInput}
              onChange={(e) => setCustomCalInput(e.target.value)}
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="prof-pmin" className={LABEL_CLASS}>
              Protein min (g/kg)
            </label>
            <input
              id="prof-pmin"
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
            <label htmlFor="prof-pmax" className={LABEL_CLASS}>
              Protein max (g/kg)
            </label>
            <input
              id="prof-pmax"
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
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? "Saving..." : "Save Profile"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function QuickActionModals() {
  const { activeModal, setActiveModal, snapshot, todayIso } = useFitness();
  const close = () => setActiveModal(null);

  return (
    <>
      {activeModal === "weight" ? (
        <LogWeightModal key={todayIso} open onClose={close} />
      ) : null}
      {activeModal === "meal" ? (
        <LogMealModal key={todayIso} open onClose={close} />
      ) : null}
      {activeModal === "workout" ? (
        <LogWorkoutModal key={todayIso} open onClose={close} />
      ) : null}
      {activeModal === "profile" ? (
        <EditProfileModal
          key={snapshot.profile.updatedAt}
          open
          onClose={close}
        />
      ) : null}
    </>
  );
}
