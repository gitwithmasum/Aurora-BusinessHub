"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import type { ColumnDef } from "@tanstack/react-table";
import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  History,
  Landmark,
  Plus,
  Receipt,
  Scale,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useAuth } from "@/context/AuthContext";
import { resolveIndustryKey, useWorkspace } from "@/context/WorkspaceContext";
import {
  getFinanceGrowthSampleForIndustry,
  type SampleAccountRow,
  type SampleCashTxRow,
} from "@/data/demo/finance-growth-sample";
import { formatCompactNumber, formatCurrency } from "@/lib/utils/format";
import {
  calculateBreakEven,
  type CashFlowSummary,
  type PnlResult,
} from "@/lib/finance/calculations";
import { exportDocumentPdf, exportRowsToExcel } from "@/lib/operations/exports";
import { BackendConnectionGuard } from "@/components/operations/BackendConnectionGuard";
import type { AccountantSuiteTab } from "@/components/finance/AccountantPortalSuite";

const AccountantPortalSuite = dynamic(
  () =>
    import("@/components/finance/AccountantPortalSuite").then(
      (mod) => mod.AccountantPortalSuite
    ),
  {
    ssr: false,
    loading: () => (
      <div className="aurora-fade-slide grid gap-4 lg:grid-cols-2" aria-busy="true">
        <div className="aurora-glass h-56 animate-pulse rounded-[22px]" />
        <div className="aurora-glass h-56 animate-pulse rounded-[22px]" />
      </div>
    ),
  }
);
import {
  DataTable,
  Drawer,
  FormField,
  GlassBadge,
  GlassButton,
  GlassCard,
  GlassCardContent,
  GlassCardDescription,
  GlassCardHeader,
  GlassCardTitle,
  GlassChartTooltip,
  GlassInput,
  GlassSelect,
  useToast,
} from "@/components/ui";

interface FinancialAccountRow {
  id: string;
  account_name: string;
  account_type: "cash" | "bank" | "mfs";
  institution_name: string;
  currency: string;
  opening_balance: number;
}

interface CashTxRow {
  id: string;
  account_id: string | null;
  direction: "inflow" | "outflow";
  category: string;
  amount: number;
  tx_date: string;
  payment_method: string;
  description: string;
}

type FinanceTab =
  | "overview"
  | "pnl"
  | "cashflow"
  | "breakeven"
  | AccountantSuiteTab;
type PeriodMode = "monthly" | "quarterly" | "annual" | "all";

