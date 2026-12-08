"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  LayoutGrid,
  List,
  Paperclip,
  Plus,
  Receipt,
  Repeat,
  Search,
  Tag,
  Upload,
  Wallet,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { resolveIndustryKey, useWorkspace } from "@/context/WorkspaceContext";
import {
  getFinanceGrowthSampleForIndustry,
  type SampleExpenseRow,
} from "@/data/demo/finance-growth-sample";
import { EXPENSE_CATEGORIES } from "@/lib/validators/part4";
import { formatCurrency } from "@/lib/utils/format";
import { validateStorageUpload } from "@/lib/storage/buckets";
import {
  exportDocumentPdf,
  exportRowsToCsv,
  exportRowsToExcel,
} from "@/lib/operations/exports";
import { BackendConnectionGuard } from "@/components/operations/BackendConnectionGuard";
import {
  DataTable,
  Drawer,
  FilterDropdown,
  FormField,
  GlassBadge,
  GlassButton,
  GlassCard,
  GlassInput,
  GlassSelect,
  GlassTextarea,
  useToast,
} from "@/components/ui";

interface ExpenseRow {
  id: string;
  category: string;
  vendor_name: string;
  expense_date: string;
  currency: string;
  exchange_rate: number;
  amount: number;
  amount_base: number;
  payment_status: "paid" | "unpaid";
  approval_status: "pending" | "approved" | "rejected";
  receipt_path: string | null;
  notes: string;
  recurrence?: "one_time" | "monthly" | "quarterly";
}

interface AccountOpt {
  id: string;
  account_name: string;
}

type ExpensePill = "all" | "pending" | "approved" | "recurring" | "unpaid";

const FX_RATES: Record<string, number> = {
  BDT: 1,
  USD: 120,
  EUR: 129,
  GBP: 152,
  SAR: 32.5,
  AED: 32.7,
};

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

