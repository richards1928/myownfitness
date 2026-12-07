"use client";

import React, { useMemo } from "react";
import { Award, ShieldCheck, TrendingUp } from "lucide-react";
import {
  Card,
  CardHeader,
  CardSubtitle,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { buildProgressiveOverloadInsights } from "@/lib/services/progressive-overload";
import { useFitness } from "@/providers/fitness-provider";
import { formatShortDate } from "@/lib/utils";

export function ProgressiveOverloadPanel() {
  const { snapshot, effectiveWorkoutEntries } = useFitness();
  const latestRecovery = snapshot.recoveryLogs[0] ?? null;

  const insights = useMemo(
    () =>
      buildProgressiveOverloadInsights(effectiveWorkoutEntries, latestRecovery),
    [effectiveWorkoutEntries, latestRecovery]
  );

  return (
    <Card>
      <CardHeader className="mb-4 flex-col gap-2 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <TrendingUp className="h-4 w-4 text-[#b8f25a]" />
            <CardTitle>Progressive Overload & Personal Records</CardTitle>
            <Badge tone="neutral">{insights.length} tracked exercises</Badge>
          </div>
          <CardSubtitle>
            Volume calculated as sets × reps × weight (where weighted). Load
            increases are never recommended when self-reported recovery is low.
          </CardSubtitle>
        </div>
        {latestRecovery?.recoveryStatus === "fatigued" ? (
          <Badge tone="amber">
            <ShieldCheck className="h-3 w-3" />
            Recovery Guard Active
          </Badge>
        ) : null}
      </CardHeader>

      {insights.length > 0 ? (
        <div className="space-y-3">
          {insights.map((item) => (
            <div
              key={item.exerciseName}
              className="rounded-xl border border-[#232830] bg-[#111316] p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[#f2f4f7]">
                      {item.exerciseName}
                    </span>
                    <Badge tone="neutral">
                      {item.sessionsCount} session
                      {item.sessionsCount === 1 ? "" : "s"}
                    </Badge>
                    {item.personalRecordWeightKg !== null ? (
                      <Badge tone="lime">
                        <Award className="h-3 w-3" />
                        PR {item.personalRecordWeightKg} kg
                      </Badge>
                    ) : null}
                  </div>
                </div>

                {item.currentSession.volumeKg !== null ? (
                  <div className="font-mono text-xs text-[#4cd4a9] tabular-nums">
                    Volume: {item.currentSession.volumeKg.toLocaleString()} kg
                  </div>
                ) : null}
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-3 tabular-nums">
                <div className="rounded-lg border border-[#1e232a] bg-[#15181c] p-2.5">
                  <div className="text-[10px] uppercase text-[#727d8d]">
                    Previous
                  </div>
                  {item.previousSession ? (
                    <div className="mt-1 font-mono text-[#98a2b3]">
                      {item.previousSession.sets}×{item.previousSession.reps}
                      {item.previousSession.weightKg !== null
                        ? ` @ ${item.previousSession.weightKg} kg`
                        : " · BW"}{" "}
                      <span className="text-[10px] text-[#667085]">
                        ({formatShortDate(item.previousSession.date)})
                      </span>
                    </div>
                  ) : (
                    <div className="mt-1 text-[#667085]">First session</div>
                  )}
                </div>

                <div className="rounded-lg border border-[#1e232a] bg-[#15181c] p-2.5">
                  <div className="text-[10px] uppercase text-[#727d8d]">
                    Current
                  </div>
                  <div className="mt-1 font-mono font-semibold text-[#f2f4f7]">
                    {item.currentSession.sets}×{item.currentSession.reps}
                    {item.currentSession.weightKg !== null
                      ? ` @ ${item.currentSession.weightKg} kg`
                      : " · BW"}{" "}
                    <span className="text-[10px] font-normal text-[#727d8d]">
                      ({formatShortDate(item.currentSession.date)})
                    </span>
                  </div>
                </div>

                <div className="rounded-lg border border-[#1e232a] bg-[#15181c] p-2.5">
                  <div className="text-[10px] uppercase text-[#727d8d]">
                    Progression
                  </div>
                  <div className="mt-1 font-mono text-[#b8f25a]">
                    {item.weightDeltaKg !== null
                      ? `Weight ${item.weightDeltaKg > 0 ? "+" : ""}${item.weightDeltaKg} kg`
                      : item.repDelta !== null
                        ? `Reps ${item.repDelta > 0 ? "+" : ""}${item.repDelta}`
                        : "Baseline set"}
                  </div>
                </div>
              </div>

              <p className="mt-2.5 text-xs text-[#98a2b3]">
                <strong className="text-[#d0d5dd]">Guidance:</strong>{" "}
                {item.recommendation}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<TrendingUp className="h-5 w-5" />}
          title="No exercise progression data yet"
          description="Complete a Live Workout or log exercises to track PRs, training volume (sets × reps × weight), and gradual progression."
        />
      )}
    </Card>
  );
}
