import { NextResponse } from "next/server";
import type {
  AiProviderStatus,
  EquipmentProfile,
  ExerciseCategory,
  RecoveryLog,
  SavedWorkoutTemplate,
  ScheduledWorkoutTemplate,
  WeeklyWorkoutDay,
} from "@/types/fitness";

interface WorkoutPlanRequestBody {
  mode?: "generate_plan" | "regenerate_day";
  dayName?: string;
  dayIndex?: number;
  equipmentProfile?: EquipmentProfile;
  userGoal?: string;
  latestRecovery?: RecoveryLog | null;
}

function resolveWorkoutProvider(): AiProviderStatus {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey) {
    return {
      available: true,
      provider: "gemini",
      providerLabel: "Google Gemini",
      model: process.env.GEMINI_TEXT_MODEL?.trim() || "gemini-2.5-flash",
    };
  }

  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  if (openaiKey) {
    return {
      available: true,
      provider: "openai",
      providerLabel: "OpenAI",
      model: process.env.OPENAI_TEXT_MODEL?.trim() || "gpt-4o-mini",
    };
  }

  return {
    available: false,
    provider: null,
    providerLabel: "Not configured",
    model: null,
    reason:
      "No AI provider API key is configured. Add GEMINI_API_KEY or OPENAI_API_KEY to .env.local and restart the server to generate AI workouts. You can still generate balanced equipment-matched routines from the verified Exercise Library.",
  };
}

function buildWorkoutPrompt(body: WorkoutPlanRequestBody): string {
  const ep = body.equipmentProfile;
  const activeEq =
    ep?.trainingMode === "gym"
      ? [...(ep.gymEquipment ?? []), ...(ep.customEquipment ?? [])]
      : [...(ep?.homeEquipment ?? ["bodyweight"]), ...(ep?.customEquipment ?? [])];

  const recoverySummary = body.latestRecovery
    ? `Latest self-reported recovery (${body.latestRecovery.date}): ${body.latestRecovery.sleepHours}h sleep, soreness ${body.latestRecovery.muscleSoreness}/5, energy ${body.latestRecovery.energyLevel}/5 (${body.latestRecovery.recoveryStatus}).`
    : "No recent recovery check-in logged.";

  const shared = [
    "You are an evidence-based strength & body recomposition coach.",
    `Goal: ${body.userGoal ?? "Build muscle while gradually losing fat"}.`,
    `Mode: ${(ep?.trainingMode ?? "home").toUpperCase()} | Experience: ${ep?.experienceLevel ?? "beginner"} | Duration: ${ep?.sessionDurationMinutes ?? 45} min/session.`,
    `Available equipment ONLY: ${activeEq.join(", ")}.`,
    `Target muscle groups: ${(ep?.targetMuscleGroups ?? ["Chest", "Back", "Quadriceps", "Glutes", "Abs"]).join(", ")}.`,
    recoverySummary,
    "Rules: Include warm-up, 4–6 working exercises with reasonable volume (avoid junk volume), rest periods in seconds, cooldown, and a brief exercise selection rationale. Never prescribe equipment the user does not have.",
  ].join("\n");

  if (body.mode === "regenerate_day") {
    return [
      shared,
      `Regenerate ONE workout day for ${body.dayName ?? "Monday"}.`,
      "Return ONLY valid JSON matching:",
      JSON.stringify({
        name: "Workout title",
        focusArea: "Primary muscles",
        estimatedMinutes: ep?.sessionDurationMinutes ?? 45,
        warmup: ["Warmup step 1", "Warmup step 2"],
        exercises: [
          {
            name: "Exercise name",
            category: "Chest",
            sets: 3,
            reps: "10-12",
            restSeconds: 75,
          },
        ],
        cooldown: ["Cooldown step 1"],
        rationale: "Why these exercises match equipment and recovery.",
      }),
    ].join("\n\n");
  }

  return [
    shared,
    `Generate a balanced ${ep?.daysPerWeek ?? 4}-day weekly workout split mapped across Monday (0) through Sunday (6), marking remaining days as rest days.`,
    "Return ONLY valid JSON matching:",
    JSON.stringify({
      title: `${ep?.daysPerWeek ?? 4}-Day AI Recomp Routine`,
      notes: "Progression and recovery guidance",
      days: [
        {
          dayIndex: 0,
          dayName: "Monday",
          isRestDay: false,
          workout: {
            name: "Upper Body A",
            focusArea: "Chest, Back & Shoulders",
            estimatedMinutes: ep?.sessionDurationMinutes ?? 45,
            warmup: ["Warmup 1"],
            exercises: [
              {
                name: "Tempo Push-Ups",
                category: "Chest",
                sets: 3,
                reps: "10-12",
                restSeconds: 75,
              },
            ],
            cooldown: ["Cooldown 1"],
            rationale: "Balanced push/pull pairing.",
          },
        },
      ],
    }),
  ].join("\n\n");
}

