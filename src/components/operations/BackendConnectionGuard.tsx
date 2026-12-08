"use client";

import * as React from "react";
import Link from "next/link";
import { Building2, LogIn } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { GlassButton } from "@/components/ui";

export function BackendConnectionGuard({
  moduleTitle,
  children,
}: {
  moduleTitle: string;
  children: React.ReactNode;
}) {
  const { supabaseConfigured, loading, user, activeOrg } = useAuth();

  const isGuestMode = !supabaseConfigured || (!loading && (!user || !activeOrg));

  return (
    <div className="space-y-4">
      {isGuestMode && (
        <div className="aurora-preview-banner rounded-[18px] border border-amber-300/30 bg-gradient-to-r from-amber-500/10 via-slate-900/60 to-slate-950/80 p-3 px-4 shadow-[0_4px_20px_rgba(0,0,0,0.3)] backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs text-slate-300">
              <span className="flex h-2.5 w-2.5 rounded-full bg-amber-400 animate-pulse shadow-[0_0_8px_rgba(245,186,75,0.6)]" />
              <div>
                <strong className="text-amber-300 font-semibold">Interactive Preview Mode · </strong>
                <span className="text-slate-300">
                  You are previewing {moduleTitle} with interactive multi-industry sample data. Switch industry workspaces anytime or sign in to sync live PostgreSQL data.
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {!user ? (
                <Link href="/auth/login">
                  <GlassButton variant="primary" size="sm" className="h-7 text-xs rounded-full px-3">
                    <LogIn className="h-3 w-3" /> Sign In
                  </GlassButton>
                </Link>
              ) : (
                <Link href="/onboarding">
                  <GlassButton variant="primary" size="sm" className="h-7 text-xs rounded-full px-3">
                    <Building2 className="h-3 w-3" /> Setup Org
                  </GlassButton>
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
      {children}
    </div>
  );
}
