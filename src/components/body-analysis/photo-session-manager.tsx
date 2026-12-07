"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  GitCompare,
  Info,
  Lock,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  Upload,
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
import { IndexedPhoto } from "@/components/body-analysis/indexed-photo";
import {
  compressBodyPhoto,
  formatBytes,
  type CompressedImageResult,
} from "@/lib/utils/image-compression";
import { useFitness } from "@/providers/fitness-provider";
import { createId, formatShortDate } from "@/lib/utils";
import type {
  BodyPhotoSession,
  PhotoAngle,
  StoredPhotoMeta,
} from "@/types/fitness";

const ANGLES: Array<{ id: PhotoAngle; label: string; cue: string }> = [
  {
    id: "front",
    label: "Front View",
    cue: "Face camera straight on, relaxed arms at sides",
  },
  {
    id: "side",
    label: "Side View",
    cue: "Stand sideways, neutral spine, natural breathing",
  },
  {
    id: "back",
    label: "Back View",
    cue: "Back to camera, feet shoulder-width apart",
  },
];

const GUIDELINES = [
  "Use consistent, even indoor lighting without harsh overhead shadows.",
  "Keep camera height near chest level and the same distance each session.",
  "Wear similar fitted athletic clothing for clear visual comparison.",
  "Stand relaxed with neutral posture — avoid flexing differently across sessions.",
  "Photographs stay private in local IndexedDB storage and are never uploaded automatically.",
] as const;

const INPUT_CLASS =
  "w-full rounded-xl border border-[#2a303a] bg-[#101215] px-3 py-2 text-sm text-[#f2f4f7] placeholder:text-[#5c6675] focus:border-[#b8f25a]/60 focus:outline-none";

interface PhotoSessionManagerProps {
  onRequestCompare: (sessionId: string) => void;
  onRequestAnalyze: (sessionId: string) => void;
}

