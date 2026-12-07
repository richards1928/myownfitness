import React from "react";
import { cn, clampPercentage } from "@/lib/utils";

interface ProgressBarProps {
  value: number; // 0 to 100
  tone?: "lime" | "mint" | "amber" | "neutral";
  size?: "sm" | "md";
  className?: string;
}

export function ProgressBar({
  value,
  tone = "lime",
  size = "md",
  className,
}: ProgressBarProps) {
  const pct = clampPercentage(value);
  const barColors = {
    lime: "bg-[#b8f25a]",
    mint: "bg-[#4cd4a9]",
    amber: "bg-[#e9b34c]",
    neutral: "bg-[#98a2b3]",
  }[tone];

  return (
    <div
      className={cn(
        "w-full overflow-hidden rounded-full bg-[#222730]",
        size === "sm" ? "h-1.5" : "h-2",
        className
      )}
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn(
          "h-full rounded-full transition-all duration-300 ease-out",
          barColors
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
