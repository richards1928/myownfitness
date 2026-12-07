import React from "react";
import {
  Bot,
  Dumbbell,
  Flame,
  LayoutDashboard,
  ScanLine,
  Settings,
  Sparkles,
  TrendingUp,
  UtensilsCrossed,
} from "lucide-react";
import type { NavItem } from "@/lib/navigation";

interface NavIconProps {
  name: NavItem["iconName"];
  className?: string;
}

export function NavIcon({ name, className = "h-4 w-4" }: NavIconProps) {
  switch (name) {
    case "LayoutDashboard":
      return <LayoutDashboard className={className} />;
    case "ScanLine":
      return <ScanLine className={className} />;
    case "UtensilsCrossed":
      return <UtensilsCrossed className={className} />;
    case "Dumbbell":
      return <Dumbbell className={className} />;
    case "Flame":
      return <Flame className={className} />;
    case "TrendingUp":
      return <TrendingUp className={className} />;
    case "Sparkles":
      return <Sparkles className={className} />;
    case "Bot":
      return <Bot className={className} />;
    case "Settings":
      return <Settings className={className} />;
  }
}
