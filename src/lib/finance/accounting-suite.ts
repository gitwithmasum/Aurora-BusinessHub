import * as XLSX from "xlsx";
import type { CashFlowSummary, PnlResult } from "@/lib/finance/calculations";

const round2 = (n: number) => Number((Number.isFinite(n) ? n : 0).toFixed(2));

// ----------------------------------------------------------------------------
// 1. Accounts Receivable (AR) & Accounts Payable (AP) Aging Engine
// ----------------------------------------------------------------------------
export type AgingBucketKey = "0_30" | "31_60" | "61_90" | "90_plus";

export interface AgingItem {
  id: string;
  side: "receivable" | "payable";
  reference: string;
  partyName: string;
  issueDate: string;
  dueDate: string;
  totalAmount: number;
  paidAmount: number;
  balanceDue: number;
  daysOverdue: number;
  bucket: AgingBucketKey;
  status: "current" | "overdue" | "settled";
}

export interface AgingSummary {
  items: AgingItem[];
  receivableTotal: number;
  payableTotal: number;
  netWorkingPosition: number;
  overdueCount: number;
  buckets: Record<AgingBucketKey, { receivable: number; payable: number; count: number }>;
}

export function classifyAgingBucket(daysOverdue: number): AgingBucketKey {
  if (daysOverdue <= 30) return "0_30";
  if (daysOverdue <= 60) return "31_60";
  if (daysOverdue <= 90) return "61_90";
  return "90_plus";
}

export function computeAgingLedger(params: {
  receivables: {
    id: string;
    reference: string;
    partyName: string;
    issueDate: string;
    dueDate?: string;
    totalAmount: number;
    paidAmount: number;
  }[];
  payables: {
    id: string;
    reference: string;
    partyName: string;
    issueDate: string;
    dueDate?: string;
    totalAmount: number;
    paidAmount: number;
  }[];
  asOfDate?: Date;
}): AgingSummary {
  const refTime = (params.asOfDate ?? new Date()).getTime();
  const buckets: AgingSummary["buckets"] = {
    "0_30": { receivable: 0, payable: 0, count: 0 },
    "31_60": { receivable: 0, payable: 0, count: 0 },
    "61_90": { receivable: 0, payable: 0, count: 0 },
    "90_plus": { receivable: 0, payable: 0, count: 0 },
  };

  const toItem = (
    raw: {
      id: string;
      reference: string;
      partyName: string;
      issueDate: string;
      dueDate?: string;
      totalAmount: number;
      paidAmount: number;
    },
    side: "receivable" | "payable"
  ): AgingItem => {
    const dueStr = raw.dueDate || raw.issueDate;
    const dueMs = new Date(dueStr).getTime();
    const diffDays = Number.isNaN(dueMs)
      ? 0
      : Math.max(0, Math.floor((refTime - dueMs) / (1000 * 60 * 60 * 24)));
    const balanceDue = round2(Math.max(0, raw.totalAmount - raw.paidAmount));
    const bucket = classifyAgingBucket(diffDays);
    const status: AgingItem["status"] =
      balanceDue <= 0 ? "settled" : diffDays > 0 ? "overdue" : "current";

    if (balanceDue > 0) {
      buckets[bucket][side] = round2(buckets[bucket][side] + balanceDue);
      buckets[bucket].count += 1;
    }

    return {
      id: raw.id,
      side,
      reference: raw.reference,
      partyName: raw.partyName,
      issueDate: raw.issueDate,
      dueDate: dueStr,
      totalAmount: round2(raw.totalAmount),
      paidAmount: round2(raw.paidAmount),
      balanceDue,
      daysOverdue: diffDays,
      bucket,
      status,
    };
  };

  const items: AgingItem[] = [
    ...params.receivables.map((r) => toItem(r, "receivable")),
    ...params.payables.map((p) => toItem(p, "payable")),
  ].sort((a, b) => b.daysOverdue - a.daysOverdue || b.balanceDue - a.balanceDue);

  const receivableTotal = round2(
    items.filter((i) => i.side === "receivable").reduce((s, i) => s + i.balanceDue, 0)
  );
  const payableTotal = round2(
    items.filter((i) => i.side === "payable").reduce((s, i) => s + i.balanceDue, 0)
  );
  const overdueCount = items.filter((i) => i.status === "overdue" && i.balanceDue > 0).length;

  return {
    items,
    receivableTotal,
    payableTotal,
    netWorkingPosition: round2(receivableTotal - payableTotal),
    overdueCount,
    buckets,
  };
}

// ----------------------------------------------------------------------------
// 2. Double-Entry Trial Balance & General Ledger Summary
// ----------------------------------------------------------------------------
export interface TrialBalanceLine {
  code: string;
  accountName: string;
  category: "Asset" | "Liability" | "Equity" | "Revenue" | "Expense";
  debit: number;
  credit: number;
}

