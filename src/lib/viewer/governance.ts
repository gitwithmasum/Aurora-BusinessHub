import * as XLSX from "xlsx";
import type { IndustryProfileKey } from "@/context/WorkspaceContext";
import { getFilteredExecutiveSnapshot } from "@/data/demo/executive-dashboard";
import {
  getAnalyticsSampleForIndustry,
  getInventorySampleForIndustry,
  getProductsSampleForIndustry,
} from "@/data/demo/industry-profiles";
import { getSalesCrmSampleForIndustry } from "@/data/demo/sales-crm-sample";
import { exportDocumentPdf } from "@/lib/operations/exports";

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

const COST_KEYS = new Set([
  "purchase_cost",
  "unit_landed_cost",
  "cogs",
  "total_cogs",
  "unit_cost",
  "landed_cost",
]);

const MARGIN_KEYS = new Set([
  "net_profit",
  "gross_profit",
  "netProfit",
  "grossProfit",
  "margin_pct",
  "net_margin_pct",
  "gross_margin_pct",
]);

export function sanitizeRowsForViewer<T extends Record<string, unknown>>(
  rows: T[],
  policy: ViewerGovernancePolicy
): Record<string, unknown>[] {
  return rows.map((row) => {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(row)) {
      if (policy.maskPurchaseCost && COST_KEYS.has(key)) continue;
      if (policy.maskProfitMargins && MARGIN_KEYS.has(key)) continue;
      out[key] = val;
    }
    return out;
  });
}

function fitSheetColumns(ws: XLSX.WorkSheet, rows: Record<string, unknown>[]) {
  if (rows.length === 0) return;
  const keys = Object.keys(rows[0]);
  ws["!cols"] = keys.map((k) => {
    let max = k.length;
    for (const r of rows.slice(0, 80)) {
      const len = String(r[k] ?? "").length;
      if (len > max) max = len;
    }
    return { wch: Math.min(Math.max(max + 3, 12), 42) };
  });
}

export function buildViewerExecutiveWorkbook(params: {
  organizationName: string;
  industryKey: IndustryProfileKey;
  policy: ViewerGovernancePolicy;
}): { workbook: XLSX.WorkBook; sheetNames: string[] } {
  const exec = getFilteredExecutiveSnapshot("last_30_days", "all", undefined, params.industryKey);
  const analytics = getAnalyticsSampleForIndustry(params.industryKey);
  const products = getProductsSampleForIndustry(params.industryKey);
  const inventory = getInventorySampleForIndustry(params.industryKey);
  const sales = getSalesCrmSampleForIndustry(params.industryKey);

  const kpiRows = exec.kpis
    .filter((k) => {
      if (!params.policy.maskProfitMargins) return true;
      const lower = k.label.toLowerCase();
      return !lower.includes("profit") && !lower.includes("margin");
    })
    .map((k) => ({
      Metric: k.label,
      Value: k.value,
      Change: k.delta,
      Trend: k.trend,
      Note: k.hint,
    }));

  const trendRows = sanitizeRowsForViewer(
    analytics.analytics.trends.map((t) => ({
      month: t.month,
      revenue: t.revenue,
      gross_profit: t.grossProfit,
      net_profit: t.netProfit,
      expenses: t.expenses,
    })),
    params.policy
  );

  const productRows = sanitizeRowsForViewer(
    products.products.map((p) => ({
      sku: p.sku,
      name: p.name,
      selling_price: p.selling_price,
      purchase_cost: p.purchase_cost,
      min_stock: p.min_stock,
      status: p.status || "active",
    })),
    params.policy
  );

  const inventoryRows = sanitizeRowsForViewer(
    inventory.inventory.map((i) => ({
      batch_number: i.batch_number,
      warehouse_id: i.warehouse_id,
      quantity_on_hand: i.quantity_on_hand,
      unit_landed_cost: i.unit_landed_cost,
      expiry_date: i.expiry_date || "",
    })),
    params.policy
  );

  const salesRows = sales.sales.map((s) => ({
    invoice_number: s.invoice_number,
    sale_date: s.sale_date,
    channel: s.channel,
    payment_status: s.payment_status,
    order_status: s.order_status,
    grand_total: s.grand_total,
  }));

  const indexRows = [
    {
      Organization: params.organizationName,
      Portal: "Executive Read-Only Viewer Portal",
      Watermark: params.policy.boardroomWatermark,
      Cost_Masking: params.policy.maskPurchaseCost ? "ENABLED" : "OFF",
      Margin_Masking: params.policy.maskProfitMargins ? "ENABLED" : "OFF",
      Exported_At: new Date().toISOString(),
    },
  ];

  const wb = XLSX.utils.book_new();
  const sheets: [string, Record<string, unknown>[]][] = [
    ["01_Executive_KPIs", kpiRows.length ? kpiRows : [{ Status: "No KPIs" }]],
    ["02_Analytics_Trend", trendRows.length ? trendRows : [{ Status: "No Trends" }]],
    ["03_Products_Catalog", productRows.length ? productRows : [{ Status: "No Products" }]],
    ["04_Inventory_Stock", inventoryRows.length ? inventoryRows : [{ Status: "No Inventory" }]],
    ["05_Sales_Summary", salesRows.length ? salesRows : [{ Status: "No Sales" }]],
    ["06_Governance_Policy", indexRows],
  ];

  for (const [name, data] of sheets) {
    const ws = XLSX.utils.json_to_sheet(data);
    fitSheetColumns(ws, data);
    XLSX.utils.book_append_sheet(wb, ws, name);
  }

  return { workbook: wb, sheetNames: wb.SheetNames };
}

export function exportViewerExecutivePackExcel(params: {
  organizationName: string;
  industryKey: IndustryProfileKey;
  policy: ViewerGovernancePolicy;
}): string {
  const { workbook } = buildViewerExecutiveWorkbook(params);
  const slug = (params.organizationName || "aurora")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const stamp = new Date().toISOString().slice(0, 10);
  const fileName = `aurora_executive_viewer_pack_${slug}_${stamp}.xlsx`;
  XLSX.writeFile(workbook, fileName);
  return fileName;
}

export function exportViewerBoardroomPdf(params: {
  organizationName: string;
  industryKey: IndustryProfileKey;
  policy: ViewerGovernancePolicy;
}): string {
  const exec = getFilteredExecutiveSnapshot("last_30_days", "all", undefined, params.industryKey);
  const visibleKpis = exec.kpis.filter((k) => {
    if (!params.policy.maskProfitMargins) return true;
    const lower = k.label.toLowerCase();
    return !lower.includes("profit") && !lower.includes("margin");
  });

  const stamp = new Date().toISOString().slice(0, 10);
  const filename = `aurora-boardroom-brief-${stamp}.pdf`;

  exportDocumentPdf({
    title: "Executive Boardroom Brief",
    subtitle: params.policy.boardroomWatermark,
    businessName: params.organizationName,
    meta: [
      { label: "Generated", value: new Date().toLocaleString() },
      { label: "Portal", value: "Executive Read-Only Viewer" },
      {
        label: "Privacy Policy",
        value: `Costs: ${params.policy.maskPurchaseCost ? "Masked" : "Visible"} · Margins: ${
          params.policy.maskProfitMargins ? "Masked" : "Visible"
        }`,
      },
    ],
    columns: ["Executive Metric", "Current Value", "Delta", "Notes"],
    rows: visibleKpis.slice(0, 10).map((k) => [k.label, k.value, k.delta, k.hint]),
    footerNote: `${params.policy.boardroomWatermark} · Read-Only Snapshot generated from Aurora BusinessHub`,
    filename,
  });

  return filename;
}
