"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Bookmark,
  CalendarCheck,
  CheckCircle2,
  Database,
  Sparkles,
} from "lucide-react";
import {
  Card,
  CardHeader,
  CardSubtitle,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { buildLibraryWeeklyRoutine } from "@/lib/services/workout-builder";
import { useFitness } from "@/providers/fitness-provider";
import type {
  AiProviderStatus,
  SavedWorkoutTemplate,
} from "@/types/fitness";

export function AiWorkoutGeneratorPanel({
  onAppliedToPlanner,
}: {
  onAppliedToPlanner: () => void;
}) {
  const {
    snapshot,
    saveEquipmentProfile,
    saveWeeklySchedule,
    saveWorkoutTemplate,
  } = useFitness();
  const ep = snapshot.equipmentProfile;

  const [providerStatus, setProviderStatus] =
    useState<AiProviderStatus | null>(null);
  const [daysPerWeek, setDaysPerWeek] = useState<3 | 4 | 5 | 6>(ep.daysPerWeek);
  const [duration, setDuration] = useState<number>(ep.sessionDurationMinutes);
  const [generated, setGenerated] = useState<SavedWorkoutTemplate | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    fetch("/api/workout-plan", { method: "GET" })
      .then((res) => res.json() as Promise<AiProviderStatus>)
      .then((data) => {
        if (mounted) setProviderStatus(data);
      })
      .catch(() => {
        if (mounted) {
          setProviderStatus({
            available: false,
            provider: null,
            providerLabel: "Unavailable",
            model: null,
            reason: "Unable to reach /api/workout-plan.",
          });
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  async function handleGenerateAi() {
    setError(null);
    setNotice(null);
    setLoadingAi(true);
    try {
      const updatedProfile = {
        ...ep,
        daysPerWeek,
        sessionDurationMinutes: duration,
      };
      await saveEquipmentProfile(updatedProfile);

      const res = await fetch("/api/workout-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "generate_plan",
          equipmentProfile: updatedProfile,
          userGoal: snapshot.profile.primaryGoal,
          latestRecovery: snapshot.recoveryLogs[0] ?? null,
        }),
      });
      const data = (await res.json()) as {
        template?: SavedWorkoutTemplate;
        error?: string;
      };
      if (!res.ok || !data.template) {
        throw new Error(
          data.error ||
            "AI workout provider is unavailable. No fabricated AI plan was generated."
        );
      }
      setGenerated(data.template);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to generate AI routine."
      );
    } finally {
      setLoadingAi(false);
    }
  }

  async function handleBuildLibraryRoutine() {
    setError(null);
    setNotice(null);
    const updatedProfile = {
      ...ep,
      daysPerWeek,
      sessionDurationMinutes: duration,
    };
    await saveEquipmentProfile(updatedProfile);
    const routine = buildLibraryWeeklyRoutine(updatedProfile);
    setGenerated(routine);
  }

  async function handleApplyToWeeklyCalendar() {
    if (!generated) return;
    await saveWeeklySchedule(generated.days);
    await saveWorkoutTemplate(generated);
    setNotice("Routine saved and applied to your Weekly Workout Planner.");
    onAppliedToPlanner();
  }

  async function handleSaveTemplateOnly() {
    if (!generated) return;
    await saveWorkoutTemplate(generated);
    setNotice("Routine saved to your Saved Workout Templates.");
  }

  const activeEqCount =
    ep.trainingMode === "home"
      ? ep.homeEquipment.length + ep.customEquipment.length
      : ep.gymEquipment.length + ep.customEquipment.length;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="mb-4 flex-col gap-3 sm:flex-row sm:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#b8f25a]" />
              <CardTitle>AI & Equipment-Matched Workout Generator</CardTitle>
              {providerStatus === null ? (
                <Badge tone="neutral">Checking AI...</Badge>
              ) : providerStatus.available ? (
                <Badge tone="lime">
                  {providerStatus.providerLabel} · {providerStatus.model}
                </Badge>
              ) : (
                <Badge tone="amber">AI Provider Unavailable</Badge>
              )}
            </div>
            <CardSubtitle>
              Mode: <strong className="text-[#f2f4f7]">{ep.trainingMode.toUpperCase()}</strong> ·{" "}
              {activeEqCount} equipment items · {ep.experienceLevel} experience.
              Includes warm-up, balanced working sets, rest periods, and
              cooldown.
            </CardSubtitle>
          </div>
        </CardHeader>

        {providerStatus && !providerStatus.available ? (
          <div
            role="status"
            className="mb-4 flex items-start gap-3 rounded-xl border border-[#e9b34c]/30 bg-[#e9b34c]/5 p-3.5 text-xs"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#e9b34c]" />
            <div>
              <div className="font-semibold text-[#f2f4f7]">
                External AI Workout Provider Not Configured
              </div>
              <p className="mt-0.5 leading-relaxed text-[#98a2b3]">
                {providerStatus.reason}
              </p>
            </div>
          </div>
        ) : null}

        {error ? (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-xl border border-[#e56b6f]/35 bg-[#29171a] p-3 text-xs text-[#f09ca0]"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        {notice ? (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-[#b8f25a]/30 bg-[#b8f25a]/10 p-3 text-xs text-[#b8f25a]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{notice}</span>
          </div>
        ) : null}

        {/* Split & Duration Controls */}
        <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <span className="mb-1.5 block text-xs font-medium text-[#98a2b3]">
              Routine frequency (days / week)
            </span>
            <div className="grid grid-cols-4 gap-2">
              {([3, 4, 5, 6] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDaysPerWeek(d)}
                  className={`rounded-xl border py-2 text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                    daysPerWeek === d
                      ? "border-[#b8f25a] bg-[#b8f25a]/15 text-[#b8f25a]"
                      : "border-[#232830] bg-[#111316] text-[#98a2b3] hover:text-[#f2f4f7]"
                  }`}
                >
                  {d}-Day
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-medium text-[#98a2b3]">
              Session duration
            </span>
            <div className="grid grid-cols-4 gap-2">
              {[30, 45, 60, 75].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setDuration(mins)}
                  className={`rounded-xl border py-2 text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                    duration === mins
                      ? "border-[#b8f25a] bg-[#b8f25a]/15 text-[#b8f25a]"
                      : "border-[#232830] bg-[#111316] text-[#98a2b3] hover:text-[#f2f4f7]"
                  }`}
                >
                  {mins}m
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Button
            variant="primary"
            onClick={handleGenerateAi}
            disabled={loadingAi}
          >
            <Sparkles className="h-4 w-4" />
            {loadingAi ? "Generating AI Split..." : `Generate ${daysPerWeek}-Day AI Routine`}
          </Button>
          <Button variant="secondary" onClick={handleBuildLibraryRoutine}>
            <Database className="h-4 w-4 text-[#4cd4a9]" />
            Build {daysPerWeek}-Day Equipment-Matched Routine
          </Button>
        </div>
      </Card>

      {/* Generated Routine Preview */}
      {generated ? (
        <Card className="border-[#b8f25a]/25">
          <CardHeader className="mb-4 flex-col gap-3 sm:flex-row sm:items-start">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle>{generated.title}</CardTitle>
                <Badge tone={generated.origin === "ai" ? "lime" : "mint"}>
                  {generated.providerLabel}
                </Badge>
              </div>
              <CardSubtitle>{generated.notes}</CardSubtitle>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={handleSaveTemplateOnly}
              >
                <Bookmark className="h-3.5 w-3.5" />
                Save Template
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleApplyToWeeklyCalendar}
              >
                <CalendarCheck className="h-3.5 w-3.5" />
                Apply to Weekly Planner
              </Button>
            </div>
          </CardHeader>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {generated.days
              .filter((d) => !d.isRestDay && d.workout)
              .map((day) => {
                const w = day.workout!;
                return (
                  <div
                    key={day.dayIndex}
                    className="rounded-xl border border-[#232830] bg-[#111316] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <Badge tone="lime">{day.dayName}</Badge>
                        <h3 className="mt-1.5 text-sm font-semibold text-[#f2f4f7]">
                          {w.name}
                        </h3>
                        <p className="text-[11px] text-[#8b95a5]">
                          {w.focusArea} · ~{w.estimatedMinutes} min
                        </p>
                      </div>
                    </div>

                    {w.warmup.length > 0 ? (
                      <div className="mt-3 text-[11px] text-[#7b8594]">
                        <strong className="text-[#98a2b3]">Warm-up:</strong>{" "}
                        {w.warmup.join(" · ")}
                      </div>
                    ) : null}

                    <div className="mt-3 divide-y divide-[#1e232a] border-y border-[#1e232a]">
                      {w.exercises.map((ex) => (
                        <div
                          key={ex.id}
                          className="flex items-center justify-between gap-2 py-2 text-xs"
                        >
                          <span className="text-[#e4e7ec]">{ex.name}</span>
                          <span className="font-mono text-[11px] text-[#98a2b3] tabular-nums">
                            {ex.sets} × {ex.reps} · {ex.restSeconds}s rest
                          </span>
                        </div>
                      ))}
                    </div>

                    {w.cooldown.length > 0 ? (
                      <div className="mt-2.5 text-[11px] text-[#7b8594]">
                        <strong className="text-[#98a2b3]">Cooldown:</strong>{" "}
                        {w.cooldown.join(" · ")}
                      </div>
                    ) : null}
                  </div>
                );
              })}
          </div>
        </Card>
      ) : null}
    </div>
  );
}
