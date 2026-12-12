import { describe, expect, it } from "vitest";
import {
  buildAccountantAuditPackWorkbook,
  computeAgingLedger,
  computeReconciliationSummary,
  computeTrialBalance,
  computeVatAndTaxSummary,
} from "@/lib/finance/accounting-suite";
import { getFinanceGrowthSampleForIndustry } from "@/data/demo/finance-growth-sample";

describe("Accountant Portal Suite & Admin Governance Engine", () => {
  it("classifies AR & AP aging buckets accurately", () => {
    const asOf = new Date("2026-12-12T00:00:00Z");
    const aging = computeAgingLedger({
      asOfDate: asOf,
      receivables: [
        {
          id: "inv-1",
          reference: "INV-1001",
          partyName: "Dhaka Perfume House",
          issueDate: "2026-11-25",
          dueDate: "2026-11-25",
          totalAmount: 50000,
          paidAmount: 20000,
        },
        {
          id: "inv-2",
          reference: "INV-0950",
          partyName: "Chattogram Luxury Mart",
          issueDate: "2026-08-15",
          dueDate: "2026-08-20",
          totalAmount: 80000,
          paidAmount: 0,
        },
      ],
      payables: [
        {
          id: "po-1",
          reference: "PO-2026-44",
          partyName: "Riyadh Oud Wholesalers",
          issueDate: "2026-10-20",
          dueDate: "2026-10-25",
          totalAmount: 60000,
          paidAmount: 10000,
        },
      ],
    });

    expect(aging.receivableTotal).toBe(110000);
    expect(aging.payableTotal).toBe(50000);
    expect(aging.netWorkingPosition).toBe(60000);
    expect(aging.buckets["0_30"].receivable).toBe(30000);
    expect(aging.buckets["90_plus"].receivable).toBe(80000);
    expect(aging.buckets["31_60"].payable).toBe(50000);
    expect(aging.overdueCount).toBe(3);
  });

  it("produces a strictly balanced Double-Entry Trial Balance and accurate VAT/Tax summary", () => {
    const fin = getFinanceGrowthSampleForIndustry("universal");
    const vat = computeVatAndTaxSummary({
      netSales: fin.pnl.netSales,
      purchaseAndImportBase: fin.pnl.cogs + fin.pnl.importExpenses,
      netProfit: fin.pnl.netProfit,
      outputVatPct: 15,
      inputVatPct: 15,
      incomeTaxRatePct: 15,
    });

    expect(vat.outputVat).toBeGreaterThan(0);
    expect(vat.inputVatCredit).toBeGreaterThan(0);
    expect(vat.netVatPayable).toBeCloseTo(vat.outputVat - vat.inputVatCredit, 2);

    const tb = computeTrialBalance({
      pnl: fin.pnl,
      cashFlow: fin.cashFlow,
      receivableTotal: 120000,
      payableTotal: 75000,
      netVatPayable: vat.netVatPayable,
    });

    expect(tb.balanced).toBe(true);
    expect(tb.difference).toBe(0);
    expect(tb.totalDebit).toBe(tb.totalCredit);
    expect(tb.totalDebit).toBeGreaterThan(0);
  });

  it("computes Bank/MFS reconciliation variance and builds the 7-sheet Audit Pack workbook", () => {
    const rec = computeReconciliationSummary({
      openingBalance: 100000,
      statementBalance: 135000,
      transactions: [
        { id: "t1", direction: "inflow", amount: 50000 },
        { id: "t2", direction: "outflow", amount: 15000 },
        { id: "t3", direction: "outflow", amount: 5000 },
      ],
      clearedIds: new Set(["t1", "t2"]),
    });

    expect(rec.clearedBookBalance).toBe(135000);
    expect(rec.variance).toBe(0);
    expect(rec.isReconciled).toBe(true);
    expect(rec.clearedCount).toBe(2);
    expect(rec.unclearedCount).toBe(1);

    const fin = getFinanceGrowthSampleForIndustry("perfume");
    const aging = computeAgingLedger({ receivables: [], payables: [] });
    const vat = computeVatAndTaxSummary({
      netSales: fin.pnl.netSales,
      purchaseAndImportBase: fin.pnl.cogs,
      netProfit: fin.pnl.netProfit,
      outputVatPct: 15,
      inputVatPct: 15,
      incomeTaxRatePct: 15,
    });
    const tb = computeTrialBalance({
      pnl: fin.pnl,
      cashFlow: fin.cashFlow,
      receivableTotal: 0,
      payableTotal: 0,
      netVatPayable: vat.netVatPayable,
    });

    const wb = buildAccountantAuditPackWorkbook({
      organizationName: "Aurora Scents Studio",
      currency: "BDT",
      periodLabel: "2026-12",
      pnl: fin.pnl,
      cashFlow: fin.cashFlow,
      trialBalance: tb,
      aging,
      vat,
      expenses: [],
      auditLogs: [],
    });

    expect(wb.SheetNames).toEqual([
      "01_PnL_Statement",
      "02_Cash_Flow",
      "03_Trial_Balance",
      "04_AR_AP_Aging",
      "05_VAT_Tax_Summary",
      "06_Expense_Ledger",
      "07_Audit_Trail",
    ]);
  });
});
