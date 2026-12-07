"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  FileText,
  Lock,
  Save,
  ShieldCheck,
  Sparkles,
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
import { IndexedPhoto } from "@/components/body-analysis/indexed-photo";
import { photoStorageRepository } from "@/lib/storage/photo-storage";
import { blobToBase64 } from "@/lib/utils/image-compression";
import { useFitness } from "@/providers/fitness-provider";
import { formatShortDate } from "@/lib/utils";
import type {
  AiBodyReport,
  AiProviderStatus,
  PhotoAngle,
} from "@/types/fitness";

interface AiBodyAnalysisPanelProps {
  preferredSessionId?: string | null;
  onGoToUpload: () => void;
}

export function AiBodyAnalysisPanel({
  preferredSessionId,
  onGoToUpload,
}: AiBodyAnalysisPanelProps) {
  const {
    snapshot,
    photoSessions,
    aiBodyReports,
    saveAiBodyReport,
    deleteAiBodyReport,
  } = useFitness();

  const [providerStatus, setProviderStatus] =
    useState<AiProviderStatus | null>(null);
  const [selectedSessionIdDraft, setSelectedSessionIdDraft] = useState<
    string | null
  >(null);
  const [consentOpen, setConsentOpen] = useState(false);
  const [consentChecked, setConsentChecked] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [activeReport, setActiveReport] = useState<AiBodyReport | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [confirmDeleteReportId, setConfirmDeleteReportId] = useState<
    string | null
  >(null);

  useEffect(() => {
    let mounted = true;
    fetch("/api/body-analysis", { method: "GET" })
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
            reason: "Unable to reach the local AI analysis endpoint.",
          });
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  const selectedSessionId =
    selectedSessionIdDraft &&
    photoSessions.some((s) => s.id === selectedSessionIdDraft)
      ? selectedSessionIdDraft
      : preferredSessionId &&
          photoSessions.some((s) => s.id === preferredSessionId)
        ? preferredSessionId
        : photoSessions[0]?.id ?? "";

  const selectedSession = photoSessions.find((s) => s.id === selectedSessionId);

  const selectedAngles: PhotoAngle[] = selectedSession
    ? (["front", "side", "back"] as const).filter((a) =>
        Boolean(selectedSession.photos[a])
      )
    : [];

  function openConsentModal() {
    setConsentChecked(false);
    setAnalysisError(null);
    setConsentOpen(true);
  }

  async function handleConfirmedAnalyze() {
    if (!selectedSession || !consentChecked) return;
    setAnalyzing(true);
    setAnalysisError(null);
    setSavedNotice(null);

    try {
      const photosPayload: Array<{
        angle: PhotoAngle;
        mimeType: string;
        base64Data: string;
      }> = [];

      for (const angle of selectedAngles) {
        const meta = selectedSession.photos[angle];
        if (!meta) continue;
        const blob = await photoStorageRepository.getBlob(meta.blobId);
        if (!blob) continue;
        const base64Data = await blobToBase64(blob);
        photosPayload.push({
          angle,
          mimeType: meta.mimeType,
          base64Data,
        });
      }

      if (photosPayload.length === 0) {
        throw new Error(
          "No stored photograph blobs could be loaded for this session."
        );
      }

      const response = await fetch("/api/body-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: selectedSession.id,
          sessionDate: selectedSession.date,
          consentConfirmed: true,
          consentConfirmedAt: new Date().toISOString(),
          photos: photosPayload,
          context: {
            primaryGoal: snapshot.profile.primaryGoal,
            workoutPreference: snapshot.profile.workoutPreferenceLabel,
            associatedWeightKg: selectedSession.associatedWeightKg,
          },
        }),
      });

      const payload = (await response.json()) as {
        report?: AiBodyReport;
        error?: string;
      };

      if (!response.ok || !payload.report) {
        throw new Error(
          payload.error ||
            "AI vision provider is currently unavailable. No fabricated analysis was generated."
        );
      }

      setActiveReport(payload.report);
      setConsentOpen(false);
    } catch (err) {
      setAnalysisError(
        err instanceof Error
          ? err.message
          : "AI visual analysis could not be completed."
      );
      setConsentOpen(false);
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleSaveReport() {
    if (!activeReport) return;
    await saveAiBodyReport(activeReport);
    setSavedNotice("Structured AI report saved privately in IndexedDB.");
  }

  const isReportAlreadySaved = activeReport
    ? aiBodyReports.some((r) => r.id === activeReport.id)
    : false;

  return (
    <div className="space-y-6">
      {/* Provider Status & Explicit Privacy Control Header */}
      <Card>
        <CardHeader className="mb-4 flex-col gap-3 sm:flex-row sm:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle>AI Visual Body Observations</CardTitle>
              {providerStatus === null ? (
                <Badge tone="neutral">Checking provider...</Badge>
              ) : providerStatus.available ? (
                <Badge tone="lime">
                  {providerStatus.providerLabel} · {providerStatus.model}
                </Badge>
              ) : (
                <Badge tone="amber">Provider Not Configured</Badge>
              )}
            </div>
            <CardSubtitle>
              Photos are never uploaded automatically. Explicit user consent is
              required every time before transmitting images to an external AI
              provider.
            </CardSubtitle>
          </div>
          <Badge tone="mint">
            <Lock className="h-3 w-3" />
            Opt-in External Processing
          </Badge>
        </CardHeader>

        {/* Honest Unavailable Provider Banner */}
        {providerStatus && !providerStatus.available ? (
          <div
            role="status"
            className="mb-5 flex items-start gap-3 rounded-xl border border-[#e9b34c]/30 bg-[#e9b34c]/5 p-4 text-xs"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#e9b34c]" />
            <div className="space-y-1">
              <div className="font-semibold text-[#f2f4f7]">
                External AI Vision Provider Unavailable
              </div>
              <p className="leading-relaxed text-[#98a2b3]">
                {providerStatus.reason}
              </p>
              <p className="text-[11px] text-[#7b8594]">
                MyOwnFitness never generates fake or placeholder AI body
                analysis when a real vision provider key is missing.
              </p>
            </div>
          </div>
        ) : null}

        {analysisError ? (
          <div
            role="alert"
            className="mb-5 flex items-start gap-3 rounded-xl border border-[#e56b6f]/35 bg-[#29171a] p-3.5 text-xs text-[#f09ca0]"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{analysisError}</span>
          </div>
        ) : null}

        {photoSessions.length > 0 && selectedSession ? (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <div>
                <label
                  htmlFor="ai-session-select"
                  className="mb-1.5 block text-xs font-medium text-[#98a2b3]"
                >
                  Select saved photo session
                </label>
                <select
                  id="ai-session-select"
                  value={selectedSession.id}
                  onChange={(e) => {
                    setSelectedSessionIdDraft(e.target.value);
                    setAnalysisError(null);
                  }}
                  className="w-full rounded-xl border border-[#2a303a] bg-[#101215] px-3 py-2 text-sm text-[#f2f4f7] focus:border-[#b8f25a]/60 focus:outline-none"
                >
                  {photoSessions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {formatShortDate(s.date)} ({s.date})
                      {s.associatedWeightKg !== null
                        ? ` · ${s.associatedWeightKg.toFixed(1)} kg`
                        : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-xl border border-[#232830] bg-[#111316] p-3.5 text-xs">
                <div className="font-semibold text-[#f2f4f7]">
                  Strict Observation Scope
                </div>
                <ul className="mt-2 space-y-1.5 text-[11px] text-[#8b95a5]">
                  <li>• Observable posture, symmetry & visible development only</li>
                  <li>• Never estimates exact weight or body-fat percentage</li>
                  <li>• Never diagnoses medical conditions</li>
                  <li>• Constructive recomposition & tracking suggestions only</li>
                </ul>
              </div>

              <Button
                variant="primary"
                className="w-full"
                onClick={openConsentModal}
                disabled={selectedAngles.length === 0 || analyzing}
              >
                <Sparkles className="h-4 w-4" />
                {analyzing
                  ? "Analyzing Session..."
                  : "Review Consent & Run AI Analysis"}
              </Button>
            </div>

            <div className="lg:col-span-7">
              <div className="mb-2 text-xs font-medium text-[#98a2b3]">
                Photos in selected session ({selectedAngles.length} angle
                {selectedAngles.length === 1 ? "" : "s"})
              </div>
              <div className="grid grid-cols-3 gap-3">
                {(["front", "side", "back"] as const).map((angle) => {
                  const meta = selectedSession.photos[angle];
                  return (
                    <div
                      key={angle}
                      className="overflow-hidden rounded-xl border border-[#222730] bg-[#0b0c0e]"
                    >
                      <div className="aspect-[3/4] w-full">
                        {meta ? (
                          <IndexedPhoto
                            blobId={meta.blobId}
                            alt={`Selected ${angle} photo`}
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[10px] text-[#525b68]">
                            Not included
                          </div>
                        )}
                      </div>
                      <div className="border-t border-[#1e232a] py-1 text-center text-[10px] capitalize text-[#8b95a5]">
                        {angle}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <EmptyState
            icon={<Bot className="h-5 w-5" />}
            title="Upload a photo session first"
            description="Create a private Front, Side, or Back photo session before requesting an opt-in AI visual observation report."
            actionLabel="Create Photo Session"
            onAction={onGoToUpload}
          />
        )}
      </Card>

      {/* Active / Viewed Structured AI Report */}
      {activeReport ? (
        <Card className="border-[#b8f25a]/25">
          <CardHeader className="mb-4 flex-col gap-3 sm:flex-row sm:items-start">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle>Structured AI Body Report</CardTitle>
                <Badge tone="amber">Approximate AI Observations</Badge>
                <Badge tone="neutral">
                  {activeReport.provider} · {activeReport.model}
                </Badge>
              </div>
              <CardSubtitle>
                Session {formatShortDate(activeReport.sessionDate)} · Angles:{" "}
                {activeReport.anglesAnalyzed.join(", ")}
              </CardSubtitle>
            </div>
            <div className="flex items-center gap-2">
              {!isReportAlreadySaved ? (
                <Button variant="primary" size="sm" onClick={handleSaveReport}>
                  <Save className="h-3.5 w-3.5" />
                  Save Report
                </Button>
              ) : (
                <Badge tone="lime">
                  <CheckCircle2 className="h-3 w-3" />
                  Saved
                </Badge>
              )}
            </div>
          </CardHeader>

          {savedNotice ? (
            <div className="mb-4 rounded-xl border border-[#b8f25a]/30 bg-[#b8f25a]/10 px-3.5 py-2 text-xs text-[#b8f25a]">
              {savedNotice}
            </div>
          ) : null}

          <div className="mb-5 rounded-xl border border-[#2a303a] bg-[#111316] px-3.5 py-2.5 text-[11px] text-[#98a2b3]">
            {activeReport.disclaimer}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-[#232830] bg-[#111316] p-4">
              <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#b8f25a]">
                1. Body Overview
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#d0d5dd]">
                {activeReport.sections.bodyOverview}
              </p>
            </div>

            <div className="rounded-xl border border-[#232830] bg-[#111316] p-4">
              <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#b8f25a]">
                2. Observable Posture Characteristics
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#d0d5dd]">
                {activeReport.sections.observablePosture}
              </p>
            </div>

            <div className="rounded-xl border border-[#232830] bg-[#111316] p-4">
              <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#b8f25a]">
                3. Visible Muscle Development
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#d0d5dd]">
                {activeReport.sections.visibleMuscleDevelopment}
              </p>
            </div>

            <div className="rounded-xl border border-[#232830] bg-[#111316] p-4">
              <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#b8f25a]">
                4. Areas to Monitor & Progress Baseline
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#d0d5dd]">
                {activeReport.sections.areasToMonitor}
              </p>
              <p className="mt-2 border-t border-[#1e232a] pt-2 text-xs leading-relaxed text-[#98a2b3]">
                {activeReport.sections.progressBaseline}
              </p>
            </div>

            <div className="rounded-xl border border-[#232830] bg-[#111316] p-4">
              <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#4cd4a9]">
                5. Training Priorities
              </h3>
              <ul className="mt-2 space-y-1.5 text-xs text-[#d0d5dd]">
                {activeReport.sections.trainingPriorities.map((item, i) => (
                  <li key={i}>• {item}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-[#232830] bg-[#111316] p-4">
              <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#4cd4a9]">
                6. Tracking Focus & Future Comparisons
              </h3>
              <ul className="mt-2 space-y-1.5 text-xs text-[#d0d5dd]">
                {activeReport.sections.recommendedTrackingFocus.map(
                  (item, i) => (
                    <li key={`tf-${i}`}>• {item}</li>
                  )
                )}
                {activeReport.sections.futureComparisonSuggestions.map(
                  (item, i) => (
                    <li key={`fc-${i}`} className="text-[#98a2b3]">
                      • {item}
                    </li>
                  )
                )}
              </ul>
            </div>
          </div>
        </Card>
      ) : null}

      {/* Saved Reports History */}
      <Card>
        <CardHeader className="mb-4">
          <div>
            <CardTitle>Saved AI Assessment Reports</CardTitle>
            <CardSubtitle>
              Previously saved reports stored locally for longitudinal reference
            </CardSubtitle>
          </div>
          <Badge tone="neutral">{aiBodyReports.length} saved</Badge>
        </CardHeader>

        {aiBodyReports.length > 0 ? (
          <div className="divide-y divide-[#1e232a]">
            {aiBodyReports.map((rep) => (
              <div
                key={rep.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[#f2f4f7]">
                      Session {formatShortDate(rep.sessionDate)}
                    </span>
                    <Badge tone="neutral">{rep.provider}</Badge>
                    <Badge tone="amber">Approximate AI</Badge>
                  </div>
                  <p className="mt-1 max-w-xl truncate text-[#8b95a5]">
                    {rep.sections.bodyOverview}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setActiveReport(rep)}
                  >
                    <FileText className="h-3.5 w-3.5" />
                    View Report
                  </Button>
                  {confirmDeleteReportId === rep.id ? (
                    <div className="inline-flex items-center gap-1">
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={async () => {
                          await deleteAiBodyReport(rep.id);
                          setConfirmDeleteReportId(null);
                          if (activeReport?.id === rep.id) {
                            setActiveReport(null);
                          }
                        }}
                      >
                        Delete
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setConfirmDeleteReportId(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteReportId(rep.id)}
                      aria-label={`Delete report from ${rep.sessionDate}`}
                      className="rounded-lg p-1.5 text-[#727d8d] hover:bg-[#1c2026] hover:text-[#e56b6f] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<FileText className="h-5 w-5" />}
            title="No saved AI reports yet"
            description="When an AI vision provider is configured and you explicitly confirm consent, generated reports can be saved here."
          />
        )}
      </Card>

      {/* EXPLICIT EXTERNAL AI CONSENT MODAL */}
      <Modal
        open={consentOpen}
        onClose={() => setConsentOpen(false)}
        title="Explicit Consent for External AI Processing"
        description="Please review and confirm before any photograph leaves your device."
      >
        <div className="space-y-4 text-xs leading-relaxed text-[#98a2b3]">
          <div className="rounded-xl border border-[#2a303a] bg-[#111316] p-3.5 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-[#f2f4f7]">
              <ShieldCheck className="h-4 w-4 text-[#b8f25a]" />
              <span>What will be transmitted</span>
            </div>
            <p>
              Selected session:{" "}
              <strong className="text-[#f2f4f7]">
                {selectedSession?.date ?? "—"}
              </strong>{" "}
              ({selectedAngles.map((a) => a.toUpperCase()).join(", ")}).
            </p>
            <p>
              External provider:{" "}
              <strong className="text-[#f2f4f7]">
                {providerStatus?.available
                  ? `${providerStatus.providerLabel} (${providerStatus.model})`
                  : "No provider API key currently configured"}
              </strong>
              .
            </p>
          </div>

          <div className="rounded-xl border border-[#2a303a] bg-[#111316] p-3.5 space-y-1.5">
            <div className="font-semibold text-[#f2f4f7]">
              Accuracy & Privacy Guarantees
            </div>
            <p>
              • Results are labeled as approximate AI observations only — never
              exact body weight, exact body-fat percentage, or medical advice.
            </p>
            <p>
              • Photographs are never uploaded automatically; transmission only
              occurs when you confirm this dialog.
            </p>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#2f3642] bg-[#15181c] p-3 text-[#e4e7ec]">
            <input
              type="checkbox"
              checked={consentChecked}
              onChange={(e) => setConsentChecked(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-[#b8f25a]"
            />
            <span>
              I explicitly consent to sending the selected progress photograph(s)
              to the external AI provider for approximate visual fitness
              observations.
            </span>
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setConsentOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={!consentChecked || analyzing}
              onClick={handleConfirmedAnalyze}
            >
              {analyzing ? "Processing..." : "Confirm & Run Analysis"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