function formatUtcDate(dateStr: string): string {
  if (!dateStr) return "—";
  const dt = new Date(`${dateStr.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(dt.getTime())) return dateStr;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(dt);
}

function FinanceWorkspace() {
  const { activeOrg } = useAuth();
  const { activeWorkspace } = useWorkspace();
  const { toast } = useToast();

  const industryKey = resolveIndustryKey(
    activeOrg?.categorySlug,
    activeWorkspace.industryKey
  );
  const industrySample = React.useMemo(
    () => getFinanceGrowthSampleForIndustry(industryKey),
    [industryKey]
  );

  const activeCurrency = (
    activeOrg?.currency === "BDT" ||
    activeOrg?.currency === "SAR" ||
    activeOrg?.currency === "USD"
      ? activeOrg.currency
      : activeWorkspace.currency
  ) as "BDT" | "SAR" | "USD";

  const [sampleMode, setSampleMode] = React.useState(!activeOrg);
  const [tab, setTab] = React.useState<FinanceTab>("overview");
  const [isTabPending, startTabTransition] = React.useTransition();
  const [periodMode, setPeriodMode] = React.useState<PeriodMode>("monthly");
  const [taxReservePct, setTaxReservePct] = React.useState(15);

  const selectTab = React.useCallback((nextTab: FinanceTab) => {
    startTabTransition(() => {
      setTab(nextTab);
    });
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (nextTab === "overview") url.searchParams.delete("tab");
      else url.searchParams.set("tab", nextTab);
      window.history.replaceState({}, "", url.toString());
    }
  }, []);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const valid: FinanceTab[] = [
      "overview",
      "pnl",
      "cashflow",
      "ar_ap",
      "ledger_vat",
      "reconciliation",
      "audit_close",
      "breakeven",
    ];
    const syncFromUrl = () => {
      const qp = new URLSearchParams(window.location.search).get("tab");
      if (qp && valid.includes(qp as FinanceTab)) {
        setTab(qp as FinanceTab);
      }
    };
    syncFromUrl();

    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < valid.length) {
        e.preventDefault();
        selectTab(valid[idx]);
      }
    };
    window.addEventListener("popstate", syncFromUrl);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("popstate", syncFromUrl);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [selectTab]);

  const [loading, setLoading] = React.useState(true);
  const [pnl, setPnl] = React.useState<PnlResult>(industrySample.pnl);
  const [cashFlow, setCashFlow] = React.useState<CashFlowSummary>(
    industrySample.cashFlow
  );
  const [accounts, setAccounts] = React.useState<FinancialAccountRow[]>(
    industrySample.accounts as SampleAccountRow[]
  );
  const [transactions, setTransactions] = React.useState<CashTxRow[]>(
    industrySample.transactions as SampleCashTxRow[]
  );

  // Drawers
  const [acctOpen, setAcctOpen] = React.useState(false);
  const [txOpen, setTxOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const [acctName, setAcctName] = React.useState("");
  const [acctType, setAcctType] = React.useState<"cash" | "bank" | "mfs">("bank");
  const [acctInst, setAcctInst] = React.useState("");
  const [acctOpenBal, setAcctOpenBal] = React.useState(0);

  const [txDirection, setTxDirection] = React.useState<"inflow" | "outflow">(
    "inflow"
  );
  const [txCategory, setTxCategory] = React.useState("customer_payment");
  const [txAccountId, setTxAccountId] = React.useState("");
  const [txAmount, setTxAmount] = React.useState(0);
  const [txDate, setTxDate] = React.useState("2026-12-05");
  const [txMethod, setTxMethod] = React.useState("Bank Transfer");
  const [txDesc, setTxDesc] = React.useState("");

  // Break-even Simulator State
  const [fixedCosts, setFixedCosts] = React.useState(260000);
  const [variableCost, setVariableCost] = React.useState(2400);
  const [sellingPrice, setSellingPrice] = React.useState(4500);
  const [expectedVolume, setExpectedVolume] = React.useState(220);

  React.useEffect(() => {
    setTxDate(new Date().toISOString().slice(0, 10));
  }, []);

  const applySampleData = React.useCallback(() => {
    setPnl(industrySample.pnl);
    setCashFlow(industrySample.cashFlow);
    setAccounts(industrySample.accounts as SampleAccountRow[]);
    setTransactions(industrySample.transactions as SampleCashTxRow[]);
    setTxAccountId(industrySample.accounts[0]?.id ?? "");
  }, [industrySample]);

  const loadFinance = React.useCallback(async () => {
    if (!activeOrg) {
      applySampleData();
      setSampleMode(true);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        organizationId: activeOrg.organizationId,
      });
      const res = await fetch(`/api/finance?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        toast({ title: json.error || "Failed to load finance", tone: "error" });
        return;
      }
      const hasLive =
        (json.transactions?.length ?? 0) > 0 ||
        (json.pnl?.netSales ?? 0) > 0 ||
        (json.accounts?.length ?? 0) > 0;
      if (!hasLive && sampleMode) {
        applySampleData();
      } else {
        if (json.pnl) setPnl(json.pnl);
        if (json.cashFlow) setCashFlow(json.cashFlow);
        setAccounts(json.accounts ?? []);
        setTransactions(json.transactions ?? []);
        if (json.accounts?.[0]?.id) {
          setTxAccountId((prev) => prev || json.accounts[0].id);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [activeOrg, sampleMode, applySampleData, toast]);

  React.useEffect(() => {
    void loadFinance();
  }, [loadFinance]);

  const isPreviewInteractive = !activeOrg || sampleMode;

  // Period Scaling in Preview Mode for Responsive Multi-Period Exploration
  const periodFactor =
    !isPreviewInteractive
      ? 1
      : periodMode === "quarterly"
        ? 3
        : periodMode === "annual"
          ? 12
          : periodMode === "all"
            ? 14
            : 1;

  const viewPnl = React.useMemo<PnlResult>(() => {
    if (periodFactor === 1) return pnl;
    const s = (n: number) => Math.round(n * periodFactor);
    return {
      ...pnl,
      grossSales: s(pnl.grossSales),
      salesReturns: s(pnl.salesReturns),
      netSales: s(pnl.netSales),
      cogs: s(pnl.cogs),
      grossProfit: s(pnl.grossProfit),
      operatingExpenses: s(pnl.operatingExpenses),
      marketingExpenses: s(pnl.marketingExpenses),
      shippingExpenses: s(pnl.shippingExpenses),
      importExpenses: s(pnl.importExpenses),
      otherExpenses: s(pnl.otherExpenses),
      totalExpenses: s(pnl.totalExpenses),
      netProfit: s(pnl.netProfit),
    };
  }, [pnl, periodFactor]);

  const taxReserve = Math.round(
    Math.max(0, viewPnl.netProfit) * (taxReservePct / 100)
  );
  const distributableProfit = Math.max(0, viewPnl.netProfit - taxReserve);
  const monthlyBurn = Math.max(1, pnl.totalExpenses);
  const runwayMonths = (
    Math.max(0, cashFlow.closingCashBalance) / monthlyBurn
  ).toFixed(1);

  const breakEven = React.useMemo(
    () =>
      calculateBreakEven({
        fixedCosts,
        variableCostPerUnit: variableCost,
        sellingPricePerUnit: sellingPrice,
        expectedSalesVolume: expectedVolume,
      }),
    [fixedCosts, variableCost, sellingPrice, expectedVolume]
  );

  const waterfallData = React.useMemo(
    () => [
      { label: "Net Sales", value: viewPnl.netSales, color: "#38bdf8" },
      { label: "COGS", value: viewPnl.cogs, color: "#64748b" },
      { label: "Gross Profit", value: viewPnl.grossProfit, color: "#818cf8" },
      { label: "OpEx & Ads", value: viewPnl.totalExpenses, color: "#fbbf24" },
      { label: "Net Profit", value: Math.max(0, viewPnl.netProfit), color: "#34d399" },
    ],
    [viewPnl]
  );

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!acctName.trim()) return;
    setSaving(true);
    try {
      if (isPreviewInteractive) {
        const created: FinancialAccountRow = {
          id: `acc-preview-${Date.now()}`,
          account_name: acctName.trim(),
          account_type: acctType,
          institution_name: acctInst.trim() || "Treasury Account",
          currency: activeCurrency,
          opening_balance: Number(acctOpenBal) || 0,
        };
        setAccounts((prev) => [...prev, created]);
        setCashFlow((prev) => ({
          ...prev,
          closingCashBalance: prev.closingCashBalance + created.opening_balance,
        }));
        setAcctOpen(false);
        setAcctName("");
        setAcctInst("");
        setAcctOpenBal(0);
        toast({ title: "Treasury account added (Preview Mode)", tone: "success" });
        return;
      }

      const res = await fetch("/api/finance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "account",
          organizationId: activeOrg!.organizationId,
          accountName: acctName.trim(),
          accountType: acctType,
          institutionName: acctInst.trim(),
          currency: activeCurrency,
          openingBalance: Number(acctOpenBal) || 0,
        }),
      });
      if (!res.ok) {
        const j = await res.json();
        toast({ title: j.error || "Could not create account", tone: "error" });
        return;
      }
      toast({ title: "Treasury account created", tone: "success" });
      setAcctOpen(false);
      await loadFinance();
    } finally {
      setSaving(false);
    }
  };

  const handleCreateTx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (txAmount <= 0) return;
    setSaving(true);
    try {
      if (isPreviewInteractive) {
        const created: CashTxRow = {
          id: `tx-preview-${Date.now()}`,
          account_id: txAccountId || null,
          direction: txDirection,
          category: txCategory,
          amount: Number(txAmount),
          tx_date: txDate,
          payment_method: txMethod,
          description: txDesc.trim() || "Manual treasury entry",
        };
        setTransactions((prev) => [created, ...prev]);
        setCashFlow((prev) => {
          const delta = txDirection === "inflow" ? created.amount : -created.amount;
          return {
            ...prev,
            totalInflows:
              txDirection === "inflow"
                ? prev.totalInflows + created.amount
                : prev.totalInflows,
            totalOutflows:
              txDirection === "outflow"
                ? prev.totalOutflows + created.amount
                : prev.totalOutflows,
            netCashMovement: prev.netCashMovement + delta,
            closingCashBalance: prev.closingCashBalance + delta,
          };
        });
        setTxOpen(false);
        setTxAmount(0);
        setTxDesc("");
        toast({ title: "Cash entry recorded (Preview Mode)", tone: "success" });
        return;
      }

      const res = await fetch("/api/finance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "transaction",
          organizationId: activeOrg!.organizationId,
          accountId: txAccountId || null,
          direction: txDirection,
          category: txCategory,
          amount: Number(txAmount),
          txDate,
          paymentMethod: txMethod,
          description: txDesc.trim(),
        }),
      });
      if (!res.ok) {
        const j = await res.json();
        toast({ title: j.error || "Failed to log transaction", tone: "error" });
        return;
      }
      toast({ title: "Cash transaction recorded", tone: "success" });
      setTxOpen(false);
      await loadFinance();
    } finally {
      setSaving(false);
    }
  };

  const exportPnlPdf = () => {
    exportDocumentPdf({
      title: "PROFIT & LOSS STATEMENT",
      subtitle: `${periodMode.toUpperCase()} Executive Financial Summary`,
      businessName: activeOrg?.organizationName ?? activeWorkspace.name,
      meta: [
        { label: "Gross Margin", value: `${viewPnl.grossMarginPct}%` },
        { label: "Net Margin", value: `${viewPnl.netMarginPct}%` },
        { label: "Tax Reserve Provision", value: `${taxReservePct}% (${formatCurrency(taxReserve, activeCurrency)})` },
        { label: "Closing Treasury", value: formatCurrency(cashFlow.closingCashBalance, activeCurrency) },
      ],
      columns: ["Statement Line", "Amount"],
      rows: [
        ["Gross Sales", formatCurrency(viewPnl.grossSales, activeCurrency)],
        ["Less: Sales Returns", `−${formatCurrency(viewPnl.salesReturns, activeCurrency)}`],
        ["Net Sales", formatCurrency(viewPnl.netSales, activeCurrency)],
        ["Less: Cost of Goods Sold (COGS)", `−${formatCurrency(viewPnl.cogs, activeCurrency)}`],
        ["Gross Profit", formatCurrency(viewPnl.grossProfit, activeCurrency)],
        ["Operating Expenses", `−${formatCurrency(viewPnl.operatingExpenses, activeCurrency)}`],
        ["Marketing & Acquisition", `−${formatCurrency(viewPnl.marketingExpenses, activeCurrency)}`],
        ["Shipping & Fulfillment", `−${formatCurrency(viewPnl.shippingExpenses, activeCurrency)}`],
        ["Import & Customs Overhead", `−${formatCurrency(viewPnl.importExpenses, activeCurrency)}`],
        ["Net Operating Profit", formatCurrency(viewPnl.netProfit, activeCurrency)],
        [`Est. Tax Reserve (${taxReservePct}%)`, `−${formatCurrency(taxReserve, activeCurrency)}`],
        ["Distributable / Retained Profit", formatCurrency(distributableProfit, activeCurrency)],
      ],
      footerNote: "Generated by Aurora BusinessHub Financial Command.",
      filename: `aurora-pnl-${periodMode}.pdf`,
    });
  };

  const txColumns = React.useMemo<ColumnDef<CashTxRow>[]>(
    () => [
      {
        accessorKey: "tx_date",
        header: "Date",
        cell: ({ row }) => (
          <span className="text-xs text-slate-300">
            {formatUtcDate(row.original.tx_date)}
          </span>
        ),
      },
      {
        accessorKey: "description",
        header: "Entry",
        cell: ({ row }) => (
          <div>
            <div className="text-sm font-medium text-white">
              {row.original.description || row.original.category.replace("_", " ")}
            </div>
            <div className="text-[11px] capitalize text-slate-400">
              {row.original.category.replace("_", " ")} · {row.original.payment_method}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "direction",
        header: "Flow",
        cell: ({ row }) => (
          <GlassBadge
            tone={row.original.direction === "inflow" ? "success" : "warning"}
            dot
          >
            {row.original.direction}
          </GlassBadge>
        ),
      },
      {
        accessorKey: "amount",
        header: "Amount",
        cell: ({ row }) => (
          <span
            className={`font-semibold tabular-nums ${
              row.original.direction === "inflow"
                ? "text-emerald-300"
                : "text-white"
            }`}
          >
            {row.original.direction === "inflow" ? "+" : "−"}
            {formatCurrency(Number(row.original.amount), activeCurrency)}
          </span>
        ),
      },
    ],
    [activeCurrency]
  );

  const clampedNetMargin = Math.max(0, Math.min(100, Math.round(viewPnl.netMarginPct)));
  const ringCirc = 2 * Math.PI * 18;
  const ringOffset = ringCirc - (clampedNetMargin / 100) * ringCirc;

  return (
    <div className="space-y-5">
      {/* Ultra-Minimalist Header */}
      <div className="aurora-glass flex flex-col gap-4 rounded-[26px] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
              Financial Command &amp; Treasury
            </h1>
            <GlassBadge tone={isPreviewInteractive ? "warning" : "success"} dot>
              {isPreviewInteractive ? "Interactive Preview" : "Live PostgreSQL"}
            </GlassBadge>
          </div>
          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
            Calm P&amp;L clarity, real-time treasury runway, automated tax provisioning, and break-even modeling.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeOrg && (
            <button
              type="button"
              onClick={() => setSampleMode((v) => !v)}
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/[0.08]"
            >
              {sampleMode ? "Switch to Live DB" : "Preview Sample"}
            </button>
          )}
          <GlassButton size="sm" variant="secondary" onClick={exportPnlPdf}>
            <Download className="h-3.5 w-3.5" />
            P&amp;L PDF
          </GlassButton>
          <GlassButton
            size="sm"
            variant="secondary"
            onClick={() =>
              exportRowsToExcel(
                "aurora-cashflow-ledger.xlsx",
                "Cash Flow",
                transactions.map((t) => ({
                  Date: t.tx_date,
                  Direction: t.direction,
                  Category: t.category,
                  Method: t.payment_method,
                  Amount: t.amount,
                  Description: t.description,
                }))
              )
            }
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Excel
          </GlassButton>
          <GlassButton
            size="sm"
            variant="primary"
            onClick={() => setTxOpen(true)}
          >
            <Plus className="h-3.5 w-3.5" />
            Log Cash Entry
          </GlassButton>
        </div>
      </div>

      {/* 4 Minimalist Executive KPI Cards */}
      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="aurora-glass rounded-[22px] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Treasury Balance</span>
            <Landmark className="h-4 w-4 text-sky-400" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
            {formatCurrency(cashFlow.closingCashBalance, activeCurrency)}
          </div>
          <div className="mt-1 text-xs text-sky-300">
            ~{runwayMonths} months operating runway
          </div>
        </div>

        <div className="aurora-glass rounded-[22px] p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Net Profit
              </div>
              <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
                {formatCurrency(viewPnl.netProfit, activeCurrency)}
              </div>
              <div className="mt-1 text-xs text-emerald-300">
                {viewPnl.netMarginPct}% net · {viewPnl.grossMarginPct}% gross
              </div>
            </div>
            <svg className="h-12 w-12 -rotate-90" viewBox="0 0 44 44">
              <circle
                cx="22"
                cy="22"
                r="18"
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="4"
              />
              <circle
                cx="22"
                cy="22"
                r="18"
                fill="none"
                stroke="rgb(52, 211, 153)"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringOffset}
              />
            </svg>
          </div>
        </div>

        <div className="aurora-glass rounded-[22px] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Net Cash Surplus</span>
            <TrendingUp className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
            {cashFlow.netCashMovement >= 0 ? "+" : ""}
            {formatCurrency(cashFlow.netCashMovement, activeCurrency)}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            In {formatCompactNumber(cashFlow.totalInflows)} · Out{" "}
            {formatCompactNumber(cashFlow.totalOutflows)}
          </div>
        </div>

        <div className="aurora-glass rounded-[22px] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Tax Reserve ({taxReservePct}%)</span>
            <ShieldCheck className="h-4 w-4 text-amber-300" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
            {formatCurrency(taxReserve, activeCurrency)}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Distributable {formatCurrency(distributableProfit, activeCurrency)}
          </div>
        </div>
      </div>

      {/* Unclipped Segmented Tabs + Period Selector */}
      <GlassCard padding="sm">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-full overflow-x-auto">
            <div className="inline-flex flex-nowrap items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1">
              {[
                { key: "overview", label: "Treasury & Overview", icon: Wallet },
                { key: "pnl", label: "P&L Statement", icon: BarChart3 },
                { key: "cashflow", label: "Cash Flow Ledger", icon: Landmark },
                { key: "ar_ap", label: "AR / AP Aging", icon: Receipt },
                { key: "ledger_vat", label: "Trial Balance & VAT", icon: Scale },
                { key: "reconciliation", label: "Reconciliation", icon: ClipboardCheck },
                { key: "audit_close", label: "Audit & Close", icon: History },
                { key: "breakeven", label: "Break-Even", icon: TrendingUp },
              ].map((t) => {
                const Icon = t.icon;
                const active = tab === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => selectTab(t.key as FinanceTab)}
                    aria-pressed={active}
                    className={`inline-flex shrink-0 cursor-pointer whitespace-nowrap items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-150 ${
                      active
                        ? "bg-white text-slate-950 shadow-sm scale-[1.01]"
                        : "text-slate-300 hover:bg-white/[0.08] hover:text-white"
                    } ${isTabPending ? "opacity-80" : ""}`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="inline-flex flex-nowrap items-center gap-1 rounded-full border border-white/10 bg-white/[0.02] p-1">
            {(
              [
                { key: "monthly", label: "Monthly" },
                { key: "quarterly", label: "Quarterly" },
                { key: "annual", label: "Annual" },
              ] as { key: PeriodMode; label: string }[]
            ).map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => setPeriodMode(p.key)}
                className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition ${
                  periodMode === p.key
                    ? "bg-sky-400/20 text-sky-200 ring-1 ring-sky-400/40"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </GlassCard>

      {loading ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="aurora-glass h-64 animate-pulse rounded-[22px]" />
          <div className="aurora-glass h-64 animate-pulse rounded-[22px]" />
        </div>
      ) : tab === "overview" ? (
        <div className="grid gap-5 lg:grid-cols-3">
          {/* P&L Structure Chart */}
          <GlassCard className="lg:col-span-2">
            <GlassCardHeader>
              <div>
                <GlassCardTitle>Profitability Bridge</GlassCardTitle>
                <GlassCardDescription>
                  From Net Sales down to True Net Operating Profit ({periodMode})
                </GlassCardDescription>
              </div>
              <GlassBadge tone="success">{viewPnl.netMarginPct}% Net Margin</GlassBadge>
            </GlassCardHeader>
            <GlassCardContent>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={waterfallData}
                    margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                    <XAxis
                      dataKey="label"
                      stroke="#94a3b8"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      stroke="#94a3b8"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v) => formatCompactNumber(Number(v))}
                    />
                    <Tooltip content={<GlassChartTooltip />} />
                    <Bar dataKey="value" name="Amount" radius={[10, 10, 0, 0]}>
                      {waterfallData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </GlassCardContent>
          </GlassCard>

          {/* Treasury Accounts & Tax Reserve Provisioning */}
          <div className="space-y-4">
            <GlassCard>
              <GlassCardHeader>
                <div>
                  <GlassCardTitle>Treasury Accounts</GlassCardTitle>
                  <GlassCardDescription>Bank, MFS, Cash &amp; FX</GlassCardDescription>
                </div>
                <GlassButton
                  size="sm"
                  variant="secondary"
                  onClick={() => setAcctOpen(true)}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </GlassButton>
              </GlassCardHeader>
              <GlassCardContent className="space-y-2">
                {accounts.map((a) => (
                  <div
                    key={a.id}
                    className="aurora-glass-subtle flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-white">
                        {a.account_name}
                      </div>
                      <div className="text-[11px] uppercase text-slate-400">
                        {a.account_type} · {a.institution_name || a.currency}
                      </div>
                    </div>
                    <span className="shrink-0 font-semibold tabular-nums text-sky-300">
                      {formatCurrency(Number(a.opening_balance), activeCurrency)}
                    </span>
                  </div>
                ))}
              </GlassCardContent>
            </GlassCard>

            {/* Future-Ready Smart Tax Reserve Provisioner */}
            <GlassCard>
              <GlassCardHeader>
                <div>
                  <GlassCardTitle>Smart Tax Provisioning</GlassCardTitle>
                  <GlassCardDescription>
                    Ring-fence estimated VAT / Income Tax before profit payout
                  </GlassCardDescription>
                </div>
              </GlassCardHeader>
              <GlassCardContent className="space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Reserve Rate</span>
                  <div className="flex items-center gap-1.5">
                    {[10, 15, 20, 25].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setTaxReservePct(pct)}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition ${
                          taxReservePct === pct
                            ? "bg-amber-300 text-slate-950"
                            : "border border-white/10 bg-white/[0.04] text-slate-300"
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex justify-between border-t border-white/10 pt-2">
                  <span className="text-slate-400">Tax Reserve Set Aside</span>
                  <strong className="tabular-nums text-amber-300">
                    {formatCurrency(taxReserve, activeCurrency)}
                  </strong>
                </div>
                <div className="flex justify-between text-sm font-semibold text-white">
                  <span>Distributable Profit</span>
                  <span className="tabular-nums text-emerald-300">
                    {formatCurrency(distributableProfit, activeCurrency)}
                  </span>
                </div>
              </GlassCardContent>
            </GlassCard>
          </div>
        </div>
      ) : tab === "pnl" ? (
        <GlassCard>
          <GlassCardHeader>
            <div>
              <GlassCardTitle>Profit &amp; Loss Statement ({periodMode})</GlassCardTitle>
              <GlassCardDescription>
                Clean accrual-style operating statement separating COGS, growth spend, and tax reserves.
              </GlassCardDescription>
            </div>
            <GlassButton size="sm" variant="secondary" onClick={exportPnlPdf}>
              <Download className="h-3.5 w-3.5" />
              Export PDF
            </GlassButton>
          </GlassCardHeader>
          <GlassCardContent className="space-y-2 text-sm">
            {[
              { label: "Gross Sales Revenue", val: viewPnl.grossSales, bold: false },
              { label: "Less: Sales Returns & Refunds", val: -viewPnl.salesReturns, muted: true },
              { label: "Net Revenue", val: viewPnl.netSales, bold: true, divider: true },
              { label: "Less: Cost of Goods Sold (COGS)", val: -viewPnl.cogs, muted: true },
              {
                label: `Gross Profit (${viewPnl.grossMarginPct}%)`,
                val: viewPnl.grossProfit,
                bold: true,
                accent: "text-sky-300",
                divider: true,
              },
              { label: "Operating & Administration", val: -viewPnl.operatingExpenses, muted: true },
              { label: "Marketing & Acquisition", val: -viewPnl.marketingExpenses, muted: true },
              { label: "Shipping & Fulfillment", val: -viewPnl.shippingExpenses, muted: true },
              { label: "Import & Customs Overhead", val: -viewPnl.importExpenses, muted: true },
              {
                label: `Net Operating Profit (${viewPnl.netMarginPct}%)`,
                val: viewPnl.netProfit,
                bold: true,
                accent: "text-emerald-300",
                divider: true,
              },
              { label: `Less: Estimated Tax Provision (${taxReservePct}%)`, val: -taxReserve, muted: true },
              {
                label: "Retained / Distributable Earnings",
                val: distributableProfit,
                bold: true,
                accent: "text-white",
              },
            ].map((row, i) => (
              <div
                key={i}
                className={`flex items-center justify-between py-2 ${
                  row.divider ? "border-t border-white/10 pt-3" : ""
                }`}
              >
                <span
                  className={
                    row.bold
                      ? "font-semibold text-white"
                      : row.muted
                        ? "text-slate-400"
                        : "text-slate-200"
                  }
                >
                  {row.label}
                </span>
                <span
                  className={`tabular-nums ${
                    row.accent || (row.bold ? "font-semibold text-white" : "text-slate-300")
                  }`}
                >
                  {row.val < 0 ? "−" : ""}
                  {formatCurrency(Math.abs(row.val), activeCurrency)}
                </span>
              </div>
            ))}
          </GlassCardContent>
        </GlassCard>
      ) : tab === "cashflow" ? (
        <div className="space-y-5">
          <div className="grid gap-3.5 md:grid-cols-3">
            <div className="aurora-glass rounded-[22px] p-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <ArrowDownLeft className="h-4 w-4 text-emerald-400" />
                Total Cash Inflows
              </div>
              <div className="mt-2 text-2xl font-semibold tabular-nums text-emerald-300">
                +{formatCurrency(cashFlow.totalInflows, activeCurrency)}
              </div>
            </div>
            <div className="aurora-glass rounded-[22px] p-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <ArrowUpRight className="h-4 w-4 text-amber-300" />
                Total Cash Outflows
              </div>
              <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
                −{formatCurrency(cashFlow.totalOutflows, activeCurrency)}
              </div>
            </div>
            <div className="aurora-glass rounded-[22px] p-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Landmark className="h-4 w-4 text-sky-400" />
                Closing Cash Position
              </div>
              <div className="mt-2 text-2xl font-semibold tabular-nums text-sky-300">
                {formatCurrency(cashFlow.closingCashBalance, activeCurrency)}
              </div>
            </div>
          </div>

          <GlassCard>
            <DataTable
              columns={txColumns}
              data={transactions}
              searchPlaceholder="Search cash entries by description, category, method..."
              pageSize={10}
            />
          </GlassCard>
        </div>
      ) : tab === "ar_ap" ||
        tab === "ledger_vat" ||
        tab === "reconciliation" ||
        tab === "audit_close" ? (
        <AccountantPortalSuite
          activeTab={tab}
          sampleMode={sampleMode}
          industryKey={industryKey}
          currency={activeCurrency}
          organizationName={activeOrg?.organizationName || activeWorkspace.name}
          pnl={viewPnl}
          cashFlow={cashFlow}
          accounts={accounts}
          transactions={transactions}
          taxReservePct={taxReservePct}
          onQuickSettle={(item) => {
            const newTx: CashTxRow = {
              id: `settle-${item.id}-${Date.now()}`,
              account_id: accounts[0]?.id ?? null,
              direction: item.side === "receivable" ? "inflow" : "outflow",
              category: item.side === "receivable" ? "customer_payment" : "supplier_payment",
              amount: item.balanceDue,
              tx_date: new Date().toISOString().slice(0, 10),
              payment_method: "bank",
              description: `${item.side === "receivable" ? "AR Settlement" : "AP Payout"} · ${item.reference} (${item.partyName})`,
            };
            setTransactions((prev) => [newTx, ...prev]);
            setCashFlow((prev) => {
              const inflowDelta = item.side === "receivable" ? item.balanceDue : 0;
              const outflowDelta = item.side === "payable" ? item.balanceDue : 0;
              return {
                ...prev,
                totalInflows: prev.totalInflows + inflowDelta,
                totalOutflows: prev.totalOutflows + outflowDelta,
                netCashMovement: prev.netCashMovement + inflowDelta - outflowDelta,
                closingCashBalance: prev.closingCashBalance + inflowDelta - outflowDelta,
              };
            });
          }}
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-3">
          <GlassCard className="lg:col-span-2">
            <GlassCardHeader>
              <div>
                <GlassCardTitle>Break-Even &amp; Unit Economics Simulator</GlassCardTitle>
                <GlassCardDescription>
                  Model fixed monthly overhead, unit COGS, and retail pricing before launching new product lines.
                </GlassCardDescription>
              </div>
            </GlassCardHeader>
            <GlassCardContent className="grid gap-4 sm:grid-cols-2">
              <FormField label={`Monthly Fixed Costs (${activeCurrency})`}>
                <GlassInput
                  type="number"
                  min={0}
                  value={fixedCosts}
                  onChange={(e) => setFixedCosts(Number(e.target.value) || 0)}
                />
              </FormField>
              <FormField label={`Variable Cost / Unit (${activeCurrency})`}>
                <GlassInput
                  type="number"
                  min={0}
                  value={variableCost}
                  onChange={(e) => setVariableCost(Number(e.target.value) || 0)}
                />
              </FormField>
              <FormField label={`Selling Price / Unit (${activeCurrency})`}>
                <GlassInput
                  type="number"
                  min={0}
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(Number(e.target.value) || 0)}
                />
              </FormField>
              <FormField label="Expected Monthly Units">
                <GlassInput
                  type="number"
                  min={0}
                  value={expectedVolume}
                  onChange={(e) =>
                    setExpectedVolume(Number(e.target.value) || 0)
                  }
                />
              </FormField>
            </GlassCardContent>
          </GlassCard>

          <GlassCard variant="elevated">
            <GlassCardHeader>
              <div>
                <GlassCardTitle>Simulated Outcome</GlassCardTitle>
                <GlassCardDescription>Real-time break-even thresholds</GlassCardDescription>
              </div>
            </GlassCardHeader>
            <GlassCardContent className="space-y-3 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Contribution / Unit</span>
                <strong className="tabular-nums text-white">
                  {formatCurrency(breakEven.contributionPerUnit, activeCurrency)} (
                  {breakEven.contributionMarginPct}%)
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Break-Even Units / Mo</span>
                <strong className="tabular-nums text-sky-300">
                  {breakEven.breakEvenUnits ?? "N/A"} units
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Daily Target Pace</span>
                <strong className="tabular-nums text-white">
                  {breakEven.requiredDailySales ?? "N/A"} units/day
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Break-Even Revenue</span>
                <strong className="tabular-nums text-white">
                  {breakEven.breakEvenRevenue !== null
                    ? formatCurrency(breakEven.breakEvenRevenue, activeCurrency)
                    : "N/A"}
                </strong>
              </div>
              <div className="border-t border-white/10 pt-3">
                <div className="flex justify-between text-sm font-semibold">
                  <span className="text-slate-300">
                    {breakEven.expectedProfit > 0
                      ? "Projected Monthly Profit"
                      : "Projected Shortfall"}
                  </span>
                  <span
                    className={`tabular-nums ${
                      breakEven.expectedProfit > 0
                        ? "text-emerald-300"
                        : "text-rose-400"
                    }`}
                  >
                    {breakEven.expectedProfit > 0
                      ? `+${formatCurrency(breakEven.expectedProfit, activeCurrency)}`
                      : `−${formatCurrency(breakEven.expectedLoss, activeCurrency)}`}
                  </span>
                </div>
              </div>
            </GlassCardContent>
          </GlassCard>
        </div>
      )}

      {/* Add Account Drawer */}
      <Drawer
        open={acctOpen}
        onOpenChange={setAcctOpen}
        title="Add Treasury Account"
        description="Track Cash, Bank, MFS, or International FX settlement balances."
      >
        <form onSubmit={handleCreateAccount} className="space-y-3.5">
          <FormField label="Account Name" required>
            <GlassInput
              value={acctName}
              onChange={(e) => setAcctName(e.target.value)}
              placeholder="e.g. Corporate Operating Account"
              required
            />
          </FormField>
          <FormField label="Account Type">
            <GlassSelect
              value={acctType}
              onChange={(e) =>
                setAcctType(e.target.value as "cash" | "bank" | "mfs")
              }
              options={[
                { value: "bank", label: "Bank Account" },
                { value: "mfs", label: "Mobile Financial Service (MFS)" },
                { value: "cash", label: "Physical Cash Vault" },
              ]}
            />
          </FormField>
          <FormField label="Institution / Channel">
            <GlassInput
              value={acctInst}
              onChange={(e) => setAcctInst(e.target.value)}
              placeholder="Bank name or payment provider"
            />
          </FormField>
          <FormField label={`Opening Balance (${activeCurrency})`}>
            <GlassInput
              type="number"
              min={0}
              value={acctOpenBal}
              onChange={(e) => setAcctOpenBal(Number(e.target.value) || 0)}
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <GlassButton
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setAcctOpen(false)}
            >
              Cancel
            </GlassButton>
            <GlassButton type="submit" variant="primary" size="sm" loading={saving}>
              Save Account
            </GlassButton>
          </div>
        </form>
      </Drawer>

      {/* Log Cash Entry Drawer */}
      <Drawer
        open={txOpen}
        onOpenChange={setTxOpen}
        title="Log Treasury Cash Entry"
        description="Record an inflow or outflow directly into your treasury ledger."
      >
        <form onSubmit={handleCreateTx} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Direction">
              <GlassSelect
                value={txDirection}
                onChange={(e) =>
                  setTxDirection(e.target.value as "inflow" | "outflow")
                }
                options={[
                  { value: "inflow", label: "Inflow (+)" },
                  { value: "outflow", label: "Outflow (−)" },
                ]}
              />
            </FormField>
            <FormField label="Category">
              <GlassSelect
                value={txCategory}
                onChange={(e) => setTxCategory(e.target.value)}
                options={[
                  { value: "sales_receipt", label: "Sales Receipt" },
                  { value: "customer_payment", label: "Customer Settlement" },
                  { value: "supplier_payment", label: "Supplier Payment" },
                  { value: "operating_expense", label: "Operating Expense" },
                  { value: "marketing_payment", label: "Marketing / Ads" },
                  { value: "freight_payment", label: "Freight / Logistics" },
                ]}
              />
            </FormField>
            <FormField label={`Amount (${activeCurrency})`} required>
              <GlassInput
                type="number"
                min={1}
                value={txAmount}
                onChange={(e) => setTxAmount(Number(e.target.value) || 0)}
                required
              />
            </FormField>
            <FormField label="Date">
              <GlassInput
                type="date"
                value={txDate}
                onChange={(e) => setTxDate(e.target.value)}
              />
            </FormField>
          </div>
          <FormField label="Account">
            <GlassSelect
              value={txAccountId}
              onChange={(e) => setTxAccountId(e.target.value)}
              options={[
                { value: "", label: "Unassigned / General" },
                ...accounts.map((a) => ({
                  value: a.id,
                  label: a.account_name,
                })),
              ]}
            />
          </FormField>
          <FormField label="Payment Method">
            <GlassInput
              value={txMethod}
              onChange={(e) => setTxMethod(e.target.value)}
              placeholder="Bank Transfer, bKash, Card, SWIFT..."
            />
          </FormField>
          <FormField label="Description">
            <GlassInput
              value={txDesc}
              onChange={(e) => setTxDesc(e.target.value)}
              placeholder="Brief accounting memo..."
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <GlassButton
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setTxOpen(false)}
            >
              Cancel
            </GlassButton>
            <GlassButton type="submit" variant="primary" size="sm" loading={saving}>
              Record Entry
            </GlassButton>
          </div>
        </form>
      </Drawer>
    </div>
  );
}

export default function FinancePage() {
  return (
    <BackendConnectionGuard moduleTitle="Finance & Treasury">
      <FinanceWorkspace />
    </BackendConnectionGuard>
  );
}
