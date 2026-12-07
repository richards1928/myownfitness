"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { APP_NAVIGATION, NAV_GROUPS } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { NavIcon } from "@/components/layout/nav-icon";
import { useFitness } from "@/providers/fitness-provider";

interface SidebarContentProps {
  onNavigate?: () => void;
}

export function BrandMark() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#2c333e] bg-[#171b20]">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M4 17V7L9.5 13L15 7V17"
            stroke="#F2F4F7"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="19.5" cy="15.5" r="2.5" fill="#B8F25A" />
        </svg>
      </div>
      <div className="min-w-0">
        <div className="text-sm font-semibold tracking-[-0.02em] text-[#f2f4f7]">
          MyOwnFitness
        </div>
        <div className="text-[11px] text-[#7b8594]">
          Private Recomp Workspace
        </div>
      </div>
    </div>
  );
}

export function SidebarContent({ onNavigate }: SidebarContentProps) {
  const pathname = usePathname();
  const { snapshot, weightSummary, setActiveModal } = useFitness();
  const { profile } = snapshot;

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center border-b border-[#1e232a] px-5">
        <Link href="/" onClick={onNavigate} className="focus:outline-none">
          <BrandMark />
        </Link>
      </div>

      <nav
        aria-label="Primary Navigation"
        className="flex-1 space-y-5 overflow-y-auto px-3 py-5"
      >
        {NAV_GROUPS.map((group) => {
          const items = APP_NAVIGATION.filter((item) => item.group === group);
          return (
            <div key={group}>
              <div className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#667085]">
                {group}
              </div>
              <ul className="space-y-0.5">
                {items.map((item) => {
                  const isActive =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname.startsWith(item.href);

                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={onNavigate}
                        className={cn(
                          "group relative flex items-center gap-3 rounded-xl px-3 py-2 text-[13.5px] font-medium transition-colors duration-150",
                          isActive
                            ? "bg-[#1b1f26] text-[#f2f4f7]"
                            : "text-[#8e98a8] hover:bg-[#161a1f] hover:text-[#e4e7ec]"
                        )}
                      >
                        {isActive ? (
                          <span
                            aria-hidden="true"
                            className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-[#b8f25a]"
                          />
                        ) : null}
                        <NavIcon
                          name={item.iconName}
                          className={cn(
                            "h-[17px] w-[17px] shrink-0 transition-colors",
                            isActive
                              ? "text-[#b8f25a]"
                              : "text-[#6b7585] group-hover:text-[#98a2b3]"
                          )}
                        />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      {/* Compact Personal Profile Summary */}
      <div className="shrink-0 border-t border-[#1e232a] p-3">
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            setActiveModal("profile");
          }}
          className="flex w-full items-center justify-between gap-2.5 rounded-xl border border-[#232830] bg-[#15181c] p-3 text-left transition-colors hover:border-[#323a46] hover:bg-[#191d23] cursor-pointer"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-xs font-semibold text-[#f2f4f7]">
                {profile.displayName}
              </span>
              <span className="rounded bg-[#b8f25a]/10 px-1.5 py-0.5 text-[10px] font-medium text-[#b8f25a]">
                Age {profile.age}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#8b95a5] tabular-nums">
              <span>{weightSummary.latestWeightKg.toFixed(1)} kg</span>
              <span className="text-[#525b68]">→</span>
              <span className="text-[#d0d5dd]">
                {profile.targetWeightKg.toFixed(0)} kg
              </span>
              <span className="text-[#525b68]">·</span>
              <span>{profile.heightCm} cm</span>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-[#667085]" />
        </button>
      </div>
    </div>
  );
}

export function DesktopSidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[260px] border-r border-[#1e232a] bg-[#111316] lg:block">
      <SidebarContent />
    </aside>
  );
}