function ExpensesWorkspace() {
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
  const [loading, setLoading] = React.useState(true);
  const [expenses, setExpenses] = React.useState<ExpenseRow[]>(
    industrySample.expenses as SampleExpenseRow[]
  );
  const [accounts, setAccounts] = React.useState<AccountOpt[]>(
    industrySample.accounts.map((a) => ({
      id: a.id,
      account_name: a.account_name,
    }))
  );
  const [monthlyBudgetCap, setMonthlyBudgetCap] = React.useState(
    industrySample.monthlyBudgetCap
  );

  // Filters & View State
  const [statusPill, setStatusPill] = React.useState<ExpensePill>("all");
  const [catFilter, setCatFilter] = React.useState("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [viewMode, setViewMode] = React.useState<"cards" | "ledger">("cards");

  // Create Expense Drawer
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [category, setCategory] = React.useState<string>("Rent");
  const [vendorName, setVendorName] = React.useState("");
  const [expenseDate, setExpenseDate] = React.useState("2026-12-05");
  const [currency, setCurrency] = React.useState("BDT");
  const [exchangeRate, setExchangeRate] = React.useState(1);
  const [amount, setAmount] = React.useState(0);
  const [paymentStatus, setPaymentStatus] = React.useState<"paid" | "unpaid">(
    "paid"
  );
  const [recurrence, setRecurrence] = React.useState<
    "one_time" | "monthly" | "quarterly"
  >("one_time");
  const [accountId, setAccountId] = React.useState("");
  const [receiptPath, setReceiptPath] = React.useState<string | null>(null);
  const [notes, setNotes] = React.useState("");

  React.useEffect(() => {
    setExpenseDate(new Date().toISOString().slice(0, 10));
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("action") === "new") {
        setDrawerOpen(true);
        window.history.replaceState({}, "", "/expenses");
      }
    }
  }, []);

  const canApprove = activeOrg
    ? ["owner", "admin", "manager", "accountant"].includes(activeOrg.roleKey)
    : true;

  const applySampleData = React.useCallback(() => {
    setExpenses(industrySample.expenses as SampleExpenseRow[]);
    setAccounts(
      industrySample.accounts.map((a) => ({
        id: a.id,
        account_name: a.account_name,
      }))
    );
    setMonthlyBudgetCap(industrySample.monthlyBudgetCap);
    setAccountId(industrySample.accounts[0]?.id ?? "");
  }, [industrySample]);

  const loadData = React.useCallback(async () => {
    if (!activeOrg) {
      applySampleData();
      setSampleMode(true);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(
        `/api/expenses?organizationId=${activeOrg.organizationId}`
      );
      const json = await res.json();
      if (res.ok) {
        const dbExp: ExpenseRow[] = json.expenses ?? [];
        if (dbExp.length === 0 && sampleMode) {
          applySampleData();
        } else {
          setExpenses(dbExp);
          setAccounts(json.accounts ?? []);
          if (json.accounts?.[0]?.id) {
            setAccountId((prev) => prev || json.accounts[0].id);
          }
        }
      }
    } finally {
      setLoading(false);
    }
  }, [activeOrg, sampleMode, applySampleData]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const isPreviewInteractive = !activeOrg || sampleMode;

  const stats = React.useMemo(() => {
    const approved = expenses
      .filter((e) => e.approval_status === "approved")
      .reduce((s, e) => s + Number(e.amount_base), 0);
    const pendingList = expenses.filter((e) => e.approval_status === "pending");
    const pendingVal = pendingList.reduce((s, e) => s + Number(e.amount_base), 0);
    const recurringList = expenses.filter(
      (e) => e.recurrence === "monthly" || e.recurrence === "quarterly"
    );
    const recurringVal = recurringList.reduce(
      (s, e) =>
        s +
        (e.recurrence === "quarterly"
          ? Number(e.amount_base) / 3
          : Number(e.amount_base)),
      0
    );
    const budgetPct =
      monthlyBudgetCap > 0
        ? Math.min(100, Math.round((approved / monthlyBudgetCap) * 100))
        : 0;

    const counts: Record<ExpensePill, number> = {
      all: expenses.length,
      pending: pendingList.length,
      approved: expenses.filter((e) => e.approval_status === "approved").length,
      recurring: recurringList.length,
      unpaid: expenses.filter((e) => e.payment_status === "unpaid").length,
    };

    return {
      approved,
      pendingCount: pendingList.length,
      pendingVal,
      recurringMonthly: Math.round(recurringVal),
      recurringCount: recurringList.length,
      budgetPct,
      counts,
    };
  }, [expenses, monthlyBudgetCap]);

  const filtered = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return expenses.filter((e) => {
      if (statusPill === "pending" && e.approval_status !== "pending") return false;
      if (statusPill === "approved" && e.approval_status !== "approved") return false;
      if (
        statusPill === "recurring" &&
        e.recurrence !== "monthly" &&
        e.recurrence !== "quarterly"
      ) {
        return false;
      }
      if (statusPill === "unpaid" && e.payment_status !== "unpaid") return false;
      if (catFilter !== "all" && e.category !== catFilter) return false;
      if (!q) return true;
      return (
        e.vendor_name.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        e.notes.toLowerCase().includes(q)
      );
    });
  }, [expenses, statusPill, catFilter, searchQuery]);

  const handleReceiptUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (isPreviewInteractive) {
      setReceiptPath(`preview/${file.name}`);
      toast({ title: "Receipt attached (Preview Mode)", tone: "success" });
      return;
    }
    const check = validateStorageUpload("purchase-documents", {
      name: file.name,
      size: file.size,
      type: file.type,
    });
    if (!check.valid) {
      toast({ title: check.reason, tone: "error" });
      return;
    }
    const fd = new FormData();
    fd.append("organizationId", activeOrg!.organizationId);
    fd.append("bucket", "purchase-documents");
    fd.append("file", file);
    const res = await fetch("/api/storage/upload", { method: "POST", body: fd });
    const json = await res.json();
    if (res.ok) {
      setReceiptPath(json.path);
      toast({ title: "Receipt uploaded", tone: "success" });
    } else {
      toast({ title: json.error || "Upload failed", tone: "error" });
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0) return;
    setSaving(true);
    try {
      const amountBase = Number((amount * exchangeRate).toFixed(2));
      if (isPreviewInteractive) {
        const created: ExpenseRow = {
          id: `exp-preview-${Date.now()}`,
          category,
          vendor_name: vendorName.trim() || "General Vendor",
          expense_date: expenseDate,
          currency,
          exchange_rate: exchangeRate,
          amount: Number(amount),
          amount_base: amountBase,
          payment_status: paymentStatus,
          approval_status: "pending",
          receipt_path: receiptPath,
          notes: notes.trim(),
          recurrence,
        };
        setExpenses((prev) => [created, ...prev]);
        setDrawerOpen(false);
        setVendorName("");
        setAmount(0);
        setReceiptPath(null);
        setNotes("");
        toast({
          title: "Expense submitted for approval (Preview Mode)",
          tone: "success",
        });
        return;
      }

      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId: activeOrg!.organizationId,
          category,
          vendorName: vendorName.trim(),
          expenseDate,
          currency,
          exchangeRate,
          amount: Number(amount),
          paymentStatus,
          accountId: accountId || null,
          receiptPath,
          notes:
            recurrence !== "one_time"
              ? `[${recurrence.toUpperCase()}] ${notes}`.trim()
              : notes.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: json.error || "Could not log expense", tone: "error" });
        return;
      }
      toast({ title: "Expense submitted for approval", tone: "success" });
      setDrawerOpen(false);
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleDecision = async (
    exp: ExpenseRow,
    decision: "approved" | "rejected"
  ) => {
    if (isPreviewInteractive) {
      setExpenses((prev) =>
        prev.map((e) =>
          e.id === exp.id ? { ...e, approval_status: decision } : e
        )
      );
      toast({
        title: `Expense ${decision} (Preview Mode)`,
        tone: decision === "approved" ? "success" : "info",
      });
      return;
    }

    const res = await fetch("/api/expenses", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        organizationId: activeOrg!.organizationId,
        expenseId: exp.id,
        decision,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast({ title: json.error || "Approval failed", tone: "error" });
      return;
    }
    toast({ title: `Expense ${decision}`, tone: "success" });
    await loadData();
  };

  const exportPdf = () => {
    exportDocumentPdf({
      title: "OPERATING EXPENSE LEDGER",
      subtitle: `${filtered.length} recorded entries`,
      businessName: activeOrg?.organizationName ?? activeWorkspace.name,
      meta: [
        { label: "Approved Spend", value: formatCurrency(stats.approved, activeCurrency) },
        { label: "Pending Queue", value: formatCurrency(stats.pendingVal, activeCurrency) },
        { label: "Monthly Budget Cap", value: formatCurrency(monthlyBudgetCap, activeCurrency) },
      ],
      columns: ["Date", "Category", "Vendor", "Status", "Amount"],
      rows: filtered.map((e) => [
        e.expense_date,
        e.category,
        e.vendor_name,
        e.approval_status.toUpperCase(),
        formatCurrency(Number(e.amount_base), activeCurrency),
      ]),
      footerNote: "Generated by Aurora BusinessHub Smart Expense Controls.",
      filename: "aurora-expenses-ledger.pdf",
    });
  };

  const columns = React.useMemo<ColumnDef<ExpenseRow>[]>(
    () => [
      {
        accessorKey: "expense_date",
        header: "Date",
        cell: ({ row }) => (
          <span className="text-xs text-slate-300">
            {formatUtcDate(row.original.expense_date)}
          </span>
        ),
      },
      {
        accessorKey: "vendor_name",
        header: "Vendor & Category",
        cell: ({ row }) => (
          <div>
            <div className="font-medium text-white">{row.original.vendor_name}</div>
            <div className="text-[11px] text-slate-400">
              {row.original.category}
              {row.original.recurrence && row.original.recurrence !== "one_time"
                ? ` · ${row.original.recurrence}`
                : ""}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "approval_status",
        header: "Approval",
        cell: ({ row }) => (
          <GlassBadge
            tone={
              row.original.approval_status === "approved"
                ? "success"
                : row.original.approval_status === "rejected"
                  ? "danger"
                  : "warning"
            }
            dot
          >
            {row.original.approval_status}
          </GlassBadge>
        ),
      },
      {
        accessorKey: "amount_base",
        header: "Amount",
        cell: ({ row }) => (
          <span className="font-semibold tabular-nums text-white">
            {formatCurrency(Number(row.original.amount_base), activeCurrency)}
          </span>
        ),
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        cell: ({ row }) =>
          row.original.approval_status === "pending" && canApprove ? (
            <div className="flex items-center justify-end gap-1">
              <GlassButton
                size="sm"
                variant="secondary"
                onClick={() => void handleDecision(row.original, "approved")}
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                Approve
              </GlassButton>
              <GlassButton
                size="icon"
                variant="ghost"
                aria-label="Reject expense"
                onClick={() => void handleDecision(row.original, "rejected")}
              >
                <XCircle className="h-3.5 w-3.5 text-rose-400" />
              </GlassButton>
            </div>
          ) : null,
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeCurrency, canApprove]
  );

  const ringCirc = 2 * Math.PI * 18;
  const ringOffset = ringCirc - (stats.budgetPct / 100) * ringCirc;
  const ringStroke =
    stats.budgetPct >= 95
      ? "rgb(251, 113, 133)"
      : stats.budgetPct >= 78
        ? "rgb(251, 191, 36)"
        : "rgb(56, 189, 248)";

  return (
    <div className="space-y-5">
      {/* Minimalist iOS Header */}
      <div className="aurora-glass flex flex-col gap-4 rounded-[26px] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
              Smart Expenses &amp; Budget Guard
            </h1>
            <GlassBadge tone={isPreviewInteractive ? "warning" : "success"} dot>
              {isPreviewInteractive ? "Interactive Preview" : "Live PostgreSQL"}
            </GlassBadge>
          </div>
          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
            Minimalist spend governance with budget utilization rings, recurring commitments, and 1-tap approvals.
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
          <GlassButton
            size="sm"
            variant="secondary"
            onClick={() =>
              exportRowsToCsv(
                "aurora-expenses.csv",
                filtered.map((e) => ({
                  date: e.expense_date,
                  category: e.category,
                  vendor: e.vendor_name,
                  status: e.approval_status,
                  amount: e.amount_base,
                }))
              )
            }
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </GlassButton>
          <GlassButton
            size="sm"
            variant="secondary"
            onClick={() =>
              exportRowsToExcel(
                "aurora-expenses.xlsx",
                "Expenses",
                filtered.map((e) => ({
                  Date: e.expense_date,
                  Category: e.category,
                  Vendor: e.vendor_name,
                  Status: e.approval_status,
                  Amount: e.amount_base,
                }))
              )
            }
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Excel
          </GlassButton>
          <GlassButton size="sm" variant="secondary" onClick={exportPdf}>
            PDF
          </GlassButton>
          <GlassButton
            size="sm"
            variant="primary"
            onClick={() => setDrawerOpen(true)}
          >
            <Plus className="h-3.5 w-3.5" />
            Record Expense
          </GlassButton>
        </div>
      </div>

      {/* 4 Minimalist Expense Control KPIs */}
      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="aurora-glass rounded-[22px] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Approved Spend</span>
            <Wallet className="h-4 w-4 text-sky-400" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
            {formatCurrency(stats.approved, activeCurrency)}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Budget cap {formatCurrency(monthlyBudgetCap, activeCurrency)}
          </div>
        </div>

        <div className="aurora-glass rounded-[22px] p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Budget Utilization
              </div>
              <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
                {stats.budgetPct}%
              </div>
              <div className="mt-1 text-xs text-sky-300">
                {formatCurrency(
                  Math.max(0, monthlyBudgetCap - stats.approved),
                  activeCurrency
                )}{" "}
                remaining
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
                stroke={ringStroke}
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringOffset}
              />
            </svg>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            setStatusPill((prev) => (prev === "pending" ? "all" : "pending"))
          }
          className="aurora-glass rounded-[22px] p-4 text-left transition hover:border-amber-400/40"
        >
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Pending Approvals</span>
            <Clock className="h-4 w-4 text-amber-300" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
            {stats.pendingCount}
          </div>
          <div className="mt-1 text-xs text-amber-300">
            {formatCurrency(stats.pendingVal, activeCurrency)} · tap to review
          </div>
        </button>

        <div className="aurora-glass rounded-[22px] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Recurring Baseline</span>
            <Repeat className="h-4 w-4 text-indigo-300" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
            {formatCurrency(stats.recurringMonthly, activeCurrency)}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {stats.recurringCount} recurring bills / month
          </div>
        </div>
      </div>

      {/* Two-Row Unclipped Filter Toolbar */}
      <GlassCard padding="sm" overflow="visible" className="relative z-20 overflow-visible">
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search vendor, category, memo..."
                className="h-9 w-full rounded-full border border-white/10 bg-white/[0.04] pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-sky-400/50 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <FilterDropdown
                label="Category"
                value={catFilter}
                icon={<Tag className="h-3.5 w-3.5" />}
                options={[
                  { value: "all", label: "All Categories" },
                  ...EXPENSE_CATEGORIES.map((c) => ({ value: c, label: c })),
                ]}
                onChange={(val) => setCatFilter(val)}
              />

              <div className="inline-flex flex-nowrap items-center rounded-full border border-white/10 bg-white/[0.03] p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode("cards")}
                  className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                    viewMode === "cards"
                      ? "bg-white/15 text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  Cards
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("ledger")}
                  className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                    viewMode === "ledger"
                      ? "bg-white/15 text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <List className="h-3.5 w-3.5" />
                  Ledger
                </button>
              </div>
            </div>
          </div>

          <div className="max-w-full overflow-x-auto">
            <div className="inline-flex flex-nowrap items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1">
              {(
                [
                  { key: "all", label: "All" },
                  { key: "pending", label: "Pending Approval" },
                  { key: "approved", label: "Approved" },
                  { key: "recurring", label: "Recurring" },
                  { key: "unpaid", label: "Unpaid" },
                ] as { key: ExpensePill; label: string }[]
              ).map((pill) => {
                const active = statusPill === pill.key;
                return (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={() => setStatusPill(pill.key)}
                    className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                      active
                        ? "bg-white text-slate-950 shadow-sm"
                        : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
                    }`}
                  >
                    <span>{pill.label}</span>
                    <span
                      className={`text-[10px] tabular-nums ${
                        active ? "text-slate-600" : "text-slate-500"
                      }`}
                    >
                      {stats.counts[pill.key]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Expense Cards or Table */}
      {loading ? (
        <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="aurora-glass h-40 animate-pulse rounded-[22px]" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <GlassCard className="py-12 text-center">
          <Receipt className="mx-auto h-9 w-9 text-slate-500" />
          <p className="mt-3 text-sm font-medium text-white">No expenses match</p>
          <p className="mt-1 text-xs text-slate-400">
            Clear your filter or log a new operating, SaaS, or logistics bill.
          </p>
        </GlassCard>
      ) : viewMode === "cards" ? (
        <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((exp) => (
            <div
              key={exp.id}
              className="aurora-glass flex flex-col justify-between rounded-[22px] p-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[10px] font-medium text-sky-200">
                        {exp.category}
                      </span>
                      {exp.recurrence && exp.recurrence !== "one_time" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10px] capitalize text-indigo-200">
                          <Repeat className="h-2.5 w-2.5" />
                          {exp.recurrence}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 truncate text-sm font-semibold text-white">
                      {exp.vendor_name}
                    </h3>
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      {formatUtcDate(exp.expense_date)} · {exp.payment_status}
                    </div>
                  </div>

                  <GlassBadge
                    tone={
                      exp.approval_status === "approved"
                        ? "success"
                        : exp.approval_status === "rejected"
                          ? "danger"
                          : "warning"
                    }
                    dot
                  >
                    {exp.approval_status}
                  </GlassBadge>
                </div>

                {exp.notes && (
                  <p className="mt-2.5 line-clamp-2 text-xs text-slate-400">
                    {exp.notes}
                  </p>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-white/[0.07] pt-3">
                <div>
                  <div className="text-base font-semibold tabular-nums text-white">
                    {formatCurrency(Number(exp.amount_base), activeCurrency)}
                  </div>
                  {exp.currency !== activeCurrency && (
                    <div className="text-[10px] text-slate-400">
                      {exp.currency} {Number(exp.amount).toLocaleString()} @{" "}
                      {exp.exchange_rate}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {exp.receipt_path && (
                    <span
                      className="rounded-full border border-white/10 bg-white/[0.04] p-1.5 text-emerald-300"
                      title="Receipt attached"
                    >
                      <Paperclip className="h-3.5 w-3.5" />
                    </span>
                  )}
                  {exp.approval_status === "pending" && canApprove && (
                    <>
                      <GlassButton
                        size="sm"
                        variant="secondary"
                        onClick={() => void handleDecision(exp, "approved")}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                        Approve
                      </GlassButton>
                      <GlassButton
                        size="icon"
                        variant="ghost"
                        aria-label="Reject"
                        onClick={() => void handleDecision(exp, "rejected")}
                      >
                        <XCircle className="h-3.5 w-3.5 text-rose-400" />
                      </GlassButton>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <GlassCard>
          <DataTable
            columns={columns}
            data={filtered}
            searchPlaceholder="Filter expenses..."
            pageSize={10}
          />
        </GlassCard>
      )}

      {/* Record Expense Slide-Over Drawer */}
      <Drawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        title="Record Operating Expense"
        description="Log a domestic or multi-currency bill with optional recurrence and receipt proof."
      >
        <form onSubmit={handleCreate} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Category">
              <GlassSelect
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                options={EXPENSE_CATEGORIES.map((c) => ({ value: c, label: c }))}
              />
            </FormField>
            <FormField label="Recurrence">
              <GlassSelect
                value={recurrence}
                onChange={(e) =>
                  setRecurrence(
                    e.target.value as "one_time" | "monthly" | "quarterly"
                  )
                }
                options={[
                  { value: "one_time", label: "One-Time Bill" },
                  { value: "monthly", label: "Monthly Recurring" },
                  { value: "quarterly", label: "Quarterly Recurring" },
                ]}
              />
            </FormField>
          </div>

          <FormField label="Vendor / Payee" required>
            <GlassInput
              value={vendorName}
              onChange={(e) => setVendorName(e.target.value)}
              placeholder="e.g. Meta Ads, DHL, Commercial Landlord..."
              required
            />
          </FormField>

          <div className="grid grid-cols-3 gap-2.5">
            <FormField label="Currency">
              <GlassSelect
                value={currency}
                onChange={(e) => {
                  setCurrency(e.target.value);
                  setExchangeRate(FX_RATES[e.target.value] ?? 1);
                }}
                options={Object.keys(FX_RATES).map((cur) => ({
                  value: cur,
                  label: cur,
                }))}
              />
            </FormField>
            <FormField label="FX Rate">
              <GlassInput
                type="number"
                step="0.01"
                min={0.01}
                value={exchangeRate}
                onChange={(e) => setExchangeRate(Number(e.target.value) || 1)}
              />
            </FormField>
            <FormField label="Amount" required>
              <GlassInput
                type="number"
                min={1}
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value) || 0)}
                required
              />
            </FormField>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="Expense Date">
              <GlassInput
                type="date"
                value={expenseDate}
                onChange={(e) => setExpenseDate(e.target.value)}
              />
            </FormField>
            <FormField label="Payment Status">
              <GlassSelect
                value={paymentStatus}
                onChange={(e) =>
                  setPaymentStatus(e.target.value as "paid" | "unpaid")
                }
                options={[
                  { value: "paid", label: "Paid" },
                  { value: "unpaid", label: "Unpaid / Payable" },
                ]}
              />
            </FormField>
          </div>

          {accounts.length > 0 && (
            <FormField label="Paid From Account">
              <GlassSelect
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                options={[
                  { value: "", label: "Unassigned" },
                  ...accounts.map((a) => ({
                    value: a.id,
                    label: a.account_name,
                  })),
                ]}
              />
            </FormField>
          )}

          <FormField label="Receipt / Invoice Attachment">
            <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-dashed border-white/15 bg-white/[0.025] px-3.5 py-2.5 text-xs text-slate-300 hover:bg-white/[0.05]">
              <span className="inline-flex items-center gap-2 truncate">
                <Upload className="h-3.5 w-3.5 text-sky-400" />
                {receiptPath ? receiptPath : "Attach PDF or image receipt..."}
              </span>
              <input
                type="file"
                className="hidden"
                onChange={(e) => void handleReceiptUpload(e)}
              />
            </label>
          </FormField>

          <FormField label="Notes">
            <GlassTextarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Cost center or approval context..."
            />
          </FormField>

          <div className="rounded-2xl border border-sky-400/25 bg-sky-500/10 px-4 py-3 flex items-center justify-between text-xs">
            <span className="text-slate-300">Base Equivalent</span>
            <strong className="text-sm tabular-nums text-white">
              {formatCurrency(amount * exchangeRate, activeCurrency)}
            </strong>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <GlassButton
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setDrawerOpen(false)}
            >
              Cancel
            </GlassButton>
            <GlassButton type="submit" variant="primary" size="sm" loading={saving}>
              Submit Expense
            </GlassButton>
          </div>
        </form>
      </Drawer>
    </div>
  );
}

export default function ExpensesPage() {
  return (
    <BackendConnectionGuard moduleTitle="Smart Expenses">
      <ExpensesWorkspace />
    </BackendConnectionGuard>
  );
}