async function callProvider(
  provider: "gemini" | "openai",
  model: string,
  prompt: string
): Promise<string> {
  if (provider === "gemini") {
    const key = process.env.GEMINI_API_KEY!.trim();
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.35,
            responseMimeType: "application/json",
          },
        }),
      }
    );
    if (!res.ok) throw new Error(`Gemini API returned HTTP ${res.status}`);
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error("Gemini API returned empty content.");
    return text;
  }

  const key = process.env.OPENAI_API_KEY!.trim();
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.35,
      response_format: { type: "json_object" },
      messages: [{ role: "user", content: prompt }],
    }),
  });
  if (!res.ok) throw new Error(`OpenAI API returned HTTP ${res.status}`);
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error("OpenAI API returned empty content.");
  return text;
}

function cleanJson(raw: string): string {
  return raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

export async function GET() {
  return NextResponse.json(resolveWorkoutProvider(), { status: 200 });
}

export async function POST(request: Request) {
  let body: WorkoutPlanRequestBody;
  try {
    body = (await request.json()) as WorkoutPlanRequestBody;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const status = resolveWorkoutProvider();
  if (!status.available || !status.provider || !status.model) {
    return NextResponse.json(
      {
        available: false,
        error:
          status.reason ??
          "No AI provider API key is configured. No fabricated AI workout was generated.",
      },
      { status: 503 }
    );
  }

  try {
    const raw = await callProvider(
      status.provider,
      status.model,
      buildWorkoutPrompt(body)
    );
    const parsed = JSON.parse(cleanJson(raw)) as Record<string, unknown>;
    const env = body.equipmentProfile?.trainingMode ?? "home";

    if (body.mode === "regenerate_day") {
      const exList = Array.isArray(parsed.exercises)
        ? (parsed.exercises as Array<Record<string, unknown>>)
        : [];
      const workout: ScheduledWorkoutTemplate = {
        id: `ai-wk-${Date.now().toString(36)}`,
        name: String(parsed.name ?? "AI Regenerated Session"),
        environment: env,
        focusArea: String(parsed.focusArea ?? "Full Body"),
        estimatedMinutes: Number(parsed.estimatedMinutes) || 45,
        warmup: Array.isArray(parsed.warmup)
          ? (parsed.warmup as string[])
          : ["5 min dynamic warm-up"],
        exercises: exList.map((e, i) => ({
          id: `ai-ex-${i}-${Date.now().toString(36)}`,
          name: String(e.name ?? "Exercise"),
          category: (e.category as ExerciseCategory) || "Chest",
          sets: Math.max(1, Number(e.sets) || 3),
          reps: String(e.reps ?? "10-12"),
          restSeconds: Math.max(0, Number(e.restSeconds) || 75),
        })),
        cooldown: Array.isArray(parsed.cooldown)
          ? (parsed.cooldown as string[])
          : ["3 min stretching cooldown"],
        rationale:
          typeof parsed.rationale === "string" ? parsed.rationale : undefined,
      };
      return NextResponse.json({ workout }, { status: 200 });
    }

    const weekdays = [
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
      "Sunday",
    ];
    const rawDays = Array.isArray(parsed.days)
      ? (parsed.days as Array<Record<string, unknown>>)
      : [];

    const days: WeeklyWorkoutDay[] = weekdays.map((dayName, idx) => {
      const found = rawDays.find(
        (d) => Number(d.dayIndex) === idx || d.dayName === dayName
      );
      if (!found || found.isRestDay || !found.workout) {
        return {
          dayIndex: idx as WeeklyWorkoutDay["dayIndex"],
          dayName,
          isRestDay: true,
          workout: null,
        };
      }
      const w = found.workout as Record<string, unknown>;
      const exList = Array.isArray(w.exercises)
        ? (w.exercises as Array<Record<string, unknown>>)
        : [];
      return {
        dayIndex: idx as WeeklyWorkoutDay["dayIndex"],
        dayName,
        isRestDay: false,
        workout: {
          id: `ai-day-${idx}-${Date.now().toString(36)}`,
          name: String(w.name ?? `Session ${idx + 1}`),
          environment: env,
          focusArea: String(w.focusArea ?? "Full Body"),
          estimatedMinutes: Number(w.estimatedMinutes) || 45,
          warmup: Array.isArray(w.warmup) ? (w.warmup as string[]) : [],
          exercises: exList.map((e, i) => ({
            id: `ai-ex-${idx}-${i}`,
            name: String(e.name ?? "Exercise"),
            category: (e.category as ExerciseCategory) || "Chest",
            sets: Math.max(1, Number(e.sets) || 3),
            reps: String(e.reps ?? "10-12"),
            restSeconds: Math.max(0, Number(e.restSeconds) || 75),
          })),
          cooldown: Array.isArray(w.cooldown) ? (w.cooldown as string[]) : [],
          rationale:
            typeof w.rationale === "string" ? w.rationale : undefined,
        },
      };
    });

    const template: SavedWorkoutTemplate = {
      id: `ai-tpl-${Date.now().toString(36)}`,
      title: String(parsed.title ?? "AI Recomposition Routine"),
      environment: env,
      daysPerWeek: body.equipmentProfile?.daysPerWeek ?? 4,
      origin: "ai",
      providerLabel: `${status.providerLabel} · ${status.model}`,
      createdAt: new Date().toISOString(),
      days,
      notes: typeof parsed.notes === "string" ? parsed.notes : undefined,
    };

    return NextResponse.json({ template }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "External AI provider failed to generate workout plan.",
      },
      { status: 502 }
    );
  }
}
