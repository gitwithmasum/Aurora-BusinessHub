"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BadgeDollarSign,
  Bot,
  Boxes,
  FileSpreadsheet,
  Landmark,
  LayoutDashboard,
  Receipt,
  ShoppingBag,
  Users,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { canAccessRoute } from "@/lib/auth/rbac";
import { cn } from "@/lib/utils/cn";

const ALL_DOCK_CANDIDATES = [
  { id: "overview", label: "Overview", href: "/", icon: LayoutDashboard },
  { id: "sales", label: "POS", href: "/sales", icon: BadgeDollarSign },
  { id: "orders", label: "Orders", href: "/orders", icon: ShoppingBag },
  { id: "customers", label: "CRM", href: "/customers", icon: Users },
  { id: "inventory", label: "Stock", href: "/inventory", icon: Boxes },
  { id: "finance", label: "Finance", href: "/finance", icon: Landmark },
  { id: "expenses", label: "Expenses", href: "/expenses", icon: Receipt },
  { id: "reports", label: "Reports", href: "/reports", icon: FileSpreadsheet },
  { id: "ai", label: "AI CFO", href: "/ai-assistant", icon: Bot },
] as const;

const DEFAULT_DOCK_IDS = ["overview", "sales", "orders", "inventory", "ai"];

export function MobileBottomDock() {
  const pathname = usePathname();
  const { activeOrg } = useAuth();

  const dockItems = React.useMemo(() => {
    if (!activeOrg) {
      return ALL_DOCK_CANDIDATES.filter((d) => DEFAULT_DOCK_IDS.includes(d.id));
    }
    const allowed = ALL_DOCK_CANDIDATES.filter((item) =>
      canAccessRoute(activeOrg.roleKey, item.href, activeOrg.customPermissions)
    );
    const preferred = allowed.filter((d) => DEFAULT_DOCK_IDS.includes(d.id));
    if (preferred.length >= 5) return preferred.slice(0, 5);
    const seen = new Set(preferred.map((p) => p.id));
    const filled = [...preferred];
    for (const item of allowed) {
      if (filled.length >= 5) break;
      if (!seen.has(item.id)) {
        filled.push(item);
        seen.add(item.id);
      }
    }
    return filled;
  }, [activeOrg]);

  return (
    <nav
      aria-label="Mobile quick dock"
      className="fixed inset-x-3 bottom-3 z-40 lg:hidden pb-[env(safe-area-inset-bottom)]"
    >
      <div className="aurora-glass-elevated mx-auto flex max-w-md items-center justify-between rounded-full px-2 py-1.5 shadow-2xl">
        {dockItems.map((item) => {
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
