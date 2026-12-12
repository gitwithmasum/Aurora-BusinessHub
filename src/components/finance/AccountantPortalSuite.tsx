"use client";

import * as React from "react";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  Lock,
  Receipt,
  RefreshCw,
  Scale,
  Send,
  Unlock,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import type { IndustryProfileKey } from "@/context/WorkspaceContext";
import { getSalesCrmSampleForIndustry } from "@/data/demo/sales-crm-sample";
import { getSupplyLogisticsSampleForIndustry } from "@/data/demo/supply-logistics-sample";
import { getFinanceGrowthSampleForIndustry } from "@/data/demo/finance-growth-sample";
import type { CashFlowSummary, PnlResult } from "@/lib/finance/calculations";
import {
  computeAgingLedger,
  computeReconciliationSummary,
  computeTrialBalance,
  computeVatAndTaxSummary,
  exportAccountantAuditPackExcel,
  MONTH_END_CLOSE_EVENT,
  readMonthEndClose,
  writeMonthEndClose,
  type AgingItem,
  type MonthEndCloseRecord,
} from "@/lib/finance/accounting-suite";
import { formatCurrency } from "@/lib/utils/format";
import { exportDocumentPdf, exportRowsToExcel } from "@/lib/operations/exports";
import {
  FormField,
  GlassBadge,
  GlassButton,
  GlassCard,
  GlassCardContent,
  GlassCardDescription,
  GlassCardHeader,
  GlassCardTitle,
  GlassInput,
  GlassSelect,
  useToast,
} from "@/components/ui";

export type AccountantSuiteTab = "ar_ap" | "ledger_vat" | "reconciliation" | "audit_close";

interface FinancialAccountLite {
  id: string;
  account_name: string;
  account_type: "cash" | "bank" | "mfs";
  institution_name: string;
  currency: string;
  opening_balance: number;
}

interface CashTxLite {
  id: string;
  account_id: string | null;
  direction: "inflow" | "outflow";
  category: string;
  amount: number;
  tx_date: string;
  payment_method: string;
  description: string;
}

interface ExpenseLite {
  id: string;
  category: string;
  vendor_name: string;
  expense_date: string;
  amount_base: number;
  payment_status: string;
  approval_status: string;
  notes?: string;
}

interface AuditLogLite {
  id: string;
  event_type: string;
  entity_type: string;
  entity_id: string | null;
  created_at: string;
  metadata?: Record<string, unknown>;
}

interface AccountantPortalSuiteProps {
  activeTab: AccountantSuiteTab;
  sampleMode: boolean;
  industryKey: IndustryProfileKey;
  currency: "BDT" | "SAR" | "USD";
  organizationName: string;
  pnl: PnlResult;
  cashFlow: CashFlowSummary;
  accounts: FinancialAccountLite[];
  transactions: CashTxLite[];
  taxReservePct: number;
  onQuickSettle?: (item: AgingItem) => void;
}

const PREVIEW_AUDIT_EVENTS: AuditLogLite[] = [
  {
    id: "aud-acc-1",
    event_type: "expense.approved",
    entity_type: "expense",
    entity_id: "exp-1042",
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
  },
  {
    id: "aud-acc-2",
    event_type: "po.approved",
    entity_type: "purchase_order",
    entity_id: "po-2026-9014",
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 18).toISOString(),
  },
  {
    id: "aud-acc-3",
    event_type: "settings.updated",
    entity_type: "tax_configuration",
    entity_id: "vat-15-bd",
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 44).toISOString(),
  },
];

