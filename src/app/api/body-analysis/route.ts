import { NextResponse } from "next/server";
import type {
  AiBodyReport,
  AiBodyReportSections,
  AiProviderStatus,
  PhotoAngle,
} from "@/types/fitness";

interface IncomingPhotoPayload {
  angle: PhotoAngle;
  mimeType: string;
  base64Data: string;
}

interface AnalyzeRequestBody {
  sessionId?: string;
  sessionDate?: string;
  consentConfirmed?: boolean;
  consentConfirmedAt?: string;
  photos?: IncomingPhotoPayload[];
  context?: {
    primaryGoal?: string;
    workoutPreference?: string;
    associatedWeightKg?: number | null;
  };
}

const OBSERVATION_DISCLAIMER =
  "Approximate AI visual observations only. Photographs cannot measure exact body weight or body-fat percentage, and this report is not medical or diagnostic advice.";

function resolveProviderStatus(): AiProviderStatus {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey) {
    return {
      available: true,
      provider: "gemini",
      providerLabel: "Google Gemini Vision",
      model: process.env.GEMINI_VISION_MODEL?.trim() || "gemini-2.5-flash",
    };
  }

  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  if (openaiKey) {
    return {
      available: true,
      provider: "openai",
      providerLabel: "OpenAI Vision",
      model: process.env.OPENAI_VISION_MODEL?.trim() || "gpt-4o-mini",
    };
  }

  return {
    available: false,
    provider: null,
    providerLabel: "Not configured",
    model: null,
    reason:
      "No vision-capable AI provider API key is configured. Add GEMINI_API_KEY or OPENAI_API_KEY to .env.local and restart the server to enable AI visual observations.",
  };
}

function buildSystemPrompt(context?: AnalyzeRequestBody["context"]): string {
  const goalLine = context?.primaryGoal
    ? `User fitness goal: ${context.primaryGoal}.`
    : "User fitness goal: Healthy body recomposition (building muscle while losing fat).";
  const prefLine = context?.workoutPreference
    ? `Training setup: ${context.workoutPreference}.`
    : "Training setup: Home workouts initially, gym later.";
  const weightLine =
    typeof context?.associatedWeightKg === "number"
      ? `User-logged weight associated with this session: ${context.associatedWeightKg} kg (do NOT claim to infer weight from photos).`
      : "No weight entry attached to this session.";

  return [
    "You are an ethical, supportive, evidence-based fitness visual-progress assistant.",
    "Analyze ONLY observable visual characteristics from the provided progress photograph(s).",
    goalLine,
    prefLine,
    weightLine,
    "",
    "STRICT ACCURACY & SAFETY RULES:",
    "1. NEVER claim to determine exact body weight from photographs.",
    "2. NEVER estimate or claim an exact body-fat percentage from photographs.",
    "3. NEVER diagnose medical conditions or make definitive clinical/health claims.",
    "4. NEVER use harsh, shaming, or negative body judgments.",
    "5. Clearly frame visual notes as approximate observations affected by lighting, posture, and camera angle.",
    "6. Support sustainable, healthy body recomposition and consistent tracking.",
    "",
    "Respond ONLY with valid JSON (no markdown fences) matching this exact structure:",
    JSON.stringify({
      bodyOverview: "2-3 supportive sentences summarizing observable baseline.",
      observablePosture:
        "2-3 sentences on visible alignment cues (shoulders, stance, symmetry) noting camera/lighting caveats.",
      visibleMuscleDevelopment:
        "2-3 sentences describing visible muscle groups and balanced strength opportunities.",
      areasToMonitor:
        "2-3 neutral sentences on constructive areas to track over coming weeks.",
      progressBaseline:
        "2 sentences summarizing this session as a visual starting or checkpoint reference.",
      trainingPriorities: [
        "Actionable recommendation 1",
        "Actionable recommendation 2",
        "Actionable recommendation 3",
      ],
      recommendedTrackingFocus: [
        "Tracking focus suggestion 1",
        "Tracking focus suggestion 2",
        "Tracking focus suggestion 3",
      ],
      futureComparisonSuggestions: [
        "Future photo consistency tip 1",
        "Future photo consistency tip 2",
      ],
    }),
  ].join("\n");
}

