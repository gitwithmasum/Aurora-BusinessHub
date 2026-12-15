export interface ViewerGovernancePolicy {
  maskPurchaseCost: boolean;
  maskProfitMargins: boolean;
  allowExcelExport: boolean;
  allowPdfBrief: boolean;
  boardroomWatermark: string;
}

export interface ViewerExecutiveNote {
  id: string;
  authorEmail: string;
  route: string;
  category: "question" | "flag" | "observation";
  message: string;
  createdAt: string;
  status: "open" | "resolved";
  resolvedBy?: string;
  resolvedAt?: string;
  adminReply?: string;
}

export interface ViewerAccessRequest {
  id: string;
  requesterEmail: string;
  requestedRoute: string;
  reason: string;
  createdAt: string;
  status: "pending" | "approved" | "declined";
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface ViewerGovernanceState {
  policy: ViewerGovernancePolicy;
  notes: ViewerExecutiveNote[];
  accessRequests: ViewerAccessRequest[];
}

export const VIEWER_GOVERNANCE_EVENT = "aurora_viewer_governance_updated";

export const DEFAULT_VIEWER_POLICY: ViewerGovernancePolicy = {
  maskPurchaseCost: true,
  maskProfitMargins: false,
  allowExcelExport: true,
  allowPdfBrief: true,
  boardroomWatermark: "CONFIDENTIAL — EXECUTIVE VIEWER",
};

export function getDefaultViewerGovernanceState(): ViewerGovernanceState {
  return {
    policy: { ...DEFAULT_VIEWER_POLICY },
    notes: [],
    accessRequests: [],
  };
}

function storageKey(orgId: string): string {
  return `aurora_viewer_governance_v1_${orgId || "preview"}`;
}

export function readViewerGovernance(orgId: string): ViewerGovernanceState {
  if (typeof window === "undefined") return getDefaultViewerGovernanceState();
  try {
    const raw = localStorage.getItem(storageKey(orgId));
    if (!raw) return getDefaultViewerGovernanceState();
    const parsed = JSON.parse(raw) as Partial<ViewerGovernanceState>;
    return {
      policy: { ...DEFAULT_VIEWER_POLICY, ...(parsed.policy ?? {}) },
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
      accessRequests: Array.isArray(parsed.accessRequests) ? parsed.accessRequests : [],
    };
  } catch {
    return getDefaultViewerGovernanceState();
  }
}

export function writeViewerGovernance(orgId: string, state: ViewerGovernanceState): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(storageKey(orgId), JSON.stringify(state));
    window.dispatchEvent(new CustomEvent(VIEWER_GOVERNANCE_EVENT, { detail: { orgId, state } }));
  } catch {
    // Ignore storage quota errors
  }
}
