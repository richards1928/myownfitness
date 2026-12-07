"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Activity,
  AlertCircle,
  BookOpen,
  Calendar,
  Dumbbell,
  History,
  Home,
  Pencil,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
  TrendingUp,
  Wrench,
  X,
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
import { DataOriginBadge } from "@/components/ui/data-origin-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { EquipmentProfilePanel } from "@/components/workouts/equipment-profile-panel";
import { ExerciseLibraryPanel } from "@/components/workouts/exercise-library-panel";
import { AiWorkoutGeneratorPanel } from "@/components/workouts/ai-workout-generator-panel";
import { WeeklyPlannerPanel } from "@/components/workouts/weekly-planner-panel";
import { LiveWorkoutTracker } from "@/components/workouts/live-workout-tracker";
import { ProgressiveOverloadPanel } from "@/components/workouts/progressive-overload-panel";
import { RecoveryTrackerPanel } from "@/components/workouts/recovery-tracker-panel";
import { fitnessService } from "@/lib/services/fitness-service";
import { useFitness } from "@/providers/fitness-provider";
import { createId, formatShortDate } from "@/lib/utils";
import type {
  ExerciseEntry,
  LibraryExercise,
  ScheduledWorkoutTemplate,
  WorkoutEntry,
} from "@/types/fitness";

const INPUT_CLASS =
  "w-full rounded-xl border border-[#2a303a] bg-[#101215] px-3 py-2 text-sm text-[#f2f4f7] placeholder:text-[#5c6675] focus:border-[#b8f25a]/60 focus:outline-none";

type WorkoutTab =
  | "live"
  | "planner"
  | "generator"
  | "library"
  | "overload"
  | "log";

function isValidTab(v: string | null): v is WorkoutTab {
  return (
    v === "live" ||
    v === "planner" ||
    v === "generator" ||
    v === "library" ||
    v === "overload" ||
    v === "log"
  );
}

interface DraftExercise {
  id: string;
  name: string;
  sets: string;
  reps: string;
  weightKg: string;
}