function parseReportJson(rawText: string): AiBodyReportSections {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const parsed = JSON.parse(cleaned) as Partial<AiBodyReportSections>;

  const toStringField = (value: unknown, fallback: string): string =>
    typeof value === "string" && value.trim().length > 0
      ? value.trim()
      : fallback;

  const toListField = (value: unknown): string[] =>
    Array.isArray(value)
      ? value
          .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
          .map((item) => item.trim())
      : [];

  return {
    bodyOverview: toStringField(
      parsed.bodyOverview,
      "Approximate visual baseline recorded from the submitted session photographs."
    ),
    observablePosture: toStringField(
      parsed.observablePosture,
      "Posture observations depend on relaxed stance and camera height; maintain consistent positioning in future check-ins."
    ),
    visibleMuscleDevelopment: toStringField(
      parsed.visibleMuscleDevelopment,
      "Continue balanced upper-body, lower-body, and core resistance training to support recomposition."
    ),
    areasToMonitor: toStringField(
      parsed.areasToMonitor,
      "Monitor waist circumference, strength progression, and visual consistency across 4-week intervals."
    ),
    progressBaseline: toStringField(
      parsed.progressBaseline,
      "This session serves as a visual reference point for comparing future photographs under matching lighting."
    ),
    trainingPriorities: toListField(parsed.trainingPriorities),
    recommendedTrackingFocus: toListField(parsed.recommendedTrackingFocus),
    futureComparisonSuggestions: toListField(
      parsed.futureComparisonSuggestions
    ),
  };
}

async function callGeminiVision(
  model: string,
  apiKey: string,
  prompt: string,
  photos: IncomingPhotoPayload[]
): Promise<AiBodyReportSections> {
  const parts: Array<
    | { text: string }
    | { inline_data: { mime_type: string; data: string } }
  > = [
    {
      text: `${prompt}\n\nSubmitted photograph angles: ${photos
        .map((p) => p.angle.toUpperCase())
        .join(", ")}.`,
    },
  ];

  for (const photo of photos) {
    parts.push({
      inline_data: {
        mime_type: photo.mimeType,
        data: photo.base64Data,
      },
    });
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts }],
      generationConfig: {
        temperature: 0.3,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Gemini Vision API returned HTTP ${response.status}.`);
  }

  const json = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error("Gemini Vision API returned an empty response.");
  }

  return parseReportJson(text);
}

async function callOpenAiVision(
  model: string,
  apiKey: string,
  prompt: string,
  photos: IncomingPhotoPayload[]
): Promise<AiBodyReportSections> {
  const content: Array<
    | { type: "text"; text: string }
    | { type: "image_url"; image_url: { url: string } }
  > = [
    {
      type: "text",
      text: `Analyze these progress photos (${photos
        .map((p) => p.angle.toUpperCase())
        .join(", ")}) and return the requested JSON report.`,
    },
  ];

  for (const photo of photos) {
    content.push({
      type: "image_url",
      image_url: {
        url: `data:${photo.mimeType};base64,${photo.base64Data}`,
      },
    });
  }

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.3,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: prompt },
        { role: "user", content },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI Vision API returned HTTP ${response.status}.`);
  }

  const json = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = json.choices?.[0]?.message?.content;
  if (!text) {
    throw new Error("OpenAI Vision API returned an empty response.");
  }

  return parseReportJson(text);
}

export async function GET() {
  const status = resolveProviderStatus();
  return NextResponse.json(status, { status: 200 });
}

export async function POST(request: Request) {
  let body: AnalyzeRequestBody;
  try {
    body = (await request.json()) as AnalyzeRequestBody;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  if (body.consentConfirmed !== true) {
    return NextResponse.json(
      {
        error:
          "Explicit user consent is required before photographs can be processed by an external AI provider.",
      },
      { status: 400 }
    );
  }

  const photos = Array.isArray(body.photos) ? body.photos : [];
  if (photos.length === 0 || photos.length > 3) {
    return NextResponse.json(
      { error: "Please include 1 to 3 photographs for visual analysis." },
      { status: 400 }
    );
  }

  for (const photo of photos) {
    if (!photo.base64Data || !photo.mimeType || !photo.angle) {
      return NextResponse.json(
        { error: "One or more photographs are missing required image data." },
        { status: 400 }
      );
    }
  }

  const status = resolveProviderStatus();
  if (!status.available || !status.provider || !status.model) {
    return NextResponse.json(
      {
        available: false,
        error:
          status.reason ??
          "No vision-capable AI provider API key is configured.",
      },
      { status: 503 }
    );
  }

  try {
    const prompt = buildSystemPrompt(body.context);
    const sections =
      status.provider === "gemini"
        ? await callGeminiVision(
            status.model,
            process.env.GEMINI_API_KEY!.trim(),
            prompt,
            photos
          )
        : await callOpenAiVision(
            status.model,
            process.env.OPENAI_API_KEY!.trim(),
            prompt,
            photos
          );

    const now = new Date().toISOString();
    const report: AiBodyReport = {
      id: `report-${Date.now().toString(36)}`,
      sessionId: body.sessionId || "session-unknown",
      sessionDate: body.sessionDate || now.slice(0, 10),
      anglesAnalyzed: photos.map((p) => p.angle),
      provider: status.providerLabel,
      model: status.model,
      consentConfirmedAt: body.consentConfirmedAt || now,
      createdAt: now,
      disclaimer: OBSERVATION_DISCLAIMER,
      sections,
    };

    return NextResponse.json({ report }, { status: 200 });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "External AI vision provider failed to process the request.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
