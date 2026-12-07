"use client";

import React, { useState } from "react";
import {
  ArrowRightLeft,
  Bookmark,
  Calendar,
  Coffee,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import {
  Card,
  CardHeader,
  CardSubtitle,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { buildSingleDayFromLibrary } from "@/lib/services/workout-builder";
import { useFitness } from "@/providers/fitness-provider";
import { createId, formatShortDate } from "@/lib/utils";
import type {
  ScheduledWorkoutExercise,
  ScheduledWorkoutTemplate,
  WeeklyWorkoutDay,
} from "@/types/fitness";

interface WeeklyPlannerPanelProps {
  onStartLiveWorkout: (template: ScheduledWorkoutTemplate) => void;
  onGoToGenerator: () => void;
}

export function WeeklyPlannerPanel({
  onStartLiveWorkout,
  onGoToGenerator,
}: WeeklyPlannerPanelProps) {
  const {
    snapshot,
    saveWeeklySchedule,
    saveWorkoutTemplate,
    deleteWorkoutTemplate,
  } = useFitness();

  const days = snapshot.weeklySchedule;
  const ep = snapshot.equipmentProfile;

  const [editingDayIndex, setEditingDayIndex] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editFocus, setEditFocus] = useState("");
  const [editExercises, setEditExercises] = useState<
    ScheduledWorkoutExercise[]
  >([]);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const scheduledCount = days.filter((d) => !d.isRestDay && d.workout).length;

  async function handleMoveDay(fromIndex: number, toIndex: number) {
    if (fromIndex === toIndex) return;
    const next = days.map((d) => ({ ...d }));
    const fromDay = next[fromIndex];
    const toDay = next[toIndex];
    if (!fromDay || !toDay) return;

    const tempWorkout = toDay.workout;
    const tempRest = toDay.isRestDay;
    toDay.workout = fromDay.workout;
    toDay.isRestDay = fromDay.isRestDay;
    fromDay.workout = tempWorkout;
    fromDay.isRestDay = tempRest;

    await saveWeeklySchedule(next);
  }

  async function handleToggleRestDay(dayIndex: number) {
    const next = days.map((d, idx) => {
      if (idx !== dayIndex) return d;
      if (!d.isRestDay) {
        return { ...d, isRestDay: true, workout: null };
      }
      const generated = buildSingleDayFromLibrary(
        ep,
        `${ep.trainingMode === "home" ? "Home" : "Gym"} Recomp Session`,
        "Full Body Strength",
        ["Chest", "Back", "Quadriceps", "Abs"],
        dayIndex
      );
      return { ...d, isRestDay: false, workout: generated };
    });
    await saveWeeklySchedule(next);
  }

  async function handleRegenerateDay(dayIndex: number) {
    const target = days[dayIndex];
    if (!target) return;
    const regenerated = buildSingleDayFromLibrary(
      ep,
      target.workout?.name || `${target.dayName} Recomp Session`,
      target.workout?.focusArea || "Balanced Recomposition",
      ["Chest", "Back", "Shoulders", "Quadriceps", "Glutes", "Abs"],
      Math.floor(Date.now() / 1000) + dayIndex
    );
    const next = days.map((d, idx) =>
      idx === dayIndex ? { ...d, isRestDay: false, workout: regenerated } : d
    );
    await saveWeeklySchedule(next);
  }

  function openEditModal(day: WeeklyWorkoutDay) {
    setEditingDayIndex(day.dayIndex);
    setEditName(day.workout?.name ?? `${day.dayName} Session`);
    setEditFocus(day.workout?.focusArea ?? "Full Body");
    setEditExercises(
      day.workout?.exercises.length
        ? day.workout.exercises.map((e) => ({ ...e }))
        : [
            {
              id: createId("swe"),
              name: "Tempo Push-Ups",
              category: "Chest",
              sets: 3,
              reps: "10–12",
              restSeconds: 75,
            },
          ]
    );
  }

  async function handleSaveEditedDay(e: React.FormEvent) {
    e.preventDefault();
    if (editingDayIndex === null) return;
    const existing = days[editingDayIndex]?.workout;
    const updatedWorkout: ScheduledWorkoutTemplate = {
      id: existing?.id ?? createId("swt"),
      name: editName.trim() || "Custom Workout",
      environment: ep.trainingMode,
      focusArea: editFocus.trim() || "Full Body",
      estimatedMinutes: existing?.estimatedMinutes ?? ep.sessionDurationMinutes,
      warmup: existing?.warmup ?? ["5 min dynamic warm-up"],
      exercises: editExercises.filter((ex) => ex.name.trim().length > 0),
      cooldown: existing?.cooldown ?? ["3 min stretching cooldown"],
    };

    const next = days.map((d, idx) =>
      idx === editingDayIndex
        ? { ...d, isRestDay: false, workout: updatedWorkout }
        : d
    );
    await saveWeeklySchedule(next);
    setEditingDayIndex(null);
  }

  async function handleSaveCalendarAsTemplate() {
    const activeCount = Math.max(
      3,
      Math.min(6, scheduledCount || ep.daysPerWeek)
    ) as 3 | 4 | 5 | 6;
    await saveWorkoutTemplate({
      id: createId("tpl"),
      title: `My ${scheduledCount}-Day ${ep.trainingMode === "home" ? "Home" : "Gym"} Calendar`,
      environment: ep.trainingMode,
      daysPerWeek: activeCount,
      origin: "library",
      providerLabel: "Saved Weekly Schedule",
      createdAt: new Date().toISOString(),
      days,
    });
    setSavedNotice("Weekly schedule saved to templates.");
    setTimeout(() => setSavedNotice(null), 2500);
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="mb-4 flex-col gap-3 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Calendar className="h-4 w-4 text-[#b8f25a]" />
              <CardTitle>Weekly Workout Calendar</CardTitle>
              <Badge tone="lime">{scheduledCount} training days</Badge>
              <Badge tone="neutral">{7 - scheduledCount} rest days</Badge>
            </div>
            <CardSubtitle>
              Move sessions between days, toggle rest days, edit exercises,
              regenerate any day, or launch a live workout directly.
            </CardSubtitle>
          </div>

          <div className="flex flex-wrap gap-2">
            {savedNotice ? <Badge tone="lime">{savedNotice}</Badge> : null}
            <Button
              variant="secondary"
              size="sm"
              onClick={handleSaveCalendarAsTemplate}
              disabled={scheduledCount === 0}
            >
              <Bookmark className="h-3.5 w-3.5 text-[#b8f25a]" />
              Save Template
            </Button>
            <Button variant="primary" size="sm" onClick={onGoToGenerator}>
              Generate Routine
            </Button>
          </div>
        </CardHeader>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {days.map((day) => (
            <div
              key={day.dayIndex}
              className={`flex flex-col justify-between rounded-2xl border p-4 ${
                day.isRestDay || !day.workout
                  ? "border-[#20252d] bg-[#111316]"
                  : "border-[#2a323e] bg-[#15181c]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[#b8f25a]">
                    {day.dayName}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <label className="sr-only" htmlFor={`move-${day.dayIndex}`}>
                      Move {day.dayName} workout
                    </label>
                    <select
                      id={`move-${day.dayIndex}`}
                      aria-label={`Move ${day.dayName} workout`}
                      value={day.dayIndex}
                      onChange={(e) =>
                        handleMoveDay(day.dayIndex, Number(e.target.value))
                      }
                      className="rounded-lg border border-[#262c36] bg-[#101215] px-2 py-1 text-[10px] text-[#98a2b3] focus:outline-none"
                    >
                      {days.map((target) => (
                        <option key={target.dayIndex} value={target.dayIndex}>
                          {target.dayIndex === day.dayIndex
                            ? "Move day..."
                            : `Swap → ${target.dayName.slice(0, 3)}`}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {day.isRestDay || !day.workout ? (
                  <div className="my-5 flex flex-col items-center justify-center rounded-xl border border-dashed border-[#262c36] py-5 text-center">
                    <Coffee className="mb-1.5 h-4 w-4 text-[#667085]" />
                    <div className="text-xs font-medium text-[#98a2b3]">
                      Rest & Recovery Day
                    </div>
                    <p className="mt-0.5 text-[10px] text-[#667085]">
                      Walking, mobility & hydration
                    </p>
                  </div>
                ) : (
                  <div className="mt-2.5">
                    <h3 className="text-sm font-semibold text-[#f2f4f7]">
                      {day.workout.name}
                    </h3>
                    <p className="mt-0.5 text-[11px] text-[#8b95a5]">
                      {day.workout.focusArea} · ~{day.workout.estimatedMinutes}{" "}
                      min
                    </p>
                    <ul className="mt-3 space-y-1 border-t border-[#1e232a] pt-2.5 text-xs">
                      {day.workout.exercises.map((ex) => (
                        <li
                          key={ex.id}
                          className="flex items-center justify-between gap-2 text-[#d0d5dd]"
                        >
                          <span className="truncate">{ex.name}</span>
                          <span className="shrink-0 font-mono text-[10px] text-[#8b95a5] tabular-nums">
                            {ex.sets}×{ex.reps}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-1.5 border-t border-[#1e232a] pt-3">
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleToggleRestDay(day.dayIndex)}
                  >
                    <ArrowRightLeft className="h-3 w-3" />
                    {day.isRestDay ? "Add Workout" : "Set Rest"}
                  </Button>
                  {!day.isRestDay && day.workout ? (
                    <>
                      <button
                        type="button"
                        onClick={() => openEditModal(day)}
                        aria-label={`Edit ${day.dayName} workout`}
                        className="rounded-lg p-1.5 text-[#8b95a5] hover:bg-[#1c2026] hover:text-[#f2f4f7] cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRegenerateDay(day.dayIndex)}
                        aria-label={`Regenerate ${day.dayName} workout`}
                        className="rounded-lg p-1.5 text-[#8b95a5] hover:bg-[#1c2026] hover:text-[#b8f25a] cursor-pointer"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                      </button>
                    </>
                  ) : null}
                </div>

                {!day.isRestDay && day.workout ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => onStartLiveWorkout(day.workout!)}
                  >
                    <Play className="h-3 w-3" />
                    Start
                  </Button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Saved Workout Templates */}
      <Card>
        <CardHeader className="mb-4">
          <div>
            <CardTitle>Saved Workout Templates</CardTitle>
            <CardSubtitle>
              Load any saved weekly routine back into your calendar
            </CardSubtitle>
          </div>
          <Badge tone="neutral">
            {snapshot.savedWorkoutTemplates.length} saved
          </Badge>
        </CardHeader>

        {snapshot.savedWorkoutTemplates.length > 0 ? (
          <div className="divide-y divide-[#1e232a]">
            {snapshot.savedWorkoutTemplates.map((tpl) => (
              <div
                key={tpl.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[#f2f4f7]">
                      {tpl.title}
                    </span>
                    <Badge tone="neutral" className="uppercase">
                      {tpl.environment}
                    </Badge>
                    <span className="text-[#727d8d]">
                      {formatShortDate(tpl.createdAt.slice(0, 10))}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#8b95a5]">
                    {tpl.providerLabel}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => saveWeeklySchedule(tpl.days)}
                  >
                    Load into Calendar
                  </Button>
                  <button
                    type="button"
                    onClick={() => deleteWorkoutTemplate(tpl.id)}
                    aria-label={`Delete template ${tpl.title}`}
                    className="rounded-lg p-1.5 text-[#727d8d] hover:bg-[#1c2026] hover:text-[#e56b6f] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Bookmark className="h-5 w-5" />}
            title="No saved templates yet"
            description="Generate a routine or save your current weekly calendar to reuse it later."
          />
        )}
      </Card>

      {/* Edit Day Modal */}
      <Modal
        open={editingDayIndex !== null}
        onClose={() => setEditingDayIndex(null)}
        title={`Edit ${editingDayIndex !== null ? days[editingDayIndex]?.dayName : ""} Routine`}
        description="Customize exercises, sets, reps, and rest intervals."
      >
        <form onSubmit={handleSaveEditedDay} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="edit-day-name"
                className="mb-1 block text-xs text-[#98a2b3]"
              >
                Workout title
              </label>
              <input
                id="edit-day-name"
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full rounded-xl border border-[#2a303a] bg-[#101215] px-3 py-2 text-sm text-[#f2f4f7] focus:border-[#b8f25a]/60 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="edit-day-focus"
                className="mb-1 block text-xs text-[#98a2b3]"
              >
                Focus area
              </label>
              <input
                id="edit-day-focus"
                type="text"
                value={editFocus}
                onChange={(e) => setEditFocus(e.target.value)}
                className="w-full rounded-xl border border-[#2a303a] bg-[#101215] px-3 py-2 text-sm text-[#f2f4f7] focus:border-[#b8f25a]/60 focus:outline-none"
              />
            </div>
          </div>

          <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
            {editExercises.map((ex, idx) => (
              <div
                key={ex.id}
                className="grid grid-cols-12 items-center gap-2 rounded-xl border border-[#232830] bg-[#111316] p-2"
              >
                <input
                  type="text"
                  value={ex.name}
                  onChange={(e) =>
                    setEditExercises((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, name: e.target.value } : item
                      )
                    )
                  }
                  className="col-span-6 rounded-lg border border-[#2a303a] bg-[#101215] px-2.5 py-1.5 text-xs text-[#f2f4f7]"
                />
                <input
                  type="number"
                  min="1"
                  value={ex.sets}
                  onChange={(e) =>
                    setEditExercises((prev) =>
                      prev.map((item, i) =>
                        i === idx
                          ? { ...item, sets: Number(e.target.value) || 1 }
                          : item
                      )
                    )
                  }
                  className="col-span-2 rounded-lg border border-[#2a303a] bg-[#101215] px-2 py-1.5 text-xs text-[#f2f4f7] tabular-nums"
                />
                <input
                  type="text"
                  value={ex.reps}
                  onChange={(e) =>
                    setEditExercises((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, reps: e.target.value } : item
                      )
                    )
                  }
                  className="col-span-3 rounded-lg border border-[#2a303a] bg-[#101215] px-2 py-1.5 text-xs text-[#f2f4f7] tabular-nums"
                />
                <button
                  type="button"
                  onClick={() =>
                    setEditExercises((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="col-span-1 text-[#727d8d] hover:text-[#e56b6f] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              setEditExercises((prev) => [
                ...prev,
                {
                  id: createId("swe"),
                  name: "",
                  category: "Chest",
                  sets: 3,
                  reps: "10–12",
                  restSeconds: 75,
                },
              ])
            }
          >
            <Plus className="h-3.5 w-3.5" />
            Add Exercise
          </Button>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setEditingDayIndex(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Routine
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
