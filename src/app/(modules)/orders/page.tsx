"use client";

import * as React from "react";
import {
  ArrowRight,
  Box,
  CheckCircle2,
  ClipboardList,
  Copy,
  Download,
  FileText,
  MessageCircle,
  PackageCheck,
  Plus,
  Printer,
  Search,
  Sparkles,
  Trash2,
  Truck,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { resolveIndustryKey, useWorkspace } from "@/context/WorkspaceContext";
import {
  getSalesCrmSampleForIndustry,
  type SampleInvoiceItemRow,
  type SampleInvoiceRow,
  type SampleSaleItemRow,
  type SampleSaleRow,
} from "@/data/demo/sales-crm-sample";
import { calculateSaleTotals } from "@/lib/operations/calculations";
import { formatCurrency } from "@/lib/utils/format";
import { exportDocumentPdf } from "@/lib/operations/exports";
import { buildWhatsAppInvoiceUrl } from "@/lib/operations/print-tools";
import { BackendConnectionGuard } from "@/components/operations/BackendConnectionGuard";
import {
  Drawer,
  FormField,
  GlassBadge,
  GlassButton,
  GlassCard,
  GlassInput,
  GlassSelect,
  GlassTextarea,
  useToast,
} from "@/components/ui";

interface InvoiceRow {
  id: string;
  invoice_type: "sales" | "purchase" | "proforma" | "credit_note";
  invoice_number: string;
  counterparty_name: string;
  counterparty_contact: string;
  issue_date: string;
  due_date: string | null;
  payment_status: string;
  subtotal: number;
  discount_total: number;
  tax_total: number;
  total_amount: number;
  terms_and_conditions: string;
}

interface InvoiceItemRow {
  id: string;
  invoice_id: string;
  description: string;
  sku: string;
  quantity: number;
  unit_price: number;
  discount: number;
  tax: number;
  line_total: number;
}

interface OrderRow {
  id: string;
  customer_id: string | null;
  invoice_number: string;
  sale_date: string;
  channel: string;
  payment_method: string;
  payment_status: string;
  order_status: string;
  grand_total: number;
  paid_amount: number;
  notes?: string;
  tracking_code?: string;
}

interface OrderItemRow {
  id: string;
  sale_id: string;
  product_name_snapshot: string;
  sku_snapshot: string;
  quantity: number;
  unit_price: number;
  line_total: number;
}

interface BusinessSettingsSummary {
  business_name: string;
  address_line: string;
  city: string;
  contact_email: string;
  contact_phone: string;
}

interface DraftInvoiceItem {
  description: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  tax: number;
}

const PIPELINE_STAGES = [
  { key: "pending", label: "New" },
  { key: "confirmed", label: "Confirmed" },
  { key: "processing", label: "Packing" },
  { key: "shipped", label: "Shipped" },
  { key: "completed", label: "Delivered" },
] as const;

const NEXT_STAGE_MAP: Record<string, { next: string; cta: string }> = {
  pending: { next: "confirmed", cta: "Confirm Order" },
  confirmed: { next: "processing", cta: "Start Packing" },
  processing: { next: "shipped", cta: "Mark Shipped" },
  shipped: { next: "completed", cta: "Mark Delivered" },
};

function formatUtcDate(dateStr: string | null): string {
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

function OrdersInvoicesWorkspace() {
  const { activeOrg } = useAuth();
  const { activeWorkspace } = useWorkspace();
  const { toast } = useToast();

  const industryKey = resolveIndustryKey(
    activeOrg?.categorySlug,
    activeWorkspace.industryKey
  );
  const industrySample = React.useMemo(
    () => getSalesCrmSampleForIndustry(industryKey),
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
  const [workspaceTab, setWorkspaceTab] = React.useState<"pipeline" | "invoices">(
    "pipeline"
  );

  // Data state
  const [orders, setOrders] = React.useState<OrderRow[]>(
    industrySample.sales as SampleSaleRow[]
  );
  const [orderItems, setOrderItems] = React.useState<OrderItemRow[]>(
    industrySample.saleItems as SampleSaleItemRow[]
  );
  const [customerLookup, setCustomerLookup] = React.useState<
    { id: string; full_name: string; phone?: string; email?: string }[]
  >(industrySample.customers);
  const [invoices, setInvoices] = React.useState<InvoiceRow[]>(
    industrySample.invoices as SampleInvoiceRow[]
  );
  const [invoiceItems, setInvoiceItems] = React.useState<InvoiceItemRow[]>(
    industrySample.invoiceItems as SampleInvoiceItemRow[]
  );
  const [biz, setBiz] = React.useState<BusinessSettingsSummary | null>(
    industrySample.businessSettings
  );

  // Filter & Selection State
  const [stageFilter, setStageFilter] = React.useState<string>("all");
  const [invoiceTypeFilter, setInvoiceTypeFilter] = React.useState<string>("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedInvoiceId, setSelectedInvoiceId] = React.useState<string | null>(
    null
  );
  const [selectedOrderId, setSelectedOrderId] = React.useState<string | null>(null);
  const [updatingId, setUpdatingId] = React.useState<string | null>(null);

  // Create Document Builder State
  const [createOpen, setCreateOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [invoiceType, setInvoiceType] =
    React.useState<InvoiceRow["invoice_type"]>("proforma");
  const [counterpartyName, setCounterpartyName] = React.useState("");
  const [counterpartyContact, setCounterpartyContact] = React.useState("");
  const [issueDate, setIssueDate] = React.useState("2026-12-05");
  const [dueDate, setDueDate] = React.useState("2026-12-19");
  const [docPaymentStatus, setDocPaymentStatus] = React.useState<
    "paid" | "partial" | "unpaid"
  >("unpaid");
  const [draftItems, setDraftItems] = React.useState<DraftInvoiceItem[]>([
    { description: "", sku: "", quantity: 1, unitPrice: 0, discount: 0, tax: 0 },
  ]);
  const [terms, setTerms] = React.useState(
    "Goods sold are subject to standard warranty & return policy."
  );

  React.useEffect(() => {
    const today = new Date();
    const due = new Date(today.getTime() + 14 * 86400000);
    setIssueDate(today.toISOString().slice(0, 10));
    setDueDate(due.toISOString().slice(0, 10));
  }, []);

  const applySampleData = React.useCallback(() => {
    setOrders(industrySample.sales as SampleSaleRow[]);
    setOrderItems(industrySample.saleItems as SampleSaleItemRow[]);
    setCustomerLookup(industrySample.customers);
    setInvoices(industrySample.invoices as SampleInvoiceRow[]);
    setInvoiceItems(industrySample.invoiceItems as SampleInvoiceItemRow[]);
    setBiz(industrySample.businessSettings);
    setSelectedInvoiceId(null);
    setSelectedOrderId(null);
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
      const [invRes, salesRes] = await Promise.all([
        fetch(`/api/invoices?organizationId=${activeOrg.organizationId}`),
        fetch(`/api/sales?organizationId=${activeOrg.organizationId}`),
      ]);
      const [invJson, salesJson] = await Promise.all([
        invRes.json(),
        salesRes.json(),
      ]);

      const dbInvoices: InvoiceRow[] = invRes.ok ? invJson.invoices ?? [] : [];
      const dbOrders: OrderRow[] = salesRes.ok ? salesJson.sales ?? [] : [];

      if (dbInvoices.length === 0 && dbOrders.length === 0 && sampleMode) {
        applySampleData();
      } else {
        setInvoices(dbInvoices);
        setInvoiceItems(invRes.ok ? invJson.invoiceItems ?? [] : []);
        setBiz(invRes.ok ? invJson.businessSettings ?? null : null);
        setOrders(dbOrders);
        setOrderItems(salesRes.ok ? salesJson.saleItems ?? [] : []);
        setCustomerLookup(salesRes.ok ? salesJson.customers ?? [] : []);
      }
    } finally {
      setLoading(false);
    }
  }, [activeOrg, sampleMode, applySampleData]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const isPreviewInteractive = !activeOrg || sampleMode;

  const customerMap = React.useMemo(
    () => new Map(customerLookup.map((c) => [c.id, c.full_name])),
    [customerLookup]
  );

  const itemsByOrderId = React.useMemo(() => {
    const map = new Map<string, OrderItemRow[]>();
    for (const it of orderItems) {
      const arr = map.get(it.sale_id) ?? [];
      arr.push(it);
      map.set(it.sale_id, arr);
    }
    return map;
  }, [orderItems]);

  const itemsByInvoiceId = React.useMemo(() => {
    const map = new Map<string, InvoiceItemRow[]>();
    for (const it of invoiceItems) {
      const arr = map.get(it.invoice_id) ?? [];
      arr.push(it);
      map.set(it.invoice_id, arr);
    }
    return map;
  }, [invoiceItems]);

  const selectedInvoice = React.useMemo(
    () => invoices.find((i) => i.id === selectedInvoiceId) ?? null,
    [invoices, selectedInvoiceId]
  );

  const selectedOrder = React.useMemo(
    () => orders.find((o) => o.id === selectedOrderId) ?? null,
    [orders, selectedOrderId]
  );

  // KPI Metrics
  const metrics = React.useMemo(() => {
    const dispatchQueue = orders.filter((o) =>
      ["pending", "confirmed", "processing"].includes(o.order_status)
    ).length;
    const inTransit = orders.filter((o) => o.order_status === "shipped").length;
    const delivered = orders.filter((o) => o.order_status === "completed").length;
    const openInvoicesVal = invoices
      .filter((i) => i.payment_status !== "paid" && i.invoice_type !== "credit_note")
      .reduce((s, i) => s + Number(i.total_amount), 0);
    const openInvoicesCount = invoices.filter(
      (i) => i.payment_status !== "paid" && i.invoice_type !== "credit_note"
    ).length;
    return {
      dispatchQueue,
      inTransit,
      delivered,
      openInvoicesVal,
      openInvoicesCount,
      totalOrders: orders.length,
    };
  }, [orders, invoices]);

  // Filtered Orders
  const filteredOrders = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      if (stageFilter !== "all" && o.order_status !== stageFilter) return false;
      if (!q) return true;
      const cust = (o.customer_id ? customerMap.get(o.customer_id) : "walk-in") || "";
      return (
        o.invoice_number.toLowerCase().includes(q) ||
        cust.toLowerCase().includes(q) ||
        o.channel.toLowerCase().includes(q) ||
        (o.tracking_code || "").toLowerCase().includes(q)
      );
    });
  }, [orders, stageFilter, searchQuery, customerMap]);

  // Filtered Invoices
  const filteredInvoices = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (invoiceTypeFilter !== "all" && inv.invoice_type !== invoiceTypeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        inv.invoice_number.toLowerCase().includes(q) ||
        inv.counterparty_name.toLowerCase().includes(q) ||
        inv.payment_status.toLowerCase().includes(q)
      );
    });
  }, [invoices, invoiceTypeFilter, searchQuery]);

  const draftTotals = React.useMemo(
    () => calculateSaleTotals(draftItems),
    [draftItems]
  );

  // Advance Order Fulfillment Stage
  const handleAdvanceStage = async (order: OrderRow, nextStatus: string) => {
    setUpdatingId(order.id);
    try {
      if (isPreviewInteractive) {
        setOrders((prev) =>
          prev.map((o) =>
            o.id === order.id ? { ...o, order_status: nextStatus } : o
          )
        );
        toast({
          title: `Order ${order.invoice_number} → ${nextStatus.toUpperCase()}`,
          description: "Fulfillment stage updated (Preview Mode).",
          tone: "success",
        });
        return;
      }

      const res = await fetch("/api/sales", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId: activeOrg!.organizationId,
          saleId: order.id,
          action: "update_order_status",
          orderStatus: nextStatus,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: json.error || "Could not update order stage", tone: "error" });
        return;
      }
      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id ? { ...o, order_status: nextStatus } : o
        )
      );
      toast({
        title: `Order updated to ${nextStatus}`,
        tone: "success",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  // Update Invoice Payment Status
  const handleInvoicePaymentStatus = async (
    inv: InvoiceRow,
    nextStatus: "paid" | "partial" | "unpaid"
  ) => {
    setUpdatingId(inv.id);
    try {
      if (isPreviewInteractive) {
        setInvoices((prev) =>
          prev.map((i) =>
            i.id === inv.id ? { ...i, payment_status: nextStatus } : i
          )
        );
        toast({
          title: `${inv.invoice_number} marked ${nextStatus.toUpperCase()}`,
          tone: "success",
        });
        return;
      }

      const res = await fetch("/api/invoices", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId: activeOrg!.organizationId,
          invoiceId: inv.id,
          paymentStatus: nextStatus,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: json.error || "Failed to update status", tone: "error" });
        return;
      }
      setInvoices((prev) =>
        prev.map((i) =>
          i.id === inv.id ? { ...i, payment_status: nextStatus } : i
        )
      );
      toast({
        title: `${inv.invoice_number} marked ${nextStatus.toUpperCase()}`,
        tone: "success",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  // Create New Branded Document
  const handleGenerateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = draftItems.filter((it) => it.description.trim().length > 0);
    if (!counterpartyName.trim() || validItems.length === 0) {
      toast({
        title: "Enter counterparty name and at least one line item",
        tone: "warning",
      });
      return;
    }

    setSaving(true);
    try {
      if (isPreviewInteractive) {
        const prefix =
          invoiceType === "proforma"
            ? "PRO"
            : invoiceType === "purchase"
              ? "PUR"
              : invoiceType === "credit_note"
                ? "CN"
                : "INV";
        const invId = `inv-preview-${Date.now()}`;
        const invNum = `${prefix}-2026-${Math.floor(1000 + Math.random() * 8999)}`;
        const created: InvoiceRow = {
          id: invId,
          invoice_type: invoiceType,
          invoice_number: invNum,
          counterparty_name: counterpartyName.trim(),
          counterparty_contact: counterpartyContact.trim(),
          issue_date: issueDate,
          due_date: dueDate || null,
          payment_status: docPaymentStatus,
          subtotal: draftTotals.subtotal,
          discount_total: draftTotals.discountTotal,
          tax_total: draftTotals.taxTotal,
          total_amount: draftTotals.grandTotal,
          terms_and_conditions: terms,
        };
        const createdItems: InvoiceItemRow[] = validItems.map((it, idx) => ({
          id: `ii-preview-${Date.now()}-${idx}`,
          invoice_id: invId,
          description: it.description.trim(),
          sku: it.sku.trim() || `ITEM-${idx + 1}`,
          quantity: it.quantity,
          unit_price: it.unitPrice,
          discount: it.discount,
          tax: it.tax,
          line_total: Math.max(0, it.quantity * it.unitPrice - it.discount + it.tax),
        }));
        setInvoices((prev) => [created, ...prev]);
        setInvoiceItems((prev) => [...createdItems, ...prev]);
        setCreateOpen(false);
        setWorkspaceTab("invoices");
        setSelectedInvoiceId(invId);
        toast({
          title: `${invNum} generated (Preview Mode)`,
          tone: "success",
        });
        return;
      }

      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId: activeOrg!.organizationId,
          invoiceType,
          counterpartyName: counterpartyName.trim(),
          counterpartyContact: counterpartyContact.trim(),
          issueDate,
          dueDate: dueDate || null,
          paymentStatus: docPaymentStatus,
          termsAndConditions: terms,
          items: validItems,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: json.error || "Failed to generate document", tone: "error" });
        return;
      }
      toast({
        title: `Document ${json.invoice?.invoice_number || ""} generated`,
        tone: "success",
      });
      setCreateOpen(false);
      setWorkspaceTab("invoices");
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const downloadInvoicePdf = (inv: InvoiceRow) => {
    const lines = itemsByInvoiceId.get(inv.id) ?? [];
    exportDocumentPdf({
      title: `${inv.invoice_type.replace("_", " ").toUpperCase()} INVOICE`,
      subtitle: `${inv.invoice_number} · ${inv.payment_status.toUpperCase()}`,
      businessName:
        biz?.business_name || activeOrg?.organizationName || activeWorkspace.name,
      meta: [
        { label: "Bill To", value: inv.counterparty_name },
        { label: "Contact", value: inv.counterparty_contact || "—" },
        { label: "Issue Date", value: inv.issue_date },
        { label: "Due Date", value: inv.due_date || "On Receipt" },
        {
          label: "Total Amount",
          value: formatCurrency(Number(inv.total_amount), activeCurrency),
        },
      ],
      columns: ["SKU", "Description", "Qty", "Unit Price", "Discount", "Total"],
      rows: lines.map((it) => [
        it.sku || "—",
        it.description,
        it.quantity,
        formatCurrency(Number(it.unit_price), activeCurrency),
        formatCurrency(Number(it.discount), activeCurrency),
        formatCurrency(Number(it.line_total), activeCurrency),
      ]),
      footerNote: inv.terms_and_conditions,
      filename: `${inv.invoice_number}.pdf`,
    });
  };

  const copyInvoiceSummary = (inv: InvoiceRow) => {
    const summary = [
      `${biz?.business_name || activeWorkspace.name} — ${inv.invoice_number} (${inv.invoice_type.toUpperCase()})`,
      `Client: ${inv.counterparty_name}`,
      `Issue: ${inv.issue_date}${inv.due_date ? ` | Due: ${inv.due_date}` : ""}`,
      `Amount: ${formatCurrency(Number(inv.total_amount), activeCurrency)} (${inv.payment_status.toUpperCase()})`,
    ].join("\n");
    void navigator.clipboard?.writeText(summary);
    toast({ title: "Invoice summary copied", tone: "info" });
  };

  const openNewDocument = () => {
    setInvoiceType("proforma");
    setCounterpartyName("");
    setCounterpartyContact("");
    setDocPaymentStatus("unpaid");
    const firstProd = industrySample.products[0];
    setDraftItems([
      {
        description: firstProd?.name ?? "",
        sku: firstProd?.sku ?? "",
        quantity: 1,
        unitPrice: firstProd?.selling_price ?? 0,
        discount: 0,
        tax: 0,
      },
    ]);
    setCreateOpen(true);
  };

  return (
    <div className="space-y-5">
      {/* Minimalist iOS Header */}
      <div className="aurora-glass flex flex-col gap-4 rounded-[26px] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
              Orders &amp; Branded Invoice Studio
            </h1>
            <GlassBadge tone={isPreviewInteractive ? "warning" : "success"} dot>
              {isPreviewInteractive ? "Interactive Preview" : "Live PostgreSQL"}
            </GlassBadge>
          </div>
          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
            Visual fulfillment pipeline from checkout to delivery, paired with branded PDF invoicing.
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
          <GlassButton size="sm" variant="primary" onClick={openNewDocument}>
            <Plus className="h-3.5 w-3.5" />
            New Document / Quote
          </GlassButton>
        </div>
      </div>

      {/* 4 Fulfillment & Billing KPI Cards */}
      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="aurora-glass rounded-[22px] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Dispatch Queue</span>
            <Box className="h-4 w-4 text-amber-300" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
            {metrics.dispatchQueue}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Awaiting confirmation or packing
          </div>
        </div>

        <div className="aurora-glass rounded-[22px] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>In Transit</span>
            <Truck className="h-4 w-4 text-sky-400" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
            {metrics.inTransit}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Active courier &amp; cargo shipments
          </div>
        </div>

        <div className="aurora-glass rounded-[22px] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Delivered Orders</span>
            <PackageCheck className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
            {metrics.delivered}
          </div>
          <div className="mt-1 text-xs text-emerald-300">
            Out of {metrics.totalOrders} tracked orders
          </div>
        </div>

        <div className="aurora-glass rounded-[22px] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Open Invoices</span>
            <FileText className="h-4 w-4 text-indigo-300" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
            {formatCurrency(metrics.openInvoicesVal, activeCurrency)}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {metrics.openInvoicesCount} unpaid / partial document(s)
          </div>
        </div>
      </div>

      {/* Mode Switch + Single-Line Filter Toolbar */}
      <GlassCard padding="sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Primary Workspace Mode Toggle */}
            <div className="inline-flex flex-nowrap items-center rounded-full border border-white/10 bg-white/[0.04] p-1">
              <button
                type="button"
                onClick={() => setWorkspaceTab("pipeline")}
                className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  workspaceTab === "pipeline"
                    ? "bg-white text-slate-950 shadow-sm"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <Truck className="h-3.5 w-3.5" />
                Order Pipeline
                <span
                  className={`text-[10px] tabular-nums ${
                    workspaceTab === "pipeline" ? "text-slate-600" : "text-slate-500"
                  }`}
                >
                  {orders.length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setWorkspaceTab("invoices")}
                className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  workspaceTab === "invoices"
                    ? "bg-white text-slate-950 shadow-sm"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <ClipboardList className="h-3.5 w-3.5" />
                Document Studio
                <span
                  className={`text-[10px] tabular-nums ${
                    workspaceTab === "invoices" ? "text-slate-600" : "text-slate-500"
                  }`}
                >
                  {invoices.length}
                </span>
              </button>
            </div>

            {/* Secondary Stage / Doc Type Pills */}
            <div className="max-w-full overflow-x-auto pb-0.5 lg:pb-0">
              {workspaceTab === "pipeline" ? (
                <div className="inline-flex flex-nowrap items-center gap-1 rounded-full border border-white/10 bg-white/[0.02] p-1">
                  {[
                    { key: "all", label: "All" },
                    ...PIPELINE_STAGES,
                    { key: "returned", label: "Returned" },
                  ].map((st) => (
                    <button
                      key={st.key}
                      type="button"
                      onClick={() => setStageFilter(st.key)}
                      className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition ${
                        stageFilter === st.key
                          ? "bg-sky-400/20 text-sky-200 ring-1 ring-sky-400/40"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="inline-flex flex-nowrap items-center gap-1 rounded-full border border-white/10 bg-white/[0.02] p-1">
                  {[
                    { key: "all", label: "All Types" },
                    { key: "sales", label: "Sales" },
                    { key: "proforma", label: "Proforma" },
                    { key: "purchase", label: "Purchase" },
                    { key: "credit_note", label: "Credit Note" },
                  ].map((tp) => (
                    <button
                      key={tp.key}
                      type="button"
                      onClick={() => setInvoiceTypeFilter(tp.key)}
                      className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition ${
                        invoiceTypeFilter === tp.key
                          ? "bg-sky-400/20 text-sky-200 ring-1 ring-sky-400/40"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {tp.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="relative min-w-[200px] sm:w-60">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                workspaceTab === "pipeline"
                  ? "Search order, customer, tracking..."
                  : "Search invoice #, client..."
              }
              className="h-9 w-full rounded-full border border-white/10 bg-white/[0.04] pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-sky-400/50 focus:outline-none"
            />
          </div>
        </div>
      </GlassCard>

      {/* Main Content Area */}
      {loading ? (
        <div className="grid gap-3.5 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="aurora-glass h-44 animate-pulse rounded-[22px]" />
          ))}
        </div>
      ) : workspaceTab === "pipeline" ? (
        filteredOrders.length === 0 ? (
          <GlassCard className="py-12 text-center">
            <Truck className="mx-auto h-9 w-9 text-slate-500" />
            <p className="mt-3 text-sm font-medium text-white">No orders in this stage</p>
            <p className="mt-1 text-xs text-slate-400">
              Select another stage pill or create a sale in the Sales Register.
            </p>
          </GlassCard>
        ) : (
          <div className="grid gap-3.5 md:grid-cols-2">
            {filteredOrders.map((order) => {
              const custName = order.customer_id
                ? customerMap.get(order.customer_id) || "Customer"
                : "Walk-In Customer";
              const items = itemsByOrderId.get(order.id) ?? [];
              const stageIdx = PIPELINE_STAGES.findIndex(
                (s) => s.key === order.order_status
              );
              const nextAction = NEXT_STAGE_MAP[order.order_status];

              return (
                <div
                  key={order.id}
                  onClick={() => setSelectedOrderId(order.id)}
                  className="aurora-glass cursor-pointer rounded-[22px] p-4 transition-all hover:border-sky-400/35 hover:bg-white/[0.06]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-sky-300">
                          {order.invoice_number}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {formatUtcDate(order.sale_date)}
                        </span>
                        {order.tracking_code && (
                          <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-slate-300">
                            {order.tracking_code}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 truncate text-sm font-semibold text-white">
                        {custName}
                      </h3>
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      <GlassBadge
                        tone={
                          order.order_status === "completed"
                            ? "success"
                            : order.order_status === "returned" ||
                                order.order_status === "cancelled"
                              ? "danger"
                              : order.order_status === "shipped"
                                ? "info"
                                : "warning"
                        }
                        dot
                      >
                        {order.order_status}
                      </GlassBadge>
                      <span className="text-sm font-semibold tabular-nums text-white">
                        {formatCurrency(Number(order.grand_total), activeCurrency)}
                      </span>
                    </div>
                  </div>

                  {/* Minimalist 5-Step Progress Track */}
                  {stageIdx >= 0 && (
                    <div className="mt-3.5">
                      <div className="grid grid-cols-5 gap-1.5">
                        {PIPELINE_STAGES.map((st, idx) => {
                          const reached = idx <= stageIdx;
                          return (
                            <div key={st.key} className="space-y-1">
                              <div
                                className={`h-1.5 rounded-full transition-all ${
                                  reached ? "bg-sky-400" : "bg-white/10"
                                }`}
                              />
                              <div
                                className={`truncate text-[10px] ${
                                  reached
                                    ? "font-medium text-sky-200"
                                    : "text-slate-500"
                                }`}
                              >
                                {st.label}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Footer with Items & 1-Tap Stage Advance */}
                  <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-3">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span>{order.channel}</span>
                      <span>·</span>
                      <span>{items.length} line(s)</span>
                      <span>·</span>
                      <span
                        className={
                          order.payment_status === "paid"
                            ? "text-emerald-300"
                            : "text-amber-300"
                        }
                      >
                        {order.payment_status}
                      </span>
                    </div>

                    {nextAction ? (
                      <GlassButton
                        size="sm"
                        variant="secondary"
                        loading={updatingId === order.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleAdvanceStage(order, nextAction.next);
                        }}
                      >
                        {nextAction.cta}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </GlassButton>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Fulfilled
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : filteredInvoices.length === 0 ? (
        <GlassCard className="py-12 text-center">
          <FileText className="mx-auto h-9 w-9 text-slate-500" />
          <p className="mt-3 text-sm font-medium text-white">No documents found</p>
          <p className="mt-1 text-xs text-slate-400">
            Generate a branded Sales Invoice, Proforma Quote, or Credit Note.
          </p>
          <div className="mt-4">
            <GlassButton size="sm" variant="primary" onClick={openNewDocument}>
              <Plus className="h-3.5 w-3.5" />
              Create First Document
            </GlassButton>
          </div>
        </GlassCard>
      ) : (
        <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {filteredInvoices.map((inv) => {
            const lines = itemsByInvoiceId.get(inv.id) ?? [];
            return (
              <div
                key={inv.id}
                onClick={() => setSelectedInvoiceId(inv.id)}
                className="aurora-glass cursor-pointer rounded-[22px] p-4 transition-all hover:border-sky-400/35 hover:bg-white/[0.06]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-sky-300">
                        {inv.invoice_number}
                      </span>
                      <GlassBadge tone="accent">
                        {inv.invoice_type.replace("_", " ")}
                      </GlassBadge>
                    </div>
                    <h3 className="mt-1.5 truncate text-sm font-semibold text-white">
                      {inv.counterparty_name}
                    </h3>
                    <p className="truncate text-[11px] text-slate-400">
                      {inv.counterparty_contact || "Standard billing contact"}
                    </p>
                  </div>

                  <GlassBadge
                    tone={
                      inv.payment_status === "paid"
                        ? "success"
                        : inv.payment_status === "partial"
                          ? "warning"
                          : "danger"
                    }
                    dot
                  >
                    {inv.payment_status}
                  </GlassBadge>
                </div>

                <div className="mt-3 flex items-center justify-between rounded-2xl border border-white/[0.06] bg-white/[0.025] px-3 py-2 text-[11px] text-slate-400">
                  <span>Issued {formatUtcDate(inv.issue_date)}</span>
                  <span>Due {formatUtcDate(inv.due_date)}</span>
                </div>

                <div className="mt-3.5 flex items-center justify-between border-t border-white/[0.07] pt-3">
                  <span className="text-xs text-slate-400">
                    {lines.length} line item(s)
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-base font-semibold tabular-nums text-white">
                      {formatCurrency(Number(inv.total_amount), activeCurrency)}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        downloadInvoicePdf(inv);
                      }}
                      className="rounded-full border border-white/10 bg-white/[0.05] p-1.5 text-slate-300 transition hover:bg-white/15 hover:text-white"
                      aria-label="Download invoice PDF"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Order Detail Slide-Over Drawer */}
      <Drawer
        open={Boolean(selectedOrder)}
        onOpenChange={(open) => !open && setSelectedOrderId(null)}
        title={selectedOrder ? `Order ${selectedOrder.invoice_number}` : ""}
        description={
          selectedOrder
            ? `${selectedOrder.channel} · Placed ${formatUtcDate(selectedOrder.sale_date)}`
            : ""
        }
      >
        {selectedOrder && (() => {
          const items = itemsByOrderId.get(selectedOrder.id) ?? [];
          const custName = selectedOrder.customer_id
            ? customerMap.get(selectedOrder.customer_id) || "Customer"
            : "Walk-In Customer";
          return (
            <div className="space-y-4">
              <div className="aurora-glass-subtle rounded-2xl p-3.5 text-xs">
                <div className="text-slate-400">Recipient / Customer</div>
                <div className="mt-0.5 text-sm font-semibold text-white">
                  {custName}
                </div>
                {selectedOrder.tracking_code && (
                  <div className="mt-1.5 font-mono text-[11px] text-sky-300">
                    Tracking Ref: {selectedOrder.tracking_code}
                  </div>
                )}
                {selectedOrder.notes && (
                  <p className="mt-1.5 text-slate-400">{selectedOrder.notes}</p>
                )}
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Update Fulfillment Stage
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {PIPELINE_STAGES.map((st) => {
                    const active = selectedOrder.order_status === st.key;
                    return (
                      <button
                        key={st.key}
                        type="button"
                        onClick={() => void handleAdvanceStage(selectedOrder, st.key)}
                        className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                          active
                            ? "bg-sky-400 text-slate-950"
                            : "border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]"
                        }`}
                      >
                        {st.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Order Items ({items.length})
                </div>
                {items.map((it) => (
                  <div
                    key={it.id}
                    className="aurora-glass-subtle flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium text-white">
                        {it.product_name_snapshot}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {it.sku_snapshot} · Qty {it.quantity}
                      </div>
                    </div>
                    <div className="font-semibold tabular-nums text-white">
                      {formatCurrency(Number(it.line_total), activeCurrency)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}
      </Drawer>

      {/* Branded Invoice Live Preview Slide-Over Drawer */}
      <Drawer
        open={Boolean(selectedInvoice)}
        onOpenChange={(open) => !open && setSelectedInvoiceId(null)}
        title={selectedInvoice ? selectedInvoice.invoice_number : ""}
        description={
          selectedInvoice
            ? `${selectedInvoice.invoice_type.replace("_", " ").toUpperCase()} · Live Branded Preview`
            : ""
        }
        footer={
          selectedInvoice && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {selectedInvoice.payment_status !== "paid" ? (
                  <GlassButton
                    size="sm"
                    variant="secondary"
                    loading={updatingId === selectedInvoice.id}
                    onClick={() =>
                      void handleInvoicePaymentStatus(selectedInvoice, "paid")
                    }
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    Mark Paid
                  </GlassButton>
                ) : (
                  <GlassButton
                    size="sm"
                    variant="ghost"
                    loading={updatingId === selectedInvoice.id}
                    onClick={() =>
                      void handleInvoicePaymentStatus(selectedInvoice, "unpaid")
                    }
                  >
                    Mark Unpaid
                  </GlassButton>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <GlassButton
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    const url = buildWhatsAppInvoiceUrl({
                      phone: selectedInvoice.counterparty_contact,
                      businessName:
                        biz?.business_name ||
                        activeOrg?.organizationName ||
                        activeWorkspace.name,
                      customerName: selectedInvoice.counterparty_name,
                      invoiceNumber: selectedInvoice.invoice_number,
                      totalAmount: Number(selectedInvoice.total_amount),
                      paidAmount:
                        selectedInvoice.payment_status === "paid"
                          ? Number(selectedInvoice.total_amount)
                          : 0,
                      currency: activeCurrency,
                      dueDate: selectedInvoice.due_date,
                    });
                    window.open(url, "_blank", "noopener,noreferrer");
                  }}
                >
                  <MessageCircle className="h-3.5 w-3.5 text-emerald-400" />
                  WhatsApp
                </GlassButton>
                <GlassButton
                  size="sm"
                  variant="secondary"
                  onClick={() => copyInvoiceSummary(selectedInvoice)}
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </GlassButton>
                <GlassButton
                  size="sm"
                  variant="secondary"
                  onClick={() => window.print()}
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print
                </GlassButton>
                <GlassButton
                  size="sm"
                  variant="primary"
                  onClick={() => downloadInvoicePdf(selectedInvoice)}
                >
                  <Download className="h-3.5 w-3.5" />
                  PDF
                </GlassButton>
              </div>
            </div>
          )
        }
      >
        {selectedInvoice && (() => {
          const lines = itemsByInvoiceId.get(selectedInvoice.id) ?? [];
          return (
            <div className="space-y-4">
              {/* Branded Letterhead Preview Sheet */}
              <div className="rounded-3xl border border-white/15 bg-slate-950/70 p-5 shadow-inner">
                <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
                  <div>
                    <div className="text-sm font-bold tracking-wide text-amber-200">
                      {biz?.business_name ||
                        activeOrg?.organizationName ||
                        activeWorkspace.name}
                    </div>
                    <div className="mt-1 text-[11px] text-slate-400">
                      {biz?.address_line || "Commercial Operations HQ"}
                      {biz?.city ? `, ${biz.city}` : ""}
                    </div>
                    {biz?.contact_email && (
                      <div className="text-[11px] text-slate-500">
                        {biz.contact_email}
                      </div>
                    )}
                  </div>
                  <div className="text-right">
                    <GlassBadge
                      tone={
                        selectedInvoice.payment_status === "paid"
                          ? "success"
                          : selectedInvoice.payment_status === "partial"
                            ? "warning"
                            : "danger"
                      }
                      dot
                    >
                      {selectedInvoice.payment_status.toUpperCase()}
                    </GlassBadge>
                    <div className="mt-1.5 font-mono text-xs font-semibold text-white">
                      {selectedInvoice.invoice_number}
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">
                      Bill To
                    </div>
                    <div className="mt-0.5 font-semibold text-white">
                      {selectedInvoice.counterparty_name}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {selectedInvoice.counterparty_contact || "—"}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">
                      Dates
                    </div>
                    <div className="mt-0.5 text-slate-300">
                      Issued: {formatUtcDate(selectedInvoice.issue_date)}
                    </div>
                    <div className="text-slate-400">
                      Due: {formatUtcDate(selectedInvoice.due_date)}
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-2 border-t border-white/10 pt-3">
                  {lines.map((it) => (
                    <div
                      key={it.id}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium text-white">
                          {it.description}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {it.sku || "—"} · {it.quantity} ×{" "}
                          {formatCurrency(Number(it.unit_price), activeCurrency)}
                        </div>
                      </div>
                      <div className="shrink-0 font-semibold tabular-nums text-white">
                        {formatCurrency(Number(it.line_total), activeCurrency)}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 space-y-1 border-t border-white/10 pt-3 text-xs">
                  <div className="flex justify-between text-slate-400">
                    <span>Subtotal</span>
                    <span className="tabular-nums">
                      {formatCurrency(Number(selectedInvoice.subtotal), activeCurrency)}
                    </span>
                  </div>
                  {Number(selectedInvoice.discount_total) > 0 && (
                    <div className="flex justify-between text-emerald-300">
                      <span>Discount</span>
                      <span className="tabular-nums">
                        −{formatCurrency(Number(selectedInvoice.discount_total), activeCurrency)}
                      </span>
                    </div>
                  )}
                  {Number(selectedInvoice.tax_total) > 0 && (
                    <div className="flex justify-between text-slate-400">
                      <span>Tax / VAT</span>
                      <span className="tabular-nums">
                        {formatCurrency(Number(selectedInvoice.tax_total), activeCurrency)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between pt-1.5 text-sm font-bold text-white">
                    <span>Total Amount</span>
                    <span className="tabular-nums">
                      {formatCurrency(Number(selectedInvoice.total_amount), activeCurrency)}
                    </span>
                  </div>
                </div>

                {selectedInvoice.terms_and_conditions && (
                  <p className="mt-4 border-t border-white/10 pt-3 text-[11px] leading-relaxed text-slate-400">
                    {selectedInvoice.terms_and_conditions}
                  </p>
                )}
              </div>
            </div>
          );
        })()}
      </Drawer>

      {/* Multi-Item Document & Quote Builder Drawer */}
      <Drawer
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Create Branded Document"
        description="Build a multi-line Sales Invoice, Proforma Quote, Purchase Invoice, or Credit Note."
      >
        <form onSubmit={handleGenerateInvoice} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Document Type">
              <GlassSelect
                value={invoiceType}
                onChange={(e) =>
                  setInvoiceType(e.target.value as InvoiceRow["invoice_type"])
                }
                options={[
                  { value: "proforma", label: "Proforma / Quote" },
                  { value: "sales", label: "Sales Invoice" },
                  { value: "purchase", label: "Purchase Invoice" },
                  { value: "credit_note", label: "Credit Note" },
                ]}
              />
            </FormField>
            <FormField label="Payment Status">
              <GlassSelect
                value={docPaymentStatus}
                onChange={(e) =>
                  setDocPaymentStatus(
                    e.target.value as "paid" | "partial" | "unpaid"
                  )
                }
                options={[
                  { value: "unpaid", label: "Unpaid" },
                  { value: "partial", label: "Partial" },
                  { value: "paid", label: "Paid" },
                ]}
              />
            </FormField>
          </div>

          <FormField label="Quick Fill from Customer (Optional)">
            <GlassSelect
              value=""
              onChange={(e) => {
                const found = customerLookup.find((c) => c.id === e.target.value);
                if (found) {
                  setCounterpartyName(found.full_name);
                  setCounterpartyContact(
                    [found.phone, found.email].filter(Boolean).join(" · ")
                  );
                }
              }}
              options={[
                { value: "", label: "Select existing client to auto-fill..." },
                ...customerLookup.map((c) => ({ value: c.id, label: c.full_name })),
              ]}
            />
          </FormField>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Counterparty Name" required>
              <GlassInput
                value={counterpartyName}
                onChange={(e) => setCounterpartyName(e.target.value)}
                placeholder="Client or supplier name"
                required
              />
            </FormField>
            <FormField label="Contact / Phone / Email">
              <GlassInput
                value={counterpartyContact}
                onChange={(e) => setCounterpartyContact(e.target.value)}
                placeholder="+880... or email"
              />
            </FormField>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="Issue Date">
              <GlassInput
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
              />
            </FormField>
            <FormField label="Due Date">
              <GlassInput
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </FormField>
          </div>

          {/* Multi-Line Items */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Line Items ({draftItems.length})
              </span>
              <GlassButton
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  setDraftItems((prev) => [
                    ...prev,
                    {
                      description: "",
                      sku: "",
                      quantity: 1,
                      unitPrice: 0,
                      discount: 0,
                      tax: 0,
                    },
                  ])
                }
              >
                <Plus className="h-3.5 w-3.5" />
                Add Line
              </GlassButton>
            </div>

            {draftItems.map((it, idx) => (
              <div
                key={idx}
                className="aurora-glass-subtle space-y-2 rounded-2xl p-3"
              >
                <div className="flex items-center gap-2">
                  <GlassInput
                    value={it.description}
                    onChange={(e) =>
                      setDraftItems((p) =>
                        p.map((r, i) =>
                          i === idx ? { ...r, description: e.target.value } : r
                        )
                      )
                    }
                    placeholder="Item description"
                    className="h-8 flex-1 text-xs"
                    required
                  />
                  <button
                    type="button"
                    disabled={draftItems.length <= 1}
                    onClick={() =>
                      setDraftItems((p) => p.filter((_, i) => i !== idx))
                    }
                    className="rounded-full p-1 text-rose-400 hover:bg-rose-500/15 disabled:opacity-30"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  <GlassInput
                    value={it.sku}
                    onChange={(e) =>
                      setDraftItems((p) =>
                        p.map((r, i) =>
                          i === idx ? { ...r, sku: e.target.value } : r
                        )
                      )
                    }
                    placeholder="SKU"
                    className="h-8 text-xs"
                  />
                  <GlassInput
                    type="number"
                    min={1}
                    value={it.quantity}
                    onChange={(e) =>
                      setDraftItems((p) =>
                        p.map((r, i) =>
                          i === idx
                            ? { ...r, quantity: Math.max(1, Number(e.target.value) || 1) }
                            : r
                        )
                      )
                    }
                    placeholder="Qty"
                    className="h-8 text-xs"
                  />
                  <GlassInput
                    type="number"
                    min={0}
                    value={it.unitPrice}
                    onChange={(e) =>
                      setDraftItems((p) =>
                        p.map((r, i) =>
                          i === idx
                            ? { ...r, unitPrice: Number(e.target.value) || 0 }
                            : r
                        )
                      )
                    }
                    placeholder="Price"
                    className="h-8 text-xs"
                  />
                  <GlassInput
                    type="number"
                    min={0}
                    value={it.discount}
                    onChange={(e) =>
                      setDraftItems((p) =>
                        p.map((r, i) =>
                          i === idx
                            ? { ...r, discount: Number(e.target.value) || 0 }
                            : r
                        )
                      )
                    }
                    placeholder="Disc"
                    className="h-8 text-xs"
                  />
                </div>
              </div>
            ))}
          </div>

          <FormField label="Terms & Notes">
            <GlassTextarea
              rows={2}
              value={terms}
              onChange={(e) => setTerms(e.target.value)}
            />
          </FormField>

          <div className="rounded-2xl border border-sky-400/25 bg-sky-500/10 px-4 py-3 text-sm font-semibold text-white flex items-center justify-between">
            <span>Document Total</span>
            <span className="tabular-nums">
              {formatCurrency(draftTotals.grandTotal, activeCurrency)}
            </span>
          </div>

          <div className="flex justify-end gap-2">
            <GlassButton
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setCreateOpen(false)}
            >
              Cancel
            </GlassButton>
            <GlassButton type="submit" variant="primary" size="sm" loading={saving}>
              <Sparkles className="h-3.5 w-3.5" />
              Generate Document
            </GlassButton>
          </div>
        </form>
      </Drawer>
    </div>
  );
}

export default function OrdersPage() {
  return (
    <BackendConnectionGuard moduleTitle="Orders & Invoices">
      <OrdersInvoicesWorkspace />
    </BackendConnectionGuard>
  );
}
