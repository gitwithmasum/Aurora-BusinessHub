"use client";

import * as React from "react";
import { cn } from "@/lib/utils/cn";

export function AuroraLogoMark({
  className,
  bare = false,
}: {
  className?: string;
  bare?: boolean;
}) {
  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden transition-all duration-300 select-none",
        !bare &&
          "h-11 w-11 rounded-[14px] shadow-[0_0_15px_rgba(245,186,75,0.25)] group-hover:shadow-[0_0_24px_rgba(245,186,75,0.45)]",
        className
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/aurora-logo-mark.png"
        alt="Aurora BusinessHub Logo"
        width={512}
        height={512}
        className="h-full w-full object-cover rounded-[inherit] transition-transform duration-300 group-hover:scale-105"
      />
    </div>
  );
}

export function AuroraBrandTitle({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0 select-none flex items-center justify-center", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/aurora-brand-text-unpremul.png"
        alt="Aurora BusinessHub"
        width={567}
        height={136}
        className={cn(
          "w-auto object-contain transition-transform duration-300 group-hover:brightness-110",
          compact ? "h-[34px]" : "h-[42px]"
        )}
      />
    </div>
  );
}