export const AccountantPortalSuite = React.memo(function AccountantPortalSuite({
  activeTab,
  sampleMode,
  industryKey,
  currency,
  organizationName,
  pnl,
  cashFlow,
  accounts,
  transactions,
  taxReservePct,
  onQuickSettle,
}: AccountantPortalSuiteProps) {
  const { activeOrg, user } = useAuth();
  const { toast } = useToast();

  const orgScopeId = activeOrg?.organizationId || `preview-${industryKey}`;
  const isOwnerOrAdmin =
    !activeOrg || activeOrg.roleKey === "owner" || activeOrg.roleKey === "admin";
  const canApproveExpenses =
    !activeOrg ||
    ["owner", "admin", "manager", "accountant"].includes(activeOrg.roleKey);

  // AR/AP filter + local settled overrides
  const [agingFilter, setAgingFilter] = React.useState<"all" | "receivable" | "payable" | "overdue">(
    "all"
  );
  const [settledIds, setSettledIds] = React.useState<Set<string>>(() => new Set());

  // VAT & Tax rates
  const [outputVatPct, setOutputVatPct] = React.useState(15);
  const [inputVatPct, setInputVatPct] = React.useState(15);
  const [incomeTaxPct, setIncomeTaxPct] = React.useState(taxReservePct || 15);

  // Reconciliation state
  const [selectedAccountId, setSelectedAccountId] = React.useState<string>(accounts[0]?.id || "");
  const [statementBalanceInput, setStatementBalanceInput] = React.useState<string>("");
  const [clearedTxIds, setClearedTxIds] = React.useState<Set<string>>(
    () => new Set(transactions.slice(0, Math.max(1, transactions.length - 1)).map((t) => t.id))
  );

  // Expenses & Audit logs
  const [expenses, setExpenses] = React.useState<ExpenseLite[]>([]);
  const [auditLogs, setAuditLogs] = React.useState<AuditLogLite[]>(PREVIEW_AUDIT_EVENTS);
  const [auditFilter, setAuditFilter] = React.useState("");
  const [busyId, setBusyId] = React.useState<string | null>(null);

  // Month-End Close state (synced with Admin Portal!)
  const [closeRecord, setCloseRecord] = React.useState<MonthEndCloseRecord>(() =>
    readMonthEndClose(orgScopeId)
  );
  const [closeNote, setCloseNote] = React.useState("");
  const [adminNote, setAdminNote] = React.useState("");

  React.useEffect(() => {
    setCloseRecord(readMonthEndClose(orgScopeId));
    const onSync = () => setCloseRecord(readMonthEndClose(orgScopeId));
    window.addEventListener(MONTH_END_CLOSE_EVENT, onSync);
    return () => window.removeEventListener(MONTH_END_CLOSE_EVENT, onSync);
  }, [orgScopeId]);

  React.useEffect(() => {
    if (!selectedAccountId && accounts[0]?.id) {
      setSelectedAccountId(accounts[0].id);
    }
  }, [accounts, selectedAccountId]);

  // Load expenses & audit logs (live DB when authenticated, sample otherwise)
  const loadAccountantFeeds = React.useCallback(async () => {
    if (!activeOrg || sampleMode) {
      const fin = getFinanceGrowthSampleForIndustry(industryKey);
      setExpenses(
        fin.expenses.map((e) => ({
          id: e.id,
          category: e.category,
          vendor_name: e.vendor_name,
          expense_date: e.expense_date,
          amount_base: e.amount_base,
          payment_status: e.payment_status,
          approval_status: e.approval_status,
          notes: e.notes,
        }))
      );
      setAuditLogs(PREVIEW_AUDIT_EVENTS);
      return;
    }

    const [expRes, logRes] = await Promise.all([
      fetch(`/api/expenses?organizationId=${activeOrg.organizationId}`),
      fetch(
        `/api/activity-logs?${new URLSearchParams({
          organizationId: activeOrg.organizationId,
          ...(auditFilter ? { eventType: auditFilter } : {}),
        }).toString()}`
      ),
    ]);

    if (expRes.ok) {
      const json = await expRes.json();
      setExpenses(json.expenses ?? []);
    }
    if (logRes.ok) {
      const json = await logRes.json();
      setAuditLogs(json.logs ?? []);
    }
  }, [activeOrg, sampleMode, industryKey, auditFilter]);

  React.useEffect(() => {
    void loadAccountantFeeds();
  }, [loadAccountantFeeds]);

  // Build AR/AP Aging from sample invoices/POs + unpaid expenses
  const aging = React.useMemo(() => {
    const salesSample = getSalesCrmSampleForIndustry(industryKey);
    const supplySample = getSupplyLogisticsSampleForIndustry(industryKey);

    const receivables = salesSample.invoices.map((inv, idx) => {
      const isSettled = settledIds.has(inv.id);
      const total = Number(inv.total_amount ?? 0);
      const paid = isSettled
        ? total
        : inv.payment_status === "paid"
          ? total
          : Math.round(total * (idx % 2 === 0 ? 0.4 : 0));
      return {
        id: inv.id,
        reference: inv.invoice_number,
        partyName: inv.counterparty_name || "Customer Account",
        issueDate: inv.issue_date,
        dueDate: inv.due_date || inv.issue_date,
        totalAmount: total,
        paidAmount: paid,
      };
    });

    const poPayables = supplySample.purchaseOrders.map((po) => {
      const isSettled = settledIds.has(po.id);
      const total = Number(po.total_amount ?? 0);
      const paid = isSettled || po.status === "received" ? total : Math.round(total * 0.35);
      return {
        id: po.id,
        reference: po.po_number,
        partyName:
          supplySample.suppliers.find((s) => s.id === po.supplier_id)?.name || "Supplier Account",
        issueDate: po.purchase_date,
        dueDate: po.expected_delivery || po.purchase_date,
        totalAmount: total,
        paidAmount: paid,
      };
    });

    const expensePayables = expenses
      .filter((e) => e.payment_status === "unpaid")
      .map((e) => {
        const isSettled = settledIds.has(e.id);
        return {
          id: e.id,
          reference: `EXP-${e.id.slice(0, 6).toUpperCase()}`,
          partyName: e.vendor_name || e.category,
          issueDate: e.expense_date,
          dueDate: e.expense_date,
          totalAmount: Number(e.amount_base ?? 0),
          paidAmount: isSettled ? Number(e.amount_base ?? 0) : 0,
        };
      });

    return computeAgingLedger({
      receivables,
      payables: [...poPayables, ...expensePayables],
    });
  }, [industryKey, expenses, settledIds]);

  // Compute VAT & Tax Summary
  const vatSummary = React.useMemo(
    () =>
      computeVatAndTaxSummary({
        netSales: pnl.netSales,
        purchaseAndImportBase: pnl.cogs + pnl.importExpenses,
        netProfit: pnl.netProfit,
        outputVatPct,
        inputVatPct,
        incomeTaxRatePct: incomeTaxPct,
      }),
    [pnl, outputVatPct, inputVatPct, incomeTaxPct]
  );

  // Compute Balanced Double-Entry Trial Balance
  const trialBalance = React.useMemo(
    () =>
      computeTrialBalance({
        pnl,
        cashFlow,
        receivableTotal: aging.receivableTotal,
        payableTotal: aging.payableTotal,
        netVatPayable: vatSummary.netVatPayable,
      }),
    [pnl, cashFlow, aging.receivableTotal, aging.payableTotal, vatSummary.netVatPayable]
  );

  // Compute Bank/Cash/MFS Reconciliation
  const activeAccount = accounts.find((a) => a.id === selectedAccountId) ?? accounts[0];
  const accountTxs = React.useMemo(() => {
    if (!activeAccount) return transactions;
    const matched = transactions.filter(
      (t) => !t.account_id || t.account_id === activeAccount.id
    );
    return matched.length > 0 ? matched : transactions;
  }, [activeAccount, transactions]);

  const reconciliation = React.useMemo(() => {
    const opening = Number(activeAccount?.opening_balance ?? cashFlow.openingCashBalance ?? 0);
    const parsedStmt =
      statementBalanceInput.trim() === ""
        ? opening +
          accountTxs
            .filter((t) => clearedTxIds.has(t.id))
            .reduce((s, t) => s + (t.direction === "inflow" ? t.amount : -t.amount), 0)
        : Number(statementBalanceInput);

    return computeReconciliationSummary({
      openingBalance: opening,
      statementBalance: Number.isFinite(parsedStmt) ? parsedStmt : opening,
      transactions: accountTxs,
      clearedIds: clearedTxIds,
    });
  }, [activeAccount, cashFlow.openingCashBalance, statementBalanceInput, accountTxs, clearedTxIds]);

  const pendingExpenses = expenses.filter((e) => e.approval_status === "pending");

  const handleExpenseDecision = async (expenseId: string, decision: "approved" | "rejected") => {
    setBusyId(expenseId);
    try {
      if (activeOrg && !sampleMode) {
        const res = await fetch("/api/expenses", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            organizationId: activeOrg.organizationId,
            expenseId,
            decision,
          }),
        });
        if (!res.ok) {
          const json = await res.json().catch(() => ({}));
          toast({ title: json.error || "Decision failed", tone: "error" });
          return;
        }
      }

      setExpenses((prev) =>
        prev.map((e) => (e.id === expenseId ? { ...e, approval_status: decision } : e))
      );
      toast({
        title: decision === "approved" ? "Expense Approved" : "Expense Rejected",
        description: "Recorded in organization audit trail.",
        tone: decision === "approved" ? "success" : "warning",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleExportAuditPack = () => {
    const fileName = exportAccountantAuditPackExcel({
      organizationName,
      currency,
      periodLabel: closeRecord.periodLabel,
      pnl,
      cashFlow,
      trialBalance,
      aging,
      vat: vatSummary,
      expenses: expenses.map((e) => ({
        Date: e.expense_date,
        Category: e.category,
        Vendor: e.vendor_name,
        Amount: e.amount_base,
        Payment: e.payment_status,
        Approval: e.approval_status,
      })),
      auditLogs: auditLogs.map((l) => ({
        Timestamp: l.created_at,
        Event: l.event_type,
        Entity: l.entity_type,
        Entity_ID: l.entity_id || "",
      })),
    });

    const updated: MonthEndCloseRecord = {
      ...closeRecord,
      checklist: { ...closeRecord.checklist, auditPackExported: true },
    };
    setCloseRecord(updated);
    writeMonthEndClose(orgScopeId, updated);

    toast({
      title: "7-Sheet Accountant Audit Pack Exported",
      description: `${fileName} (P&L, Cash Flow, Trial Balance, AR/AP Aging, VAT, Expenses & Audit Trail)`,
      tone: "success",
    });
  };

  const handleSubmitCloseForAdmin = () => {
    const next: MonthEndCloseRecord = {
      ...closeRecord,
      status: "pending_admin_signoff",
      submittedBy: user?.email || "Accountant",
      submittedAt: new Date().toISOString(),
      submittedNote: closeNote.trim() || "All monthly ledgers, VAT & reconciliations verified.",
      netProfitSnapshot: pnl.netProfit,
      netVatSnapshot: vatSummary.netVatPayable,
    };
    setCloseRecord(next);
    writeMonthEndClose(orgScopeId, next);
    toast({
      title: "Month-End Close Submitted to Admin Portal",
      description: "Owner / Administrator can now review and lock this financial period.",
      tone: "success",
    });
  };

  const handleAdminCloseDecision = (decision: "locked" | "revision_requested" | "open") => {
    if (!isOwnerOrAdmin) {
      toast({
        title: "Owner or Administrator required",
        description: "Only Owner or Admin can lock or unlock a closed financial period.",
        tone: "warning",
      });
      return;
    }
    const next: MonthEndCloseRecord = {
      ...closeRecord,
      status: decision,
      reviewedBy: user?.email || "Owner / Admin",
      reviewedAt: new Date().toISOString(),
      adminDecisionNote:
        adminNote.trim() ||
        (decision === "locked"
          ? "Approved & locked by Admin Portal."
          : decision === "revision_requested"
            ? "Please re-check reconciliation variance before re-submitting."
            : "Period reopened by Admin."),
    };
    setCloseRecord(next);
    writeMonthEndClose(orgScopeId, next);
    toast({
      title:
        decision === "locked"
          ? `Period ${closeRecord.periodLabel} Locked`
          : decision === "revision_requested"
            ? "Revision Requested from Accountant"
            : "Period Reopened",
      tone: decision === "locked" ? "success" : "info",
    });
  };

  const filteredAgingItems = aging.items.filter((item) => {
    if (agingFilter === "receivable") return item.side === "receivable";
    if (agingFilter === "payable") return item.side === "payable";
    if (agingFilter === "overdue") return item.status === "overdue" && item.balanceDue > 0;
    return true;
  });

  // --------------------------------------------------------------------------
  // TAB 1: AR / AP AGING LEDGER
  // --------------------------------------------------------------------------
  if (activeTab === "ar_ap") {
    return (
      <div className="space-y-5">
        <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          <div className="aurora-glass rounded-[22px] p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Accounts Receivable (AR)
            </div>
            <div className="mt-1.5 text-2xl font-semibold tabular-nums text-emerald-300">
              {formatCurrency(aging.receivableTotal, currency)}
            </div>
            <div className="mt-1 text-xs text-slate-400">Open customer invoices due</div>
          </div>

          <div className="aurora-glass rounded-[22px] p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Accounts Payable (AP)
            </div>
            <div className="mt-1.5 text-2xl font-semibold tabular-nums text-rose-300">
              {formatCurrency(aging.payableTotal, currency)}
            </div>
            <div className="mt-1 text-xs text-slate-400">Unpaid supplier POs &amp; bills</div>
          </div>

          <div className="aurora-glass rounded-[22px] p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Net AR − AP Position
            </div>
            <div className="mt-1.5 text-2xl font-semibold tabular-nums text-white">
              {formatCurrency(aging.netWorkingPosition, currency)}
            </div>
            <div className="mt-1 text-xs text-sky-300">Working capital receivables spread</div>
          </div>

          <div className="aurora-glass rounded-[22px] p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Overdue Items
            </div>
            <div className="mt-1.5 text-2xl font-semibold tabular-nums text-amber-300">
              {aging.overdueCount}
            </div>
            <div className="mt-1 text-xs text-slate-400">Requires collection or payout</div>
          </div>
        </div>

        {/* 4 Aging Buckets */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {(
            [
              { key: "0_30", label: "0 – 30 Days" },
              { key: "31_60", label: "31 – 60 Days" },
              { key: "61_90", label: "61 – 90 Days" },
              { key: "90_plus", label: "90+ Days Critical" },
            ] as const
          ).map((b) => {
            const bucket = aging.buckets[b.key];
            return (
              <div key={b.key} className="aurora-glass-subtle rounded-2xl p-3.5 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[var(--aurora-text-strong)]">{b.label}</span>
                  <GlassBadge tone={b.key === "90_plus" && bucket.count > 0 ? "danger" : "neutral"}>
                    {bucket.count} items
                  </GlassBadge>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-emerald-300">AR: {formatCurrency(bucket.receivable, currency)}</span>
                  <span className="text-rose-300">AP: {formatCurrency(bucket.payable, currency)}</span>
                </div>
              </div>
            );
          })}
        </div>

        <GlassCard variant="elevated">
          <GlassCardHeader className="flex-wrap gap-3">
            <div>
              <GlassCardTitle>Receivables (AR) &amp; Payables (AP) Aging Schedule</GlassCardTitle>
              <GlassCardDescription>
                Track overdue invoices and supplier dues; settle directly into Treasury Cash Flow
              </GlassCardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(["all", "receivable", "payable", "overdue"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setAgingFilter(f)}
                  className={`rounded-full px-3 py-1 text-xs font-medium capitalize transition ${
                    agingFilter === f
                      ? "bg-white text-slate-950"
                      : "bg-white/[0.05] text-slate-300 hover:bg-white/[0.1]"
                  }`}
                >
                  {f}
                </button>
              ))}
              <GlassButton size="sm" variant="secondary" onClick={handleExportAuditPack}>
                <FileSpreadsheet className="h-3.5 w-3.5" />
                7-Sheet Audit Pack
              </GlassButton>
            </div>
          </GlassCardHeader>
          <GlassCardContent>
            <div className="overflow-x-auto rounded-2xl border border-[var(--aurora-glass-border)]">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--aurora-glass-border)] bg-[var(--aurora-glass-bg-subtle)] text-[10px] uppercase tracking-wider text-[var(--aurora-text-muted)]">
                    <th className="px-3.5 py-2.5">Side</th>
                    <th className="px-3.5 py-2.5">Reference &amp; Party</th>
                    <th className="px-3.5 py-2.5">Due Date</th>
                    <th className="px-3.5 py-2.5 text-right">Total</th>
                    <th className="px-3.5 py-2.5 text-right">Balance Due</th>
                    <th className="px-3.5 py-2.5 text-center">Aging</th>
                    <th className="px-3.5 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--aurora-glass-border)]">
                  {filteredAgingItems.map((item) => (
                    <tr key={`${item.side}-${item.id}`} className="hover:bg-[var(--aurora-glass-bg-subtle)]">
                      <td className="px-3.5 py-3">
                        <GlassBadge tone={item.side === "receivable" ? "success" : "warning"}>
                          {item.side === "receivable" ? "AR" : "AP"}
                        </GlassBadge>
                      </td>
                      <td className="px-3.5 py-3">
                        <div className="font-mono font-semibold text-[var(--aurora-text-strong)]">
                          {item.reference}
                        </div>
                        <div className="text-[11px] text-[var(--aurora-text-muted)]">{item.partyName}</div>
                      </td>
                      <td className="px-3.5 py-3 text-[11px] text-[var(--aurora-text-muted)]">
                        {item.dueDate.slice(0, 10)}
                      </td>
                      <td className="px-3.5 py-3 text-right font-mono">
                        {formatCurrency(item.totalAmount, currency)}
                      </td>
                      <td className="px-3.5 py-3 text-right font-mono font-semibold text-[var(--aurora-text-strong)]">
                        {formatCurrency(item.balanceDue, currency)}
                      </td>
                      <td className="px-3.5 py-3 text-center">
                        <GlassBadge
                          tone={
                            item.status === "settled"
                              ? "success"
                              : item.daysOverdue > 60
                                ? "danger"
                                : item.daysOverdue > 0
                                  ? "warning"
                                  : "info"
                          }
                        >
                          {item.status === "settled" ? "Settled" : `${item.daysOverdue}d`}
                        </GlassBadge>
                      </td>
                      <td className="px-3.5 py-3 text-right">
                        {item.balanceDue > 0 ? (
                          <GlassButton
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              setSettledIds((prev) => new Set(prev).add(item.id));
                              onQuickSettle?.(item);
                              toast({
                                title: `${item.reference} Marked Settled`,
                                description: `${formatCurrency(item.balanceDue, currency)} logged as ${
                                  item.side === "receivable" ? "cash inflow" : "cash outflow"
                                }.`,
                                tone: "success",
                              });
                            }}
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            Settle
                          </GlassButton>
                        ) : (
                          <span className="text-[11px] text-emerald-400">Paid</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassCardContent>
        </GlassCard>
      </div>
    );
  }

  // --------------------------------------------------------------------------
  // TAB 2: DOUBLE-ENTRY TRIAL BALANCE & MONTHLY VAT / TAX FILING
  // --------------------------------------------------------------------------
  if (activeTab === "ledger_vat") {
    return (
      <div className="grid gap-5 lg:grid-cols-3">
        <GlassCard variant="elevated" className="lg:col-span-2">
          <GlassCardHeader className="flex-wrap gap-2">
            <div>
              <div className="flex items-center gap-2">
                <GlassCardTitle>Double-Entry Trial Balance</GlassCardTitle>
                <GlassBadge tone={trialBalance.balanced ? "success" : "danger"} dot>
                  {trialBalance.balanced ? "Balanced (DR = CR)" : "Out of Balance"}
                </GlassBadge>
              </div>
              <GlassCardDescription className="mt-1">
                Auto-reconciled from Treasury, AR/AP Aging, Sales Revenue, COGS &amp; Operating Expenses
              </GlassCardDescription>
            </div>
            <GlassButton size="sm" variant="primary" onClick={handleExportAuditPack}>
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Export 7-Sheet Audit Pack
            </GlassButton>
          </GlassCardHeader>

          <GlassCardContent>
            <div className="overflow-x-auto rounded-2xl border border-[var(--aurora-glass-border)]">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--aurora-glass-border)] bg-[var(--aurora-glass-bg-subtle)] text-[10px] uppercase tracking-wider text-[var(--aurora-text-muted)]">
                    <th className="px-3.5 py-2.5">Code</th>
                    <th className="px-3.5 py-2.5">Account Name</th>
                    <th className="px-3.5 py-2.5">Category</th>
                    <th className="px-3.5 py-2.5 text-right">Debit</th>
                    <th className="px-3.5 py-2.5 text-right">Credit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--aurora-glass-border)]">
                  {trialBalance.lines.map((line) => (
                    <tr key={line.code} className="hover:bg-[var(--aurora-glass-bg-subtle)]">
                      <td className="px-3.5 py-2.5 font-mono text-[11px] text-[var(--aurora-accent)]">
                        {line.code}
                      </td>
                      <td className="px-3.5 py-2.5 font-medium text-[var(--aurora-text-strong)]">
                        {line.accountName}
                      </td>
                      <td className="px-3.5 py-2.5">
                        <GlassBadge tone="neutral">{line.category}</GlassBadge>
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono">
                        {line.debit > 0 ? formatCurrency(line.debit, currency) : "—"}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono">
                        {line.credit > 0 ? formatCurrency(line.credit, currency) : "—"}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-[var(--aurora-glass-bg-subtle)] font-semibold text-[var(--aurora-text-strong)]">
                    <td className="px-3.5 py-3" colSpan={3}>
                      Total Trial Balance
                    </td>
                    <td className="px-3.5 py-3 text-right font-mono text-emerald-300">
                      {formatCurrency(trialBalance.totalDebit, currency)}
                    </td>
                    <td className="px-3.5 py-3 text-right font-mono text-emerald-300">
                      {formatCurrency(trialBalance.totalCredit, currency)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </GlassCardContent>
        </GlassCard>

        {/* Monthly VAT & Income Tax Filing Calculator */}
        <GlassCard variant="elevated">
          <GlassCardHeader>
            <div>
              <GlassCardTitle>Monthly VAT &amp; Tax Return</GlassCardTitle>
              <GlassCardDescription>
                Output VAT vs Input VAT credit &amp; corporate tax reserve
              </GlassCardDescription>
            </div>
            <Scale className="h-4 w-4 text-sky-400" />
          </GlassCardHeader>
          <GlassCardContent className="space-y-3 text-xs">
            <div className="grid grid-cols-3 gap-2">
              <FormField label="Output VAT %">
                <GlassInput
                  type="number"
                  value={outputVatPct}
                  onChange={(e) => setOutputVatPct(Math.max(0, Number(e.target.value)))}
                  className="h-9 text-xs font-mono"
                />
              </FormField>
              <FormField label="Input VAT %">
                <GlassInput
                  type="number"
                  value={inputVatPct}
                  onChange={(e) => setInputVatPct(Math.max(0, Number(e.target.value)))}
                  className="h-9 text-xs font-mono"
                />
              </FormField>
              <FormField label="Tax %">
                <GlassInput
                  type="number"
                  value={incomeTaxPct}
                  onChange={(e) => setIncomeTaxPct(Math.max(0, Number(e.target.value)))}
                  className="h-9 text-xs font-mono"
                />
              </FormField>
            </div>

            <div className="aurora-glass-subtle space-y-2 rounded-2xl p-3.5">
              <div className="flex justify-between">
                <span className="text-[var(--aurora-text-muted)]">Output VAT (Sales)</span>
                <span className="font-mono font-semibold text-white">
                  {formatCurrency(vatSummary.outputVat, currency)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--aurora-text-muted)]">Less: Input VAT Credit</span>
                <span className="font-mono font-semibold text-emerald-300">
                  −{formatCurrency(vatSummary.inputVatCredit, currency)}
                </span>
              </div>
              <div className="border-t border-[var(--aurora-glass-border)] pt-2 flex justify-between font-semibold">
                <span>Net VAT Payable</span>
                <span className="font-mono text-amber-300">
                  {formatCurrency(vatSummary.netVatPayable, currency)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--aurora-text-muted)]">Est. Income Tax Reserve</span>
                <span className="font-mono text-sky-300">
                  {formatCurrency(vatSummary.estimatedIncomeTax, currency)}
                </span>
              </div>
              <div className="border-t border-[var(--aurora-glass-border)] pt-2 flex justify-between font-semibold text-white">
                <span>Total Tax Obligation</span>
                <span className="font-mono">
                  {formatCurrency(vatSummary.totalTaxObligation, currency)}
                </span>
              </div>
            </div>

            <GlassButton
              size="sm"
              variant="secondary"
              className="w-full"
              onClick={() => {
                exportDocumentPdf({
                  title: "Monthly VAT & Tax Filing Summary",
                  subtitle: `Period: ${closeRecord.periodLabel}`,
                  businessName: organizationName,
                  meta: [
                    { label: "Output VAT Rate", value: `${outputVatPct}%` },
                    { label: "Input VAT Rate", value: `${inputVatPct}%` },
                    { label: "Income Tax Rate", value: `${incomeTaxPct}%` },
                  ],
                  columns: ["Tax Component", `Amount (${currency})`],
                  rows: [
                    ["Taxable Net Sales", formatCurrency(vatSummary.taxableSales, currency)],
                    ["Output VAT", formatCurrency(vatSummary.outputVat, currency)],
                    ["Input VAT Credit", formatCurrency(vatSummary.inputVatCredit, currency)],
                    ["Net VAT Payable", formatCurrency(vatSummary.netVatPayable, currency)],
                    ["Estimated Income Tax", formatCurrency(vatSummary.estimatedIncomeTax, currency)],
                    ["Total Tax Obligation", formatCurrency(vatSummary.totalTaxObligation, currency)],
                  ],
                  filename: `aurora-vat-tax-return-${closeRecord.periodLabel}.pdf`,
                });
                const updated: MonthEndCloseRecord = {
                  ...closeRecord,
                  checklist: { ...closeRecord.checklist, vatVerified: true },
                };
                setCloseRecord(updated);
                writeMonthEndClose(orgScopeId, updated);
                toast({ title: "VAT & Tax Filing PDF Exported", tone: "success" });
              }}
            >
              <Download className="h-3.5 w-3.5" />
              Export VAT Return PDF
            </GlassButton>
          </GlassCardContent>
        </GlassCard>
      </div>
    );
  }

  // --------------------------------------------------------------------------
  // TAB 3: BANK / CASH / MFS RECONCILIATION
  // --------------------------------------------------------------------------
  if (activeTab === "reconciliation") {
    return (
      <div className="space-y-5">
        <GlassCard variant="elevated">
          <GlassCardHeader className="flex-wrap gap-3">
            <div>
              <div className="flex items-center gap-2">
                <GlassCardTitle>Bank, Cash &amp; MFS Statement Reconciliation</GlassCardTitle>
                <GlassBadge tone={reconciliation.isReconciled ? "success" : "warning"} dot>
                  {reconciliation.isReconciled
                    ? "Reconciled (৳0 Variance)"
                    : `Variance: ${formatCurrency(reconciliation.variance, currency)}`}
                </GlassBadge>
              </div>
              <GlassCardDescription className="mt-1">
                Match Bank / bKash / Nagad statement balances against cleared book transactions
              </GlassCardDescription>
            </div>
            <GlassButton
              size="sm"
              variant="primary"
              onClick={() => {
                const updated: MonthEndCloseRecord = {
                  ...closeRecord,
                  checklist: {
                    ...closeRecord.checklist,
                    bankReconciled: reconciliation.isReconciled,
                  },
                };
                setCloseRecord(updated);
                writeMonthEndClose(orgScopeId, updated);
                toast({
                  title: reconciliation.isReconciled
                    ? "Account Reconciled & Saved to Month-End Close"
                    : "Reconciliation Saved with Variance Notice",
                  description: `Cleared ${reconciliation.clearedCount}/${accountTxs.length} entries · Variance ${formatCurrency(reconciliation.variance, currency)}`,
                  tone: reconciliation.isReconciled ? "success" : "warning",
                });
              }}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Save Reconciliation
            </GlassButton>
          </GlassCardHeader>

          <GlassCardContent className="space-y-4 text-xs">
            <div className="grid gap-3 md:grid-cols-3">
              <FormField label="Select Account (Bank / Cash / MFS)">
                <GlassSelect
                  value={activeAccount?.id || ""}
                  onChange={(e) => {
                    setSelectedAccountId(e.target.value);
                    setStatementBalanceInput("");
                  }}
                  options={accounts.map((a) => ({
                    value: a.id,
                    label: `${a.account_name} (${a.account_type.toUpperCase()})`,
                  }))}
                />
              </FormField>

              <FormField label="Actual Bank / MFS Statement Balance">
                <GlassInput
                  type="number"
                  value={statementBalanceInput}
                  onChange={(e) => setStatementBalanceInput(e.target.value)}
                  placeholder={String(reconciliation.clearedBookBalance)}
                  className="font-mono text-xs"
                />
              </FormField>

              <div className="aurora-glass-subtle rounded-2xl p-3 flex flex-col justify-center">
                <div className="text-[10px] uppercase tracking-wider text-[var(--aurora-text-muted)]">
                  Cleared Book vs Statement Variance
                </div>
                <div
                  className={`mt-1 font-mono text-base font-bold ${
                    reconciliation.isReconciled ? "text-emerald-300" : "text-amber-300"
                  }`}
                >
                  {formatCurrency(reconciliation.variance, currency)}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-[var(--aurora-glass-border)]">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--aurora-glass-border)] bg-[var(--aurora-glass-bg-subtle)] text-[10px] uppercase tracking-wider text-[var(--aurora-text-muted)]">
                    <th className="px-3.5 py-2.5">Cleared</th>
                    <th className="px-3.5 py-2.5">Date</th>
                    <th className="px-3.5 py-2.5">Category &amp; Description</th>
                    <th className="px-3.5 py-2.5">Method</th>
                    <th className="px-3.5 py-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--aurora-glass-border)]">
                  {accountTxs.map((tx) => {
                    const isCleared = clearedTxIds.has(tx.id);
                    return (
                      <tr key={tx.id} className="hover:bg-[var(--aurora-glass-bg-subtle)]">
                        <td className="px-3.5 py-2.5">
                          <input
                            type="checkbox"
                            checked={isCleared}
                            onChange={(e) => {
                              setClearedTxIds((prev) => {
                                const next = new Set(prev);
                                if (e.target.checked) next.add(tx.id);
                                else next.delete(tx.id);
                                return next;
                              });
                            }}
                            className="h-4 w-4 cursor-pointer accent-emerald-400"
                          />
                        </td>
                        <td className="px-3.5 py-2.5 font-mono text-[11px] text-[var(--aurora-text-muted)]">
                          {tx.tx_date.slice(0, 10)}
                        </td>
                        <td className="px-3.5 py-2.5">
                          <div className="font-medium text-[var(--aurora-text-strong)]">
                            {tx.category}
                          </div>
                          <div className="text-[11px] text-[var(--aurora-text-muted)]">
                            {tx.description || "Ledger entry"}
                          </div>
                        </td>
                        <td className="px-3.5 py-2.5 uppercase text-[11px] text-[var(--aurora-text-muted)]">
                          {tx.payment_method}
                        </td>
                        <td
                          className={`px-3.5 py-2.5 text-right font-mono font-semibold ${
                            tx.direction === "inflow" ? "text-emerald-300" : "text-rose-300"
                          }`}
                        >
                          {tx.direction === "inflow" ? "+" : "−"}
                          {formatCurrency(tx.amount, currency)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </GlassCardContent>
        </GlassCard>
      </div>
    );
  }

  // --------------------------------------------------------------------------
  // TAB 4: AUDIT TRAIL, PENDING EXPENSE APPROVALS & ADMIN MONTH-END CLOSE
  // --------------------------------------------------------------------------
  return (
    <div className="space-y-5">
      {/* Accountant ↔ Admin Portal Month-End Close Handshake */}
      <GlassCard variant="elevated" className="border-sky-400/25">
        <GlassCardHeader className="flex-wrap gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-300 ring-1 ring-sky-400/30">
              {closeRecord.status === "locked" ? (
                <Lock className="h-5 w-5 text-emerald-300" />
              ) : (
                <ClipboardCheck className="h-5 w-5" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <GlassCardTitle>
                  Month-End Close &amp; Admin Sign-Off ({closeRecord.periodLabel})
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
                    ? "Locked by Admin"
                    : closeRecord.status === "pending_admin_signoff"
                      ? "Awaiting Admin Sign-Off"
                      : closeRecord.status === "revision_requested"
                        ? "Admin Requested Revision"
                        : "Open Period"}
                </GlassBadge>
              </div>
              <GlassCardDescription className="mt-1">
                Accountant prepares &amp; submits the monthly close package → Owner / Admin reviews and locks
                the period from either Finance or the Admin Control Portal.
              </GlassCardDescription>
            </div>
          </div>

          <GlassButton size="sm" variant="primary" onClick={handleExportAuditPack}>
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Export 7-Sheet Audit Pack (.xlsx)
          </GlassButton>
        </GlassCardHeader>

        <GlassCardContent className="space-y-4 text-xs">
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {(
              [
                {
                  key: "expensesReviewed",
                  label: "Pending Expenses Reviewed",
                  hint: `${pendingExpenses.length} pending`,
                },
                {
                  key: "bankReconciled",
                  label: "Bank / MFS Reconciled",
                  hint: reconciliation.isReconciled ? "৳0 variance" : "Check variance",
                },
                {
                  key: "vatVerified",
                  label: "VAT & Tax Verified",
                  hint: formatCurrency(vatSummary.netVatPayable, currency),
                },
                {
                  key: "auditPackExported",
                  label: "7-Sheet Audit Pack Exported",
                  hint: "Excel archive ready",
                },
              ] as const
            ).map((step) => {
              const checked = closeRecord.checklist[step.key];
              return (
                <label
                  key={step.key}
                  className="aurora-glass-subtle flex cursor-pointer items-start gap-2.5 rounded-2xl p-3"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={closeRecord.status === "locked"}
                    onChange={(e) => {
                      const updated: MonthEndCloseRecord = {
                        ...closeRecord,
                        checklist: { ...closeRecord.checklist, [step.key]: e.target.checked },
                      };
                      setCloseRecord(updated);
                      writeMonthEndClose(orgScopeId, updated);
                    }}
                    className="mt-0.5 h-4 w-4 accent-emerald-400"
                  />
                  <div>
                    <div className="font-semibold text-[var(--aurora-text-strong)]">{step.label}</div>
                    <div className="text-[11px] text-[var(--aurora-text-muted)]">{step.hint}</div>
                  </div>
                </label>
              );
            })}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {/* Accountant Submission Box */}
            <div className="aurora-glass-subtle space-y-2.5 rounded-2xl p-3.5">
              <div className="font-semibold text-[var(--aurora-text-strong)]">
                1. Accountant Submission
              </div>
              <GlassInput
                value={closeNote}
                onChange={(e) => setCloseNote(e.target.value)}
                placeholder="Closing note for Owner / Admin (e.g. All bKash & Bank entries matched)..."
                disabled={closeRecord.status === "locked"}
                className="h-9 text-xs"
              />
              <GlassButton
                size="sm"
                variant="primary"
                disabled={closeRecord.status === "locked"}
                onClick={handleSubmitCloseForAdmin}
              >
                <Send className="h-3.5 w-3.5" />
                Submit Close Package to Admin Portal
              </GlassButton>
              {closeRecord.submittedAt && (
                <div className="text-[11px] text-[var(--aurora-text-muted)]">
                  Last submitted by <strong>{closeRecord.submittedBy}</strong> ·{" "}
                  {new Date(closeRecord.submittedAt).toLocaleString()}
                </div>
              )}
            </div>

            {/* Owner / Admin Governance Sign-Off Box */}
            <div className="aurora-glass-subtle space-y-2.5 rounded-2xl p-3.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[var(--aurora-text-strong)]">
                  2. Owner / Admin Governance Sign-Off
                </span>
                <GlassBadge tone={isOwnerOrAdmin ? "success" : "neutral"}>
                  {isOwnerOrAdmin ? "Admin Authority" : "Owner / Admin Only"}
                </GlassBadge>
              </div>
              <GlassInput
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder="Admin sign-off or revision note..."
                disabled={!isOwnerOrAdmin}
                className="h-9 text-xs"
              />
              <div className="flex flex-wrap items-center gap-2">
                {closeRecord.status !== "locked" ? (
                  <>
                    <GlassButton
                      size="sm"
                      variant="primary"
                      disabled={!isOwnerOrAdmin}
                      onClick={() => handleAdminCloseDecision("locked")}
                    >
                      <Lock className="h-3.5 w-3.5" />
                      Approve &amp; Lock Period
                    </GlassButton>
                    <GlassButton
                      size="sm"
                      variant="secondary"
                      disabled={!isOwnerOrAdmin}
                      onClick={() => handleAdminCloseDecision("revision_requested")}
                    >
                      <AlertCircle className="h-3.5 w-3.5" />
                      Request Revision
                    </GlassButton>
                  </>
                ) : (
                  <GlassButton
                    size="sm"
                    variant="secondary"
                    disabled={!isOwnerOrAdmin}
                    onClick={() => handleAdminCloseDecision("open")}
                  >
                    <Unlock className="h-3.5 w-3.5" />
                    Reopen Period (Admin)
                  </GlassButton>
                )}
              </div>
              {closeRecord.reviewedAt && (
                <div className="text-[11px] text-[var(--aurora-text-muted)]">
                  Reviewed by <strong>{closeRecord.reviewedBy}</strong>: &ldquo;
                  {closeRecord.adminDecisionNote}&rdquo;
                </div>
              )}
            </div>
          </div>
        </GlassCardContent>
      </GlassCard>

      {/* Pending Expense Approvals Queue + Accountant Audit Trail */}
      <div className="grid gap-5 lg:grid-cols-2">
        <GlassCard>
          <GlassCardHeader>
            <div>
              <GlassCardTitle>Pending Expense Approvals ({pendingExpenses.length})</GlassCardTitle>
              <GlassCardDescription>
                Review &amp; approve operating expenses directly from the Finance &amp; Audit Portal
              </GlassCardDescription>
            </div>
            <Receipt className="h-4 w-4 text-amber-400" />
          </GlassCardHeader>
          <GlassCardContent className="space-y-2.5 text-xs">
            {pendingExpenses.length === 0 ? (
              <div className="aurora-glass-subtle rounded-2xl p-4 text-center text-[var(--aurora-text-muted)]">
                All expenses have been reviewed! Zero pending items.
              </div>
            ) : (
              pendingExpenses.map((exp) => (
                <div
                  key={exp.id}
                  className="aurora-glass-subtle flex flex-wrap items-center justify-between gap-2 rounded-2xl p-3"
                >
                  <div>
                    <div className="font-semibold text-[var(--aurora-text-strong)]">
                      {exp.vendor_name || exp.category}
                    </div>
                    <div className="text-[11px] text-[var(--aurora-text-muted)]">
                      {exp.category} · {exp.expense_date.slice(0, 10)} ·{" "}
                      <strong className="font-mono text-white">
                        {formatCurrency(exp.amount_base, currency)}
                      </strong>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <GlassButton
                      size="sm"
                      variant="primary"
                      disabled={!canApproveExpenses}
                      loading={busyId === exp.id}
                      onClick={() => void handleExpenseDecision(exp.id, "approved")}
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      Approve
                    </GlassButton>
                    <GlassButton
                      size="sm"
                      variant="secondary"
                      disabled={!canApproveExpenses}
                      loading={busyId === exp.id}
                      onClick={() => void handleExpenseDecision(exp.id, "rejected")}
                    >
                      <XCircle className="h-3 w-3" />
                      Reject
                    </GlassButton>
                  </div>
                </div>
              ))
            )}
          </GlassCardContent>
        </GlassCard>

        <GlassCard>
          <GlassCardHeader className="flex-wrap gap-2">
            <div>
              <GlassCardTitle>Accountant Audit Trail (`audit.read`)</GlassCardTitle>
              <GlassCardDescription>
                Live immutable financial, expense, PO &amp; tax configuration audit events
              </GlassCardDescription>
            </div>
            <div className="flex items-center gap-1.5">
              <GlassButton size="sm" variant="secondary" onClick={() => void loadAccountantFeeds()}>
                <RefreshCw className="h-3 w-3" />
              </GlassButton>
              <GlassButton
                size="sm"
                variant="secondary"
                onClick={() => {
                  exportRowsToExcel(
                    `aurora-audit-trail-${closeRecord.periodLabel}.xlsx`,
                    "Audit Trail",
                    auditLogs.map((l) => ({
                      Timestamp: l.created_at,
                      Event: l.event_type,
                      Entity: l.entity_type,
                      Entity_ID: l.entity_id || "",
                    }))
                  );
                  toast({ title: "Audit Trail Exported (.xlsx)", tone: "success" });
                }}
              >
                <FileSpreadsheet className="h-3 w-3" />
                Excel
              </GlassButton>
            </div>
          </GlassCardHeader>
          <GlassCardContent className="space-y-3 text-xs">
            <GlassInput
              value={auditFilter}
              onChange={(e) => setAuditFilter(e.target.value)}
              placeholder="Filter audit events (e.g. expense, po, settings)..."
              className="h-9 text-xs"
            />
            <div className="max-h-[260px] space-y-2 overflow-y-auto pr-1">
              {auditLogs.length === 0 ? (
                <div className="text-[var(--aurora-text-muted)]">No audit logs found.</div>
              ) : (
                auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="aurora-glass-subtle flex items-center justify-between gap-2 rounded-xl px-3 py-2"
                  >
                    <div className="min-w-0">
                      <GlassBadge tone="info">{log.event_type}</GlassBadge>
                      <div className="mt-1 truncate text-[11px] text-[var(--aurora-text-muted)]">
                        {log.entity_type} {log.entity_id ? `· ${log.entity_id.slice(0, 10)}` : ""}
                      </div>
                    </div>
                    <span className="shrink-0 text-[10px] text-[var(--aurora-text-muted)]">
                      {new Date(log.created_at).toLocaleString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </GlassCardContent>
        </GlassCard>
      </div>
    </div>
  );
});
