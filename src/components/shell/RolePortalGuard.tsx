"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, ClipboardCheck, Lock, ShieldCheck } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ALL_NAV_ITEMS } from "@/config/navigation";
import { canAccessRoute, ROLE_PORTALS } from "@/lib/auth/rbac";
import {
  MONTH_END_CLOSE_EVENT,
  readMonthEndClose,
  type MonthEndCloseRecord,
} from "@/lib/finance/accounting-suite";
import { GlassBadge, GlassButton } from "@/components/ui";

export function RolePortalGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { activeOrg } = useAuth();
  const [closeState, setCloseState] = React.useState<MonthEndCloseRecord | null>(null);

  React.useEffect(() => {
    if (!activeOrg) {
      setCloseState(null);
      return;
    }
    const sync = () => setCloseState(readMonthEndClose(activeOrg.organizationId));
    sync();
    window.addEventListener(MONTH_END_CLOSE_EVENT, sync);
    return () => window.removeEventListener(MONTH_END_CLOSE_EVENT, sync);
  }, [activeOrg]);

  if (!activeOrg) {
    return <>{children}</>;
  }

  const portal = ROLE_PORTALS[activeOrg.roleKey];
  const allowed = canAccessRoute(
    activeOrg.roleKey,
    pathname,
    activeOrg.customPermissions
  );

  if (!allowed) {
    const portalNavItems = ALL_NAV_ITEMS.filter((item) =>
      canAccessRoute(activeOrg.roleKey, item.href, activeOrg.customPermissions)
    );

    return (
      <div className="mx-auto max-w-2xl py-10">
        <div className="aurora-glass-elevated rounded-[28px] p-6 sm:p-8 text-center space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-400/30 bg-amber-500/15 text-amber-300">
            <Lock className="h-6 w-6" />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-center gap-2">
              <GlassBadge tone="warning" dot>
                {portal.portalName}
              </GlassBadge>
              <GlassBadge tone="neutral">{activeOrg.organizationName}</GlassBadge>
            </div>
            <h1 className="text-xl font-bold tracking-tight text-[var(--aurora-text-strong)] sm:text-2xl">
              Restricted Module Access
            </h1>
            <p className="mx-auto max-w-md text-xs leading-relaxed text-[var(--aurora-text-muted)] sm:text-sm">
              Your assigned role (<strong>{portal.label}</strong>) is scoped to{" "}
              <strong>{portal.scope}</strong>. Full control across all modules is
              reserved for <strong>Owner</strong> and <strong>Administrator</strong>{" "}
              roles.
            </p>
          </div>

          <div className="space-y-2 pt-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--aurora-text-muted)]">
              Your Available Portal Modules
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {portalNavItems.map((item) => (
                <Link key={item.id} href={item.href}>
                  <GlassButton size="sm" variant="secondary">
                    {item.label}
                    <ArrowRight className="h-3 w-3" />
                  </GlassButton>
                </Link>
              ))}
            </div>
          </div>

          <div className="pt-2">
            <Link href="/">
              <GlassButton size="sm" variant="primary">
                Return to My Portal Home
              </GlassButton>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {portal.isFullControl && closeState?.status === "pending_admin_signoff" && (
        <div className="aurora-glass-subtle mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-400/30 bg-amber-500/10 px-3.5 py-2 text-xs">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="h-3.5 w-3.5 text-amber-300" />
            <span className="font-semibold text-[var(--aurora-text-strong)]">
              Accountant submitted Month-End Close ({closeState.periodLabel})
            </span>
            <span className="hidden text-[var(--aurora-text-muted)] sm:inline">
              · Awaiting Owner / Admin sign-off &amp; period lock
            </span>
          </div>
          <Link href="/finance?tab=audit_close">
            <GlassButton size="sm" variant="primary">
              Review &amp; Lock
              <ArrowRight className="h-3 w-3" />
            </GlassButton>
          </Link>
        </div>
      )}

      {!portal.isFullControl && (
        <div className="aurora-glass-subtle mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl px-3.5 py-2 text-xs">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--aurora-accent)]" />
            <span className="font-semibold text-[var(--aurora-text-strong)]">
              {portal.portalName}
            </span>
            <span className="hidden text-[var(--aurora-text-muted)] sm:inline">
              · {portal.scope}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {activeOrg.roleKey === "accountant" && (
              <>
                <Link href="/finance?tab=ar_ap" prefetch className="transition-transform hover:scale-[1.03]">
                  <GlassBadge tone="neutral">AR/AP Aging</GlassBadge>
                </Link>
                <Link href="/finance?tab=ledger_vat" prefetch className="transition-transform hover:scale-[1.03]">
                  <GlassBadge tone="neutral">Trial Balance &amp; VAT</GlassBadge>
                </Link>
                <Link href="/finance?tab=reconciliation" prefetch className="transition-transform hover:scale-[1.03]">
                  <GlassBadge tone="neutral">Reconcile</GlassBadge>
                </Link>
                <Link href="/finance?tab=audit_close" prefetch className="transition-transform hover:scale-[1.03]">
                  <GlassBadge tone="accent">Audit &amp; Close</GlassBadge>
                </Link>
              </>
            )}
            <GlassBadge tone={portal.isReadOnly ? "warning" : "info"} dot>
              {portal.isReadOnly ? "Read-Only Role" : `${portal.routes.length} Portal Modules`}
            </GlassBadge>
          </div>
        </div>
      )}
      <div key={pathname} className="aurora-fade-slide">
        {children}
      </div>
    </>
  );
}
