"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  Pencil,
  Plus,
  Ruler,
  Trash2,
  X,
} from "lucide-react";
import {
  Card,
  CardHeader,
  CardSubtitle,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DataOriginBadge } from "@/components/ui/data-origin-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { useFitness } from "@/providers/fitness-provider";
import { formatShortDate } from "@/lib/utils";
import type { BodyMeasurement } from "@/types/fitness";

const INPUT_CLASS =
  "w-full rounded-xl border border-[#2a303a] bg-[#101215] px-3 py-2 text-sm text-[#f2f4f7] placeholder:text-[#5c6675] focus:border-[#b8f25a]/60 focus:outline-none tabular-nums";

type MeasurementKey =
  | "waistCm"
  | "chestCm"
  | "hipsCm"
  | "leftArmCm"
  | "rightArmCm"
  | "leftThighCm"
  | "rightThighCm";

const MEASUREMENT_FIELDS: Array<{
  key: MeasurementKey;
  label: string;
  placeholder: string;
}> = [
  { key: "waistCm", label: "Waist (cm)", placeholder: "e.g. 79.5" },
  { key: "chestCm", label: "Chest (cm)", placeholder: "e.g. 93.0" },
  { key: "hipsCm", label: "Hips (cm)", placeholder: "e.g. 96.0" },
  { key: "leftArmCm", label: "Left arm (cm)", placeholder: "e.g. 31.0" },
  { key: "rightArmCm", label: "Right arm (cm)", placeholder: "e.g. 31.5" },
  { key: "leftThighCm", label: "Left thigh (cm)", placeholder: "e.g. 55.0" },
  { key: "rightThighCm", label: "Right thigh (cm)", placeholder: "e.g. 55.5" },
];

type DraftValues = Record<MeasurementKey, string>;

const EMPTY_DRAFT: DraftValues = {
  waistCm: "",
  chestCm: "",
  hipsCm: "",
  leftArmCm: "",
  rightArmCm: "",
  leftThighCm: "",
  rightThighCm: "",
};

function parseOptionalNumber(raw: string): number | undefined {
  if (!raw.trim()) return undefined;
  const num = Number.parseFloat(raw);
  if (!Number.isFinite(num) || num <= 0) return undefined;
  return Number(num.toFixed(1));
}

