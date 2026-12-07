"use client";

import React, { useState } from "react";
import {
  Check,
  CheckCircle2,
  Dumbbell,
  Home,
  Plus,
  Save,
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
import {
  EXERCISE_CATEGORIES,
  STANDARD_EQUIPMENT_OPTIONS,
} from "@/data/exercise-library";
import { useFitness } from "@/providers/fitness-provider";
import type {
  EquipmentId,
  EquipmentProfile,
  ExerciseCategory,
  TrainingExperience,
} from "@/types/fitness";

function EquipmentForm({
  initial,
  saved,
  onSave,
}: {
  initial: EquipmentProfile;
  saved: boolean;
  onSave: (profile: EquipmentProfile) => Promise<void>;
}) {
  const [form, setForm] = useState<EquipmentProfile>(initial);
  const [customInput, setCustomInput] = useState("");

  const activeList =
    form.trainingMode === "home" ? form.homeEquipment : form.gymEquipment;

  function toggleEquipment(id: EquipmentId) {
    setForm((prev) => {
      const key =
        prev.trainingMode === "home" ? "homeEquipment" : "gymEquipment";
      const current = prev[key];
      const next = current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id];
      return { ...prev, [key]: next };
    });
  }

  function addCustomEquipment() {
    const trimmed = customInput.trim();
    if (!trimmed) return;
    if (
      form.customEquipment.some(
        (c) => c.toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      setCustomInput("");
      return;
    }
    setForm((prev) => ({
      ...prev,
      customEquipment: [...prev.customEquipment, trimmed],
    }));
    setCustomInput("");
  }

  function removeCustomEquipment(label: string) {
    setForm((prev) => ({
      ...prev,
      customEquipment: prev.customEquipment.filter((item) => item !== label),
    }));
  }

  function toggleMuscle(cat: ExerciseCategory) {
    setForm((prev) => {
      const exists = prev.targetMuscleGroups.includes(cat);
      return {
        ...prev,
        targetMuscleGroups: exists
          ? prev.targetMuscleGroups.filter((m) => m !== cat)
          : [...prev.targetMuscleGroups, cat],
      };
    });
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    await onSave(form);
  }

  return (
    <Card>
      <CardHeader className="mb-5 flex-col gap-3 sm:flex-row sm:items-start">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle>Equipment & Training Mode Profile</CardTitle>
            <Badge tone="lime">
              {form.trainingMode === "home" ? "Home Mode" : "Gym Mode"}
            </Badge>
          </div>
          <CardSubtitle>
            Configure equipment for Home and Gym independently. Switching modes
            preserves all workout history and personal records.
          </CardSubtitle>
        </div>
        {saved ? (
          <Badge tone="lime">
            <CheckCircle2 className="h-3 w-3" />
            Profile saved
          </Badge>
        ) : null}
      </CardHeader>

      <form onSubmit={handleSave} className="space-y-5">
        {/* Home vs Gym Mode Selector */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setForm((p) => ({ ...p, trainingMode: "home" }))}
            className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
              form.trainingMode === "home"
                ? "border-[#b8f25a] bg-[#b8f25a]/10"
                : "border-[#232830] bg-[#111316] hover:border-[#343c48]"
            }`}
          >
            <Home
              className={`mt-0.5 h-4 w-4 shrink-0 ${
                form.trainingMode === "home"
                  ? "text-[#b8f25a]"
                  : "text-[#8b95a5]"
              }`}
            />
            <div>
              <div className="text-xs font-semibold text-[#f2f4f7]">
                Home Mode (Initial Environment)
              </div>
              <p className="mt-0.5 text-[11px] text-[#8b95a5]">
                Dumbbells, barbell, adjustable bench, bands, pull-up bar &
                bodyweight.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setForm((p) => ({ ...p, trainingMode: "gym" }))}
            className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
              form.trainingMode === "gym"
                ? "border-[#b8f25a] bg-[#b8f25a]/10"
                : "border-[#232830] bg-[#111316] hover:border-[#343c48]"
            }`}
          >
            <Dumbbell
              className={`mt-0.5 h-4 w-4 shrink-0 ${
                form.trainingMode === "gym"
                  ? "text-[#b8f25a]"
                  : "text-[#8b95a5]"
              }`}
            />
            <div>
              <div className="text-xs font-semibold text-[#f2f4f7]">
                Gym Mode (Full Facility)
              </div>
              <p className="mt-0.5 text-[11px] text-[#8b95a5]">
                Machines, cables, barbells, dumbbells & commercial benches.
              </p>
            </div>
          </button>
        </div>

        {/* Standard Equipment Grid */}
        <div>
          <div className="mb-2 text-xs font-medium text-[#98a2b3]">
            Available equipment for{" "}
            <strong className="text-[#f2f4f7]">
              {form.trainingMode === "home" ? "Home Mode" : "Gym Mode"}
            </strong>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {STANDARD_EQUIPMENT_OPTIONS.map((item) => {
              const checked = activeList.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleEquipment(item.id)}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition-colors cursor-pointer ${
                    checked
                      ? "border-[#b8f25a]/50 bg-[#b8f25a]/10 text-[#f2f4f7]"
                      : "border-[#232830] bg-[#111316] text-[#8b95a5] hover:border-[#323a46]"
                  }`}
                >
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      checked
                        ? "border-[#b8f25a] bg-[#b8f25a] text-[#0b0c0e]"
                        : "border-[#3c4553]"
                    }`}
                  >
                    {checked ? <Check className="h-3 w-3" /> : null}
                  </span>
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Equipment */}
        <div>
          <label
            htmlFor="eq-custom"
            className="mb-1.5 block text-xs font-medium text-[#98a2b3]"
          >
            Custom equipment entries (e.g. Kettlebell 12 kg, Gymnastic rings)
          </label>
          <div className="flex gap-2">
            <input
              id="eq-custom"
              type="text"
              placeholder="Add custom equipment..."
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addCustomEquipment();
                }
              }}
              className="flex-1 rounded-xl border border-[#2a303a] bg-[#101215] px-3 py-2 text-sm text-[#f2f4f7] placeholder:text-[#5c6675] focus:border-[#b8f25a]/60 focus:outline-none"
            />
            <Button variant="secondary" onClick={addCustomEquipment}>
              <Plus className="h-4 w-4 text-[#b8f25a]" />
              Add
            </Button>
          </div>
          {form.customEquipment.length > 0 ? (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {form.customEquipment.map((eq) => (
                <span
                  key={eq}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#2a313c] bg-[#111316] px-3 py-1 text-xs text-[#e4e7ec]"
                >
                  {eq}
                  <button
                    type="button"
                    onClick={() => removeCustomEquipment(eq)}
                    aria-label={`Remove ${eq}`}
                    className="text-[#727d8d] hover:text-[#e56b6f] cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          ) : null}
        </div>

        {/* Training Parameters */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="eq-exp"
              className="mb-1.5 block text-xs font-medium text-[#98a2b3]"
            >
              Training experience
            </label>
            <select
              id="eq-exp"
              value={form.experienceLevel}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  experienceLevel: e.target.value as TrainingExperience,
                }))
              }
              className="w-full rounded-xl border border-[#2a303a] bg-[#101215] px-3 py-2 text-sm text-[#f2f4f7] focus:border-[#b8f25a]/60 focus:outline-none"
            >
              <option value="beginner">Beginner (0–1 yr)</option>
              <option value="intermediate">Intermediate (1–3 yrs)</option>
              <option value="advanced">Advanced (3+ yrs)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="eq-days"
              className="mb-1.5 block text-xs font-medium text-[#98a2b3]"
            >
              Weekly availability
            </label>
            <select
              id="eq-days"
              value={form.daysPerWeek}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  daysPerWeek: Number(e.target.value) as 3 | 4 | 5 | 6,
                }))
              }
              className="w-full rounded-xl border border-[#2a303a] bg-[#101215] px-3 py-2 text-sm text-[#f2f4f7] focus:border-[#b8f25a]/60 focus:outline-none"
            >
              <option value="3">3 days / week</option>
              <option value="4">4 days / week</option>
              <option value="5">5 days / week</option>
              <option value="6">6 days / week</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="eq-dur"
              className="mb-1.5 block text-xs font-medium text-[#98a2b3]"
            >
              Target duration (min)
            </label>
            <select
              id="eq-dur"
              value={form.sessionDurationMinutes}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  sessionDurationMinutes: Number(e.target.value),
                }))
              }
              className="w-full rounded-xl border border-[#2a303a] bg-[#101215] px-3 py-2 text-sm text-[#f2f4f7] focus:border-[#b8f25a]/60 focus:outline-none"
            >
              <option value="30">30 minutes</option>
              <option value="45">45 minutes</option>
              <option value="60">60 minutes</option>
              <option value="75">75 minutes</option>
            </select>
          </div>
        </div>

        {/* Target Muscle Focus */}
        <div>
          <div className="mb-2 text-xs font-medium text-[#98a2b3]">
            Target muscle groups
          </div>
          <div className="flex flex-wrap gap-1.5">
            {EXERCISE_CATEGORIES.map((cat) => {
              const active = form.targetMuscleGroups.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleMuscle(cat)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? "border-[#b8f25a]/50 bg-[#b8f25a]/10 text-[#b8f25a]"
                      : "border-[#232830] bg-[#111316] text-[#8b95a5] hover:text-[#f2f4f7]"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="submit" variant="primary">
            <Save className="h-4 w-4" />
            Save Equipment Profile
          </Button>
        </div>
      </form>
    </Card>
  );
}

export function EquipmentProfilePanel() {
  const { snapshot, saveEquipmentProfile } = useFitness();
  const [saved, setSaved] = useState(false);

  async function handleSave(profile: EquipmentProfile) {
    await saveEquipmentProfile(profile);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  return (
    <EquipmentForm
      key={snapshot.equipmentProfile.updatedAt}
      initial={snapshot.equipmentProfile}
      saved={saved}
      onSave={handleSave}
    />
  );
}
