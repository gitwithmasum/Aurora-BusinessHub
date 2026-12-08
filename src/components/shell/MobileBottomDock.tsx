"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BadgeDollarSign,
  Bot,
  Boxes,
  LayoutDashboard,
  ShoppingBag,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";

const DOCK_ITEMS = [
  { id: "overview", label: "Overview", href: "/", icon: LayoutDashboard },
  { id: "sales", label: "POS", href: "/sales", icon: BadgeDollarSign },
  { id: "orders", label: "Orders", href: "/orders", icon: ShoppingBag },
  { id: "inventory", label: "Stock", href: "/inventory", icon: Boxes },
  { id: "ai", label: "AI CFO", href: "/ai-assistant", icon: Bot },
] as const;

export function MobileBottomDock() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Mobile quick dock"
      className="fixed inset-x-3 bottom-3 z-40 lg:hidden pb-[env(safe-area-inset-bottom)]"
    >
      <div className="aurora-glass-elevated mx-auto flex max-w-md items-center justify-between rounded-full px-2 py-1.5 shadow-2xl">
        {DOCK_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.id}
              href={item.href}
              className={cn(
                "flex min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-full px-3 py-1.5 text-[10px] font-semibold transition-all",
                active
                  ? "bg-[var(--aurora-accent)] text-[var(--aurora-accent-contrast)] shadow-[0_6px_18px_-4px_var(--aurora-glow)]"
                  : "text-[var(--aurora-text-muted)] hover:text-[var(--aurora-text-strong)]"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