function WorkoutsContent() {
  const searchParams = useSearchParams();
  const urlTab = searchParams.get("tab");

  const {
    snapshot,
    todayIso,
    effectiveWorkoutEntries,
    workoutOrigin,
    workoutStats,
    logWorkout,
    updateWorkout,
    deleteWorkout,
    switchTrainingMode,
  } = useFitness();

  const ep = snapshot.equipmentProfile;
  const [tabDraft, setTabDraft] = useState<WorkoutTab | null>(null);
  const activeTab: WorkoutTab =
    tabDraft ?? (isValidTab(urlTab) ? urlTab : "live");

  const [liveSeedTemplate, setLiveSeedTemplate] =
    useState<ScheduledWorkoutTemplate | null>(null);
  const [liveSeedExercise, setLiveSeedExercise] =
    useState<LibraryExercise | null>(null);
  const [liveSessionKey, setLiveSessionKey] = useState(0);

  // Preserved Phase 2 Manual Log & History state
  const [editingWorkoutId, setEditingWorkoutId] = useState<string | null>(null);
  const [workoutName, setWorkoutName] = useState("");
  const [workoutDateDraft, setWorkoutDateDraft] = useState<string | null>(null);
  const workoutDate = workoutDateDraft ?? todayIso;
  const [environment, setEnvironment] = useState<"home" | "gym">(
    ep.trainingMode
  );
  const [durationMinutes, setDurationMinutes] = useState("40");
  const [focusArea, setFocusArea] = useState("");
  const [notes, setNotes] = useState("");
  const [exercises, setExercises] = useState<DraftExercise[]>([
    { id: createId("ex"), name: "", sets: "3", reps: "10", weightKg: "" },
  ]);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [exerciseSearch, setExerciseSearch] = useState("");

  const exerciseHistory = useMemo(
    () => fitnessService.getExerciseHistory(effectiveWorkoutEntries),
    [effectiveWorkoutEntries]
  );

  const filteredExerciseHistory = useMemo(() => {
    const q = exerciseSearch.trim().toLowerCase();
    if (!q) return exerciseHistory;
    return exerciseHistory.filter(
      (item) =>
        item.exerciseName.toLowerCase().includes(q) ||
        item.workoutName.toLowerCase().includes(q)
    );
  }, [exerciseHistory, exerciseSearch]);

  function launchLiveFromTemplate(tpl: ScheduledWorkoutTemplate) {
    setLiveSeedExercise(null);
    setLiveSeedTemplate(tpl);
    setLiveSessionKey((k) => k + 1);
    setTabDraft("live");
  }

  function launchLiveFromExercise(ex: LibraryExercise) {
    setLiveSeedTemplate(null);
    setLiveSeedExercise(ex);
    setLiveSessionKey((k) => k + 1);
    setTabDraft("live");
  }

  function addExerciseRow() {
    setExercises((prev) => [
      ...prev,
      { id: createId("ex"), name: "", sets: "3", reps: "10", weightKg: "" },
    ]);
  }

  function removeExerciseRow(id: string) {
    setExercises((prev) =>
      prev.length > 1 ? prev.filter((item) => item.id !== id) : prev
    );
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

  function resetManualForm() {
    setEditingWorkoutId(null);
    setWorkoutName("");
    setWorkoutDateDraft(null);
    setEnvironment(ep.trainingMode);
    setDurationMinutes("40");
    setFocusArea("");
    setNotes("");
    setExercises([
      { id: createId("ex"), name: "", sets: "3", reps: "10", weightKg: "" },
    ]);
    setFormError(null);
  }

  function startEditWorkout(entry: WorkoutEntry) {
    setTabDraft("log");
    setEditingWorkoutId(entry.id);
    setWorkoutName(entry.name);
    setWorkoutDateDraft(entry.date);
    setEnvironment(entry.environment);
    setDurationMinutes(String(entry.durationMinutes));
    setFocusArea(entry.focusArea);
    setNotes(entry.notes ?? "");
    setExercises(
      entry.exercises.length > 0
        ? entry.exercises.map((ex) => ({
            id: ex.id,
            name: ex.name,
            sets: String(ex.sets),
            reps: ex.reps,
            weightKg: ex.weightKg !== null ? String(ex.weightKg) : "",
          }))
        : [{ id: createId("ex"), name: "", sets: "3", reps: "10", weightKg: "" }]
    );
    setFormError(null);
  }

  async function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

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

    if (editingWorkoutId) {
      const existing = snapshot.workoutEntries.find(
        (w) => w.id === editingWorkoutId
      );
      if (!existing) {
        setFormError("Workout entry not found.");
        return;
      }
      const res = await updateWorkout({
        ...existing,
        name: workoutName.trim(),
        date: workoutDate,
        environment,
        durationMinutes: Math.max(1, Number(durationMinutes) || 1),
        focusArea: focusArea.trim() || "General Training",
        exercises: parsedExercises,
        notes: notes.trim() || undefined,
      });
      if (!res.ok) {
        setFormError(res.error ?? "Unable to update workout.");
        return;
      }
      resetManualForm();
      return;
    }

    const res = await logWorkout({
      name: workoutName,
      date: workoutDate,
      environment,
      durationMinutes: Number(durationMinutes) || 0,
      focusArea,
      exercises: parsedExercises,
      notes,
    });
    if (!res.ok) {
      setFormError(res.error ?? "Unable to save workout.");
      return;
    }
    resetManualForm();
  }

  const tabs: Array<{
    id: WorkoutTab;
    label: string;
    icon: React.ReactNode;
    count?: number;
  }> = [
    { id: "live", label: "Live Session", icon: <Play className="h-3.5 w-3.5" /> },
    {
      id: "planner",
      label: "Weekly Planner",
      icon: <Calendar className="h-3.5 w-3.5" />,
      count: snapshot.weeklySchedule.filter((d) => !d.isRestDay && d.workout)
        .length,
    },
    {
      id: "generator",
      label: "AI Generator",
      icon: <Sparkles className="h-3.5 w-3.5" />,
    },
    {
      id: "library",
      label: "Exercise Library",
      icon: <BookOpen className="h-3.5 w-3.5" />,
    },
    {
      id: "overload",
      label: "Overload & Recovery",
      icon: <TrendingUp className="h-3.5 w-3.5" />,
      count: snapshot.recoveryLogs.length,
    },
    {
      id: "log",
      label: "Equipment & Log",
      icon: <Wrench className="h-3.5 w-3.5" />,
      count: snapshot.workoutEntries.length,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Workout Intelligence & Progression"
        title="Workout Planner & Tracker"
        description="Configure Home or Gym equipment, build balanced 3–6 day recomposition splits, run live sessions with rest timers, and monitor progressive overload & recovery."
        actions={
          <div className="inline-flex rounded-xl border border-[#232830] bg-[#15181c] p-1">
            <button
              type="button"
              onClick={() => switchTrainingMode("home")}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                ep.trainingMode === "home"
                  ? "bg-[#b8f25a] text-[#0b0c0e] font-semibold"
                  : "text-[#98a2b3] hover:text-[#f2f4f7]"
              }`}
            >
              <Home className="h-3.5 w-3.5 shrink-0" />
              Home Mode
            </button>
            <button
              type="button"
              onClick={() => switchTrainingMode("gym")}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                ep.trainingMode === "gym"
                  ? "bg-[#b8f25a] text-[#0b0c0e] font-semibold"
                  : "text-[#98a2b3] hover:text-[#f2f4f7]"
              }`}
            >
              <Dumbbell className="h-3.5 w-3.5 shrink-0" />
              Gym Mode
            </button>
          </div>
        }
      />

      {/* 4 Overview KPI Cards */}
      <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <Card padding="sm">
          <div className="flex items-center justify-between text-[11px] text-[#8b95a5]">
            <span>Total Workouts</span>
            <DataOriginBadge origin={workoutOrigin} />
          </div>
          <div className="mt-2 text-2xl font-semibold text-[#f2f4f7] tabular-nums">
            {workoutStats.totalWorkouts}
          </div>
          <div className="mt-0.5 text-[11px] text-[#727d8d]">
            Preserved across Home & Gym
          </div>
        </Card>

        <Card padding="sm">
          <div className="text-[11px] text-[#8b95a5]">Weekly Frequency (7D)</div>
          <div className="mt-2 text-2xl font-semibold text-[#b8f25a] tabular-nums">
            {workoutStats.workoutsLast7Days}{" "}
            <span className="text-xs font-normal text-[#727d8d]">
              / {workoutStats.weeklyWorkoutTarget} target
            </span>
          </div>
          <div className="mt-0.5 text-[11px] text-[#727d8d] tabular-nums">
            {workoutStats.weeklyAdherencePercent}% weekly adherence
          </div>
        </Card>

        <Card padding="sm">
          <div className="text-[11px] text-[#8b95a5]">Total Active Minutes</div>
          <div className="mt-2 text-2xl font-semibold text-[#f2f4f7] tabular-nums">
            {workoutStats.totalActiveMinutes}{" "}
            <span className="text-xs font-normal text-[#727d8d]">min</span>
          </div>
          <div className="mt-0.5 text-[11px] text-[#727d8d] tabular-nums">
            {workoutStats.activeMinutesLast7Days} min in last 7 days
          </div>
        </Card>

        <Card padding="sm">
          <div className="text-[11px] text-[#8b95a5]">Exercises Logged</div>
          <div className="mt-2 text-2xl font-semibold text-[#4cd4a9] tabular-nums">
            {exerciseHistory.length}
          </div>
          <div className="mt-0.5 text-[11px] text-[#727d8d] capitalize">
            Active: {ep.trainingMode} mode
          </div>
        </Card>
      </section>

      {/* Module Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-[#232830] bg-[#15181c] p-1.5">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTabDraft(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                isActive
                  ? "bg-[#b8f25a] text-[#0b0c0e] font-semibold"
                  : "text-[#98a2b3] hover:bg-[#1c2026] hover:text-[#f2f4f7]"
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {typeof tab.count === "number" && tab.count > 0 ? (
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                    isActive
                      ? "bg-[#0b0c0e]/15 text-[#0b0c0e]"
                      : "bg-[#232830] text-[#d0d5dd]"
                  }`}
                >
                  {tab.count}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Live Session */}
      {activeTab === "live" ? (
        <LiveWorkoutTracker
          key={liveSessionKey}
          seedTemplate={liveSeedTemplate}
          seedExercise={liveSeedExercise}
          onSessionSaved={() => {
            setLiveSeedTemplate(null);
            setLiveSeedExercise(null);
          }}
        />
      ) : null}

      {/* TAB 2: Weekly Planner */}
      {activeTab === "planner" ? (
        <WeeklyPlannerPanel
          onStartLiveWorkout={launchLiveFromTemplate}
          onGoToGenerator={() => setTabDraft("generator")}
        />
      ) : null}

      {/* TAB 3: AI & Library Workout Generator */}
      {activeTab === "generator" ? (
        <AiWorkoutGeneratorPanel
          onAppliedToPlanner={() => setTabDraft("planner")}
        />
      ) : null}

      {/* TAB 4: 12-Category Exercise Library */}
      {activeTab === "library" ? (
        <ExerciseLibraryPanel onStartWithExercise={launchLiveFromExercise} />
      ) : null}

      {/* TAB 5: Progressive Overload & Recovery Tracker */}
      {activeTab === "overload" ? (
        <div className="space-y-6">
          <ProgressiveOverloadPanel />
          <RecoveryTrackerPanel />
        </div>
      ) : null}

      {/* TAB 6: Equipment Profile + Manual Log & Workout/Exercise History */}
      {activeTab === "log" ? (
        <div className="space-y-6">
          <EquipmentProfilePanel />

          <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <Card className="xl:col-span-5">
              <CardHeader className="mb-4">
                <div>
                  <CardTitle>
                    {editingWorkoutId
                      ? "Edit Workout Session"
                      : "Manual Workout Log"}
                  </CardTitle>
                  <CardSubtitle>
                    Log or edit past training sessions directly
                  </CardSubtitle>
                </div>
                {editingWorkoutId ? (
                  <Button variant="ghost" size="sm" onClick={resetManualForm}>
                    <X className="h-3.5 w-3.5" />
                    Cancel
                  </Button>
                ) : (
                  <Activity className="h-4 w-4 text-[#b8f25a]" />
                )}
              </CardHeader>

              <form onSubmit={handleManualSubmit} className="space-y-4">
                {formError ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-[#e56b6f]/35 bg-[#29171a] px-3 py-2 text-xs text-[#f09ca0]"
                  >
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{formError}</span>
                  </div>
                ) : null}

                <div>
                  <label
                    htmlFor="wk-name"
                    className="mb-1 block text-xs font-medium text-[#98a2b3]"
                  >
                    Workout name
                  </label>
                  <input
                    id="wk-name"
                    type="text"
                    required
                    placeholder="e.g. Home Upper Body Recomp"
                    value={workoutName}
                    onChange={(e) => setWorkoutName(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label
                      htmlFor="wk-date"
                      className="mb-1 block text-xs font-medium text-[#98a2b3]"
                    >
                      Date
                    </label>
                    <input
                      id="wk-date"
                      type="date"
                      required
                      value={workoutDate}
                      onChange={(e) => setWorkoutDateDraft(e.target.value)}
                      className={`${INPUT_CLASS} tabular-nums`}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="wk-duration"
                      className="mb-1 block text-xs font-medium text-[#98a2b3]"
                    >
                      Duration (min)
                    </label>
                    <input
                      id="wk-duration"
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
                    <label
                      htmlFor="wk-env"
                      className="mb-1 block text-xs font-medium text-[#98a2b3]"
                    >
                      Setting
                    </label>
                    <select
                      id="wk-env"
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
                  <label
                    htmlFor="wk-focus"
                    className="mb-1 block text-xs font-medium text-[#98a2b3]"
                  >
                    Focus area
                  </label>
                  <input
                    id="wk-focus"
                    type="text"
                    placeholder="e.g. Chest, Back & Core"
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
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={addExerciseRow}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Exercise
                    </Button>
                  </div>

                  {exercises.map((ex, idx) => (
                    <div
                      key={ex.id}
                      className="grid grid-cols-12 items-end gap-2 rounded-xl border border-[#232830] bg-[#111316] p-2.5"
                    >
                      <div className="col-span-12">
                        <label className="mb-1 block text-[10px] text-[#7b8594]">
                          Exercise #{idx + 1} name
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Tempo Push-Ups"
                          value={ex.name}
                          onChange={(e) =>
                            updateExerciseRow(ex.id, "name", e.target.value)
                          }
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div className="col-span-3">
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
                      <div className="col-span-4">
                        <label className="mb-1 block text-[10px] text-[#7b8594]">
                          Reps
                        </label>
                        <input
                          type="text"
                          placeholder="10–12"
                          value={ex.reps}
                          onChange={(e) =>
                            updateExerciseRow(ex.id, "reps", e.target.value)
                          }
                          className={`${INPUT_CLASS} tabular-nums`}
                        />
                      </div>
                      <div className="col-span-3">
                        <label className="mb-1 block text-[10px] text-[#7b8594]">
                          Weight (kg)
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
                      <div className="col-span-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => removeExerciseRow(ex.id)}
                          aria-label="Remove exercise row"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#727d8d] hover:bg-[#1c2026] hover:text-[#e56b6f] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div>
                  <label
                    htmlFor="wk-notes"
                    className="mb-1 block text-xs font-medium text-[#98a2b3]"
                  >
                    Optional notes
                  </label>
                  <input
                    id="wk-notes"
                    type="text"
                    placeholder="Energy level, progression notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <Button type="submit" variant="primary" className="w-full">
                  <Plus className="h-4 w-4" />
                  {editingWorkoutId ? "Update Workout" : "Save Workout Session"}
                </Button>
              </form>
            </Card>

            <Card className="xl:col-span-7">
              <CardHeader className="mb-4">
                <div>
                  <CardTitle>Workout History</CardTitle>
                  <CardSubtitle>
                    All completed Home and Gym sessions preserved together
                  </CardSubtitle>
                </div>
                <DataOriginBadge origin={workoutOrigin} />
              </CardHeader>

              {effectiveWorkoutEntries.length > 0 ? (
                <div className="space-y-3">
                  {effectiveWorkoutEntries.map((log) => (
                    <div
                      key={log.id}
                      className="rounded-xl border border-[#232830] bg-[#111316] p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-[#f2f4f7]">
                              {log.name}
                            </span>
                            <Badge tone="neutral" className="capitalize">
                              {log.environment}
                            </Badge>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#8b95a5]">
                            <span className="tabular-nums">
                              {formatShortDate(log.date)} ({log.date})
                            </span>
                            <span>·</span>
                            <span className="font-mono text-[#b8f25a] tabular-nums">
                              {log.durationMinutes} min
                            </span>
                            <span>·</span>
                            <span>{log.focusArea}</span>
                          </div>
                        </div>

                        {log.origin === "user" ? (
                          confirmDeleteId === log.id ? (
                            <div className="inline-flex items-center gap-1.5">
                              <Button
                                variant="danger"
                                size="sm"
                                onClick={async () => {
                                  await deleteWorkout(log.id);
                                  setConfirmDeleteId(null);
                                  if (editingWorkoutId === log.id)
                                    resetManualForm();
                                }}
                              >
                                Delete
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setConfirmDeleteId(null)}
                              >
                                Cancel
                              </Button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => startEditWorkout(log)}
                                aria-label={`Edit ${log.name}`}
                                className="rounded-lg p-1.5 text-[#727d8d] hover:bg-[#1c2026] hover:text-[#f2f4f7] cursor-pointer"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(log.id)}
                                aria-label={`Delete ${log.name}`}
                                className="rounded-lg p-1.5 text-[#727d8d] hover:bg-[#1c2026] hover:text-[#e56b6f] cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )
                        ) : null}
                      </div>

                      {log.exercises.length > 0 ? (
                        <div className="mt-3 divide-y divide-[#1d2229] border-t border-[#1d2229] pt-2">
                          {log.exercises.map((ex) => (
                            <div
                              key={ex.id}
                              className="flex items-center justify-between gap-3 py-1.5 text-xs"
                            >
                              <span className="text-[#d0d5dd]">{ex.name}</span>
                              <span className="font-mono text-[11px] text-[#98a2b3] tabular-nums">
                                {ex.sets} × {ex.reps}
                                {ex.weightKg !== null
                                  ? ` @ ${ex.weightKg} kg`
                                  : " · BW"}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={<Dumbbell className="h-5 w-5" />}
                  title="No workouts logged yet"
                  description="Finish a Live Session or log a manual workout to build your personal history."
                />
              )}
            </Card>
          </section>

          <Card>
            <CardHeader className="mb-4 flex-col sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <History className="h-4 w-4 text-[#b8f25a]" />
                  <CardTitle>Exercise History</CardTitle>
                </div>
                <CardSubtitle>
                  Complete searchable log of sets, reps, and weights lifted
                </CardSubtitle>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#667085]" />
                <input
                  type="text"
                  placeholder="Filter exercise or workout..."
                  value={exerciseSearch}
                  onChange={(e) => setExerciseSearch(e.target.value)}
                  className="h-9 w-full rounded-xl border border-[#2a303a] bg-[#101215] pl-8 pr-3 text-xs text-[#f2f4f7] placeholder:text-[#5c6675] focus:border-[#b8f25a]/60 focus:outline-none"
                />
              </div>
            </CardHeader>

            {filteredExerciseHistory.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#232830] text-[#727d8d]">
                      <th className="pb-2.5 font-medium">Date</th>
                      <th className="pb-2.5 font-medium">Exercise</th>
                      <th className="pb-2.5 font-medium">Workout</th>
                      <th className="pb-2.5 font-medium">Sets × Reps</th>
                      <th className="pb-2.5 text-right font-medium">Weight</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1e232a] tabular-nums">
                    {filteredExerciseHistory.map((row, idx) => (
                      <tr key={`${row.workoutId}-${row.exerciseName}-${idx}`}>
                        <td className="py-2.5 text-[#98a2b3]">
                          {formatShortDate(row.date)}
                        </td>
                        <td className="py-2.5 font-medium text-[#f2f4f7]">
                          {row.exerciseName}
                        </td>
                        <td className="py-2.5 text-[#8b95a5]">
                          {row.workoutName}
                        </td>
                        <td className="py-2.5 font-mono text-[#d0d5dd]">
                          {row.sets} × {row.reps}
                        </td>
                        <td className="py-2.5 text-right font-mono text-[#b8f25a]">
                          {row.weightKg !== null
                            ? `${row.weightKg} kg`
                            : "Bodyweight"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState
                icon={<History className="h-5 w-5" />}
                title="No exercise history yet"
                description="Log exercises during workouts to populate your searchable exercise log."
              />
            )}
          </Card>
        </div>
      ) : null}
    </div>
  );
}

export default function WorkoutsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-16 rounded-2xl border border-[#232830] bg-[#15181c]" />
        </div>
      }
    >
      <WorkoutsContent />
    </Suspense>
  );
}
