"use client";

import * as React from "react";
import { GlassSidebar } from "./GlassSidebar";
import { TopGlassNavbar } from "./TopGlassNavbar";
import { MobileBottomDock } from "./MobileBottomDock";
import { RolePortalGuard } from "./RolePortalGuard";
import { RouteProgressBar } from "./RouteProgressBar";
import { PwaProvider } from "@/components/pwa/PwaProvider";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="aurora-canvas">
      <RouteProgressBar />
      <div className="mx-auto flex max-w-[1640px] gap-4 px-3 py-4 sm:px-5 lg:gap-5 lg:px-6">
        <GlassSidebar />
        <div className="min-w-0 flex-1">
          <TopGlassNavbar />
          <main className="pb-24 lg:pb-10">
            <RolePortalGuard>{children}</RolePortalGuard>
          </main>
        </div>
      </div>
      <MobileBottomDock />
      <PwaProvider />
    </div>
  );
}