export function PhotoSessionManager({
  onRequestCompare,
  onRequestAnalyze,
}: PhotoSessionManagerProps) {
  const {
    snapshot,
    todayIso,
    photoSessions,
    savePhotoSession,
    deletePhotoSession,
  } = useFitness();

  const [sessionDateDraft, setSessionDateDraft] = useState<string | null>(null);
  const sessionDate = sessionDateDraft ?? todayIso;
  const [notes, setNotes] = useState("");
  const [draftPhotos, setDraftPhotos] = useState<
    Partial<Record<PhotoAngle, CompressedImageResult>>
  >({});
  const [dragOverAngle, setDragOverAngle] = useState<PhotoAngle | null>(null);
  const [processingAngle, setProcessingAngle] = useState<PhotoAngle | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const fileInputRefs = useRef<Record<PhotoAngle, HTMLInputElement | null>>({
    front: null,
    side: null,
    back: null,
  });

  // Keep track of preview URLs for cleanup on unmount
  const previewUrlsRef = useRef<string[]>([]);
  useEffect(() => {
    const urls = previewUrlsRef.current;
    return () => {
      for (const u of urls) {
        URL.revokeObjectURL(u);
      }
    };
  }, []);

  const matchedWeight = useMemo(() => {
    const exact = snapshot.weightEntries.find((w) => w.date === sessionDate);
    if (exact) return { weightKg: exact.weightKg, exactDate: true };
    const latestBefore = [...snapshot.weightEntries]
      .filter((w) => w.date <= sessionDate)
      .pop();
    if (latestBefore) {
      return {
        weightKg: latestBefore.weightKg,
        exactDate: false,
        date: latestBefore.date,
      };
    }
    return null;
  }, [snapshot.weightEntries, sessionDate]);

  async function handleFileSelected(angle: PhotoAngle, file: File | undefined) {
    if (!file) return;
    setError(null);
    setProcessingAngle(angle);
    try {
      const compressed = await compressBodyPhoto(file);
      previewUrlsRef.current.push(compressed.previewUrl);
      setDraftPhotos((prev) => {
        const previous = prev[angle];
        if (previous) {
          URL.revokeObjectURL(previous.previewUrl);
        }
        return { ...prev, [angle]: compressed };
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not process selected photo."
      );
    } finally {
      setProcessingAngle(null);
    }
  }

  function removeDraftPhoto(angle: PhotoAngle) {
    setDraftPhotos((prev) => {
      const existing = prev[angle];
      if (existing) {
        URL.revokeObjectURL(existing.previewUrl);
      }
      const next = { ...prev };
      delete next[angle];
      return next;
    });
    const inputEl = fileInputRefs.current[angle];
    if (inputEl) inputEl.value = "";
  }

  const uploadedAngleCount = Object.keys(draftPhotos).length;

  async function handleSaveSession(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSavedNotice(null);

    if (uploadedAngleCount === 0) {
      setError(
        "Upload at least one photograph (Front, Side, or Back) before saving a session."
      );
      return;
    }

    setSaving(true);
    try {
      const now = new Date().toISOString();
      const sessionId = createId("ps");
      const photosMeta: Partial<Record<PhotoAngle, StoredPhotoMeta>> = {};
      const blobsById: Record<string, Blob> = {};

      for (const angle of ["front", "side", "back"] as const) {
        const draft = draftPhotos[angle];
        if (!draft) continue;
        const blobId = `${sessionId}-${angle}`;
        blobsById[blobId] = draft.blob;
        photosMeta[angle] = {
          blobId,
          angle,
          mimeType: draft.mimeType,
          sizeBytes: draft.sizeBytes,
          width: draft.width,
          height: draft.height,
          capturedAt: now,
        };
      }

      const session: BodyPhotoSession = {
        id: sessionId,
        date: sessionDate,
        notes: notes.trim() || undefined,
        associatedWeightKg: matchedWeight ? matchedWeight.weightKg : null,
        photos: photosMeta,
        createdAt: now,
        updatedAt: now,
      };

      await savePhotoSession(session, blobsById);

      // Clear draft cleanly
      for (const angle of ["front", "side", "back"] as const) {
        removeDraftPhoto(angle);
      }
      setNotes("");
      setSessionDateDraft(null);
      setSavedNotice(
        `Photo session saved privately for ${formatShortDate(session.date)}.`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to save photo session to IndexedDB."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Photography Guidelines & Privacy Banner */}
      <Card padding="sm" className="border-[#232830] bg-[#121519]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#b8f25a]/25 bg-[#b8f25a]/10 text-[#b8f25a]">
              <Info className="h-4 w-4" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#f2f4f7]">
                  Consistent Photography Guidelines
                </h2>
                <Badge tone="mint">
                  <Lock className="h-3 w-3" />
                  Private IndexedDB Storage
                </Badge>
              </div>
              <ul className="mt-2 grid grid-cols-1 gap-x-6 gap-y-1 text-xs text-[#8b95a5] md:grid-cols-2">
                {GUIDELINES.map((tip) => (
                  <li key={tip} className="flex items-start gap-1.5">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#b8f25a]" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </Card>

      {/* New Photo Session Upload Form */}
      <Card>
        <CardHeader className="mb-5">
          <div>
            <CardTitle>Create Body Photo Session</CardTitle>
            <CardSubtitle>
              Drag and drop or select Front, Side, and Back photos. Images are
              compressed client-side and stored privately on your device.
            </CardSubtitle>
          </div>
          <Badge tone={uploadedAngleCount > 0 ? "lime" : "neutral"}>
            {uploadedAngleCount} / 3 angles ready
          </Badge>
        </CardHeader>

        <form onSubmit={handleSaveSession} className="space-y-5">
          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-[#e56b6f]/35 bg-[#29171a] px-3.5 py-2.5 text-xs text-[#f09ca0]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          {savedNotice ? (
            <div className="flex items-center gap-2 rounded-xl border border-[#b8f25a]/30 bg-[#b8f25a]/10 px-3.5 py-2.5 text-xs text-[#b8f25a]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{savedNotice}</span>
            </div>
          ) : null}

          {/* 3-Angle Upload Dropzones */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {ANGLES.map((angle) => {
              const draft = draftPhotos[angle.id];
              const isDragging = dragOverAngle === angle.id;
              const isBusy = processingAngle === angle.id;

              return (
                <div
                  key={angle.id}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverAngle(angle.id);
                  }}
                  onDragLeave={() => setDragOverAngle(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOverAngle(null);
                    const file = e.dataTransfer.files?.[0];
                    void handleFileSelected(angle.id, file);
                  }}
                  className={`flex flex-col overflow-hidden rounded-2xl border transition-colors ${
                    isDragging
                      ? "border-[#b8f25a] bg-[#b8f25a]/5"
                      : "border-[#252b34] bg-[#111316]"
                  }`}
                >
                  <div className="flex items-center justify-between border-b border-[#1e232a] px-3.5 py-2.5">
                    <span className="text-xs font-semibold text-[#f2f4f7]">
                      {angle.label}
                    </span>
                    {draft ? (
                      <span className="font-mono text-[10px] text-[#8b95a5] tabular-nums">
                        {formatBytes(draft.sizeBytes)}
                      </span>
                    ) : (
                      <span className="text-[10px] text-[#667085]">
                        Optional
                      </span>
                    )}
                  </div>

                  <input
                    ref={(el) => {
                      fileInputRefs.current[angle.id] = el;
                    }}
                    id={`photo-upload-${angle.id}`}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/*"
                    aria-label={`Upload ${angle.label}`}
                    className="sr-only"
                    onChange={(e) =>
                      void handleFileSelected(angle.id, e.target.files?.[0])
                    }
                  />

                  {draft ? (
                    <div className="flex flex-1 flex-col">
                      <div className="relative aspect-[3/4] w-full bg-[#0b0c0e]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={draft.previewUrl}
                          alt={`${angle.label} preview`}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 border-t border-[#1e232a] p-2.5">
                        <Button
                          variant="secondary"
                          size="sm"
                          className="flex-1"
                          onClick={() =>
                            fileInputRefs.current[angle.id]?.click()
                          }
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          Replace
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => removeDraftPhoto(angle.id)}
                          aria-label={`Remove ${angle.label}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRefs.current[angle.id]?.click()}
                      className="flex aspect-[3/4] w-full flex-col items-center justify-center p-5 text-center transition-colors hover:bg-[#161a20] cursor-pointer"
                    >
                      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-[#2a313c] bg-[#15181c] text-[#98a2b3]">
                        {isBusy ? (
                          <RefreshCw className="h-5 w-5 animate-spin text-[#b8f25a]" />
                        ) : (
                          <Upload className="h-5 w-5" />
                        )}
                      </div>
                      <span className="text-xs font-semibold text-[#e4e7ec]">
                        {isBusy
                          ? "Compressing image..."
                          : `Drop or select ${angle.label}`}
                      </span>
                      <span className="mt-1 max-w-[200px] text-[11px] leading-relaxed text-[#727d8d]">
                        {angle.cue}
                      </span>
                      <span className="mt-3 inline-flex items-center gap-1 rounded-lg border border-[#262d37] bg-[#15181c] px-2.5 py-1 text-[10px] font-medium text-[#98a2b3]">
                        <Camera className="h-3 w-3 text-[#b8f25a]" />
                        JPG, PNG, WebP · Camera or Gallery
                      </span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Session Metadata */}
          <div className="grid grid-cols-1 gap-4 border-t border-[#232830] pt-4 md:grid-cols-12">
            <div className="md:col-span-3">
              <label
                htmlFor="ps-date"
                className="mb-1.5 block text-xs font-medium text-[#98a2b3]"
              >
                Session date
              </label>
              <input
                id="ps-date"
                type="date"
                required
                value={sessionDate}
                onChange={(e) => setSessionDateDraft(e.target.value)}
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>

            <div className="md:col-span-3">
              <div className="mb-1.5 text-xs font-medium text-[#98a2b3]">
                Associated weight
              </div>
              <div className="flex h-[38px] items-center rounded-xl border border-[#232830] bg-[#111316] px-3 text-xs text-[#d0d5dd] tabular-nums">
                {matchedWeight ? (
                  <span>
                    <strong className="text-[#b8f25a]">
                      {matchedWeight.weightKg.toFixed(1)} kg
                    </strong>{" "}
                    <span className="text-[#727d8d]">
                      {matchedWeight.exactDate
                        ? "(same day)"
                        : `(from ${formatShortDate(matchedWeight.date ?? "")})`}
                    </span>
                  </span>
                ) : (
                  <span className="text-[#667085]">No logged weigh-in</span>
                )}
              </div>
            </div>

            <div className="md:col-span-6">
              <label
                htmlFor="ps-notes"
                className="mb-1.5 block text-xs font-medium text-[#98a2b3]"
              >
                Optional session notes
              </label>
              <input
                id="ps-notes"
                type="text"
                placeholder="e.g. Week 1 baseline, morning lighting, fasted"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-[11px] text-[#7b8594]">
              Photos are stored strictly in local IndexedDB — never sent to any
              AI service without explicit confirmation.
            </span>
            <Button
              type="submit"
              variant="primary"
              disabled={saving || uploadedAngleCount === 0}
            >
              <Save className="h-4 w-4" />
              {saving ? "Saving Session..." : "Save Photo Session"}
            </Button>
          </div>
        </form>
      </Card>

      {/* Saved Photo Session History */}
      <Card>
        <CardHeader className="mb-4">
          <div>
            <CardTitle>Photo Session History</CardTitle>
            <CardSubtitle>
              {photoSessions.length === 0
                ? "No saved body photo sessions yet"
                : `${photoSessions.length} private session${photoSessions.length === 1 ? "" : "s"} stored in IndexedDB`}
            </CardSubtitle>
          </div>
          {photoSessions.length >= 2 ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onRequestCompare(photoSessions[0]!.id)}
            >
              <GitCompare className="h-3.5 w-3.5 text-[#b8f25a]" />
              Compare Sessions
            </Button>
          ) : null}
        </CardHeader>

        {photoSessions.length > 0 ? (
          <div className="space-y-4">
            {photoSessions.map((session) => {
              const angles = (["front", "side", "back"] as const).filter(
                (a) => Boolean(session.photos[a])
              );

              return (
                <div
                  key={session.id}
                  className="rounded-2xl border border-[#232830] bg-[#111316] p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[#f2f4f7] tabular-nums">
                          {formatShortDate(session.date)} ({session.date})
                        </span>
                        {session.associatedWeightKg !== null ? (
                          <Badge tone="lime">
                            {session.associatedWeightKg.toFixed(1)} kg
                          </Badge>
                        ) : null}
                        <Badge tone="neutral">
                          {angles.length} angle{angles.length === 1 ? "" : "s"}
                        </Badge>
                      </div>
                      {session.notes ? (
                        <p className="mt-1 text-xs text-[#8b95a5]">
                          {session.notes}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => onRequestAnalyze(session.id)}
                      >
                        <Sparkles className="h-3.5 w-3.5 text-[#b8f25a]" />
                        AI Analysis
                      </Button>

                      {photoSessions.length >= 2 ? (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => onRequestCompare(session.id)}
                        >
                          <GitCompare className="h-3.5 w-3.5" />
                          Compare
                        </Button>
                      ) : null}

                      {confirmDeleteId === session.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={async () => {
                              await deletePhotoSession(session);
                              setConfirmDeleteId(null);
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
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setConfirmDeleteId(session.id)}
                          aria-label={`Delete photo session ${session.date}`}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-[#8b95a5] hover:text-[#e56b6f]" />
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* 3-Angle Thumbnails */}
                  <div className="mt-3.5 grid grid-cols-3 gap-2.5 sm:max-w-lg">
                    {(["front", "side", "back"] as const).map((angle) => {
                      const meta = session.photos[angle];
                      return (
                        <div
                          key={angle}
                          className="overflow-hidden rounded-xl border border-[#222730] bg-[#0b0c0e]"
                        >
                          <div className="aspect-[3/4] w-full">
                            {meta ? (
                              <IndexedPhoto
                                blobId={meta.blobId}
                                alt={`${session.date} ${angle} view`}
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-[10px] text-[#525b68]">
                                Not captured
                              </div>
                            )}
                          </div>
                          <div className="border-t border-[#1e232a] px-2 py-1 text-center text-[10px] font-medium capitalize text-[#8b95a5]">
                            {angle}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={<Camera className="h-5 w-5" />}
            title="No photo sessions saved yet"
            description="Upload Front, Side, or Back progress photographs above to establish a private visual baseline."
          />
        )}
      </Card>
    </div>
  );
}
