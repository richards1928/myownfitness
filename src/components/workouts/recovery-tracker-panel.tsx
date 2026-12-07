"use client";

import React, { useState } from "react";
import { BatteryCharging, Info, Moon, Plus, Trash2 } from "lucide-react";
import {
  Card,
  CardHeader,
  CardSubtitle,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import {
  deriveRecoveryStatus,
  getRecoveryRecommendation,
} from "@/lib/services/progressive-overload";
import { useFitness } from "@/providers/fitness-provider";
import { formatShortDate } from "@/lib/utils";
import type { RecoveryStatus } from "@/types/fitness";

const INPUT_CLASS =
  "w-full rounded-xl border border-[#2a303a] bg-[#101215] px-3 py-2 text-sm text-[#f2f4f7] focus:border-[#b8f25a]/60 focus:outline-none";

export function RecoveryTrackerPanel() {
  const { snapshot, todayIso, logRecovery, deleteRecovery } = useFitness();
  const logs = snapshot.recoveryLogs;
  const latest = logs[0] ?? null;

  const [dateDraft, setDateDraft] = useState<string | null>(null);
  const date = dateDraft ?? todayIso;
  const [sleepHours, setSleepHours] = useState("7.5");
  const [soreness, setSoreness] = useState<1 | 2 | 3 | 4 | 5>(2);
  const [energy, setEnergy] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [isRestDay, setIsRestDay] = useState(false);
  const [statusOverride, setStatusOverride] = useState<RecoveryStatus | "auto">(
    "auto"
  );
  const [notes, setNotes] = useState("");

  const computedStatus =
    statusOverride === "auto"
      ? deriveRecoveryStatus(Number(sleepHours) || 7, soreness, energy)
      : statusOverride;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await logRecovery({
      date,
      sleepHours: Math.max(1, Math.min(16, Number(sleepHours) || 7)),
      muscleSoreness: soreness,
      energyLevel: energy,
      isRestDay,
      recoveryStatus: computedStatus,
      notes,
    });
    setNotes("");
    setDateDraft(null);
  }

  const statusTone = (status: RecoveryStatus) =>
    status === "ready" ? "lime" : status === "moderate" ? "mint" : "amber";

  return (
    <div className="space-y-6">
      {/* Sensible Training Recommendation Banner */}
      <Card className="border-[#2a323e]">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#4cd4a9]/30 bg-[#4cd4a9]/10 text-[#4cd4a9]">
            <BatteryCharging className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold text-[#f2f4f7]">
                Daily Recovery Guidance
              </h2>
              {latest ? (
                <Badge tone={statusTone(latest.recoveryStatus)} className="capitalize">
                  {latest.recoveryStatus}
                </Badge>
              ) : (
                <Badge tone="neutral">No check-in yet</Badge>
              )}
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#d0d5dd]">
              {getRecoveryRecommendation(latest)}
            </p>
            <div className="mt-2 flex items-center gap-1.5 text-[11px] text-[#727d8d]">
              <Info className="h-3.5 w-3.5 shrink-0" />
              <span>
                Based strictly on your self-reported sleep, soreness, and energy
                — not a medical or clinical recovery measurement.
              </span>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Recovery Check-In Form */}
        <Card className="xl:col-span-5">
          <CardHeader className="mb-4">
            <div>
              <CardTitle>Log Daily Recovery</CardTitle>
              <CardSubtitle>
                Track sleep, soreness, energy, and rest days
              </CardSubtitle>
            </div>
            <Moon className="h-4 w-4 text-[#4cd4a9]" />
          </CardHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="rec-date"
                  className="mb-1 block text-xs text-[#98a2b3]"
                >
                  Date
                </label>
                <input
                  id="rec-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDateDraft(e.target.value)}
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>
              <div>
                <label
                  htmlFor="rec-sleep"
                  className="mb-1 block text-xs text-[#98a2b3]"
                >
                  Sleep duration (hours)
                </label>
                <input
                  id="rec-sleep"
                  type="number"
                  step="0.5"
                  min="1"
                  max="16"
                  required
                  value={sleepHours}
                  onChange={(e) => setSleepHours(e.target.value)}
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-xs text-[#98a2b3]">
                Muscle soreness (1 = fresh, 5 = very sore)
              </span>
              <div className="grid grid-cols-5 gap-2">
                {([1, 2, 3, 4, 5] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSoreness(lvl)}
                    className={`rounded-xl border py-1.5 text-xs font-semibold tabular-nums cursor-pointer ${
                      soreness === lvl
                        ? "border-[#b8f25a] bg-[#b8f25a]/15 text-[#b8f25a]"
                        : "border-[#2a303a] bg-[#111316] text-[#98a2b3]"
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-xs text-[#98a2b3]">
                Energy level (1 = drained, 5 = high energy)
              </span>
              <div className="grid grid-cols-5 gap-2">
                {([1, 2, 3, 4, 5] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setEnergy(lvl)}
                    className={`rounded-xl border py-1.5 text-xs font-semibold tabular-nums cursor-pointer ${
                      energy === lvl
                        ? "border-[#4cd4a9] bg-[#4cd4a9]/15 text-[#4cd4a9]"
                        : "border-[#2a303a] bg-[#111316] text-[#98a2b3]"
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="rec-status"
                  className="mb-1 block text-xs text-[#98a2b3]"
                >
                  Recovery status
                </label>
                <select
                  id="rec-status"
                  value={statusOverride}
                  onChange={(e) =>
                    setStatusOverride(e.target.value as RecoveryStatus | "auto")
                  }
                  className={INPUT_CLASS}
                >
                  <option value="auto">Auto ({computedStatus})</option>
                  <option value="ready">Ready</option>
                  <option value="moderate">Moderate</option>
                  <option value="fatigued">Fatigued</option>
                </select>
              </div>
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => setIsRestDay((r) => !r)}
                  className={`flex h-[38px] w-full items-center justify-center rounded-xl border text-xs font-medium cursor-pointer ${
                    isRestDay
                      ? "border-[#b8f25a]/50 bg-[#b8f25a]/10 text-[#b8f25a]"
                      : "border-[#2a303a] bg-[#111316] text-[#98a2b3]"
                  }`}
                >
                  {isRestDay ? "Marked as Rest Day" : "Training Day"}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="rec-notes"
                className="mb-1 block text-xs text-[#98a2b3]"
              >
                Notes (optional)
              </label>
              <input
                id="rec-notes"
                type="text"
                placeholder="e.g. Legs slightly stiff after split squats"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <Button type="submit" variant="primary" className="w-full">
              <Plus className="h-4 w-4" />
              Save Recovery Check-In
            </Button>
          </form>
        </Card>

        {/* Recovery History */}
        <Card className="xl:col-span-7">
          <CardHeader className="mb-4">
            <div>
              <CardTitle>Recovery Check-In History</CardTitle>
              <CardSubtitle>
                Self-reported daily sleep, soreness, and readiness logs
              </CardSubtitle>
            </div>
            <Badge tone="neutral">{logs.length} logged</Badge>
          </CardHeader>

          {logs.length > 0 ? (
            <div className="divide-y divide-[#1e232a]">
              {logs.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#f2f4f7] tabular-nums">
                        {formatShortDate(item.date)}
                      </span>
                      <Badge
                        tone={statusTone(item.recoveryStatus)}
                        className="capitalize"
                      >
                        {item.recoveryStatus}
                      </Badge>
                      {item.isRestDay ? (
                        <Badge tone="neutral">Rest Day</Badge>
                      ) : null}
                    </div>
                    <div className="mt-1 flex flex-wrap gap-3 text-[11px] text-[#8b95a5] tabular-nums">
                      <span>Sleep {item.sleepHours}h</span>
                      <span>Soreness {item.muscleSoreness}/5</span>
                      <span>Energy {item.energyLevel}/5</span>
                    </div>
                    {item.notes ? (
                      <p className="mt-1 text-[11px] text-[#727d8d]">
                        {item.notes}
                      </p>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteRecovery(item.id)}
                    aria-label={`Delete recovery log ${item.date}`}
                    className="rounded-lg p-1.5 text-[#727d8d] hover:bg-[#1c2026] hover:text-[#e56b6f] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<BatteryCharging className="h-5 w-5" />}
              title="No recovery check-ins yet"
              description="Log daily sleep, muscle soreness, and energy to calibrate training progression responsibly."
            />
          )}
        </Card>
      </div>
    </div>
  );
}
