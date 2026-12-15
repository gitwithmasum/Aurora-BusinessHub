"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Lock,
  Unlock,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { resolveIndustryKey, useWorkspace } from "@/context/WorkspaceContext";
import {
  getDefaultCloseRecord,
  MONTH_END_CLOSE_EVENT,
  readMonthEndClose,
  writeMonthEndClose,
  type MonthEndCloseRecord,
} from "@/lib/finance/close-state";
import { formatCurrency } from "@/lib/utils/format";
import {
  GlassBadge,
  GlassButton,
  GlassCard,
  GlassCardContent,
  GlassCardDescription,
  GlassCardHeader,
  GlassCardTitle,
  useToast,
} from "@/components/ui";

export function AdminFinanceGovernanceCard() {
  const { activeOrg, user } = useAuth();
  const { activeWorkspace } = useWorkspace();
  const { toast } = useToast();

  const industryKey = resolveIndustryKey(
    activeOrg?.slug,
    activeWorkspace.industryKey
  );
  const orgScopeId = activeOrg?.organizationId || `preview-${industryKey}`;
  const currency = (
    activeOrg?.currency === "BDT" ||
    activeOrg?.currency === "SAR" ||
    activeOrg?.currency === "USD"
      ? activeOrg.currency
      : activeWorkspace.currency
  ) as "BDT" | "SAR" | "USD";

  const [closeRecord, setCloseRecord] = React.useState<MonthEndCloseRecord>(() =>
    getDefaultCloseRecord()
  );

  React.useEffect(() => {
    setCloseRecord(readMonthEndClose(orgScopeId));
    const sync = () => setCloseRecord(readMonthEndClose(orgScopeId));
    window.addEventListener(MONTH_END_CLOSE_EVENT, sync);
    return () => window.removeEventListener(MONTH_END_CLOSE_EVENT, sync);
  }, [orgScopeId]);

  const completedSteps = Object.values(closeRecord.checklist).filter(Boolean).length;

  const handleDecision = (decision: "locked" | "revision_requested" | "open") => {
    const next: MonthEndCloseRecord = {
      ...closeRecord,
      status: decision,
      reviewedBy: user?.email || "Owner / Admin",
      reviewedAt: new Date().toISOString(),
      adminDecisionNote:
        decision === "locked"
          ? "Approved & locked from Admin Control Portal."
          : decision === "revision_requested"
            ? "Revision requested from Admin Control Portal."
            : "Period reopened from Admin Control Portal.",
    };
    setCloseRecord(next);
    writeMonthEndClose(orgScopeId, next);
    toast({
      title:
        decision === "locked"
          ? `Financial Period ${closeRecord.periodLabel} Locked`
          : decision === "revision_requested"
            ? "Revision Requested from Accountant"
            : "Financial Period Reopened",
      tone: decision === "locked" ? "success" : "info",
    });
  };

  return (
    <GlassCard variant="elevated" className="border-sky-400/25">
      <GlassCardHeader className="flex-wrap gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-300 ring-1 ring-sky-400/30">
            <ClipboardCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <GlassCardTitle>
                Accountant ↔ Admin Finance Governance ({closeRecord.periodLabel})
              </GlassCardTitle>
              <GlassBadge
                tone={
                  closeRecord.status === "locked"
                    ? "success"
                    : closeRecord.status === "pending_admin_signoff"
                      ? "warning"
                      : closeRecord.status === "revision_requested"
                        ? "danger"
                        : "info"
                }
                dot
              >
                {closeRecord.status === "locked"
                  ? "Period Locked"
                  : closeRecord.status === "pending_admin_signoff"
                    ? "Awaiting Admin Sign-Off"
                    : closeRecord.status === "revision_requested"
                      ? "Revision Requested"
                      : `Open · ${completedSteps}/4 Close Checks`}
              </GlassBadge>
            </div>
            <GlassCardDescription className="mt-1">
              Live handshake with the Accountant Portal — review Month-End Close submissions, approve &amp;
              lock accounting periods, or inspect AR/AP &amp; VAT filings.
            </GlassCardDescription>
          </div>
        </div>

        <Link href="/finance?tab=audit_close">
          <GlassButton size="sm" variant="secondary">
            Open Finance &amp; Audit Hub
            <ArrowRight className="h-3.5 w-3.5" />
          </GlassButton>
        </Link>
      </GlassCardHeader>

      <GlassCardContent className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="space-y-1">
          <div className="text-[var(--aurora-text-strong)]">
            {closeRecord.submittedAt ? (
              <>
                Submitted by <strong>{closeRecord.submittedBy}</strong> on{" "}
                {new Date(closeRecord.submittedAt).toLocaleString()}
                {closeRecord.submittedNote ? ` — “${closeRecord.submittedNote}”` : ""}
              </>
            ) : (
              <>
                Checklist progress: <strong>{completedSteps} / 4</strong> items completed in Accountant
                Portal.
              </>
            )}
          </div>
          {(closeRecord.netProfitSnapshot !== undefined ||
            closeRecord.netVatSnapshot !== undefined) && (
            <div className="flex flex-wrap gap-3 text-[11px] text-[var(--aurora-text-muted)]">
              {closeRecord.netProfitSnapshot !== undefined && (
                <span>
                  Snapshot Net Profit:{" "}
                  <strong className="font-mono text-emerald-300">
                    {formatCurrency(closeRecord.netProfitSnapshot, currency)}
                  </strong>
                </span>
              )}
              {closeRecord.netVatSnapshot !== undefined && (
                <span>
                  Net VAT Payable:{" "}
                  <strong className="font-mono text-amber-300">
                    {formatCurrency(closeRecord.netVatSnapshot, currency)}
                  </strong>
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {closeRecord.status !== "locked" ? (
            <>
              <GlassButton
                size="sm"
                variant="primary"
                onClick={() => handleDecision("locked")}
              >
                <Lock className="h-3.5 w-3.5" />
                Approve &amp; Lock Period
              </GlassButton>
              <GlassButton
                size="sm"
                variant="secondary"
                onClick={() => handleDecision("revision_requested")}
              >
                <AlertCircle className="h-3.5 w-3.5" />
                Request Revision
              </GlassButton>
            </>
          ) : (
            <GlassButton
              size="sm"
              variant="secondary"
              onClick={() => handleDecision("open")}
            >
              <Unlock className="h-3.5 w-3.5" />
              Reopen Period
            </GlassButton>
          )}
          {closeRecord.status === "locked" && (
            <GlassBadge tone="success">
              <CheckCircle2 className="mr-1 h-3 w-3" />
              Signed Off
            </GlassBadge>
          )}
        </div>
      </GlassCardContent>
    </GlassCard>
  );
}
