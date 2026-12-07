"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Database,
  Lock,
  Sparkles,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import {
  Card,
  CardHeader,
  CardSubtitle,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useFitness } from "@/providers/fitness-provider";

const PLANNED_AI_MODULES = [
  {
    title: "Recomposition Trend Reviews",
    detail:
      "Weekly synthesis of real weigh-ins, waist measurements, and protein adherence to adjust calories thoughtfully.",
  },
  {
    title: "Home-to-Gym Workout Progression",
    detail:
      "Adaptive overload suggestions for home workouts first, then structured barbell/dumbbell transitions when you join a gym.",
  },
  {
    title: "Nutrition & Protein Coaching",
    detail:
      "Practical meal ideas tailored to hit ~138g protein within your daily calorie budget without rigid restrictions.",
  },
  {
    title: "Skin & Lifestyle Pattern Correlation",
    detail:
      "Cross-checking skin clarity check-ins against hydration, sleep, and post-workout cleansing consistency.",
  },
] as const;

export default function CoachPage() {
  const { snapshot } = useFitness();
  const { profile } = snapshot;

  const readinessSignals = [
    {
      label: "Personal Profile",
      status: "Configured",
      detail: `Age ${profile.age} · ${profile.heightCm} cm · ${profile.currentWeightKg} kg → ${profile.targetWeightKg} kg`,
      ready: true,
    },
    {
      label: "User Weigh-In History",
      status: `${snapshot.weightEntries.length} logged`,
      detail:
        snapshot.weightEntries.length > 0
          ? "Real trend entries available"
          : "Log real weigh-ins to replace baseline estimate",
      ready: snapshot.weightEntries.length > 0,
    },
    {
      label: "Nutrition & Protein Logs",
      status: `${snapshot.mealEntries.length} logged`,
      detail:
        snapshot.mealEntries.length > 0
          ? "Personal meal records stored locally"
          : "Add meals in Calorie Tracker to build real history",
      ready: snapshot.mealEntries.length > 0,
    },
    {
      label: "Workout & Skin Check-Ins",
      status: `${snapshot.workoutEntries.length} workouts · ${snapshot.skinCheckIns.length} skin logs`,
      detail: "Ready to sync once Supabase & AI layers are enabled",
      ready:
        snapshot.workoutEntries.length > 0 || snapshot.skinCheckIns.length > 0,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Phase 2 AI Architecture"
        title="AI Fitness Coach"
        description="Intentionally unactivated during Phase 1 so no fake AI insights or fabricated responses are presented. Once the frontend and data foundation are verified, live AI coaching will plug directly into your logged data."
      />

      <Card className="border-[#b8f25a]/25">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#b8f25a]/30 bg-[#b8f25a]/10 text-[#b8f25a]">
            <Bot className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-[#f2f4f7]">
                Phase 1 Foundation Active — AI Coaching Deferred by Design
              </h2>
              <Badge tone="neutral">
                <Lock className="h-3 w-3" />
                No Simulated AI
              </Badge>
            </div>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#98a2b3]">
              Rather than displaying hardcoded advice disguised as AI analysis,
              this workspace collects clean, structured personal records first.
              When AI integration is added in the next phase, recommendations
              will be grounded exclusively in your real logged measurements,
              meals, workouts, and skin check-ins.
            </p>
          </div>
        </div>
      </Card>

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Live Context Signals */}
        <Card className="lg:col-span-6">
          <CardHeader className="mb-4">
            <div>
              <CardTitle>Context Signals Ready for Phase 2</CardTitle>
              <CardSubtitle>
                Structured personal data currently stored in your workspace
              </CardSubtitle>
            </div>
            <Database className="h-4 w-4 text-[#8b95a5]" />
          </CardHeader>

          <div className="space-y-3">
            {readinessSignals.map((sig) => (
              <div
                key={sig.label}
                className="flex items-start justify-between gap-3 rounded-xl border border-[#232830] bg-[#111316] p-3.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#f2f4f7]">
                    <CheckCircle2
                      className={`h-3.5 w-3.5 shrink-0 ${
                        sig.ready ? "text-[#b8f25a]" : "text-[#555e6d]"
                      }`}
                    />
                    <span>{sig.label}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#7b8594]">
                    {sig.detail}
                  </p>
                </div>
                <Badge tone={sig.ready ? "lime" : "neutral"}>
                  {sig.status}
                </Badge>
              </div>
            ))}
          </div>
        </Card>

        {/* Planned Capabilities */}
        <Card className="lg:col-span-6">
          <CardHeader className="mb-4">
            <div>
              <CardTitle>Planned Coaching Capabilities</CardTitle>
              <CardSubtitle>
                Modules queued after Phase 1 verification & Supabase setup
              </CardSubtitle>
            </div>
            <Sparkles className="h-4 w-4 text-[#b8f25a]" />
          </CardHeader>

          <div className="space-y-3">
            {PLANNED_AI_MODULES.map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-[#232830] bg-[#111316] p-3.5"
              >
                <div className="text-xs font-semibold text-[#f2f4f7]">
                  {item.title}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#8b95a5]">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-4 flex justify-end">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#b8f25a] hover:underline"
            >
              Return to Dashboard
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </Card>
      </section>
    </div>
  );
}
