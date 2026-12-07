import React from "react";
import { Button } from "@/components/ui/button";

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#2a313c] bg-[#111316] px-5 py-8 text-center">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-[#232830] bg-[#15181c] text-[#98a2b3]">
        {icon}
      </div>
      <h3 className="text-sm font-medium text-[#f2f4f7]">{title}</h3>
      <p className="mt-1 max-w-xs text-xs leading-relaxed text-[#8b95a5]">
        {description}
      </p>
      {actionLabel && onAction ? (
        <Button
          variant="primary"
          size="sm"
          className="mt-4"
          onClick={onAction}
        >
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}