export function BodyMeasurementsPanel() {
  const {
    snapshot,
    todayIso,
    logBodyMeasurement,
    updateBodyMeasurement,
    deleteBodyMeasurement,
  } = useFitness();

  const measurements = snapshot.bodyMeasurements;

  const [editingId, setEditingId] = useState<string | null>(null);
  const [dateDraft, setDateDraft] = useState<string | null>(null);
  const date = dateDraft ?? todayIso;
  const [values, setValues] = useState<DraftValues>(EMPTY_DRAFT);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const latestEntry = measurements[0] ?? null;
  const baselineEntry =
    measurements.length >= 2 ? measurements[measurements.length - 1] ?? null : null;

  const comparisonDeltas = useMemo(() => {
    if (!latestEntry || !baselineEntry) return null;
    return MEASUREMENT_FIELDS.map((field) => {
      const latestVal = latestEntry[field.key];
      const baseVal = baselineEntry[field.key];
      const delta =
        typeof latestVal === "number" && typeof baseVal === "number"
          ? Number((latestVal - baseVal).toFixed(1))
          : null;
      return {
        ...field,
        latestVal,
        baseVal,
        delta,
      };
    });
  }, [latestEntry, baselineEntry]);

  function startEdit(entry: BodyMeasurement) {
    setEditingId(entry.id);
    setDateDraft(entry.date);
    setValues({
      waistCm: entry.waistCm !== undefined ? String(entry.waistCm) : "",
      chestCm: entry.chestCm !== undefined ? String(entry.chestCm) : "",
      hipsCm: entry.hipsCm !== undefined ? String(entry.hipsCm) : "",
      leftArmCm:
        entry.leftArmCm !== undefined
          ? String(entry.leftArmCm)
          : entry.armsCm !== undefined
            ? String(entry.armsCm)
            : "",
      rightArmCm: entry.rightArmCm !== undefined ? String(entry.rightArmCm) : "",
      leftThighCm:
        entry.leftThighCm !== undefined ? String(entry.leftThighCm) : "",
      rightThighCm:
        entry.rightThighCm !== undefined ? String(entry.rightThighCm) : "",
    });
    setNotes(entry.notes ?? "");
    setError(null);
  }

  function resetForm() {
    setEditingId(null);
    setDateDraft(null);
    setValues(EMPTY_DRAFT);
    setNotes("");
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsed = {
      date,
      waistCm: parseOptionalNumber(values.waistCm),
      chestCm: parseOptionalNumber(values.chestCm),
      hipsCm: parseOptionalNumber(values.hipsCm),
      leftArmCm: parseOptionalNumber(values.leftArmCm),
      rightArmCm: parseOptionalNumber(values.rightArmCm),
      leftThighCm: parseOptionalNumber(values.leftThighCm),
      rightThighCm: parseOptionalNumber(values.rightThighCm),
      notes,
    };

    if (editingId) {
      const existing = measurements.find((m) => m.id === editingId);
      if (!existing) {
        setError("Measurement entry not found.");
        return;
      }
      const res = await updateBodyMeasurement({
        ...existing,
        ...parsed,
        notes: notes.trim() || undefined,
      });
      if (!res.ok) {
        setError(res.error ?? "Unable to update measurement.");
        return;
      }
      resetForm();
      return;
    }

    const res = await logBodyMeasurement(parsed);
    if (!res.ok) {
      setError(res.error ?? "Unable to save measurement.");
      return;
    }
    resetForm();
  }

  return (
    <div className="space-y-6">
      {/* Historical Comparison Summary (when 2+ entries exist) */}
      {comparisonDeltas && latestEntry && baselineEntry ? (
        <Card>
          <CardHeader className="mb-4">
            <div>
              <CardTitle>Historical Measurement Comparison</CardTitle>
              <CardSubtitle>
                Baseline {formatShortDate(baselineEntry.date)} → Latest{" "}
                {formatShortDate(latestEntry.date)} (manual tape entries only)
              </CardSubtitle>
            </div>
            <Badge tone="lime">{measurements.length} entries</Badge>
          </CardHeader>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {comparisonDeltas.map((item) => (
              <div
                key={item.key}
                className="rounded-xl border border-[#232830] bg-[#111316] p-3"
              >
                <div className="text-[10px] font-medium text-[#7b8594]">
                  {item.label.replace(" (cm)", "")}
                </div>
                <div className="mt-1 text-base font-semibold text-[#f2f4f7] tabular-nums">
                  {item.latestVal !== undefined ? `${item.latestVal}` : "—"}
                  {item.latestVal !== undefined ? (
                    <span className="text-[10px] font-normal text-[#667085]">
                      {" "}
                      cm
                    </span>
                  ) : null}
                </div>
                <div className="mt-0.5 font-mono text-[11px] tabular-nums">
                  {item.delta !== null ? (
                    <span
                      className={
                        item.key === "waistCm"
                          ? item.delta <= 0
                            ? "text-[#b8f25a]"
                            : "text-[#e9b34c]"
                          : "text-[#4cd4a9]"
                      }
                    >
                      {item.delta > 0 ? `+${item.delta}` : item.delta} cm
                    </span>
                  ) : (
                    <span className="text-[#5c6675]">—</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Manual 7-Site Entry Form */}
        <Card className="xl:col-span-5">
          <CardHeader className="mb-4">
            <div>
              <CardTitle>
                {editingId ? "Edit Tape Measurement" : "Add Tape Measurement"}
              </CardTitle>
              <CardSubtitle>
                Manual tape entries only — never inferred from photographs
              </CardSubtitle>
            </div>
            {editingId ? (
              <Button variant="ghost" size="sm" onClick={resetForm}>
                <X className="h-3.5 w-3.5" />
                Cancel
              </Button>
            ) : (
              <Ruler className="h-4 w-4 text-[#b8f25a]" />
            )}
          </CardHeader>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {error ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-[#e56b6f]/35 bg-[#29171a] px-3 py-2 text-xs text-[#f09ca0]"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{error}</span>
              </div>
            ) : null}

            <div>
              <label
                htmlFor="bm-date"
                className="mb-1 block text-xs font-medium text-[#98a2b3]"
              >
                Date
              </label>
              <input
                id="bm-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDateDraft(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              {MEASUREMENT_FIELDS.map((field) => (
                <div
                  key={field.key}
                  className={field.key === "waistCm" ? "col-span-2" : ""}
                >
                  <label
                    htmlFor={`bm-${field.key}`}
                    className="mb-1 block text-xs font-medium text-[#98a2b3]"
                  >
                    {field.label}
                  </label>
                  <input
                    id={`bm-${field.key}`}
                    type="number"
                    step="0.1"
                    min="10"
                    max="250"
                    placeholder={field.placeholder}
                    value={values[field.key]}
                    onChange={(e) =>
                      setValues((prev) => ({
                        ...prev,
                        [field.key]: e.target.value,
                      }))
                    }
                    className={INPUT_CLASS}
                  />
                </div>
              ))}
            </div>

            <div>
              <label
                htmlFor="bm-notes"
                className="mb-1 block text-xs font-medium text-[#98a2b3]"
              >
                Notes (optional)
              </label>
              <input
                id="bm-notes"
                type="text"
                placeholder="e.g. Fasted morning, relaxed tape at navel"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-xl border border-[#2a303a] bg-[#101215] px-3 py-2 text-sm text-[#f2f4f7] placeholder:text-[#5c6675] focus:border-[#b8f25a]/60 focus:outline-none"
              />
            </div>

            <Button type="submit" variant="primary" className="w-full">
              <Plus className="h-4 w-4" />
              {editingId ? "Update Measurement Entry" : "Save Measurement Entry"}
            </Button>
          </form>
        </Card>

        {/* Measurement History Table */}
        <Card className="xl:col-span-7">
          <CardHeader className="mb-4">
            <div>
              <CardTitle>Measurement History</CardTitle>
              <CardSubtitle>
                All 7 body sites tracked by date with edit and confirmed delete
              </CardSubtitle>
            </div>
            <DataOriginBadge
              origin={measurements.length > 0 ? "user" : "empty"}
            />
          </CardHeader>

          {measurements.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#232830] text-[#727d8d]">
                    <th className="pb-2.5 pr-3 font-medium">Date</th>
                    <th className="pb-2.5 pr-3 font-medium">Waist</th>
                    <th className="pb-2.5 pr-3 font-medium">Chest</th>
                    <th className="pb-2.5 pr-3 font-medium">Hips</th>
                    <th className="pb-2.5 pr-3 font-medium">L/R Arm</th>
                    <th className="pb-2.5 pr-3 font-medium">L/R Thigh</th>
                    <th className="pb-2.5 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e232a] tabular-nums">
                  {measurements.map((m) => (
                    <tr key={m.id} className="hover:bg-[#191d23]/60">
                      <td className="py-3 pr-3 font-medium text-[#f2f4f7]">
                        <div>{formatShortDate(m.date)}</div>
                        {m.notes ? (
                          <div className="max-w-[130px] truncate text-[10px] font-normal text-[#727d8d]">
                            {m.notes}
                          </div>
                        ) : null}
                      </td>
                      <td className="py-3 pr-3 font-mono text-[#b8f25a]">
                        {m.waistCm !== undefined ? `${m.waistCm}` : "—"}
                      </td>
                      <td className="py-3 pr-3 font-mono text-[#d0d5dd]">
                        {m.chestCm !== undefined ? `${m.chestCm}` : "—"}
                      </td>
                      <td className="py-3 pr-3 font-mono text-[#d0d5dd]">
                        {m.hipsCm !== undefined ? `${m.hipsCm}` : "—"}
                      </td>
                      <td className="py-3 pr-3 font-mono text-[#d0d5dd]">
                        {m.leftArmCm !== undefined || m.rightArmCm !== undefined
                          ? `${m.leftArmCm ?? "—"} / ${m.rightArmCm ?? "—"}`
                          : m.armsCm !== undefined
                            ? `${m.armsCm}`
                            : "—"}
                      </td>
                      <td className="py-3 pr-3 font-mono text-[#d0d5dd]">
                        {m.leftThighCm !== undefined ||
                        m.rightThighCm !== undefined
                          ? `${m.leftThighCm ?? "—"} / ${m.rightThighCm ?? "—"}`
                          : "—"}
                      </td>
                      <td className="py-3 text-right">
                        {confirmDeleteId === m.id ? (
                          <div className="inline-flex items-center gap-1">
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={async () => {
                                await deleteBodyMeasurement(m.id);
                                setConfirmDeleteId(null);
                                if (editingId === m.id) resetForm();
                              }}
                            >
                              Delete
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
                              onClick={() => startEdit(m)}
                              aria-label={`Edit measurement ${m.date}`}
                              className="rounded-lg p-1.5 text-[#8b95a5] hover:bg-[#1c2026] hover:text-[#f2f4f7] cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(m.id)}
                              aria-label={`Delete measurement ${m.date}`}
                              className="rounded-lg p-1.5 text-[#8b95a5] hover:bg-[#1c2026] hover:text-[#e56b6f] cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={<Ruler className="h-5 w-5" />}
              title="No tape measurements logged yet"
              description="Record waist, chest, hips, arms, and thighs manually to track objective inch/cm changes alongside visual progress."
            />
          )}
        </Card>
      </div>
    </div>
  );
}
