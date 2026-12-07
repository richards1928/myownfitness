"use client";

import React, { useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Clock,
  Dumbbell,
  Play,
  Search,
  ShieldAlert,
} from "lucide-react";
import {
  Card,
  CardHeader,
  CardSubtitle,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import {
  EXERCISE_CATEGORIES,
  EXERCISE_LIBRARY,
  isExerciseSupportedByEquipment,
} from "@/data/exercise-library";
import { useFitness } from "@/providers/fitness-provider";
import type { ExerciseCategory, LibraryExercise } from "@/types/fitness";

interface ExerciseLibraryPanelProps {
  onStartWithExercise: (exercise: LibraryExercise) => void;
}

export function ExerciseLibraryPanel({
  onStartWithExercise,
}: ExerciseLibraryPanelProps) {
  const { snapshot } = useFitness();
  const ep = snapshot.equipmentProfile;
  const activeEquipment =
    ep.trainingMode === "home" ? ep.homeEquipment : ep.gymEquipment;

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ExerciseCategory | "All">("All");
  const [matchEquipmentOnly, setMatchEquipmentOnly] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return EXERCISE_LIBRARY.filter((ex) => {
      if (category !== "All" && ex.category !== category) return false;
      if (
        matchEquipmentOnly &&
        !isExerciseSupportedByEquipment(ex, activeEquipment)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        ex.name.toLowerCase().includes(q) ||
        ex.category.toLowerCase().includes(q) ||
        ex.primaryMuscle.toLowerCase().includes(q) ||
        ex.equipmentRequired.some((eq) => eq.includes(q))
      );
    });
  }, [query, category, matchEquipmentOnly, activeEquipment]);

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader className="mb-4 flex-col gap-3 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Dumbbell className="h-4 w-4 text-[#b8f25a]" />
              <CardTitle>Exercise Library (12 Muscle Categories)</CardTitle>
              <Badge tone="neutral">{filtered.length} exercises</Badge>
            </div>
            <CardSubtitle>
              Biomechanically accurate execution cues, sets/reps guidance,
              alternatives, and safety notes across Home and Gym equipment.
            </CardSubtitle>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#232830] bg-[#111316] px-3 py-1.5 text-xs text-[#d0d5dd]">
            <input
              type="checkbox"
              checked={matchEquipmentOnly}
              onChange={(e) => setMatchEquipmentOnly(e.target.checked)}
              className="h-3.5 w-3.5 accent-[#b8f25a]"
            />
            <span>
              Available in {ep.trainingMode === "home" ? "Home" : "Gym"} mode
            </span>
          </label>
        </CardHeader>

        <div className="space-y-3">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#667085]" />
            <input
              type="text"
              aria-label="Search exercise library"
              placeholder="Search exercise, muscle, or equipment..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-9 w-full rounded-xl border border-[#2a303a] bg-[#101215] pl-9 pr-3 text-xs text-[#f2f4f7] placeholder:text-[#5c6675] focus:border-[#b8f25a]/60 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(["All", ...EXERCISE_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  category === cat
                    ? "border-[#b8f25a] bg-[#b8f25a] text-[#0b0c0e] font-semibold"
                    : "border-[#232830] bg-[#111316] text-[#98a2b3] hover:text-[#f2f4f7]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((ex) => {
            const expanded = expandedId === ex.id;
            const supported = isExerciseSupportedByEquipment(
              ex,
              activeEquipment
            );

            return (
              <Card key={ex.id} padding="sm" className="flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone="lime">{ex.category}</Badge>
                        <Badge tone="neutral">{ex.difficulty}</Badge>
                        {supported ? (
                          <Badge tone="mint">Equipment ready</Badge>
                        ) : null}
                      </div>
                      <h3 className="mt-2 text-sm font-semibold text-[#f2f4f7]">
                        {ex.name}
                      </h3>
                      <p className="mt-0.5 text-[11px] text-[#8b95a5]">
                        Primary: <strong className="text-[#d0d5dd]">{ex.primaryMuscle}</strong> ·
                        Secondary: {ex.secondaryMuscles.join(", ")}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-[#222730] bg-[#111316] px-3 py-2 text-[11px] text-[#98a2b3] tabular-nums">
                    <span className="font-mono text-[#f2f4f7]">
                      {ex.setsRepsGuidance}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3 text-[#b8f25a]" />
                      Rest {ex.restPeriodSeconds}s
                    </span>
                    <span className="capitalize">
                      Eq:{" "}
                      {ex.equipmentRequired
                        .map((e) => e.replace("_", " "))
                        .join(", ")}
                    </span>
                  </div>

                  {expanded ? (
                    <div className="mt-3 space-y-2.5 border-t border-[#1e232a] pt-3 text-xs">
                      <div>
                        <div className="font-semibold text-[#f2f4f7]">
                          Execution Instructions
                        </div>
                        <ol className="mt-1 list-decimal space-y-1 pl-4 text-[#98a2b3]">
                          {ex.instructions.map((step, i) => (
                            <li key={i}>{step}</li>
                          ))}
                        </ol>
                      </div>
                      <div>
                        <div className="font-semibold text-[#f2f4f7]">
                          Alternatives
                        </div>
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          {ex.alternatives.map((alt) => (
                            <span
                              key={alt}
                              className="rounded-md border border-[#232830] bg-[#111316] px-2 py-0.5 text-[11px] text-[#d0d5dd]"
                            >
                              {alt}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-start gap-2 rounded-xl border border-[#e9b34c]/25 bg-[#e9b34c]/5 p-2.5 text-[11px] text-[#d0d5dd]">
                        <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#e9b34c]" />
                        <span>{ex.safetyConsiderations}</span>
                      </div>
                    </div>
                  ) : null}
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#1e232a] pt-3">
                  <button
                    type="button"
                    onClick={() => setExpandedId(expanded ? null : ex.id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#98a2b3] hover:text-[#f2f4f7] cursor-pointer"
                  >
                    {expanded ? (
                      <>
                        Hide cues <ChevronUp className="h-3.5 w-3.5" />
                      </>
                    ) : (
                      <>
                        Instructions & safety{" "}
                        <ChevronDown className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onStartWithExercise(ex)}
                  >
                    <Play className="h-3 w-3 text-[#b8f25a]" />
                    Train Live
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={<Search className="h-5 w-5" />}
            title="No exercises matched"
            description="Try a broader search term or toggle off the equipment filter."
          />
        </Card>
      )}
    </div>
  );
}
