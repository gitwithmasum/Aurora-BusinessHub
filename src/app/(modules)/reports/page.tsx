"use client";

import * as React from "react";
import {
  BarChart3,
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  FileText,
  Landmark,
  Megaphone,
  Package,
  PlaneLanding,
  Receipt,
  Scale,
  Search,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { resolveIndustryKey, useWorkspace } from "@/context/WorkspaceContext";
import { getProductsSampleForIndustry } from "@/data/demo/industry-profiles";
import { getSalesCrmSampleForIndustry } from "@/data/demo/sales-crm-sample";
import { getSupplyLogisticsSampleForIndustry } from "@/data/demo/supply-logistics-sample";
import { getFinanceGrowthSampleForIndustry } from "@/data/demo/finance-growth-sample";
import { calculateMarketingRoi } from "@/lib/finance/calculations";
import { formatCurrency } from "@/lib/utils/format";
import {
  exportDocumentPdf,
  exportRowsToCsv,
  exportRowsToExcel,
} from "@/lib/operations/exports";
import { BackendConnectionGuard } from "@/components/operations/BackendConnectionGuard";
import {
  Drawer,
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

type ReportCategory = "all" | "finance" | "sales" | "supply";

interface ReportDef {
  key: string;
  label: string;
  shortDesc: string;
  group: Exclude<ReportCategory, "all">;
  icon: React.ComponentType<{ className?: string }>;
}

const REPORT_DEFS: ReportDef[] = [
  { key: "pnl", label: "Profit & Loss", shortDesc: "Revenue, COGS, OpEx & net margin", group: "finance", icon: BarChart3 },
  { key: "cashflow", label: "Cash Flow Ledger", shortDesc: "Treasury inflows & outflows", group: "finance", icon: Landmark },
  { key: "expenses", label: "Expense Ledger", shortDesc: "Approved, pending & recurring spend", group: "finance", icon: Receipt },
  { key: "customs", label: "Customs Profiles", shortDesc: "HS tariff & duty estimate rules", group: "finance", icon: Scale },
  { key: "sales", label: "Sales Register", shortDesc: "Omnichannel invoices & collections", group: "sales", icon: TrendingUp },
  { key: "bestsellers", label: "Best-Selling SKUs", shortDesc: "Top margin & high-velocity catalog", group: "sales", icon: Sparkles },
  { key: "customers", label: "Customer CRM", shortDesc: "Segments, LTV & receivables due", group: "sales", icon: Users },
  { key: "marketing", label: "Marketing ROI", shortDesc: "ROAS, CAC & net contribution", group: "sales", icon: Megaphone },
  { key: "inventory", label: "Inventory Valuation", shortDesc: "Catalog pricing, cost & margin", group: "supply", icon: Package },
  { key: "purchases", label: "Purchase Orders", shortDesc: "Multi-FX vendor replenishment POs", group: "supply", icon: ClipboardCheck },
  { key: "suppliers", label: "Global Suppliers", shortDesc: "Corridors, MOQ & compliance", group: "supply", icon: Building2 },
  { key: "imports", label: "Import Landed Cost", shortDesc: "Saved international trade scenarios", group: "supply", icon: PlaneLanding },
];

const DIGEST_STORAGE_KEY = "aurora_os_board_digest_v1";

function formatHeader(key: string): string {
  return key
    .replace(/_/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function ReportsCenterWorkspace() {
  const { activeOrg } = useAuth();
  const { activeWorkspace } = useWorkspace();
  const { toast } = useToast();

  const industryKey = resolveIndustryKey(
    activeOrg?.categorySlug,
    activeWorkspace.industryKey
  );
  const activeCurrency = (
    activeOrg?.currency === "BDT" ||
    activeOrg?.currency === "SAR" ||
    activeOrg?.currency === "USD"
      ? activeOrg.currency
      : activeWorkspace.currency
  ) as "BDT" | "SAR" | "USD";

  const [sampleMode, setSampleMode] = React.useState(!activeOrg);
  const [groupFilter, setGroupFilter] = React.useState<ReportCategory>("all");
  const [reportType, setReportType] = React.useState<string>("pnl");
  const [startDate, setStartDate] = React.useState("");
  const [endDate, setEndDate] = React.useState("");
  const [rowSearch, setRowSearch] = React.useState("");
  const [rows, setRows] = React.useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = React.useState(false);

  // Scheduled Board Pack Drawer State
  const [digestOpen, setDigestOpen] = React.useState(false);
  const [digestCadence, setDigestCadence] = React.useState("weekly_mon");
  const [digestEmail, setDigestEmail] = React.useState("");
  const [digestFormat, setDigestFormat] = React.useState("pdf_excel");
  const [digestSaved, setDigestSaved] = React.useState(false);

  React.useEffect(() => {
    try {
      const raw = localStorage.getItem(DIGEST_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.cadence) setDigestCadence(parsed.cadence);
        if (parsed.email) setDigestEmail(parsed.email);
        if (parsed.format) setDigestFormat(parsed.format);
        setDigestSaved(true);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Build coherent multi-industry preview datasets directly from canonical sample engines
  const previewRowsByReport = React.useMemo<
    Record<string, Record<string, unknown>[]>
  >(() => {
    const fin = getFinanceGrowthSampleForIndustry(industryKey);
    const salesBundle = getSalesCrmSampleForIndustry(industryKey);
    const supplyBundle = getSupplyLogisticsSampleForIndustry(industryKey);
    const prodBundle = getProductsSampleForIndustry(industryKey);
    const fmt = (n: number) => formatCurrency(Math.round(n), activeCurrency);

    const custMap = new Map(
      salesBundle.customers.map((c) => [c.id, c.full_name])
    );
    const supMap = new Map(
      supplyBundle.suppliers.map((s) => [s.id, s.name])
    );

    return {
      pnl: [
        { line_item: "Gross Sales Revenue", amount: fmt(fin.pnl.grossSales), share: "100%" },
        { line_item: "Less: Sales Returns", amount: `−${fmt(fin.pnl.salesReturns)}`, share: "−2.5%" },
        { line_item: "Net Sales Revenue", amount: fmt(fin.pnl.netSales), share: "97.5%" },
        { line_item: "Cost of Goods Sold (COGS)", amount: `−${fmt(fin.pnl.cogs)}`, share: "−56.9%" },
        { line_item: "Gross Profit", amount: fmt(fin.pnl.grossProfit), share: `${fin.pnl.grossMarginPct}%` },
        { line_item: "Operating Expenses", amount: `−${fmt(fin.pnl.operatingExpenses)}`, share: "OpEx" },
        { line_item: "Marketing & Acquisition", amount: `−${fmt(fin.pnl.marketingExpenses)}`, share: "Growth" },
        { line_item: "Shipping & Import Overhead", amount: `−${fmt(fin.pnl.shippingExpenses + fin.pnl.importExpenses)}`, share: "Logistics" },
        { line_item: "Net Operating Profit", amount: fmt(fin.pnl.netProfit), share: `${fin.pnl.netMarginPct}%` },
      ],
      cashflow: fin.transactions.map((t) => ({
        date: t.tx_date,
        flow: t.direction.toUpperCase(),
        category: t.category.replace("_", " "),
        method: t.payment_method,
        amount: `${t.direction === "inflow" ? "+" : "−"}${fmt(t.amount)}`,
        memo: t.description,
      })),
      expenses: fin.expenses.map((e) => ({
        date: e.expense_date,
        category: e.category,
        vendor: e.vendor_name,
        recurrence: e.recurrence ?? "one_time",
        status: e.approval_status,
        amount: fmt(e.amount_base),
      })),
      customs: supplyBundle.taxConfigurations.map((t) => ({
        hs_code: t.hs_code,
        profile: t.name,
        origin: t.country_of_origin,
        cd_pct: `${t.customs_duty_pct}%`,
        sd_pct: `${t.supplementary_duty_pct}%`,
        vat_pct: `${t.vat_pct}%`,
        verified: t.is_verified_by_user ? "Yes" : "Estimate",
      })),
      sales: salesBundle.sales.map((s) => ({
        invoice: s.invoice_number,
        date: s.sale_date,
        customer: s.customer_id ? custMap.get(s.customer_id) || "Customer" : "Walk-In",
        channel: s.channel,
        payment: s.payment_status,
        status: s.order_status,
        total: fmt(s.grand_total),
      })),
      bestsellers: prodBundle.products.map((p) => {
        const margin =
          p.selling_price > 0
            ? Math.round(((p.selling_price - p.purchase_cost) / p.selling_price) * 100)
            : 0;
        return {
          sku: p.sku,
          product: p.name,
          cost: fmt(p.purchase_cost),
          retail: fmt(p.selling_price),
          unit_profit: fmt(p.selling_price - p.purchase_cost),
          margin: `${margin}%`,
          status: p.status,
        };
      }),
      customers: salesBundle.customers.map((c) => ({
        code: c.customer_code,
        name: c.full_name,
        city: c.city,
        segment: c.segment.toUpperCase(),
        orders: c.total_orders,
        lifetime_value: fmt(c.total_purchase_value),
        due_balance: fmt(c.outstanding_balance),
      })),
      marketing: fin.campaigns.map((c) => {
        const m = fin.metrics.find((x) => x.campaign_id === c.id);
        const roi = calculateMarketingRoi({
          actualSpend: m?.actual_spend ?? 0,
          impressions: m?.impressions ?? 0,
          clicks: m?.clicks ?? 0,
          leads: m?.leads ?? 0,
          orders: m?.orders ?? 0,
          revenue: m?.revenue ?? 0,
          productCosts: m?.product_costs ?? 0,
          otherVariableCosts: m?.other_variable_costs ?? 0,
        });
        return {
          campaign: c.name,
          platform: c.platform,
          spend: fmt(m?.actual_spend ?? 0),
          revenue: fmt(m?.revenue ?? 0),
          roas: `${roi.roas}x`,
          cac: fmt(roi.customerAcquisitionCost),
          net_contribution: fmt(roi.contributionAfterAdvertising),
        };
      }),
      inventory: prodBundle.products.map((p) => ({
        sku: p.sku,
        product: p.name,
        unit: p.unit,
        min_stock: p.min_stock,
        unit_cost: fmt(p.purchase_cost),
        retail_price: fmt(p.selling_price),
        status: p.status,
      })),
      purchases: supplyBundle.purchaseOrders.map((po) => ({
        po_number: po.po_number,
        supplier: supMap.get(po.supplier_id) || "Vendor",
        incoterm: po.incoterm || "FOB",
        eta: po.expected_delivery || "—",
        status: po.status.replace("_", " "),
        total: `${po.currency} ${po.total_amount.toLocaleString()}`,
      })),
      suppliers: supplyBundle.suppliers.map((s) => ({
        code: s.supplier_code,
        vendor: s.name,
        corridor: `${s.city}, ${s.country}`,
        moq: s.moq,
        lead_days: `${s.lead_time_days}d`,
        currency: s.currency,
        compliance: s.verification_status.replace("_", " "),
      })),
      imports: supplyBundle.savedScenarios.map((sc) => ({
        scenario: sc.title,
        corridor: `${sc.origin_country} → ${sc.destination_country}`,
        incoterm: sc.incoterm || "FOB",
        fx_rate: `1 ${sc.fx_currency} = ${sc.exchange_rate}`,
        overhead: fmt(sc.total_import_cost_bdt),
        total_landed: fmt(sc.total_landed_cost_bdt),
      })),
    };
  }, [industryKey, activeCurrency]);

  const loadReport = React.useCallback(async () => {
    if (!activeOrg) {
      setRows(previewRowsByReport[reportType] ?? []);
      setSampleMode(true);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        organizationId: activeOrg.organizationId,
        type: reportType,
      });
      if (startDate) qs.set("startDate", startDate);
      if (endDate) qs.set("endDate", endDate);
      const res = await fetch(`/api/reports?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        toast({ title: json.error || "Report query failed", tone: "error" });
        setRows([]);
        return;
      }
      const dbRows: Record<string, unknown>[] = json.rows ?? [];
      if (dbRows.length === 0 && sampleMode) {
        setRows(previewRowsByReport[reportType] ?? []);
      } else {
        setRows(dbRows);
      }
    } finally {
      setLoading(false);
    }
  }, [activeOrg, reportType, startDate, endDate, sampleMode, previewRowsByReport, toast]);

  React.useEffect(() => {
    void loadReport();
  }, [loadReport]);

  const isPreviewInteractive = !activeOrg || sampleMode;
  const activeMeta = REPORT_DEFS.find((r) => r.key === reportType);

  const visibleReports = React.useMemo(
    () =>
      groupFilter === "all"
        ? REPORT_DEFS
        : REPORT_DEFS.filter((r) => r.group === groupFilter),
    [groupFilter]
  );

  const filteredRows = React.useMemo(() => {
    const q = rowSearch.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      Object.values(r).some((v) => String(v ?? "").toLowerCase().includes(q))
    );
  }, [rows, rowSearch]);

  const cols = filteredRows.length > 0 ? Object.keys(filteredRows[0]) : [];

  const handleExportPdf = () => {
    if (filteredRows.length === 0) return;
    exportDocumentPdf({
      title: `${(activeMeta?.label ?? "EXECUTIVE").toUpperCase()} REPORT`,
      subtitle: `${activeWorkspace.name} · ${startDate || "All Time"} to ${endDate || "Current"}`,
      businessName: activeOrg?.organizationName ?? activeWorkspace.name,
      meta: [
        { label: "Report Type", value: activeMeta?.label ?? reportType },
        { label: "Records Exported", value: String(filteredRows.length) },
        { label: "Currency", value: activeCurrency },
      ],
      columns: cols.map(formatHeader),
      rows: filteredRows.map((r) => cols.map((c) => String(r[c] ?? ""))),
      footerNote: "Generated by Aurora BusinessHub Executive Reports Studio.",
      filename: `aurora-${reportType}-report.pdf`,
    });
  };

  const handleSaveDigest = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      localStorage.setItem(
        DIGEST_STORAGE_KEY,
        JSON.stringify({
          cadence: digestCadence,
          email: digestEmail.trim(),
          format: digestFormat,
        })
      );
      setDigestSaved(true);
      setDigestOpen(false);
      toast({
        title: "Board Pack schedule saved",
        description: "Digest cadence stored for your executive workspace.",
        tone: "success",
      });
    } catch {
      toast({ title: "Could not save schedule locally", tone: "error" });
    }
  };

  return (
    <div className="space-y-5">
      {/* Ultra-Minimalist Header */}
      <div className="aurora-glass flex flex-col gap-4 rounded-[26px] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
              Executive Reports &amp; Board Packs
            </h1>
            <GlassBadge tone={isPreviewInteractive ? "warning" : "success"} dot>
              {isPreviewInteractive ? "Interactive Preview" : "Live PostgreSQL"}
            </GlassBadge>
          </div>
          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
            12 audit-ready financial, sales, supply, and customs reports with instant PDF, CSV, and Excel exports.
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
            onClick={() => setDigestOpen(true)}
          >
            <CalendarClock className="h-3.5 w-3.5 text-sky-300" />
            {digestSaved ? "Board Digest Active" : "Schedule Digest"}
          </GlassButton>
          <GlassButton
            size="sm"
            variant="secondary"
            disabled={filteredRows.length === 0}
            onClick={() =>
              exportRowsToCsv(`aurora-${reportType}.csv`, filteredRows)
            }
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </GlassButton>
          <GlassButton
            size="sm"
            variant="secondary"
            disabled={filteredRows.length === 0}
            onClick={() =>
              exportRowsToExcel(
                `aurora-${reportType}.xlsx`,
                activeMeta?.label ?? "Report",
                filteredRows
              )
            }
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Excel
          </GlassButton>
          <GlassButton
            size="sm"
            variant="primary"
            disabled={filteredRows.length === 0}
            onClick={handleExportPdf}
          >
            <FileText className="h-3.5 w-3.5" />
            Export PDF
          </GlassButton>
        </div>
      </div>

      {/* Category Filter Pills + Date Window */}
      <GlassCard padding="sm">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-full overflow-x-auto">
            <div className="inline-flex flex-nowrap items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1">
              {(
                [
                  { key: "all", label: "All Reports (12)" },
                  { key: "finance", label: "Finance & Tax (4)" },
                  { key: "sales", label: "Sales & Growth (4)" },
                  { key: "supply", label: "Inventory & Supply (4)" },
                ] as { key: ReportCategory; label: string }[]
              ).map((pill) => {
                const active = groupFilter === pill.key;
                return (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={() => setGroupFilter(pill.key)}
                    className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                      active
                        ? "bg-white text-slate-950 shadow-sm"
                        : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
                    }`}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <GlassInput
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="h-9 w-36 text-xs"
            />
            <span className="text-xs text-slate-500">to</span>
            <GlassInput
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="h-9 w-36 text-xs"
            />
          </div>
        </div>
      </GlassCard>

      {/* Minimalist Report Selector Grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {visibleReports.map((rep) => {
          const Icon = rep.icon;
          const active = reportType === rep.key;
          return (
            <button
              key={rep.key}
              type="button"
              onClick={() => {
                setReportType(rep.key);
                setRowSearch("");
              }}
              className={`rounded-[20px] border p-3.5 text-left transition-all ${
                active
                  ? "border-sky-400/60 bg-sky-500/15 shadow-lg shadow-sky-500/10"
                  : "border-white/10 bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.06]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Icon
                    className={`h-4 w-4 ${
                      active ? "text-sky-300" : "text-slate-400"
                    }`}
                  />
                  <span className="text-xs font-semibold text-white">
                    {rep.label}
                  </span>
                </div>
                {active && (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-sky-300" />
                )}
              </div>
              <p className="mt-1.5 text-[11px] text-slate-400">
                {rep.shortDesc}
              </p>
            </button>
          );
        })}
      </div>

      {/* Live Report Viewer Table */}
      <GlassCard>
        <GlassCardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <GlassCardTitle>{activeMeta?.label} Report</GlassCardTitle>
            <GlassCardDescription>
              Showing {filteredRows.length} record(s) · {activeMeta?.shortDesc}
            </GlassCardDescription>
          </div>
          <div className="relative w-full sm:w-60">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={rowSearch}
              onChange={(e) => setRowSearch(e.target.value)}
              placeholder="Filter rows..."
              className="h-9 w-full rounded-full border border-white/10 bg-white/[0.04] pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-sky-400/50 focus:outline-none"
            />
          </div>
        </GlassCardHeader>
        <GlassCardContent>
          {loading ? (
            <div className="h-44 animate-pulse rounded-2xl bg-white/[0.03]" />
          ) : filteredRows.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              No records available for the selected report and filter criteria.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-white/10">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 bg-white/[0.04]">
                    {cols.map((c) => (
                      <th
                        key={c}
                        className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400"
                      >
                        {formatHeader(c)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {filteredRows.slice(0, 100).map((r, i) => (
                    <tr
                      key={i}
                      className="transition-colors hover:bg-white/[0.03]"
                    >
                      {cols.map((c, colIdx) => (
                        <td
                          key={c}
                          className={`whitespace-nowrap px-4 py-3 tabular-nums ${
                            colIdx === 0
                              ? "font-medium text-white"
                              : "text-slate-300"
                          }`}
                        >
                          {String(r[c] ?? "—")}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </GlassCardContent>
      </GlassCard>

      {/* Scheduled Executive Board Pack Drawer */}
      <Drawer
        open={digestOpen}
        onOpenChange={setDigestOpen}
        title="Schedule Executive Board Pack"
        description="Configure recurring P&L, Cash Flow, and Inventory summary digests for leadership."
      >
        <form onSubmit={handleSaveDigest} className="space-y-4">
          <FormField label="Delivery Cadence">
            <GlassSelect
              value={digestCadence}
              onChange={(e) => setDigestCadence(e.target.value)}
              options={[
                { value: "weekly_mon", label: "Weekly — Every Monday 9:00 AM" },
                { value: "biweekly", label: "Bi-Weekly — 1st & 15th of Month" },
                { value: "monthly_close", label: "Month-End Close — 1st of Month" },
              ]}
            />
          </FormField>
          <FormField label="Export Bundle Format">
            <GlassSelect
              value={digestFormat}
              onChange={(e) => setDigestFormat(e.target.value)}
              options={[
                { value: "pdf_excel", label: "Executive PDF + Excel Workbook" },
                { value: "pdf_only", label: "Executive PDF Summary Only" },
                { value: "csv_zip", label: "Raw CSV Accounting Archive" },
              ]}
            />
          </FormField>
          <FormField label="Executive Recipient Email">
            <GlassInput
              type="email"
              value={digestEmail}
              onChange={(e) => setDigestEmail(e.target.value)}
              placeholder="founder@company.com"
              required
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <GlassButton
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setDigestOpen(false)}
            >
              Cancel
            </GlassButton>
            <GlassButton type="submit" variant="primary" size="sm">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Save Schedule
            </GlassButton>
          </div>
        </form>
      </Drawer>
    </div>
  );
}

export default function ReportsPage() {
  return (
    <BackendConnectionGuard moduleTitle="Executive Reports">
      <ReportsCenterWorkspace />
    </BackendConnectionGuard>
  );
}