export interface TrialBalanceResult {
  lines: TrialBalanceLine[];
  totalDebit: number;
  totalCredit: number;
  balanced: boolean;
  difference: number;
}

export function computeTrialBalance(params: {
  pnl: PnlResult;
  cashFlow: CashFlowSummary;
  receivableTotal: number;
  payableTotal: number;
  netVatPayable: number;
}): TrialBalanceResult {
  const cashAndBank = round2(Math.max(0, params.cashFlow.closingCashBalance));
  const ar = round2(Math.max(0, params.receivableTotal));
  const cogs = round2(Math.max(0, params.pnl.cogs));
  const opex = round2(Math.max(0, params.pnl.totalExpenses));
  const salesRevenue = round2(Math.max(0, params.pnl.netSales));
  const ap = round2(Math.max(0, params.payableTotal));
  const vatLiability = round2(Math.max(0, params.netVatPayable));
  const vatCreditAsset = round2(Math.max(0, -params.netVatPayable));

  const lines: TrialBalanceLine[] = [
    {
      code: "1010",
      accountName: "Cash, Bank & MFS Treasury",
      category: "Asset",
      debit: cashAndBank,
      credit: 0,
    },
    {
      code: "1100",
      accountName: "Accounts Receivable (AR)",
      category: "Asset",
      debit: ar,
      credit: 0,
    },
    ...(vatCreditAsset > 0
      ? [
          {
            code: "1250",
            accountName: "Input VAT Credit Carry-Forward",
            category: "Asset" as const,
            debit: vatCreditAsset,
            credit: 0,
          },
        ]
      : []),
    {
      code: "2010",
      accountName: "Accounts Payable (AP)",
      category: "Liability",
      debit: 0,
      credit: ap,
    },
    {
      code: "2150",
      accountName: "VAT & Tax Payable",
      category: "Liability",
      debit: 0,
      credit: vatLiability,
    },
    {
      code: "4000",
      accountName: "Net Sales Revenue",
      category: "Revenue",
      debit: 0,
      credit: salesRevenue,
    },
    {
      code: "5000",
      accountName: "Cost of Goods Sold (COGS)",
      category: "Expense",
      debit: cogs,
      credit: 0,
    },
    {
      code: "6000",
      accountName: "Operating, Marketing & Freight Expenses",
      category: "Expense",
      debit: opex,
      credit: 0,
    },
  ];

  // Balancing Owner's Equity & Retained Earnings line
  const preDebit = round2(lines.reduce((s, l) => s + l.debit, 0));
  const preCredit = round2(lines.reduce((s, l) => s + l.credit, 0));
  const equityDelta = round2(preDebit - preCredit);

  if (equityDelta >= 0) {
    lines.splice(5, 0, {
      code: "3000",
      accountName: "Owner's Equity & Retained Earnings",
      category: "Equity",
      debit: 0,
      credit: equityDelta,
    });
  } else {
    lines.splice(5, 0, {
      code: "3000",
      accountName: "Owner's Equity & Retained Deficit",
      category: "Equity",
      debit: Math.abs(equityDelta),
      credit: 0,
    });
  }

  const totalDebit = round2(lines.reduce((s, l) => s + l.debit, 0));
  const totalCredit = round2(lines.reduce((s, l) => s + l.credit, 0));
  const difference = round2(Math.abs(totalDebit - totalCredit));

  return {
    lines,
    totalDebit,
    totalCredit,
    balanced: difference < 0.01,
    difference,
  };
}

// ----------------------------------------------------------------------------
// 3. Monthly VAT & Income Tax Reserve Engine
// ----------------------------------------------------------------------------
export interface VatTaxSummary {
  taxableSales: number;
  outputVatPct: number;
  outputVat: number;
  vatablePurchases: number;
  inputVatPct: number;
  inputVatCredit: number;
  netVatPayable: number;
  incomeTaxRatePct: number;
  estimatedIncomeTax: number;
  totalTaxObligation: number;
}

export function computeVatAndTaxSummary(params: {
  netSales: number;
  purchaseAndImportBase: number;
  netProfit: number;
  outputVatPct: number;
  inputVatPct: number;
  incomeTaxRatePct: number;
}): VatTaxSummary {
  const taxableSales = round2(Math.max(0, params.netSales));
  const vatablePurchases = round2(Math.max(0, params.purchaseAndImportBase));
  const outputVat = round2((taxableSales * params.outputVatPct) / 100);
  const inputVatCredit = round2((vatablePurchases * params.inputVatPct) / 100);
  const netVatPayable = round2(outputVat - inputVatCredit);
  const estimatedIncomeTax = round2(
    Math.max(0, params.netProfit) * (params.incomeTaxRatePct / 100)
  );
  const totalTaxObligation = round2(Math.max(0, netVatPayable) + estimatedIncomeTax);

  return {
    taxableSales,
    outputVatPct: params.outputVatPct,
    outputVat,
    vatablePurchases,
    inputVatPct: params.inputVatPct,
    inputVatCredit,
    netVatPayable,
    incomeTaxRatePct: params.incomeTaxRatePct,
    estimatedIncomeTax,
    totalTaxObligation,
  };
}

