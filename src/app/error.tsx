"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, Home, RefreshCw } from "lucide-react";
import { GlassButton } from "@/components/ui";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error("[Aurora BusinessHub Runtime Error]", error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl items-center justify-center px-4 py-12">
      <div className="aurora-glass-elevated w-full rounded-[28px] p-6 text-center space-y-4 sm:p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-400/30 bg-rose-500/15 text-rose-300">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-lg font-bold text-[var(--aurora-text-strong)] sm:text-xl">
            Something went wrong loading this view
          </h2>
          <p className="text-xs leading-relaxed text-[var(--aurora-text-muted)]">
            {error?.message || "A temporary client rendering error occurred. Try reloading this view."}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <GlassButton size="sm" variant="primary" onClick={() => reset()}>
            <RefreshCw className="h-3.5 w-3.5" />
            Try Again
          </GlassButton>
          <Link href="/">
            <GlassButton size="sm" variant="secondary">
              <Home className="h-3.5 w-3.5" />
              Back to Overview
            </GlassButton>
          </Link>
        </div>
      </div>
    </div>
  );
}
