export type CloseStatus = "open" | "pending_admin_signoff" | "locked" | "revision_requested";

export interface MonthEndCloseRecord {
  periodLabel: string;
  status: CloseStatus;
  checklist: {
    expensesReviewed: boolean;
    bankReconciled: boolean;
    vatVerified: boolean;
    auditPackExported: boolean;
  };
  submittedBy?: string;
  submittedAt?: string;
  submittedNote?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  adminDecisionNote?: string;
  netProfitSnapshot?: number;
  netVatSnapshot?: number;
}

export const MONTH_END_CLOSE_EVENT = "aurora_month_end_close_updated";

function closeStorageKey(orgId: string): string {
  return `aurora_month_end_close_v1_${orgId || "preview"}`;
}

export function getDefaultCloseRecord(periodLabel?: string): MonthEndCloseRecord {
  const now = new Date();
  const label =
    periodLabel || `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  return {
    periodLabel: label,
    status: "open",
    checklist: {
      expensesReviewed: false,
      bankReconciled: false,
      vatVerified: false,
      auditPackExported: false,
    },
  };
}

export function readMonthEndClose(orgId: string): MonthEndCloseRecord {
  if (typeof window === "undefined") return getDefaultCloseRecord();
  try {
    const raw = localStorage.getItem(closeStorageKey(orgId));
    if (!raw) return getDefaultCloseRecord();
    return { ...getDefaultCloseRecord(), ...(JSON.parse(raw) as Partial<MonthEndCloseRecord>) };
  } catch {
    return getDefaultCloseRecord();
  }
}

export function writeMonthEndClose(orgId: string, record: MonthEndCloseRecord): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(closeStorageKey(orgId), JSON.stringify(record));
    window.dispatchEvent(new CustomEvent(MONTH_END_CLOSE_EVENT, { detail: { orgId, record } }));
  } catch {
    // Ignore storage errors
  }
}
