"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  ClipboardCheck,
  KeyRound,
  Lock,
  MessageSquare,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ALL_NAV_ITEMS } from "@/config/navigation";
import { canAccessRoute, ROLE_PORTALS } from "@/lib/auth/rbac";
import {
  MONTH_END_CLOSE_EVENT,
  readMonthEndClose,
  type MonthEndCloseRecord,
} from "@/lib/finance/close-state";
import {
  readViewerGovernance,
  VIEWER_GOVERNANCE_EVENT,
  writeViewerGovernance,
  type ViewerGovernanceState,
} from "@/lib/viewer/state";
import { GlassBadge, GlassButton, useToast } from "@/components/ui";

const ViewerPortalBar = dynamic(
  () => import("@/components/viewer/ViewerPortalBar").then((mod) => mod.ViewerPortalBar),
  { ssr: false }
);

const MUTATION_BUTTON_RE =
  /\b(add product|new product|create|new sale|checkout|complete sale|adjust stock|stock in|stock out|transfer|delete|remove|save changes|record expense|new po|approve|reject)\b/i;

export function RolePortalGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { activeOrg, user } = useAuth();
  const { toast } = useToast();
  const [closeState, setCloseState] = React.useState<MonthEndCloseRecord | null>(null);
  const [viewerGov, setViewerGov] = React.useState<ViewerGovernanceState | null>(null);
  const [accessRequestedPath, setAccessRequestedPath] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!activeOrg) {
      setCloseState(null);
      setViewerGov(null);
      return;
    }
    const syncClose = () => setCloseState(readMonthEndClose(activeOrg.organizationId));
    const syncViewer = () => setViewerGov(readViewerGovernance(activeOrg.organizationId));
    syncClose();
    syncViewer();
    window.addEventListener(MONTH_END_CLOSE_EVENT, syncClose);
    window.addEventListener(VIEWER_GOVERNANCE_EVENT, syncViewer);
    return () => {
      window.removeEventListener(MONTH_END_CLOSE_EVENT, syncClose);
      window.removeEventListener(VIEWER_GOVERNANCE_EVENT, syncViewer);
    };
  }, [activeOrg]);

  if (!activeOrg) {
    return <>{children}</>;
  }

  const portal = ROLE_PORTALS[activeOrg.roleKey];
  if (!portal) {
    return <>{children}</>;
  }

  const allowed = canAccessRoute(
    activeOrg.roleKey,
    pathname || "/",
    activeOrg.customPermissions
  );

  const handleRequestAccess = () => {
    const current = readViewerGovernance(activeOrg.organizationId);
    const next: ViewerGovernanceState = {
      ...current,
      accessRequests: [
        {
          id: `vreq-${Date.now()}`,
          requesterEmail: user?.email || portal.label,
          requestedRoute: pathname || "/",
          reason: `Requested access to ${pathname} from ${portal.portalName}.`,
          createdAt: new Date().toISOString(),
          status: "pending" as const,
        },
        ...current.accessRequests,
      ].slice(0, 20),
    };
    writeViewerGovernance(activeOrg.organizationId, next);
    setAccessRequestedPath(pathname);
    toast({
      title: "Access Request Sent to Owner & Admin Portal",
      description: `Your request for ${pathname} is now queued in Admin Governance.`,
      tone: "success",
    });
  };

  if (!allowed) {
    const portalNavItems = ALL_NAV_ITEMS.filter((item) =>
      canAccessRoute(activeOrg.roleKey, item.href, activeOrg.customPermissions)
    );

    return (
      <div className="mx-auto max-w-2xl py-10 aurora-fade-slide">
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

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <Link href="/">
              <GlassButton size="sm" variant="primary">
                Return to My Portal Home
              </GlassButton>
            </Link>
            <GlassButton
              size="sm"
              variant="secondary"
              disabled={accessRequestedPath === pathname}
              onClick={handleRequestAccess}
            >
              <KeyRound className="h-3.5 w-3.5" />
              {accessRequestedPath === pathname
                ? "Access Request Sent"
                : "Request Access from Admin"}
            </GlassButton>
          </div>
        </div>
      </div>
    );
  }

  const openViewerNotes = viewerGov?.notes.filter((n) => n.status === "open").length ?? 0;
  const pendingViewerReqs =
    viewerGov?.accessRequests.filter((r) => r.status === "pending").length ?? 0;
  const isViewer = activeOrg.roleKey === "viewer";

  const handleViewerCaptureClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isViewer) return;
    const btn = (e.target as HTMLElement | null)?.closest("button");
    if (!btn) return;
    if (btn.getAttribute("data-viewer-safe") === "true") return;
    const label = `${btn.textContent || ""} ${btn.getAttribute("aria-label") || ""}`.trim();
    if (MUTATION_BUTTON_RE.test(label)) {
      e.preventDefault();
      e.stopPropagation();
      toast({
        title: "Read-Only Viewer Portal",
        description:
          "Editing and creating records is disabled for Viewer accounts. Use 'Note to Admin' to request updates.",
        tone: "info",
      });
    }
  };

  return (
    <>
      {portal.isFullControl &&
        (closeState?.status === "pending_admin_signoff" ||
          openViewerNotes > 0 ||
          pendingViewerReqs > 0) && (
          <div className="mb-4 flex flex-col gap-2">
            {closeState?.status === "pending_admin_signoff" && (
              <div className="aurora-glass-subtle flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-400/30 bg-amber-500/10 px-3.5 py-2 text-xs">
                <div className="flex items-center gap-2">
                  <ClipboardCheck className="h-3.5 w-3.5 text-amber-300" />
                  <span className="font-semibold text-[var(--aurora-text-strong)]">
                    Accountant submitted Month-End Close ({closeState.periodLabel})
                  </span>
                  <span className="hidden text-[var(--aurora-text-muted)] sm:inline">
                    · Awaiting Owner / Admin sign-off &amp; period lock
                  </span>
                </div>
                <Link href="/finance?tab=audit_close" prefetch>
                  <GlassButton size="sm" variant="primary">
                    Review &amp; Lock
                    <ArrowRight className="h-3 w-3" />
                  </GlassButton>
                </Link>
              </div>
            )}

            {(openViewerNotes > 0 || pendingViewerReqs > 0) && (
              <div className="aurora-glass-subtle flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-violet-400/30 bg-violet-500/10 px-3.5 py-2 text-xs">
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-3.5 w-3.5 text-violet-300" />
                  <span className="font-semibold text-[var(--aurora-text-strong)]">
                    Viewer Portal Activity:
                  </span>
                  <span className="text-[var(--aurora-text-muted)]">
                    {openViewerNotes > 0 ? `${openViewerNotes} executive note(s)` : ""}
                    {openViewerNotes > 0 && pendingViewerReqs > 0 ? " · " : ""}
                    {pendingViewerReqs > 0 ? `${pendingViewerReqs} access request(s)` : ""}
                  </span>
                </div>
                <Link href="/settings?tab=security" prefetch>
                  <GlassButton size="sm" variant="secondary">
                    Review in Admin Portal
                    <ArrowRight className="h-3 w-3" />
                  </GlassButton>
                </Link>
              </div>
            )}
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
                <Link
                  href="/finance?tab=ar_ap"
                  prefetch
                  className="transition-transform hover:scale-[1.03]"
                >
                  <GlassBadge tone="neutral">AR/AP Aging</GlassBadge>
                </Link>
                <Link
                  href="/finance?tab=ledger_vat"
                  prefetch
                  className="transition-transform hover:scale-[1.03]"
                >
                  <GlassBadge tone="neutral">Trial Balance &amp; VAT</GlassBadge>
                </Link>
                <Link
                  href="/finance?tab=reconciliation"
                  prefetch
                  className="transition-transform hover:scale-[1.03]"
                >
                  <GlassBadge tone="neutral">Reconcile</GlassBadge>
                </Link>
                <Link
                  href="/finance?tab=audit_close"
                  prefetch
                  className="transition-transform hover:scale-[1.03]"
                >
                  <GlassBadge tone="accent">Audit &amp; Close</GlassBadge>
                </Link>
              </>
            )}

            {isViewer && <ViewerPortalBar />}

            <GlassBadge tone={portal.isReadOnly ? "warning" : "info"} dot>
              {portal.isReadOnly ? "Read-Only Role" : `${portal.routes.length} Portal Modules`}
            </GlassBadge>
          </div>
        </div>
      )}

      <div
        data-aurora-readonly={isViewer ? "true" : undefined}
        onClickCapture={handleViewerCaptureClick}
      >
        {isViewer && (
          <div className="mb-3 flex items-center gap-2 rounded-xl border border-sky-400/20 bg-sky-500/[0.06] px-3 py-1.5 text-[11px] text-sky-200">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-sky-300" />
            <span>
              <strong>Read-Only Shield Active:</strong> You can inspect dashboards, search, filter,
              and export permitted reports. Mutations are protected.
            </span>
          </div>
        )}
        {children}
      </div>
    </>
  );
}
