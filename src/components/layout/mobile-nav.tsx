"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, SlidersHorizontal, X } from "lucide-react";
import { APP_NAVIGATION } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { NavIcon } from "@/components/layout/nav-icon";
import { BrandMark, SidebarContent } from "@/components/layout/sidebar";

export function MobileNavigation() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const pathname = usePathname();

  const primaryItems = APP_NAVIGATION.filter((item) => item.mobilePrimary);

  return (
    <>
      {/* Mobile / Tablet Top Header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#1e232a] bg-[#111316]/95 px-4 backdrop-blur-sm lg:hidden">
        <Link href="/" className="focus:outline-none">
          <BrandMark />
        </Link>
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open navigation menu"
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#232830] bg-[#15181c] text-[#d0d5dd] transition-colors hover:border-[#323a46] hover:text-[#f2f4f7] cursor-pointer"
        >
          <Menu className="h-4 w-4" />
        </button>
      </header>

      {/* Slide-over Drawer for All 9 Sections */}
      {drawerOpen ? (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative z-10 flex w-[280px] max-w-[85vw] flex-col border-r border-[#232830] bg-[#111316] shadow-2xl">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close navigation menu"
              className="absolute right-3 top-3.5 z-20 inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#98a2b3] hover:bg-[#1c2026] hover:text-[#f2f4f7] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            <SidebarContent onNavigate={() => setDrawerOpen(false)} />
          </div>
        </div>
      ) : null}

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile Quick Navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#1e232a] bg-[#111316]/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm lg:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 py-1.5">
          {primaryItems.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-medium transition-colors",
                  isActive ? "text-[#b8f25a]" : "text-[#808a99] hover:text-[#d0d5dd]"
                )}
              >
                <NavIcon name={item.iconName} className="h-[18px] w-[18px]" />
                <span>{item.shortLabel}</span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-medium text-[#808a99] transition-colors hover:text-[#d0d5dd] cursor-pointer"
          >
            <SlidersHorizontal className="h-[18px] w-[18px]" />
            <span>More</span>
          </button>
        </div>
      </nav>
    </>
  );
}
