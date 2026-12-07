export interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  description: string;
  group: "Overview" | "Training & Fuel" | "Insights & Health" | "System";
  iconName:
    | "LayoutDashboard"
    | "ScanLine"
    | "UtensilsCrossed"
    | "Dumbbell"
    | "Flame"
    | "TrendingUp"
    | "Sparkles"
    | "Bot"
    | "Settings";
  mobilePrimary?: boolean;
}

export const APP_NAVIGATION: readonly NavItem[] = [
  {
    href: "/",
    label: "Dashboard",
    shortLabel: "Home",
    description: "Daily overview & progress",
    group: "Overview",
    iconName: "LayoutDashboard",
    mobilePrimary: true,
  },
  {
    href: "/body-analysis",
    label: "Body Analysis",
    shortLabel: "Body",
    description: "Biometrics & measurements",
    group: "Overview",
    iconName: "ScanLine",
  },
  {
    href: "/nutrition",
    label: "Nutrition & Diet Planner",
    shortLabel: "Nutrition",
    description: "Macro structure & hydration",
    group: "Training & Fuel",
    iconName: "UtensilsCrossed",
  },
  {
    href: "/workouts",
    label: "Workout Planner",
    shortLabel: "Workouts",
    description: "Home phase & gym roadmap",
    group: "Training & Fuel",
    iconName: "Dumbbell",
    mobilePrimary: true,
  },
  {
    href: "/calories",
    label: "Calorie Tracker",
    shortLabel: "Calories",
    description: "Daily meal & macro logging",
    group: "Training & Fuel",
    iconName: "Flame",
    mobilePrimary: true,
  },
  {
    href: "/analytics",
    label: "Progress Analytics",
    shortLabel: "Analytics",
    description: "Weight & adherence trends",
    group: "Insights & Health",
    iconName: "TrendingUp",
    mobilePrimary: true,
  },
  {
    href: "/skin-health",
    label: "Skin Health",
    shortLabel: "Skin",
    description: "Routine & clarity check-ins",
    group: "Insights & Health",
    iconName: "Sparkles",
  },
  {
    href: "/coach",
    label: "AI Fitness Coach",
    shortLabel: "Coach",
    description: "Phase 2 AI readiness",
    group: "Insights & Health",
    iconName: "Bot",
  },
  {
    href: "/settings",
    label: "Settings",
    shortLabel: "Settings",
    description: "Profile, goals & local data",
    group: "System",
    iconName: "Settings",
  },
] as const;

export const NAV_GROUPS = [
  "Overview",
  "Training & Fuel",
  "Insights & Health",
  "System",
] as const;
