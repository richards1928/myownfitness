import React from "react";
import { cn } from "@/lib/utils";

type BadgeTone = "neutral" | "lime" | "mint" | "amber" | "coral";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

export function Badge({
  className,
  tone = "neutral",
  children,
  ...props
}: BadgeProps) {
  const tones: Record<BadgeTone, string> = {
    neutral: "bg-[#1c2026] text-[#98a2b3] border-[#2a303a]",
    lime: "bg-[#b8f25a]/10 text-[#b8f25a] border-[#b8f25a]/25",
    mint: "bg-[#4cd4a9]/10 text-[#4cd4a9] border-[#4cd4a9]/25",
    amber: "bg-[#e9b34c]/10 text-[#e9b34c] border-[#e9b34c]/25",
    coral: "bg-[#e56b6f]/10 text-[#e56b6f] border-[#e56b6f]/25",
  };

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-[0.01em]",
        tones[tone],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
