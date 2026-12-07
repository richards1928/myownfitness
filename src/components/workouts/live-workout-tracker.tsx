"use client";

import React, { useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  Clock,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Timer,
  Trash2,
  XCircle,
} from "lucide-react";
import {
  Card,
  CardHeader,
  CardSubtitle,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/progress-bar";
import { EXERCISE_LIBRARY } from "@/data/exercise-library";
import { parseNumericReps } from "@/lib/services/progressive-overload";
import { useFitness } from "@/providers/fitness-provider";
import { createId } from "@/lib/utils";
import type {
  ExerciseEntry,
  LibraryExercise,
  LiveSetRecord,
  ScheduledWorkoutTemplate,
} from "@/types/fitness";

interface ActiveExerciseBlock {
  id: string;
  name: string;
  restSeconds: number;
  notes: string;
  sets: LiveSetRecord[];
}

function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

interface LiveWorkoutTrackerProps {
  seedTemplate?: ScheduledWorkoutTemplate | null;
  seedExercise?: LibraryExercise | null;
  onSessionSaved: () => void;
}

export function LiveWorkoutTracker({
  seedTemplate,
  seedExercise,
  onSessionSaved,
}: LiveWorkoutTrackerProps) {
  const { snapshot, todayIso, logWorkout } = useFitness();
  const ep = snapshot.equipmentProfile;

  const [sessionActive, setSessionActive] = useState(
    Boolean(seedTemplate || seedExercise)
  );
  const [workoutName, setWorkoutName] = useState(
    seedTemplate?.name ??
      (seedExercise
        ? `${seedExercise.category} Session`
        : `${ep.trainingMode === "home" ? "Home" : "Gym"} Recomp Session`)
  );
  const [focusArea, setFocusArea] = useState(
    seedTemplate?.focusArea ?? seedExercise?.category ?? "Full Body"
  );
  const [sessionNotes, setSessionNotes] = useState("");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [manualDurationMin, setManualDurationMin] = useState("");
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [completedBanner, setCompletedBanner] = useState<string | null>(null);
  const [addExerciseId, setAddExerciseId] = useState(
    EXERCISE_LIBRARY[0]?.id ?? ""
  );

  const [exercises, setExercises] = useState<ActiveExerciseBlock[]>(() => {
    if (seedTemplate && seedTemplate.exercises.length > 0) {
      return seedTemplate.exercises.map((ex) => {
        const defaultReps = parseNumericReps(ex.reps) || 10;
        return {
          id: createId("blk"),
          name: ex.name,
          restSeconds: ex.restSeconds || 75,
          notes: ex.notes ?? "",
          sets: Array.from({ length: Math.max(1, ex.sets) }, () => ({
            id: createId("set"),
            reps: defaultReps,
            weightKg: null,
            completed: false,
          })),
        };
      });
    }
    if (seedExercise) {
      return [
        {
          id: createId("blk"),
          name: seedExercise.name,
          restSeconds: seedExercise.restPeriodSeconds || 75,
          notes: "",
          sets: Array.from({ length: 3 }, () => ({
            id: createId("set"),
            reps: 10,
            weightKg: null,
            completed: false,
          })),
        },
      ];
    }
    return [
      {
        id: createId("blk"),
        name: "Tempo Push-Ups",
        restSeconds: 75,
        notes: "",
        sets: [
          { id: createId("set"), reps: 12, weightKg: null, completed: false },
          { id: createId("set"), reps: 12, weightKg: null, completed: false },
          { id: createId("set"), reps: 12, weightKg: null, completed: false },
        ],
      },
    ];
  });

  // Rest timer state
  const [restPresetSeconds, setRestPresetSeconds] = useState(60);
  const [restRemaining, setRestRemaining] = useState(60);
  const [restRunning, setRestRunning] = useState(false);

  // Elapsed workout timer
  useEffect(() => {
    if (!sessionActive) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [sessionActive]);

  // Rest countdown timer
  useEffect(() => {
    if (!restRunning) return;
    const id = window.setInterval(() => {
      setRestRemaining((prev) => {
        if (prev <= 1) {
          setRestRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [restRunning]);

  function startRestTimer(seconds: number) {
    setRestPresetSeconds(seconds);
    setRestRemaining(seconds);
    setRestRunning(true);
  }

  function startFreshSession() {
    setCompletedBanner(null);
    setElapsedSeconds(0);
    setSessionActive(true);
  }

  function addExerciseFromLibrary() {
    const found = EXERCISE_LIBRARY.find((e) => e.id === addExerciseId);
    if (!found) return;
    setExercises((prev) => [
      ...prev,
      {
        id: createId("blk"),
        name: found.name,
        restSeconds: found.restPeriodSeconds || 75,
        notes: "",
        sets: Array.from({ length: 3 }, () => ({
          id: createId("set"),
          reps: 10,
          weightKg: null,
          completed: false,
        })),
      },
    ]);
  }

  function addSet(blockId: string) {
    setExercises((prev) =>
      prev.map((blk) => {
        if (blk.id !== blockId) return blk;
        const last = blk.sets[blk.sets.length - 1];
        return {
          ...blk,
          sets: [
            ...blk.sets,
            {
              id: createId("set"),
              reps: last?.reps ?? 10,
              weightKg: last?.weightKg ?? null,
              completed: false,
            },
          ],
        };
      })
    );
  }

  function updateSet(
    blockId: string,
    setId: string,
    patch: Partial<LiveSetRecord>,
    autoRestSeconds?: number
  ) {
    setExercises((prev) =>
      prev.map((blk) => {
        if (blk.id !== blockId) return blk;
        return {
          ...blk,
          sets: blk.sets.map((s) =>
            s.id === setId ? { ...s, ...patch } : s
          ),
        };
      })
    );
    if (patch.completed === true && autoRestSeconds && autoRestSeconds > 0) {
      startRestTimer(autoRestSeconds);
    }
  }

  function removeSet(blockId: string, setId: string) {
    setExercises((prev) =>
      prev.map((blk) => {
        if (blk.id !== blockId) return blk;
        return {
          ...blk,
          sets: blk.sets.length > 1
            ? blk.sets.filter((s) => s.id !== setId)
            : blk.sets,
        };
      })
    );
  }

  function removeBlock(blockId: string) {
    setExercises((prev) => prev.filter((blk) => blk.id !== blockId));
  }

  const totalSetsCount = exercises.reduce((sum, b) => sum + b.sets.length, 0);
  const completedSetsCount = exercises.reduce(
    (sum, b) => sum + b.sets.filter((s) => s.completed).length,
    0
  );

  async function handleFinishAndSave() {
    const durationMinutes =
      manualDurationMin.trim() !== ""
        ? Math.max(1, Math.round(Number(manualDurationMin)))
        : Math.max(1, Math.round(elapsedSeconds / 60) || 15);

    const mappedExercises: ExerciseEntry[] = exercises
      .filter((blk) => blk.name.trim().length > 0)
      .map((blk) => {
        const done = blk.sets.filter((s) => s.completed);
        const sourceSets = done.length > 0 ? done : blk.sets;
        const topWeightCandidates = sourceSets
          .map((s) => s.weightKg)
          .filter((w): w is number => w !== null && w > 0);
        const topWeight =
          topWeightCandidates.length > 0
            ? Math.max(...topWeightCandidates)
            : null;
        const avgReps = Math.round(
          sourceSets.reduce((sum, s) => sum + s.reps, 0) /
            Math.max(1, sourceSets.length)
        );

        return {
          id: createId("ex"),
          name: blk.name.trim(),
          sets: sourceSets.length,
          reps: String(avgReps),
          weightKg: topWeight,
          restSeconds: blk.restSeconds,
          completedSets: blk.sets,
          notes: blk.notes.trim() || undefined,
        };
      });

    await logWorkout({
      name: workoutName.trim() || "Live Workout Session",
      date: todayIso,
      environment: ep.trainingMode,
      durationMinutes,
      focusArea: focusArea.trim() || "Strength Training",
      exercises: mappedExercises,
      notes: sessionNotes.trim() || undefined,
    });

    setSessionActive(false);
    setRestRunning(false);
    setCompletedBanner(
      `Saved "${workoutName}" (${durationMinutes} min, ${completedSetsCount}/${totalSetsCount} sets completed) to your workout history.`
    );
    onSessionSaved();
  }

  function handleCancelSession() {
    setSessionActive(false);
    setRestRunning(false);
    setElapsedSeconds(0);
    setConfirmCancel(false);
  }

  const restPct =
    restPresetSeconds > 0
      ? Math.round(
          ((restPresetSeconds - restRemaining) / restPresetSeconds) * 100
        )
      : 100;

  return (
    <div className="space-y-5">
      {completedBanner ? (
        <div className="flex items-center gap-2 rounded-xl border border-[#b8f25a]/30 bg-[#b8f25a]/10 px-4 py-3 text-xs text-[#b8f25a]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{completedBanner}</span>
        </div>
      ) : null}

      {!sessionActive ? (
        <Card>
          <CardHeader className="mb-4">
            <div>
              <CardTitle>Interactive Live Workout Session</CardTitle>
              <CardSubtitle>
                Track live sets, reps, weights, notes, elapsed duration, and
                built-in rest timer. Completed sessions save directly to your
                workout history & progressive overload log.
              </CardSubtitle>
            </div>
            <Badge tone="lime">
              {ep.trainingMode === "home" ? "Home Mode" : "Gym Mode"}
            </Badge>
          </CardHeader>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="live-title-pre"
                className="mb-1 block text-xs text-[#98a2b3]"
              >
                Session title
              </label>
              <input
                id="live-title-pre"
                type="text"
                value={workoutName}
                onChange={(e) => setWorkoutName(e.target.value)}
                className="w-full rounded-xl border border-[#2a303a] bg-[#101215] px-3 py-2 text-sm text-[#f2f4f7] focus:border-[#b8f25a]/60 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="live-focus-pre"
                className="mb-1 block text-xs text-[#98a2b3]"
              >
                Focus area
              </label>
              <input
                id="live-focus-pre"
                type="text"
                value={focusArea}
                onChange={(e) => setFocusArea(e.target.value)}
                className="w-full rounded-xl border border-[#2a303a] bg-[#101215] px-3 py-2 text-sm text-[#f2f4f7] focus:border-[#b8f25a]/60 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <Button variant="primary" onClick={startFreshSession}>
              <Play className="h-4 w-4" />
              Start Live Workout
            </Button>
          </div>
        </Card>
      ) : (
        <>
          {/* Live Session Header & Interactive Rest Timer */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="lime">Live Session</Badge>
                    <Badge tone="neutral">
                      {completedSetsCount} / {totalSetsCount} sets done
                    </Badge>
                  </div>
                  <input
                    type="text"
                    aria-label="Active workout name"
                    value={workoutName}
                    onChange={(e) => setWorkoutName(e.target.value)}
                    className="mt-2 w-full bg-transparent text-lg font-semibold text-[#f2f4f7] focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-2 rounded-xl border border-[#232830] bg-[#111316] px-3.5 py-2">
                  <Clock className="h-4 w-4 text-[#b8f25a]" />
                  <span className="font-mono text-base font-semibold text-[#f2f4f7] tabular-nums">
                    {formatClock(elapsedSeconds)}
                  </span>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="live-manual-dur"
                    className="mb-1 block text-[11px] text-[#8b95a5]"
                  >
                    Override saved duration (min, optional)
                  </label>
                  <input
                    id="live-manual-dur"
                    type="number"
                    min="1"
                    max="240"
                    placeholder="Auto from timer"
                    value={manualDurationMin}
                    onChange={(e) => setManualDurationMin(e.target.value)}
                    className="w-full rounded-xl border border-[#2a303a] bg-[#101215] px-3 py-1.5 text-xs text-[#f2f4f7] tabular-nums"
                  />
                </div>
                <div>
                  <label
                    htmlFor="live-notes"
                    className="mb-1 block text-[11px] text-[#8b95a5]"
                  >
                    Session notes
                  </label>
                  <input
                    id="live-notes"
                    type="text"
                    placeholder="Energy, form notes..."
                    value={sessionNotes}
                    onChange={(e) => setSessionNotes(e.target.value)}
                    className="w-full rounded-xl border border-[#2a303a] bg-[#101215] px-3 py-1.5 text-xs text-[#f2f4f7]"
                  />
                </div>
              </div>
            </Card>

            {/* Built-in Rest Timer */}
            <Card className="lg:col-span-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Timer className="h-4 w-4 text-[#b8f25a]" />
                  <span className="text-xs font-semibold text-[#f2f4f7]">
                    Rest Timer
                  </span>
                </div>
                <Badge tone={restRemaining === 0 ? "lime" : "neutral"}>
                  {restRemaining === 0
                    ? "Rest complete"
                    : restRunning
                      ? "Counting down"
                      : "Ready"}
                </Badge>
              </div>

              <div className="mt-3 flex items-center justify-between gap-3">
                <span className="font-mono text-3xl font-semibold text-[#b8f25a] tabular-nums">
                  {formatClock(restRemaining)}
                </span>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant={restRunning ? "secondary" : "primary"}
                    size="sm"
                    onClick={() => setRestRunning((r) => !r)}
                  >
                    {restRunning ? (
                      <>
                        <Pause className="h-3.5 w-3.5" />
                        Pause
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" />
                        Start
                      </>
                    )}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setRestRunning(false);
                      setRestRemaining(restPresetSeconds);
                    }}
                    aria-label="Reset rest timer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              <ProgressBar value={restPct} tone="lime" size="sm" className="mt-3" />

              <div className="mt-3 flex flex-wrap gap-1.5">
                {[30, 60, 90, 120].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => startRestTimer(sec)}
                    className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] cursor-pointer ${
                      restPresetSeconds === sec
                        ? "border-[#b8f25a]/60 bg-[#b8f25a]/10 text-[#b8f25a]"
                        : "border-[#232830] bg-[#111316] text-[#98a2b3] hover:text-[#f2f4f7]"
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </Card>
          </div>

          {/* Exercise Blocks */}
          <div className="space-y-4">
            {exercises.map((blk) => (
              <Card key={blk.id} padding="sm">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[#f2f4f7]">
                      {blk.name}
                    </h3>
                    <span className="text-[11px] text-[#7b8594]">
                      Target rest {blk.restSeconds}s · checking a set starts
                      rest timer
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => addSet(blk.id)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Set
                    </Button>
                    <button
                      type="button"
                      onClick={() => removeBlock(blk.id)}
                      aria-label={`Remove ${blk.name}`}
                      className="rounded-lg p-1.5 text-[#727d8d] hover:bg-[#1c2026] hover:text-[#e56b6f] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="grid grid-cols-12 gap-2 px-2 text-[10px] font-medium uppercase tracking-wider text-[#6d7787]">
                    <span className="col-span-2">Set</span>
                    <span className="col-span-3">Weight (kg)</span>
                    <span className="col-span-3">Reps</span>
                    <span className="col-span-2 text-center">Done</span>
                    <span className="col-span-2 text-right">Remove</span>
                  </div>

                  {blk.sets.map((setItem, sIdx) => (
                    <div
                      key={setItem.id}
                      className={`grid grid-cols-12 items-center gap-2 rounded-xl border px-2 py-2 ${
                        setItem.completed
                          ? "border-[#b8f25a]/35 bg-[#b8f25a]/5"
                          : "border-[#222730] bg-[#111316]"
                      }`}
                    >
                      <span className="col-span-2 font-mono text-xs font-semibold text-[#98a2b3] tabular-nums">
                        #{sIdx + 1}
                      </span>
                      <div className="col-span-3">
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          aria-label={`${blk.name} set ${sIdx + 1} weight`}
                          placeholder="BW"
                          value={setItem.weightKg ?? ""}
                          onChange={(e) =>
                            updateSet(blk.id, setItem.id, {
                              weightKg:
                                e.target.value.trim() !== ""
                                  ? Number(e.target.value)
                                  : null,
                            })
                          }
                          className="w-full rounded-lg border border-[#2a303a] bg-[#0e1013] px-2 py-1 text-xs text-[#f2f4f7] tabular-nums"
                        />
                      </div>
                      <div className="col-span-3">
                        <input
                          type="number"
                          min="1"
                          aria-label={`${blk.name} set ${sIdx + 1} reps`}
                          value={setItem.reps}
                          onChange={(e) =>
                            updateSet(blk.id, setItem.id, {
                              reps: Math.max(1, Number(e.target.value) || 1),
                            })
                          }
                          className="w-full rounded-lg border border-[#2a303a] bg-[#0e1013] px-2 py-1 text-xs text-[#f2f4f7] tabular-nums"
                        />
                      </div>
                      <div className="col-span-2 flex justify-center">
                        <button
                          type="button"
                          aria-label={`Complete ${blk.name} set ${sIdx + 1}`}
                          onClick={() =>
                            updateSet(
                              blk.id,
                              setItem.id,
                              { completed: !setItem.completed },
                              !setItem.completed ? blk.restSeconds : undefined
                            )
                          }
                          className={`flex h-7 w-7 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                            setItem.completed
                              ? "border-[#b8f25a] bg-[#b8f25a] text-[#0b0c0e]"
                              : "border-[#394250] bg-[#15181c] text-[#727d8d] hover:border-[#b8f25a]/60"
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="col-span-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => removeSet(blk.id, setItem.id)}
                          aria-label={`Remove set ${sIdx + 1}`}
                          className="rounded-lg p-1 text-[#667085] hover:text-[#e56b6f] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <input
                  type="text"
                  placeholder="Exercise notes (tempo, form cues, perceived effort)..."
                  value={blk.notes}
                  onChange={(e) =>
                    setExercises((prev) =>
                      prev.map((item) =>
                        item.id === blk.id
                          ? { ...item, notes: e.target.value }
                          : item
                      )
                    )
                  }
                  className="mt-3 w-full rounded-xl border border-[#232830] bg-[#101215] px-3 py-1.5 text-xs text-[#f2f4f7] placeholder:text-[#5c6675] focus:outline-none"
                />
              </Card>
            ))}
          </div>

          {/* Add Exercise & Finish/Cancel Footer */}
          <Card padding="sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-1 flex-wrap items-center gap-2">
                <select
                  aria-label="Select exercise to add"
                  value={addExerciseId}
                  onChange={(e) => setAddExerciseId(e.target.value)}
                  className="h-9 flex-1 rounded-xl border border-[#2a303a] bg-[#101215] px-3 text-xs text-[#f2f4f7] sm:max-w-xs"
                >
                  {EXERCISE_LIBRARY.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.category} · {ex.name}
                    </option>
                  ))}
                </select>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={addExerciseFromLibrary}
                >
                  <Plus className="h-3.5 w-3.5 text-[#b8f25a]" />
                  Add Exercise
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {confirmCancel ? (
                  <>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={handleCancelSession}
                    >
                      Confirm Cancel
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setConfirmCancel(false)}
                    >
                      Keep Training
                    </Button>
                  </>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmCancel(true)}
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Cancel
                  </Button>
                )}

                <Button
                  variant="primary"
                  onClick={handleFinishAndSave}
                  disabled={exercises.length === 0}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Finish & Save Workout
                </Button>
              </div>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
