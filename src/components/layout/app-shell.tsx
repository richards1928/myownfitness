"use client";

import React from "react";
import { DesktopSidebar } from "@/components/layout/sidebar";
import { MobileNavigation } from "@/components/layout/mobile-nav";
import { QuickActionModals } from "@/components/modals/quick-action-modals";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#0b0c0e] text-[#f2f4f7]">
      <DesktopSidebar />
      <MobileNavigation />

      <div className="lg:pl-[260px]">
        <main className="mx-auto w-full max-w-[1320px] px-4 pb-24 pt-5 sm:px-6 sm:pt-7 lg:px-8 lg:pb-12 lg:pt-8">
          {children}
        </main>
      </div>

      <QuickActionModals />
    </div>
  );
}