// ----------------------------------------------------------------------------
// 4. Bank / Cash / MFS Reconciliation Engine
// ----------------------------------------------------------------------------
export interface ReconciliationSummary {
  openingBalance: number;
  clearedInflows: number;
  clearedOutflows: number;
  clearedBookBalance: number;
  unclearedNet: number;
  systemBookBalance: number;
  statementBalance: number;
  variance: number;
  isReconciled: boolean;
  clearedCount: number;
  unclearedCount: number;
}

export function computeReconciliationSummary(params: {
  openingBalance: number;
  statementBalance: number;
  transactions: { id: string; direction: "inflow" | "outflow"; amount: number }[];
  clearedIds: Set<string>;
}): ReconciliationSummary {
  let clearedInflows = 0;
  let clearedOutflows = 0;
  let unclearedNet = 0;
  let clearedCount = 0;
  let unclearedCount = 0;

  for (const tx of params.transactions) {
    const amt = Number(tx.amount || 0);
    if (params.clearedIds.has(tx.id)) {
      clearedCount += 1;
      if (tx.direction === "inflow") clearedInflows += amt;
      else clearedOutflows += amt;
    } else {
      unclearedCount += 1;
      unclearedNet += tx.direction === "inflow" ? amt : -amt;
    }
  }

  const clearedBookBalance = round2(params.openingBalance + clearedInflows - clearedOutflows);
  const systemBookBalance = round2(clearedBookBalance + unclearedNet);
  const variance = round2(params.statementBalance - clearedBookBalance);

  return {
    openingBalance: round2(params.openingBalance),
    clearedInflows: round2(clearedInflows),
    clearedOutflows: round2(clearedOutflows),
    clearedBookBalance,
    unclearedNet: round2(unclearedNet),
    systemBookBalance,
    statementBalance: round2(params.statementBalance),
    variance,
    isReconciled: Math.abs(variance) < 0.01,
    clearedCount,
    unclearedCount,
  };
}

// ----------------------------------------------------------------------------
// 5. Accountant ↔ Admin Month-End Close Governance State
// ----------------------------------------------------------------------------
export type CloseStatus = "open" | "pending_admin_signoff" | "locked" | "revision_requested";

export interface MonthEndCloseRecord {
  periodLabel: string; // e.g. "2026-12"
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

// ----------------------------------------------------------------------------
// 6. 1-Click 7-Sheet Accountant Audit Pack (.xlsx) Exporter
// ----------------------------------------------------------------------------
function fitCols(ws: XLSX.WorkSheet, rows: Record<string, unknown>[]) {
  if (rows.length === 0) return;
  const keys = Object.keys(rows[0]);
  ws["!cols"] = keys.map((k) => {
    let max = k.length;
    for (const r of rows.slice(0, 100)) {
      const len = String(r[k] ?? "").length;
      if (len > max) max = len;
    }
    return { wch: Math.min(Math.max(max + 3, 12), 42) };
  });
}

export function buildAccountantAuditPackWorkbook(params: {
  organizationName: string;
  currency: string;
  periodLabel: string;
  pnl: PnlResult;
  cashFlow: CashFlowSummary;
  trialBalance: TrialBalanceResult;
  aging: AgingSummary;
  vat: VatTaxSummary;
  expenses: Record<string, unknown>[];
  auditLogs: Record<string, unknown>[];
}): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();

  const pnlRows = [
    { Line_Item: "Gross Sales", Amount: params.pnl.grossSales, Currency: params.currency },
    { Line_Item: "Less: Sales Returns", Amount: -params.pnl.salesReturns, Currency: params.currency },
    { Line_Item: "Net Sales Revenue", Amount: params.pnl.netSales, Currency: params.currency },
    { Line_Item: "Cost of Goods Sold (COGS)", Amount: -params.pnl.cogs, Currency: params.currency },
    { Line_Item: "Gross Profit", Amount: params.pnl.grossProfit, Currency: params.currency },
    { Line_Item: "Operating Expenses", Amount: -params.pnl.operatingExpenses, Currency: params.currency },
    { Line_Item: "Marketing & Ads", Amount: -params.pnl.marketingExpenses, Currency: params.currency },
    { Line_Item: "Shipping & Freight", Amount: -params.pnl.shippingExpenses, Currency: params.currency },
    { Line_Item: "Import & Customs", Amount: -params.pnl.importExpenses, Currency: params.currency },
    { Line_Item: "Total Expenses", Amount: -params.pnl.totalExpenses, Currency: params.currency },
    { Line_Item: "Net Profit", Amount: params.pnl.netProfit, Currency: params.currency },
    { Line_Item: "Net Margin (%)", Amount: params.pnl.netMarginPct, Currency: "%" },
  ];

