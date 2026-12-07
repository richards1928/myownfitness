"use client";

import React, { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Camera,
  GitCompare,
  Pencil,
  Plus,
  Ruler,
  Scale,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import {
  Card,
  CardHeader,
  CardSubtitle,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DataOriginBadge } from "@/components/ui/data-origin-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { WeightProgressChart } from "@/components/charts/weight-progress-chart";
import { PhotoSessionManager } from "@/components/body-analysis/photo-session-manager";
import { VisualComparison } from "@/components/body-analysis/visual-comparison";
import { BodyMeasurementsPanel } from "@/components/body-analysis/body-measurements-panel";
import { AiBodyAnalysisPanel } from "@/components/body-analysis/ai-body-analysis-panel";
import { useFitness } from "@/providers/fitness-provider";
import {
  calculateBmi,
  cmToFeetInches,
  formatShortDate,
} from "@/lib/utils";
import type { WeightEntry } from "@/types/fitness";

const INPUT_CLASS =
  "w-full rounded-xl border border-[#2a303a] bg-[#101215] px-3 py-2 text-sm text-[#f2f4f7] placeholder:text-[#5c6675] focus:border-[#b8f25a]/60 focus:outline-none";

type BodyTab = "weight" | "photos" | "compare" | "measurements" | "ai";

function isValidTab(value: string | null): value is BodyTab {
  return (
    value === "weight" ||
    value === "photos" ||
    value === "compare" ||
    value === "measurements" ||
    value === "ai"
  );
}

function BodyAnalysisContent() {
  const searchParams = useSearchParams();
  const urlTab = searchParams.get("tab");

  const {
    snapshot,
    todayIso,
    effectiveWeightEntries,
    weightOrigin,
    weightSummary,
    photoSessions,
    aiBodyReports,
    logWeight,
    updateWeight,
    deleteWeight,
  } = useFitness();
  const { profile } = snapshot;

  const [activeTabDraft, setActiveTabDraft] = useState<BodyTab | null>(null);
  const activeTab: BodyTab =
    activeTabDraft ?? (isValidTab(urlTab) ? urlTab : "weight");

  const [preferredCompareId, setPreferredCompareId] = useState<string | null>(
    null
  );
  const [preferredAnalyzeId, setPreferredAnalyzeId] = useState<string | null>(
    null
  );

  // Phase 2 Weight Tracker state (preserved intact)
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [weightInputDraft, setWeightInputDraft] = useState<string | null>(null);
  const [weightDateDraft, setWeightDateDraft] = useState<string | null>(null);
  const [weightNote, setWeightNote] = useState("");
  const [allowDuplicate, setAllowDuplicate] = useState(false);
  const [weightError, setWeightError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const weightInput = weightInputDraft ?? String(weightSummary.latestWeightKg);
  const weightDate = weightDateDraft ?? todayIso;

  const currentBmi = calculateBmi(
    weightSummary.latestWeightKg,
    profile.heightCm
  );
  const targetBmi = calculateBmi(profile.targetWeightKg, profile.heightCm);

  const existingDuplicate = !editingEntryId
    ? snapshot.weightEntries.find((w) => w.date === weightDate)
    : undefined;

  function startEditing(entry: WeightEntry) {
    setEditingEntryId(entry.id);
    setWeightInputDraft(String(entry.weightKg));
    setWeightDateDraft(entry.date);
    setWeightNote(entry.note ?? "");
    setAllowDuplicate(false);
    setWeightError(null);
  }

  function cancelEditing() {
    setEditingEntryId(null);
    setWeightInputDraft(null);
    setWeightDateDraft(null);
    setWeightNote("");
    setAllowDuplicate(false);
    setWeightError(null);
  }

  async function handleWeightSubmit(e: React.FormEvent) {
    e.preventDefault();
    setWeightError(null);
    const numeric = Number.parseFloat(weightInput);

    if (editingEntryId) {
      const res = await updateWeight({
        id: editingEntryId,
        weightKg: numeric,
        date: weightDate,
        note: weightNote,
      });
      if (!res.ok) {
        setWeightError(res.error ?? "Unable to update entry.");
        return;
      }
      cancelEditing();
      return;
    }

    const res = await logWeight({
      weightKg: numeric,
      date: weightDate,
      note: weightNote,
      allowDuplicateDate: allowDuplicate,
    });
    if (!res.ok) {
      setWeightError(res.error ?? "Unable to save weight entry.");
      return;
    }
    setWeightInputDraft(null);
    setWeightNote("");
    setAllowDuplicate(false);
  }

  const chronologicalWeights = [...snapshot.weightEntries];
  const reversedWeights = [...snapshot.weightEntries].reverse();

  const tabs: Array<{
    id: BodyTab;
    label: string;
    icon: React.ReactNode;
    count?: number;
  }> = [
    {
      id: "weight",
      label: "Weight Tracker",
      icon: <Scale className="h-3.5 w-3.5" />,
      count: snapshot.weightEntries.length,
    },
    {
      id: "photos",
      label: "Photo Sessions",
      icon: <Camera className="h-3.5 w-3.5" />,
      count: photoSessions.length,
    },
    {
      id: "compare",
      label: "Visual Compare",
      icon: <GitCompare className="h-3.5 w-3.5" />,
    },
    {
      id: "measurements",
      label: "Measurements",
      icon: <Ruler className="h-3.5 w-3.5" />,
      count: snapshot.bodyMeasurements.length,
    },
    {
      id: "ai",
      label: "AI Analysis",
      icon: <Sparkles className="h-3.5 w-3.5" />,
      count: aiBodyReports.length,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Body Intelligence & Biometrics"
        title="Body Analysis"
        description="Track scale weight, private progress photo sessions, side-by-side visual comparisons, 7-site tape measurements, and opt-in AI visual observations."
      />

      {/* Module Sub-Navigation */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-[#232830] bg-[#15181c] p-1.5">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTabDraft(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                isActive
                  ? "bg-[#b8f25a] text-[#0b0c0e] font-semibold"
                  : "text-[#98a2b3] hover:bg-[#1c2026] hover:text-[#f2f4f7]"
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {typeof tab.count === "number" && tab.count > 0 ? (
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                    isActive
                      ? "bg-[#0b0c0e]/15 text-[#0b0c0e]"
                      : "bg-[#232830] text-[#d0d5dd]"
                  }`}
                >
                  {tab.count}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Weight Tracker (Full Phase 2 preserved) */}
      {activeTab === "weight" ? (
        <div className="space-y-6">
          <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
            <Card padding="sm">
              <div className="text-[11px] font-medium text-[#8b95a5]">
                Starting Weight
              </div>
              <div className="mt-1.5 text-2xl font-semibold text-[#f2f4f7] tabular-nums">
                {weightSummary.startingWeightKg.toFixed(1)}{" "}
                <span className="text-xs font-normal text-[#727d8d]">kg</span>
              </div>
              <div className="mt-1 text-[11px] text-[#727d8d]">
                {weightSummary.hasLoggedWeights
                  ? "First logged entry"
                  : "Profile baseline"}
              </div>
            </Card>

            <Card padding="sm">
              <div className="text-[11px] font-medium text-[#8b95a5]">
                Latest Weight
              </div>
              <div className="mt-1.5 text-2xl font-semibold text-[#b8f25a] tabular-nums">
                {weightSummary.latestWeightKg.toFixed(1)}{" "}
                <span className="text-xs font-normal text-[#8b95a5]">kg</span>
              </div>
              <div className="mt-1 text-[11px] text-[#727d8d]">
                {weightSummary.latestEntryDate
                  ? `Logged ${formatShortDate(weightSummary.latestEntryDate)}`
                  : "No weigh-ins yet"}
              </div>
            </Card>

            <Card padding="sm">
              <div className="text-[11px] font-medium text-[#8b95a5]">
                Target Weight
              </div>
              <div className="mt-1.5 text-2xl font-semibold text-[#f2f4f7] tabular-nums">
                {weightSummary.targetWeightKg.toFixed(1)}{" "}
                <span className="text-xs font-normal text-[#727d8d]">kg</span>
              </div>
              <div className="mt-1 text-[11px] text-[#727d8d] tabular-nums">
                BMI {currentBmi} → {targetBmi}
              </div>
            </Card>

            <Card padding="sm">
              <div className="text-[11px] font-medium text-[#8b95a5]">
                Total Weight Change
              </div>
              <div className="mt-1.5 text-2xl font-semibold text-[#f2f4f7] tabular-nums">
                {weightSummary.totalWeightChangeKg > 0 ? "+" : ""}
                {weightSummary.totalWeightChangeKg.toFixed(1)}{" "}
                <span className="text-xs font-normal text-[#727d8d]">kg</span>
              </div>
              <div className="mt-1 text-[11px] text-[#727d8d]">
                Since starting weight
              </div>
            </Card>

            <Card padding="sm" className="col-span-2 sm:col-span-1">
              <div className="text-[11px] font-medium text-[#8b95a5]">
                Remaining to Target
              </div>
              <div className="mt-1.5 text-2xl font-semibold text-[#4cd4a9] tabular-nums">
                {weightSummary.remainingToTargetKg.toFixed(1)}{" "}
                <span className="text-xs font-normal text-[#8b95a5]">kg</span>
              </div>
              <div className="mt-1 text-[11px] text-[#727d8d] tabular-nums">
                {profile.heightCm} cm ({cmToFeetInches(profile.heightCm)})
              </div>
            </Card>
          </section>

          <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <Card className="xl:col-span-5">
              <CardHeader className="mb-4">
                <div>
                  <CardTitle>
                    {editingEntryId ? "Edit Weight Entry" : "Add Weight Entry"}
                  </CardTitle>
                  <CardSubtitle>
                    {editingEntryId
                      ? "Update weight, date, or notes for the selected entry"
                      : "Record your weigh-in to plot real progression"}
                  </CardSubtitle>
                </div>
                {editingEntryId ? (
                  <Button variant="ghost" size="sm" onClick={cancelEditing}>
                    <X className="h-3.5 w-3.5" />
                    Cancel
                  </Button>
                ) : (
                  <Scale className="h-4 w-4 text-[#b8f25a]" />
                )}
              </CardHeader>

              <form onSubmit={handleWeightSubmit} className="space-y-4">
                {weightError ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-[#e56b6f]/35 bg-[#29171a] px-3 py-2.5 text-xs text-[#f09ca0]"
                  >
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{weightError}</span>
                  </div>
                ) : null}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="wt-kg"
                      className="mb-1.5 block text-xs font-medium text-[#98a2b3]"
                    >
                      Weight (kg)
                    </label>
                    <input
                      id="wt-kg"
                      type="number"
                      step="0.1"
                      min="25"
                      max="300"
                      required
                      value={weightInput}
                      onChange={(e) => setWeightInputDraft(e.target.value)}
                      className={`${INPUT_CLASS} tabular-nums`}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="wt-date"
                      className="mb-1.5 block text-xs font-medium text-[#98a2b3]"
                    >
                      Date
                    </label>
                    <input
                      id="wt-date"
                      type="date"
                      required
                      value={weightDate}
                      onChange={(e) => {
                        setWeightDateDraft(e.target.value);
                        setAllowDuplicate(false);
                        setWeightError(null);
                      }}
                      className={`${INPUT_CLASS} tabular-nums`}
                    />
                  </div>
                </div>

                {existingDuplicate ? (
                  <div className="rounded-xl border border-[#e9b34c]/30 bg-[#e9b34c]/5 p-3 text-xs">
                    <div className="font-medium text-[#e9b34c]">
                      Existing entry on {weightDate}:{" "}
                      {existingDuplicate.weightKg.toFixed(1)} kg
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <label className="flex cursor-pointer items-center gap-2 text-[#e4e7ec]">
                        <input
                          type="checkbox"
                          checked={allowDuplicate}
                          onChange={(e) => setAllowDuplicate(e.target.checked)}
                          className="h-3.5 w-3.5 accent-[#b8f25a]"
                        />
                        <span>Allow duplicate date</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => startEditing(existingDuplicate)}
                        className="font-medium text-[#b8f25a] hover:underline cursor-pointer"
                      >
                        Edit existing instead
                      </button>
                    </div>
                  </div>
                ) : null}

                <div>
                  <label
                    htmlFor="wt-note"
                    className="mb-1.5 block text-xs font-medium text-[#98a2b3]"
                  >
                    Optional notes
                  </label>
                  <input
                    id="wt-note"
                    type="text"
                    placeholder="e.g. Morning fasted, post-rest day"
                    value={weightNote}
                    onChange={(e) => setWeightNote(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <Button type="submit" variant="primary" className="w-full">
                  <Plus className="h-4 w-4" />
                  {editingEntryId
                    ? "Update Weight Entry"
                    : "Save Weight Entry"}
                </Button>
              </form>
            </Card>

            <Card className="xl:col-span-7">
              <CardHeader className="mb-5">
                <div>
                  <CardTitle>Weight Progression Chart</CardTitle>
                  <CardSubtitle>
                    Generated strictly from your logged weigh-in entries
                  </CardSubtitle>
                </div>
                <DataOriginBadge origin={weightOrigin} />
              </CardHeader>

              {effectiveWeightEntries.length > 0 ? (
                <WeightProgressChart
                  entries={effectiveWeightEntries}
                  targetWeightKg={profile.targetWeightKg}
                  height={250}
                />
              ) : (
                <EmptyState
                  icon={<Scale className="h-5 w-5" />}
                  title="No weight entries logged yet"
                  description="Add your first weigh-in on the left to start generating your real weight progression curve toward 60 kg."
                />
              )}
            </Card>
          </section>

          <Card>
            <CardHeader className="mb-4">
              <div>
                <CardTitle>Weight History</CardTitle>
                <CardSubtitle>
                  Edit any entry or remove entries safely with confirmation
                </CardSubtitle>
              </div>
              <DataOriginBadge
                origin={snapshot.weightEntries.length > 0 ? "user" : "empty"}
              />
            </CardHeader>

            {reversedWeights.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#232830] text-[#727d8d]">
                      <th className="pb-2.5 font-medium">Date</th>
                      <th className="pb-2.5 font-medium">Weight</th>
                      <th className="pb-2.5 font-medium">Change</th>
                      <th className="pb-2.5 font-medium">Notes</th>
                      <th className="pb-2.5 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1e232a]">
                    {reversedWeights.map((entry) => {
                      const chronIdx = chronologicalWeights.findIndex(
                        (w) => w.id === entry.id
                      );
                      const prevEntry =
                        chronIdx > 0 ? chronologicalWeights[chronIdx - 1] : null;
                      const delta = prevEntry
                        ? Number(
                            (entry.weightKg - prevEntry.weightKg).toFixed(1)
                          )
                        : null;

                      return (
                        <tr key={entry.id} className="hover:bg-[#191d23]/60">
                          <td className="py-3 font-medium text-[#f2f4f7] tabular-nums">
                            {formatShortDate(entry.date)}{" "}
                            <span className="text-[11px] font-normal text-[#667085]">
                              ({entry.date})
                            </span>
                          </td>
                          <td className="py-3 font-mono font-semibold text-[#b8f25a] tabular-nums">
                            {entry.weightKg.toFixed(1)} kg
                          </td>
                          <td className="py-3 font-mono tabular-nums">
                            {delta === null ? (
                              <span className="text-[#667085]">Baseline</span>
                            ) : (
                              <span
                                className={
                                  delta <= 0
                                    ? "text-[#4cd4a9]"
                                    : "text-[#e9b34c]"
                                }
                              >
                                {delta > 0
                                  ? `+${delta.toFixed(1)}`
                                  : delta.toFixed(1)}{" "}
                                kg
                              </span>
                            )}
                          </td>
                          <td className="max-w-[260px] truncate py-3 text-[#8b95a5]">
                            {entry.note || "—"}
                          </td>
                          <td className="py-3 text-right">
                            {confirmDeleteId === entry.id ? (
                              <div className="inline-flex items-center gap-1.5">
                                <Button
                                  variant="danger"
                                  size="sm"
                                  onClick={async () => {
                                    await deleteWeight(entry.id);
                                    setConfirmDeleteId(null);
                                    if (editingEntryId === entry.id) {
                                      cancelEditing();
                                    }
                                  }}
                                >
                                  Confirm Delete
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setConfirmDeleteId(null)}
                                >
                                  Cancel
                                </Button>
                              </div>
                            ) : (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => startEditing(entry)}
                                  aria-label={`Edit weight entry ${entry.date}`}
                                  className="rounded-lg p-1.5 text-[#8b95a5] transition-colors hover:bg-[#1c2026] hover:text-[#f2f4f7] cursor-pointer"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(entry.id)}
                                  aria-label={`Delete weight entry ${entry.date}`}
                                  className="rounded-lg p-1.5 text-[#8b95a5] transition-colors hover:bg-[#1c2026] hover:text-[#e56b6f] cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState
                icon={<Scale className="h-5 w-5" />}
                title="No weight history recorded yet"
                description="Once you log weigh-ins, every entry appears here with edit and delete controls."
              />
            )}
          </Card>
        </div>
      ) : null}

      {/* TAB 2: Photo Sessions */}
      {activeTab === "photos" ? (
        <PhotoSessionManager
          onRequestCompare={(sessionId) => {
            setPreferredCompareId(sessionId);
            setActiveTabDraft("compare");
          }}
          onRequestAnalyze={(sessionId) => {
            setPreferredAnalyzeId(sessionId);
            setActiveTabDraft("ai");
          }}
        />
      ) : null}

      {/* TAB 3: Visual Comparison */}
      {activeTab === "compare" ? (
        <VisualComparison
          preferredLaterSessionId={preferredCompareId}
          onGoToUpload={() => setActiveTabDraft("photos")}
        />
      ) : null}

      {/* TAB 4: 7-Site Body Measurements */}
      {activeTab === "measurements" ? <BodyMeasurementsPanel /> : null}

      {/* TAB 5: Opt-in AI Body Analysis & Saved Reports */}
      {activeTab === "ai" ? (
        <AiBodyAnalysisPanel
          preferredSessionId={preferredAnalyzeId}
          onGoToUpload={() => setActiveTabDraft("photos")}
        />
      ) : null}
    </div>
  );
}

export default function BodyAnalysisPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-16 rounded-2xl border border-[#232830] bg-[#15181c]" />
        </div>
      }
    >
      <BodyAnalysisContent />
    </Suspense>
  );
}
