import React from "react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({
  className,
  variant = "secondary",
  size = "md",
  type = "button",
  ...props
}: ButtonProps) {
  const variantStyles: Record<ButtonVariant, string> = {
    primary:
      "bg-[#b8f25a] text-[#0b0c0e] font-semibold hover:bg-[#c8f67d] border border-[#b8f25a] active:scale-[0.98]",
    secondary:
      "bg-[#1c2026] text-[#f2f4f7] font-medium hover:bg-[#232831] border border-[#2a313b] hover:border-[#394250] active:scale-[0.98]",
    ghost:
      "bg-transparent text-[#98a2b3] font-medium hover:text-[#f2f4f7] hover:bg-[#1c2026] border border-transparent",
    danger:
      "bg-[#29171a] text-[#f08c90] font-medium hover:bg-[#351c20] border border-[#4a252a]",
  };

  const sizeStyles: Record<ButtonSize, string> = {
    sm: "h-8 px-3 text-xs rounded-lg gap-1.5",
    md: "h-9 px-3.5 text-sm rounded-xl gap-2",
    lg: "h-11 px-4 text-sm rounded-xl gap-2",
  };

  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center whitespace-nowrap transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b8f25a]/60 disabled:opacity-45 disabled:pointer-events-none",
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
      {...props}
    />
  );
}