  const cashRows = [
    { Metric: "Opening Cash Balance", Amount: params.cashFlow.openingCashBalance, Currency: params.currency },
    { Metric: "Total Inflows", Amount: params.cashFlow.totalInflows, Currency: params.currency },
    { Metric: "Total Outflows", Amount: -params.cashFlow.totalOutflows, Currency: params.currency },
    { Metric: "Net Cash Movement", Amount: params.cashFlow.netCashMovement, Currency: params.currency },
    { Metric: "Closing Cash Balance", Amount: params.cashFlow.closingCashBalance, Currency: params.currency },
  ];

  const tbRows = [
    ...params.trialBalance.lines.map((l) => ({
      Account_Code: l.code,
      Account_Name: l.accountName,
      Category: l.category,
      Debit: l.debit,
      Credit: l.credit,
    })),
    {
      Account_Code: "TOTAL",
      Account_Name: params.trialBalance.balanced ? "BALANCED" : "OUT OF BALANCE",
      Category: "Summary",
      Debit: params.trialBalance.totalDebit,
      Credit: params.trialBalance.totalCredit,
    },
  ];

  const agingRows =
    params.aging.items.length > 0
      ? params.aging.items.map((i) => ({
          Side: i.side.toUpperCase(),
          Reference: i.reference,
          Party: i.partyName,
          Issue_Date: i.issueDate,
          Due_Date: i.dueDate,
          Total: i.totalAmount,
          Paid: i.paidAmount,
          Balance_Due: i.balanceDue,
          Days_Overdue: i.daysOverdue,
          Bucket: i.bucket.replace("_", "-"),
          Status: i.status,
        }))
      : [{ Status: "No open AR/AP items" }];

  const vatRows = [
    { Line: "Organization", Value: params.organizationName },
    { Line: "Filing Period", Value: params.periodLabel },
    { Line: "Taxable Net Sales", Value: params.vat.taxableSales },
    { Line: `Output VAT (${params.vat.outputVatPct}%)`, Value: params.vat.outputVat },
    { Line: "Vatable Purchases / Imports", Value: params.vat.vatablePurchases },
    { Line: `Input VAT Credit (${params.vat.inputVatPct}%)`, Value: params.vat.inputVatCredit },
    { Line: "Net VAT Payable / (Credit)", Value: params.vat.netVatPayable },
    { Line: `Estimated Income Tax (${params.vat.incomeTaxRatePct}%)`, Value: params.vat.estimatedIncomeTax },
    { Line: "Total Tax Obligation", Value: params.vat.totalTaxObligation },
  ];

  const expenseRows =
    params.expenses.length > 0 ? params.expenses : [{ Status: "No expenses recorded" }];
  const auditRows =
    params.auditLogs.length > 0 ? params.auditLogs : [{ Status: "No audit events recorded" }];

  const sheets: [string, Record<string, unknown>[]][] = [
    ["01_PnL_Statement", pnlRows],
    ["02_Cash_Flow", cashRows],
    ["03_Trial_Balance", tbRows],
    ["04_AR_AP_Aging", agingRows],
    ["05_VAT_Tax_Summary", vatRows],
    ["06_Expense_Ledger", expenseRows],
    ["07_Audit_Trail", auditRows],
  ];

  for (const [name, data] of sheets) {
    const ws = XLSX.utils.json_to_sheet(data);
    fitCols(ws, data);
    XLSX.utils.book_append_sheet(wb, ws, name);
  }

  return wb;
}

export function exportAccountantAuditPackExcel(params: {
  organizationName: string;
  currency: string;
  periodLabel: string;
  pnl: PnlResult;
  cashFlow: CashFlowSummary;
  trialBalance: TrialBalanceResult;
  aging: AgingSummary;
  vat: VatTaxSummary;
  expenses: Record<string, unknown>[];
  auditLogs: Record<string, unknown>[];
}): string {
  const wb = buildAccountantAuditPackWorkbook(params);
  const slug = (params.organizationName || "aurora")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const fileName = `aurora_accountant_audit_pack_${slug}_${params.periodLabel}.xlsx`;
  XLSX.writeFile(wb, fileName);
  return fileName;
}
