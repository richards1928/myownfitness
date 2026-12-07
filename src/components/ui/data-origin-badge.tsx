import React from "react";
import { Badge } from "@/components/ui/badge";
import type { DataOrigin } from "@/types/fitness";

interface DataOriginBadgeProps {
  origin: DataOrigin | "empty";
  templateLabel?: string;
}

/**
 * Transparent indicator that always distinguishes intentionally enabled
 * demo data from actual user-entered records.
 */
export function DataOriginBadge({
  origin,
  templateLabel = "Demo data",
}: DataOriginBadgeProps) {
  if (origin === "user") {
    return (
      <Badge tone="lime" title="Entered and stored locally by you">
        <span className="h-1.5 w-1.5 rounded-full bg-[#b8f25a]" />
        Your data
      </Badge>
    );
  }

  if (origin === "demo") {
    return (
      <Badge
        tone="amber"
        title="Illustrative demo data — toggle Demo Mode off or log real entries"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-[#e9b34c]" />
        {templateLabel}
      </Badge>
    );
  }

  return (
    <Badge tone="neutral" title="No personal entries logged yet">
      <span className="h-1.5 w-1.5 rounded-full bg-[#667085]" />
      No entries yet
    </Badge>
  );
}
