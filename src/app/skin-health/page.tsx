"use client";

import React, { useState } from "react";
import { Check, Moon, Sparkles, Sun } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import {
  Card,
  CardHeader,
  CardSubtitle,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/progress-bar";
import { DataOriginBadge } from "@/components/ui/data-origin-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { useFitness } from "@/providers/fitness-provider";
import { clampPercentage, formatShortDate } from "@/lib/utils";

const INPUT_CLASS =
  "w-full rounded-xl border border-[#2a303a] bg-[#101215] px-3 py-2 text-sm text-[#f2f4f7] placeholder:text-[#5c6675] focus:border-[#b8f25a]/60 focus:outline-none";

export default function SkinHealthPage() {
  const { snapshot, todayIso, toggleSkinRoutineStep, logSkinCheckIn } =
    useFitness();
  const today = todayIso;

  const [clarityScore, setClarityScore] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [sleepHours, setSleepHours] = useState("7.5");
  const [hydrationMet, setHydrationMet] = useState(true);
  const [notes, setNotes] = useState("");

  const amSteps = snapshot.skinRoutineSteps.filter((s) => s.period === "AM");
  const pmSteps = snapshot.skinRoutineSteps.filter((s) => s.period === "PM");
  const completedToday = snapshot.skinRoutineSteps.filter((s) =>
    s.completedDates.includes(today)
  ).length;
  const routinePct = clampPercentage(
    (completedToday / Math.max(1, snapshot.skinRoutineSteps.length)) * 100
  );

  async function handleCheckInSubmit(e: React.FormEvent) {
    e.preventDefault();
    await logSkinCheckIn({
      date: today,
      clarityScore,
      sleepHours: Number(sleepHours) || 7,
      hydrationMet,
      notes,
    });
    setNotes("");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Additional Personal Goal"
        title="Skin Health"
        description="Track foundational AM/PM skincare consistency alongside sleep, hydration, and post-workout cleansing habits that directly influence skin clarity."
      />

      {/* Routine Completion Bar */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-[#8b95a5]">
              Today&apos;s Skincare Consistency
            </div>
            <div className="mt-1 flex items-baseline gap-2 tabular-nums">
              <span className="text-2xl font-semibold text-[#f2f4f7]">
                {completedToday} / {snapshot.skinRoutineSteps.length}
              </span>
              <span className="text-xs text-[#727d8d]">steps completed</span>
            </div>
          </div>
          <Badge tone="mint">{routinePct}% today</Badge>
        </div>
        <ProgressBar value={routinePct} tone="mint" className="mt-4" />
      </Card>

      {/* AM / PM Checklists */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {[
          {
            label: "Morning Routine (AM)",
            icon: <Sun className="h-4 w-4 text-[#e9b34c]" />,
            steps: amSteps,
          },
          {
            label: "Evening & Post-Workout (PM)",
            icon: <Moon className="h-4 w-4 text-[#4cd4a9]" />,
            steps: pmSteps,
          },
        ].map((group) => (
          <Card key={group.label}>
            <CardHeader className="mb-4">
              <div className="flex items-center gap-2">
                {group.icon}
                <CardTitle>{group.label}</CardTitle>
              </div>
              <span className="text-xs text-[#727d8d]">Tap to toggle</span>
            </CardHeader>

            <div className="space-y-2.5">
              {group.steps.map((step) => {
                const done = step.completedDates.includes(today);
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => toggleSkinRoutineStep(step.id, today)}
                    className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                      done
                        ? "border-[#4cd4a9]/35 bg-[#4cd4a9]/5"
                        : "border-[#232830] bg-[#111316] hover:border-[#303742]"
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        done
                          ? "border-[#4cd4a9] bg-[#4cd4a9] text-[#0b0c0e]"
                          : "border-[#3a4250] bg-transparent"
                      }`}
                    >
                      {done ? <Check className="h-3.5 w-3.5" /> : null}
                    </span>
                    <div className="min-w-0">
                      <div
                        className={`text-sm font-medium ${
                          done ? "text-[#f2f4f7]" : "text-[#d0d5dd]"
                        }`}
                      >
                        {step.title}
                      </div>
                      <div className="mt-0.5 text-xs text-[#7b8594]">
                        {step.detail}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>
        ))}
      </section>

      {/* Skin Check-in Logger & History */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader className="mb-4">
            <div>
              <CardTitle>Daily Skin Check-In</CardTitle>
              <CardSubtitle>
                Record clarity alongside sleep & hydration factors
              </CardSubtitle>
            </div>
            <Sparkles className="h-4 w-4 text-[#4cd4a9]" />
          </CardHeader>

          <form onSubmit={handleCheckInSubmit} className="space-y-4">
            <div>
              <span className="mb-1.5 block text-xs font-medium text-[#98a2b3]">
                Skin clarity today (1 = irritated, 5 = clear & calm)
              </span>
              <div className="grid grid-cols-5 gap-2">
                {([1, 2, 3, 4, 5] as const).map((score) => (
                  <button
                    key={score}
                    type="button"
                    onClick={() => setClarityScore(score)}
                    className={`rounded-xl border py-2 text-sm font-semibold tabular-nums transition-colors cursor-pointer ${
                      clarityScore === score
                        ? "border-[#b8f25a] bg-[#b8f25a]/15 text-[#b8f25a]"
                        : "border-[#2a303a] bg-[#111316] text-[#98a2b3] hover:border-[#3b4453]"
                    }`}
                  >
                    {score}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="skin-sleep"
                  className="mb-1 block text-xs font-medium text-[#98a2b3]"
                >
                  Sleep (hours)
                </label>
                <input
                  id="skin-sleep"
                  type="number"
                  step="0.5"
                  min="2"
                  max="14"
                  value={sleepHours}
                  onChange={(e) => setSleepHours(e.target.value)}
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>
              <div>
                <span className="mb-1 block text-xs font-medium text-[#98a2b3]">
                  Hydration target
                </span>
                <button
                  type="button"
                  onClick={() => setHydrationMet((prev) => !prev)}
                  className={`flex h-[38px] w-full items-center justify-center rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                    hydrationMet
                      ? "border-[#4cd4a9]/40 bg-[#4cd4a9]/10 text-[#4cd4a9]"
                      : "border-[#2a303a] bg-[#111316] text-[#98a2b3]"
                  }`}
                >
                  {hydrationMet ? "Hydration met" : "Below target"}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="skin-notes"
                className="mb-1 block text-xs font-medium text-[#98a2b3]"
              >
                Observations (optional)
              </label>
              <input
                id="skin-notes"
                type="text"
                placeholder="e.g. Cleansed right after workout, minimal redness"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <Button type="submit" variant="primary" className="w-full">
              Save Skin Check-In
            </Button>
          </form>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader className="mb-4">
            <div>
              <CardTitle>Check-In Log</CardTitle>
              <CardSubtitle>
                Your recorded skin health entries stored privately
              </CardSubtitle>
            </div>
            <DataOriginBadge
              origin={snapshot.skinCheckIns.length > 0 ? "user" : "empty"}
            />
          </CardHeader>

          {snapshot.skinCheckIns.length > 0 ? (
            <div className="divide-y divide-[#1e232a]">
              {snapshot.skinCheckIns.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#f2f4f7]">
                        {formatShortDate(entry.date)}
                      </span>
                      <Badge tone="mint">
                        Clarity {entry.clarityScore}/5
                      </Badge>
                      <Badge tone={entry.hydrationMet ? "lime" : "neutral"}>
                        {entry.hydrationMet ? "Hydrated" : "Low water"}
                      </Badge>
                    </div>
                    {entry.notes ? (
                      <p className="mt-1 text-[#8b95a5]">{entry.notes}</p>
                    ) : null}
                  </div>
                  <span className="font-mono text-[#98a2b3] tabular-nums">
                    {entry.sleepHours}h sleep
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<Sparkles className="h-5 w-5" />}
              title="No skin check-ins logged yet"
              description="Log daily clarity, sleep duration, and hydration to identify patterns over time."
            />
          )}
        </Card>
      </section>
    </div>
  );
}
