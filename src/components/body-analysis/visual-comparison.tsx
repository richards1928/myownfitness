"use client";

import React, { useMemo, useState } from "react";
import {
  Camera,
  GitCompare,
  Move,
  RotateCcw,
  ZoomIn,
} from "lucide-react";
import {
  Card,
  CardHeader,
  CardSubtitle,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { IndexedPhoto } from "@/components/body-analysis/indexed-photo";
import { useFitness } from "@/providers/fitness-provider";
import { formatShortDate } from "@/lib/utils";
import type { PhotoAngle } from "@/types/fitness";

interface AlignmentState {
  scale: number;
  offsetX: number;
  offsetY: number;
}

const DEFAULT_ALIGNMENT: AlignmentState = {
  scale: 1,
  offsetX: 0,
  offsetY: 0,
};

function daysBetween(dateA: string, dateB: string): number {
  const a = new Date(`${dateA}T12:00:00`).getTime();
  const b = new Date(`${dateB}T12:00:00`).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.round(Math.abs(b - a) / (1000 * 60 * 60 * 24));
}

interface VisualComparisonProps {
  preferredLaterSessionId?: string | null;
  onGoToUpload: () => void;
}

export function VisualComparison({
  preferredLaterSessionId,
  onGoToUpload,
}: VisualComparisonProps) {
  const { photoSessions } = useFitness();

  // Chronological oldest -> newest for intuitive Initial vs Later defaults
  const sortedAsc = useMemo(
    () =>
      [...photoSessions].sort((a, b) => {
        const byDate = a.date.localeCompare(b.date);
        if (byDate !== 0) return byDate;
        return a.createdAt.localeCompare(b.createdAt);
      }),
    [photoSessions]
  );

  const [initialIdDraft, setInitialIdDraft] = useState<string | null>(null);
  const [laterIdDraft, setLaterIdDraft] = useState<string | null>(null);
  const [angle, setAngle] = useState<PhotoAngle>("front");
  const [leftAlign, setLeftAlign] = useState<AlignmentState>(DEFAULT_ALIGNMENT);
  const [rightAlign, setRightAlign] =
    useState<AlignmentState>(DEFAULT_ALIGNMENT);

  const defaultInitialId = sortedAsc[0]?.id ?? "";
  const defaultLaterId =
    preferredLaterSessionId &&
    sortedAsc.some((s) => s.id === preferredLaterSessionId)
      ? preferredLaterSessionId
      : sortedAsc[sortedAsc.length - 1]?.id ?? "";

  const initialSessionId =
    initialIdDraft && sortedAsc.some((s) => s.id === initialIdDraft)
      ? initialIdDraft
      : defaultInitialId;

  const laterSessionId =
    laterIdDraft && sortedAsc.some((s) => s.id === laterIdDraft)
      ? laterIdDraft
      : defaultLaterId;

  const initialSession = sortedAsc.find((s) => s.id === initialSessionId);
  const laterSession = sortedAsc.find((s) => s.id === laterSessionId);

  if (sortedAsc.length < 2) {
    return (
      <Card>
        <EmptyState
          icon={<GitCompare className="h-5 w-5" />}
          title="Save at least two photo sessions to compare"
          description="Create an initial session and a follow-up session to unlock side-by-side Front, Side, and Back visual comparison with alignment controls."
          actionLabel="Go to Photo Upload"
          onAction={onGoToUpload}
        />
      </Card>
    );
  }

  const elapsedDays =
    initialSession && laterSession
      ? daysBetween(initialSession.date, laterSession.date)
      : 0;

  const weightDelta =
    initialSession?.associatedWeightKg !== null &&
    initialSession?.associatedWeightKg !== undefined &&
    laterSession?.associatedWeightKg !== null &&
    laterSession?.associatedWeightKg !== undefined
      ? Number(
          (
            laterSession.associatedWeightKg - initialSession.associatedWeightKg
          ).toFixed(1)
        )
      : null;

  const panels = [
    {
      roleLabel: "Initial Session",
      session: initialSession,
      align: leftAlign,
      setAlign: setLeftAlign,
    },
    {
      roleLabel: "Later Session",
      session: laterSession,
      align: rightAlign,
      setAlign: setRightAlign,
    },
  ] as const;

  return (
    <div className="space-y-5">
      {/* Controls Header */}
      <Card>
        <CardHeader className="mb-4 flex-col gap-3 sm:flex-row sm:items-center">
          <div>
            <CardTitle>Side-by-Side Visual Comparison</CardTitle>
            <CardSubtitle>
              Consistent 3:4 framing with per-image zoom and positioning for
              accurate posture alignment
            </CardSubtitle>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="neutral">{elapsedDays} days apart</Badge>
            {weightDelta !== null ? (
              <Badge tone={weightDelta <= 0 ? "lime" : "amber"}>
                Weight {weightDelta > 0 ? `+${weightDelta}` : weightDelta} kg
              </Badge>
            ) : null}
          </div>
        </CardHeader>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-12">
          <div className="md:col-span-4">
            <label
              htmlFor="cmp-initial"
              className="mb-1 block text-xs font-medium text-[#98a2b3]"
            >
              Initial photo session
            </label>
            <select
              id="cmp-initial"
              value={initialSessionId}
              onChange={(e) => setInitialIdDraft(e.target.value)}
              className="w-full rounded-xl border border-[#2a303a] bg-[#101215] px-3 py-2 text-sm text-[#f2f4f7] focus:border-[#b8f25a]/60 focus:outline-none"
            >
              {sortedAsc.map((s) => (
                <option key={s.id} value={s.id}>
                  {formatShortDate(s.date)} ({s.date})
                  {s.associatedWeightKg !== null
                    ? ` · ${s.associatedWeightKg.toFixed(1)} kg`
                    : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4">
            <label
              htmlFor="cmp-later"
              className="mb-1 block text-xs font-medium text-[#98a2b3]"
            >
              Later photo session
            </label>
            <select
              id="cmp-later"
              value={laterSessionId}
              onChange={(e) => setLaterIdDraft(e.target.value)}
              className="w-full rounded-xl border border-[#2a303a] bg-[#101215] px-3 py-2 text-sm text-[#f2f4f7] focus:border-[#b8f25a]/60 focus:outline-none"
            >
              {sortedAsc.map((s) => (
                <option key={s.id} value={s.id}>
                  {formatShortDate(s.date)} ({s.date})
                  {s.associatedWeightKg !== null
                    ? ` · ${s.associatedWeightKg.toFixed(1)} kg`
                    : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4">
            <span className="mb-1 block text-xs font-medium text-[#98a2b3]">
              Comparison angle
            </span>
            <div className="grid grid-cols-3 rounded-xl border border-[#232830] bg-[#101215] p-1">
              {(["front", "side", "back"] as const).map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setAngle(a)}
                  className={`rounded-lg py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer ${
                    angle === a
                      ? "bg-[#b8f25a] text-[#0b0c0e] font-semibold"
                      : "text-[#98a2b3] hover:text-[#f2f4f7]"
                  }`}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* Side-by-Side Comparison Panels */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {panels.map(({ roleLabel, session, align, setAlign }) => {
          const photoMeta = session?.photos[angle];
          return (
            <Card key={roleLabel} padding="sm">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#b8f25a]">
                    {roleLabel}
                  </div>
                  <div className="mt-0.5 text-sm font-semibold text-[#f2f4f7] tabular-nums">
                    {session
                      ? `${formatShortDate(session.date)} (${session.date})`
                      : "—"}
                  </div>
                </div>
                <Badge tone="neutral">
                  {session?.associatedWeightKg !== null &&
                  session?.associatedWeightKg !== undefined
                    ? `${session.associatedWeightKg.toFixed(1)} kg`
                    : "Weight not linked"}
                </Badge>
              </div>

              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl border border-[#232830] bg-[#0b0c0e]">
                {photoMeta ? (
                  <IndexedPhoto
                    blobId={photoMeta.blobId}
                    alt={`${roleLabel} ${angle} view`}
                    className="h-full w-full object-cover transition-transform duration-75"
                    style={{
                      transform: `translate(${align.offsetX}%, ${align.offsetY}%) scale(${align.scale})`,
                      transformOrigin: "center center",
                    }}
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center text-xs text-[#727d8d]">
                    <Camera className="mb-2 h-5 w-5 text-[#525b68]" />
                    <span>No {angle} photo captured in this session</span>
                  </div>
                )}

                {/* Subtle horizontal alignment guide lines */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-1/3 border-t border-dashed border-white/10"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-2/3 border-t border-dashed border-white/10"
                />
              </div>

              {/* Per-Photo Alignment Controls */}
              <div className="mt-3 space-y-2 rounded-xl border border-[#222730] bg-[#111316] p-3 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#d0d5dd]">
                    <Move className="h-3.5 w-3.5 text-[#b8f25a]" />
                    Position & Scale
                  </span>
                  <button
                    type="button"
                    onClick={() => setAlign(DEFAULT_ALIGNMENT)}
                    className="inline-flex items-center gap-1 text-[11px] text-[#8b95a5] hover:text-[#f2f4f7] cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <label className="space-y-1 text-[#8b95a5]">
                    <span className="flex items-center justify-between tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <ZoomIn className="h-3 w-3" />
                        Zoom
                      </span>
                      <span>{Math.round(align.scale * 100)}%</span>
                    </span>
                    <input
                      type="range"
                      min="1"
                      max="2"
                      step="0.05"
                      value={align.scale}
                      onChange={(e) =>
                        setAlign((prev) => ({
                          ...prev,
                          scale: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-[#b8f25a]"
                    />
                  </label>

                  <label className="space-y-1 text-[#8b95a5]">
                    <span className="flex items-center justify-between tabular-nums">
                      <span>Pan X</span>
                      <span>{align.offsetX}%</span>
                    </span>
                    <input
                      type="range"
                      min="-30"
                      max="30"
                      step="1"
                      value={align.offsetX}
                      onChange={(e) =>
                        setAlign((prev) => ({
                          ...prev,
                          offsetX: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-[#b8f25a]"
                    />
                  </label>

                  <label className="space-y-1 text-[#8b95a5]">
                    <span className="flex items-center justify-between tabular-nums">
                      <span>Pan Y</span>
                      <span>{align.offsetY}%</span>
                    </span>
                    <input
                      type="range"
                      min="-30"
                      max="30"
                      step="1"
                      value={align.offsetY}
                      onChange={(e) =>
                        setAlign((prev) => ({
                          ...prev,
                          offsetY: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-[#b8f25a]"
                    />
                  </label>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
