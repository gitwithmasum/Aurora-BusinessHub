"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  ArrowUpRight,
  Ban,
  Banknote,
  Barcode,
  Calendar,
  CheckCircle2,
  Copy,
  CreditCard,
  Download,
  FileSpreadsheet,
  LayoutGrid,
  List,
  MessageCircle,
  Minus,
  Plus,
  Printer,
  Receipt,
  RotateCcw,
  Search,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Store,
  Trash2,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { resolveIndustryKey, useWorkspace } from "@/context/WorkspaceContext";
import {
  getSalesCrmSampleForIndustry,
  type SampleSaleItemRow,
  type SampleSaleRow,
} from "@/data/demo/sales-crm-sample";
import { formatCurrency } from "@/lib/utils/format";
import { calculateSaleTotals } from "@/lib/operations/calculations";
import {
  exportDocumentPdf,
  exportRowsToCsv,
  exportRowsToExcel,
} from "@/lib/operations/exports";
import {
  buildWhatsAppInvoiceUrl,
  printThermalReceipt80mm,
} from "@/lib/operations/print-tools";
import { BackendConnectionGuard } from "@/components/operations/BackendConnectionGuard";
import {
  ConfirmDialog,
  DataTable,
  Drawer,
  FilterDropdown,
  FormField,
  GlassBadge,
  GlassButton,
  GlassCard,
  GlassInput,
  GlassSelect,
  GlassSwitch,
  useToast,
} from "@/components/ui";

interface SaleRow {
  id: string;
  customer_id: string | null;
  invoice_number: string;
  sale_date: string;
  channel: string;
  payment_method: string;
  payment_status: string;
  order_status: string;
  subtotal: number;
  discount_total: number;
  tax_total: number;
  grand_total: number;
  paid_amount: number;
  notes?: string;
}

interface SaleItemRow {
  id: string;
  sale_id: string;
  product_name_snapshot: string;
  sku_snapshot: string;
  quantity: number;
  unit_price: number;
  discount_amount: number;
  line_total: number;
}

interface ProductOpt {
  id: string;
  sku: string;
  name: string;
  selling_price: number;
}

interface WarehouseOpt {
  id: string;
  name: string;
}

interface CustomerOpt {
  id: string;
  full_name: string;
}

interface DraftLine {
  product_id: string;
  warehouse_id: string;
  quantity: number;
  unit_price: number;
  discount: number;
  tax: number;
}

type StatusPill = "all" | "paid" | "partial" | "unpaid" | "returned";
type DatePreset = "all" | "7d" | "30d";

const CHANNELS = ["Showroom", "Website", "Facebook Shop", "WhatsApp", "Wholesale"];
const PAYMENT_METHODS = ["Cash", "Card", "bKash", "Bank Transfer"];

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

function SalesWorkspace() {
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
  const [sales, setSales] = React.useState<SaleRow[]>(industrySample.sales);
  const [saleItems, setSaleItems] = React.useState<SaleItemRow[]>(
    industrySample.saleItems
  );
  const [products, setProducts] = React.useState<ProductOpt[]>(
    industrySample.products
  );
  const [warehouses, setWarehouses] = React.useState<WarehouseOpt[]>(
    industrySample.warehouses
  );
  const [customers, setCustomers] = React.useState<CustomerOpt[]>(
    industrySample.customers.map((c) => ({ id: c.id, full_name: c.full_name }))
  );

  // Filters & View State
  const [statusFilter, setStatusFilter] = React.useState<StatusPill>("all");
  const [channelFilter, setChannelFilter] = React.useState<string>("all");
  const [datePreset, setDatePreset] = React.useState<DatePreset>("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [viewMode, setViewMode] = React.useState<"cards" | "ledger">("cards");
  const [selectedSaleId, setSelectedSaleId] = React.useState<string | null>(null);

  // Payment Collection inside Inspector
  const [collectAmount, setCollectAmount] = React.useState<number>(0);
  const [collecting, setCollecting] = React.useState(false);

  // Quick POS Drawer State
  const [posOpen, setPosOpen] = React.useState(false);
  const [posSearch, setPosSearch] = React.useState("");
  const [barcodeInput, setBarcodeInput] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [customerId, setCustomerId] = React.useState("");
  const [saleDate, setSaleDate] = React.useState("2026-12-05");
  const [channel, setChannel] = React.useState("Showroom");
  const [paymentMethod, setPaymentMethod] = React.useState("Card");
  const [paymentStatus, setPaymentStatus] = React.useState<"paid" | "partial" | "unpaid">("paid");
  const [paidAmount, setPaidAmount] = React.useState(0);
  const [saleNotes, setSaleNotes] = React.useState("");
  const [overrideNegative, setOverrideNegative] = React.useState(false);
  const [lines, setLines] = React.useState<DraftLine[]>([]);

  // Cancel / Return confirmation
  const [actionTarget, setActionTarget] = React.useState<{
    sale: SaleRow;
    mode: "cancel" | "return";
  } | null>(null);

  React.useEffect(() => {
    setSaleDate(new Date().toISOString().slice(0, 10));
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("action") === "new") {
        setPosOpen(true);
        window.history.replaceState({}, "", "/sales");
      }
    }
  }, []);

  const applySampleData = React.useCallback(() => {
    setSales(industrySample.sales as SampleSaleRow[]);
    setSaleItems(industrySample.saleItems as SampleSaleItemRow[]);
    setProducts(industrySample.products);
    setWarehouses(industrySample.warehouses);
    setCustomers(
      industrySample.customers.map((c) => ({ id: c.id, full_name: c.full_name }))
    );
    setSelectedSaleId(null);
  }, [industrySample]);

  const loadSales = React.useCallback(async () => {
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
      const res = await fetch(`/api/sales?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        toast({ title: json.error || "Failed to load sales", tone: "error" });
        return;
      }
      const dbSales: SaleRow[] = json.sales ?? [];
      if (dbSales.length === 0 && sampleMode) {
        applySampleData();
      } else {
        setSales(dbSales);
        setSaleItems(json.saleItems ?? []);
        setProducts(json.products ?? []);
        setWarehouses(json.warehouses ?? []);
        setCustomers(json.customers ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [activeOrg, sampleMode, applySampleData, toast]);

  React.useEffect(() => {
    void loadSales();
  }, [loadSales]);

  const isPreviewInteractive = !activeOrg || sampleMode;

  const customerMap = React.useMemo(
    () => new Map(customers.map((c) => [c.id, c.full_name])),
    [customers]
  );

  const itemsBySaleId = React.useMemo(() => {
    const map = new Map<string, SaleItemRow[]>();
    for (const item of saleItems) {
      const arr = map.get(item.sale_id) ?? [];
      arr.push(item);
      map.set(item.sale_id, arr);
    }
    return map;
  }, [saleItems]);

  const selectedSale = React.useMemo(
    () => sales.find((s) => s.id === selectedSaleId) ?? null,
    [sales, selectedSaleId]
  );

  React.useEffect(() => {
    if (selectedSale) {
      const due = Math.max(
        0,
        Number(selectedSale.grand_total) - Number(selectedSale.paid_amount)
      );
      setCollectAmount(due);
    }
  }, [selectedSale]);

  // Filtered Sales
  const filteredSales = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const latestTs = sales.reduce((max, s) => {
      const t = new Date(`${s.sale_date.slice(0, 10)}T00:00:00Z`).getTime();
      return Number.isFinite(t) && t > max ? t : max;
    }, 0);

    return sales.filter((s) => {
      if (statusFilter === "paid" && s.payment_status !== "paid") return false;
      if (statusFilter === "partial" && s.payment_status !== "partial") return false;
      if (statusFilter === "unpaid" && s.payment_status !== "unpaid") return false;
      if (
        statusFilter === "returned" &&
        s.order_status !== "returned" &&
        s.order_status !== "cancelled"
      ) {
        return false;
      }
      if (channelFilter !== "all" && s.channel !== channelFilter) return false;
      if (datePreset !== "all" && latestTs > 0) {
        const ts = new Date(`${s.sale_date.slice(0, 10)}T00:00:00Z`).getTime();
        const days = datePreset === "7d" ? 7 : 30;
        if (latestTs - ts > days * 86400000) return false;
      }
      if (!q) return true;
      const custName = (s.customer_id ? customerMap.get(s.customer_id) : "walk-in") || "";
      const lineMatch = (itemsBySaleId.get(s.id) ?? []).some(
        (it) =>
          it.product_name_snapshot.toLowerCase().includes(q) ||
          it.sku_snapshot.toLowerCase().includes(q)
      );
      return (
        s.invoice_number.toLowerCase().includes(q) ||
        custName.toLowerCase().includes(q) ||
        s.channel.toLowerCase().includes(q) ||
        s.payment_method.toLowerCase().includes(q) ||
        lineMatch
      );
    });
  }, [
    sales,
    statusFilter,
    channelFilter,
    datePreset,
    searchQuery,
    customerMap,
    itemsBySaleId,
  ]);

  // Executive Pulse Metrics
  const pulse = React.useMemo(() => {
    const activeSales = sales.filter(
      (s) => s.order_status !== "cancelled" && s.order_status !== "returned"
    );
    const totalRev = activeSales.reduce((acc, s) => acc + Number(s.grand_total), 0);
    const totalCollected = activeSales.reduce(
      (acc, s) => acc + Number(s.paid_amount),
      0
    );
    const totalDue = Math.max(0, totalRev - totalCollected);
    const collectionRate =
      totalRev > 0 ? Math.min(100, Math.round((totalCollected / totalRev) * 100)) : 100;
    const aov =
      activeSales.length > 0 ? Math.round(totalRev / activeSales.length) : 0;

    const channelTotals = new Map<string, number>();
    for (const s of activeSales) {
      channelTotals.set(
        s.channel,
        (channelTotals.get(s.channel) ?? 0) + Number(s.grand_total)
      );
    }
    const channelRank = Array.from(channelTotals.entries()).sort(
      (a, b) => b[1] - a[1]
    );
    const topChannel = channelRank[0]?.[0] ?? "Showroom";
    const topChannelShare =
      totalRev > 0 && channelRank[0]
        ? Math.round((channelRank[0][1] / totalRev) * 100)
        : 0;

    const counts = {
      all: sales.length,
      paid: sales.filter((s) => s.payment_status === "paid").length,
      partial: sales.filter((s) => s.payment_status === "partial").length,
      unpaid: sales.filter((s) => s.payment_status === "unpaid").length,
      returned: sales.filter(
        (s) => s.order_status === "returned" || s.order_status === "cancelled"
      ).length,
    };

    const unitsSold = activeSales.reduce((acc, s) => {
      const items = itemsBySaleId.get(s.id) ?? [];
      return acc + items.reduce((q, i) => q + Number(i.quantity), 0);
    }, 0);

    return {
      totalRev,
      totalCollected,
      totalDue,
      collectionRate,
      aov,
      activeCount: activeSales.length,
      topChannel,
      topChannelShare,
      channelRank,
      counts,
      unitsSold,
    };
  }, [sales, itemsBySaleId]);

  // POS Cart Helpers
  const posTotals = React.useMemo(
    () =>
      calculateSaleTotals(
        lines.map((l) => ({
          quantity: l.quantity,
          unitPrice: l.unit_price,
          discount: l.discount,
          tax: l.tax,
        }))
      ),
    [lines]
  );

  const openPos = () => {
    setPosSearch("");
    setCustomerId("");
    setChannel("Showroom");
    setPaymentMethod("Card");
    setPaymentStatus("paid");
    setPaidAmount(0);
    setSaleNotes("");
    setOverrideNegative(false);
    if (products[0] && warehouses[0]) {
      setLines([
        {
          product_id: products[0].id,
          warehouse_id: warehouses[0].id,
          quantity: 1,
          unit_price: Number(products[0].selling_price),
          discount: 0,
          tax: 0,
        },
      ]);
    } else {
      setLines([]);
    }
    setPosOpen(true);
  };

  const quickTapProduct = (p: ProductOpt) => {
    const defaultWh = warehouses[0]?.id ?? "";
    setLines((prev) => {
      const existingIdx = prev.findIndex((l) => l.product_id === p.id);
      if (existingIdx >= 0) {
        return prev.map((l, idx) =>
          idx === existingIdx ? { ...l, quantity: l.quantity + 1 } : l
        );
      }
      return [
        ...prev,
        {
          product_id: p.id,
          warehouse_id: defaultWh,
          quantity: 1,
          unit_price: Number(p.selling_price),
          discount: 0,
          tax: 0,
        },
      ];
    });
  };

  const filteredPosProducts = React.useMemo(() => {
    const q = posSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)
    );
  }, [products, posSearch]);

  const handleCompleteSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lines.length === 0) {
      toast({ title: "Add at least one item to complete checkout", tone: "warning" });
      return;
    }
    setSubmitting(true);
    try {
      const resolvedPaid =
        paymentStatus === "paid"
          ? posTotals.grandTotal
          : paymentStatus === "unpaid"
            ? 0
            : Math.min(posTotals.grandTotal, Math.max(0, paidAmount));

      if (isPreviewInteractive) {
        const nextId = `sale-preview-${Date.now()}`;
        const invNum = `POS-${String(Math.floor(1000 + Math.random() * 8999))}`;
        const createdSale: SaleRow = {
          id: nextId,
          customer_id: customerId || null,
          invoice_number: invNum,
          sale_date: saleDate,
          channel,
          payment_method: paymentMethod,
          payment_status: paymentStatus,
          order_status: "completed",
          subtotal: posTotals.subtotal,
          discount_total: posTotals.discountTotal,
          tax_total: posTotals.taxTotal,
          grand_total: posTotals.grandTotal,
          paid_amount: resolvedPaid,
          notes: saleNotes.trim() || "Recorded via Quick POS Studio.",
        };
        const createdItems: SaleItemRow[] = lines.map((l, idx) => {
          const prod = products.find((p) => p.id === l.product_id);
          return {
            id: `si-preview-${Date.now()}-${idx}`,
            sale_id: nextId,
            product_name_snapshot: prod?.name ?? "Catalog Item",
            sku_snapshot: prod?.sku ?? "SKU",
            quantity: l.quantity,
            unit_price: l.unit_price,
            discount_amount: l.discount,
            line_total: Math.max(0, l.quantity * l.unit_price - l.discount + l.tax),
          };
        });
        setSales((prev) => [createdSale, ...prev]);
        setSaleItems((prev) => [...createdItems, ...prev]);
        setPosOpen(false);
        setSelectedSaleId(nextId);
        toast({
          title: `Sale ${invNum} completed (Preview Mode)`,
          description: `Total ${formatCurrency(posTotals.grandTotal, activeCurrency)} recorded.`,
          tone: "success",
        });
        return;
      }

      const res = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId: activeOrg!.organizationId,
          customerId: customerId || null,
          saleDate,
          channel,
          paymentMethod,
          paymentStatus,
          paidAmount: paymentStatus === "partial" ? resolvedPaid : null,
          notes: saleNotes.trim(),
          overrideNegative,
          items: lines,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: json.error || "Sale checkout failed", tone: "error" });
        return;
      }
      toast({
        title: `Sale ${json.completed?.invoice_number || ""} completed`,
        description: "Inventory deducted and invoice generated in PostgreSQL.",
        tone: "success",
      });
      setPosOpen(false);
      await loadSales();
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecordPayment = async () => {
    if (!selectedSale || collectAmount <= 0) return;
    setCollecting(true);
    try {
      const grandTotal = Number(selectedSale.grand_total);
      const nextPaid = Math.min(
        grandTotal,
        Number(selectedSale.paid_amount) + collectAmount
      );
      const nextStatus =
        nextPaid >= grandTotal ? "paid" : nextPaid > 0 ? "partial" : "unpaid";

      if (isPreviewInteractive) {
        setSales((prev) =>
          prev.map((s) =>
            s.id === selectedSale.id
              ? { ...s, paid_amount: nextPaid, payment_status: nextStatus }
              : s
          )
        );
        toast({
          title: "Payment recorded (Preview Mode)",
          description: `${formatCurrency(collectAmount, activeCurrency)} applied to ${selectedSale.invoice_number}.`,
          tone: "success",
        });
        return;
      }

      const res = await fetch("/api/sales", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId: activeOrg!.organizationId,
          saleId: selectedSale.id,
          action: "record_payment",
          amount: collectAmount,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: json.error || "Could not record payment", tone: "error" });
        return;
      }
      toast({
        title: "Payment collected",
        description: `${selectedSale.invoice_number} updated to ${nextStatus.toUpperCase()}.`,
        tone: "success",
      });
      await loadSales();
    } finally {
      setCollecting(false);
    }
  };

  const handleReturnOrCancel = async () => {
    if (!actionTarget) return;
    if (isPreviewInteractive) {
      setSales((prev) =>
        prev.map((s) =>
          s.id === actionTarget.sale.id
            ? {
                ...s,
                order_status:
                  actionTarget.mode === "cancel" ? "cancelled" : "returned",
              }
            : s
        )
      );
      toast({
        title:
          actionTarget.mode === "cancel"
            ? "Sale cancelled (Preview Mode)"
            : "Sale returned (Preview Mode)",
        description: `${actionTarget.sale.invoice_number} status updated.`,
        tone: "success",
      });
      setActionTarget(null);
      return;
    }

    const res = await fetch("/api/sales", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        organizationId: activeOrg!.organizationId,
        saleId: actionTarget.sale.id,
        mode: actionTarget.mode,
        reason: `Operator ${actionTarget.mode} via Sales Studio`,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast({ title: json.error || "Action failed", tone: "error" });
      return;
    }
    toast({
      title: `Sale ${actionTarget.mode === "cancel" ? "cancelled" : "returned"}`,
      description: "Inventory stock reversed automatically.",
      tone: "success",
    });
    setActionTarget(null);
    await loadSales();
  };

  const downloadInvoicePdf = React.useCallback(
    (sale: SaleRow) => {
      const linesForSale = itemsBySaleId.get(sale.id) ?? [];
      const custName = sale.customer_id
        ? customerMap.get(sale.customer_id) || "Customer"
        : "Walk-In Customer";
      exportDocumentPdf({
        title: "SALES RECEIPT & INVOICE",
        subtitle: `Invoice ${sale.invoice_number}`,
        businessName: activeOrg?.organizationName ?? activeWorkspace.name,
        meta: [
          { label: "Customer", value: custName },
          { label: "Sale Date", value: sale.sale_date },
          { label: "Channel", value: sale.channel },
          { label: "Payment", value: `${sale.payment_method} (${sale.payment_status.toUpperCase()})` },
          { label: "Grand Total", value: formatCurrency(Number(sale.grand_total), activeCurrency) },
          { label: "Paid Amount", value: formatCurrency(Number(sale.paid_amount), activeCurrency) },
        ],
        columns: ["SKU", "Item", "Qty", "Unit Price", "Discount", "Line Total"],
        rows: linesForSale.map((it) => [
          it.sku_snapshot,
          it.product_name_snapshot,
          it.quantity,
          formatCurrency(Number(it.unit_price), activeCurrency),
          formatCurrency(Number(it.discount_amount), activeCurrency),
          formatCurrency(Number(it.line_total), activeCurrency),
        ]),
        footerNote: `Thank you for shopping with ${activeOrg?.organizationName ?? activeWorkspace.name}.`,
        filename: `${sale.invoice_number}.pdf`,
      });
    },
    [itemsBySaleId, customerMap, activeOrg, activeWorkspace.name, activeCurrency]
  );

  const copyReceiptSummary = (sale: SaleRow) => {
    const custName = sale.customer_id
      ? customerMap.get(sale.customer_id) || "Customer"
      : "Walk-In Customer";
    const due = Math.max(0, Number(sale.grand_total) - Number(sale.paid_amount));
    const linesText = (itemsBySaleId.get(sale.id) ?? [])
      .map(
        (it) =>
          `• ${it.product_name_snapshot} x${it.quantity} — ${formatCurrency(it.line_total, activeCurrency)}`
      )
      .join("\n");
    const summary = [
      `${activeOrg?.organizationName ?? activeWorkspace.name} — Receipt ${sale.invoice_number}`,
      `Customer: ${custName} | Date: ${sale.sale_date}`,
      linesText,
      `Total: ${formatCurrency(Number(sale.grand_total), activeCurrency)} | Paid: ${formatCurrency(Number(sale.paid_amount), activeCurrency)}${due > 0 ? ` | Due: ${formatCurrency(due, activeCurrency)}` : ""}`,
    ].join("\n");
    void navigator.clipboard?.writeText(summary);
    toast({ title: "Receipt summary copied", description: "Ready to paste in WhatsApp or Messenger.", tone: "info" });
  };

  const printSaleThermal = (sale: SaleRow) => {
    const linesForSale = itemsBySaleId.get(sale.id) ?? [];
    const custName = sale.customer_id
      ? customerMap.get(sale.customer_id) || "Customer"
      : "Walk-In Customer";
    const ok = printThermalReceipt80mm({
      businessName: activeOrg?.organizationName ?? activeWorkspace.name,
      invoiceNumber: sale.invoice_number,
      saleDate: sale.sale_date,
      customerName: custName,
      channel: sale.channel,
      paymentMethod: sale.payment_method,
      paymentStatus: sale.payment_status,
      currency: activeCurrency,
      subtotal: Number(sale.subtotal),
      discountTotal: Number(sale.discount_total),
      taxTotal: Number(sale.tax_total),
      grandTotal: Number(sale.grand_total),
      paidAmount: Number(sale.paid_amount),
      items: linesForSale.map((it) => ({
        name: it.product_name_snapshot,
        sku: it.sku_snapshot,
        quantity: it.quantity,
        unitPrice: Number(it.unit_price),
        discount: Number(it.discount_amount),
        lineTotal: Number(it.line_total),
      })),
    });
    if (!ok) {
      toast({
        title: "Allow pop-ups to print 80mm thermal receipt",
        tone: "warning",
      });
    }
  };

  const shareSaleWhatsApp = (sale: SaleRow) => {
    const custName = sale.customer_id
      ? customerMap.get(sale.customer_id) || "Customer"
      : "Walk-In Customer";
    const url = buildWhatsAppInvoiceUrl({
      businessName: activeOrg?.organizationName ?? activeWorkspace.name,
      customerName: custName,
      invoiceNumber: sale.invoice_number,
      totalAmount: Number(sale.grand_total),
      paidAmount: Number(sale.paid_amount),
      currency: activeCurrency,
    });
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleBarcodeScan = (rawCode: string) => {
    const code = rawCode.trim().toLowerCase();
    if (!code) return;
    const match =
      products.find((p) => p.sku.toLowerCase() === code) ??
      products.find(
        (p) =>
          p.sku.toLowerCase().includes(code) ||
          p.name.toLowerCase().includes(code)
      );
    if (!match) {
      toast({
        title: "SKU / Barcode not found",
        description: `No catalog item matched "${rawCode.trim()}".`,
        tone: "warning",
      });
      return;
    }
    quickTapProduct(match);
    setBarcodeInput("");
    toast({
      title: `Scanned ${match.sku}`,
      description: `Added ${match.name} to POS cart.`,
      tone: "success",
    });
  };

  const columns = React.useMemo<ColumnDef<SaleRow>[]>(
    () => [
      {
        accessorKey: "invoice_number",
        header: "Invoice",
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => setSelectedSaleId(row.original.id)}
            className="text-left"
          >
            <div className="font-mono text-xs font-semibold text-sky-300 hover:underline">
              {row.original.invoice_number}
            </div>
            <div className="text-[11px] text-slate-400">
              {formatUtcDate(row.original.sale_date)}
            </div>
          </button>
        ),
      },
      {
        id: "customer",
        header: "Customer",
        cell: ({ row }) => (
          <div>
            <div className="text-sm font-medium text-white">
              {row.original.customer_id
                ? customerMap.get(row.original.customer_id) || "Customer"
                : "Walk-In"}
            </div>
            <div className="text-[11px] text-slate-400">
              {(itemsBySaleId.get(row.original.id) ?? []).length} item(s) ·{" "}
              {row.original.payment_method}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "channel",
        header: "Channel",
        cell: ({ row }) => <GlassBadge tone="info">{row.original.channel}</GlassBadge>,
      },
      {
        accessorKey: "payment_status",
        header: "Payment",
        cell: ({ row }) => (
          <GlassBadge
            tone={
              row.original.payment_status === "paid"
                ? "success"
                : row.original.payment_status === "partial"
                  ? "warning"
                  : "danger"
            }
            dot
          >
            {row.original.payment_status}
          </GlassBadge>
        ),
      },
      {
        accessorKey: "order_status",
        header: "Order",
        cell: ({ row }) => (
          <GlassBadge
            tone={
              row.original.order_status === "completed"
                ? "success"
                : row.original.order_status === "cancelled" ||
                    row.original.order_status === "returned"
                  ? "danger"
                  : "accent"
            }
          >
            {row.original.order_status}
          </GlassBadge>
        ),
      },
      {
        accessorKey: "grand_total",
        header: "Total",
        cell: ({ row }) => {
          const due = Math.max(
            0,
            Number(row.original.grand_total) - Number(row.original.paid_amount)
          );
          return (
            <div className="tabular-nums">
              <div className="font-semibold text-white">
                {formatCurrency(Number(row.original.grand_total), activeCurrency)}
              </div>
              {due > 0 && (
                <div className="text-[11px] text-amber-300">
                  Due {formatCurrency(due, activeCurrency)}
                </div>
              )}
            </div>
          );
        },
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-1">
            <GlassButton
              size="icon"
              variant="ghost"
              aria-label="Inspect sale"
              onClick={() => setSelectedSaleId(row.original.id)}
            >
              <ArrowUpRight className="h-3.5 w-3.5" />
            </GlassButton>
            <GlassButton
              size="icon"
              variant="ghost"
              aria-label="Download invoice PDF"
              onClick={() => downloadInvoicePdf(row.original)}
            >
              <Download className="h-3.5 w-3.5" />
            </GlassButton>
          </div>
        ),
      },
    ],
    [customerMap, itemsBySaleId, activeCurrency, downloadInvoicePdf]
  );

  const ringCircumference = 2 * Math.PI * 18;
  const ringOffset =
    ringCircumference - (pulse.collectionRate / 100) * ringCircumference;

  return (
    <div className="space-y-5">
      {/* Minimalist iOS Header */}
      <div className="aurora-glass flex flex-col gap-4 rounded-[26px] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
              Sales Register &amp; Quick POS
            </h1>
            <GlassBadge tone={isPreviewInteractive ? "warning" : "success"} dot>
              {isPreviewInteractive ? "Interactive Preview" : "Live PostgreSQL"}
            </GlassBadge>
          </div>
          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
            Minimalist multi-channel checkout, real-time collections, due tracking, and instant receipts.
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
                "aurora-sales-register.csv",
                filteredSales.map((s) => ({
                  invoice: s.invoice_number,
                  date: s.sale_date,
                  customer: s.customer_id ? customerMap.get(s.customer_id) || "" : "Walk-In",
                  channel: s.channel,
                  paymentMethod: s.payment_method,
                  paymentStatus: s.payment_status,
                  orderStatus: s.order_status,
                  total: s.grand_total,
                  paid: s.paid_amount,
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
                "aurora-sales-register.xlsx",
                "Sales Register",
                filteredSales.map((s) => ({
                  Invoice: s.invoice_number,
                  Date: s.sale_date,
                  Customer: s.customer_id ? customerMap.get(s.customer_id) || "" : "Walk-In",
                  Channel: s.channel,
                  Method: s.payment_method,
                  PaymentStatus: s.payment_status,
                  OrderStatus: s.order_status,
                  Total: s.grand_total,
                  Paid: s.paid_amount,
                }))
              )
            }
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Excel
          </GlassButton>
          <GlassButton size="sm" variant="primary" onClick={openPos}>
            <ShoppingCart className="h-3.5 w-3.5" />
            Quick POS Sale
          </GlassButton>
        </div>
      </div>

      {/* 4 Executive Pulse Cards */}
      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="aurora-glass rounded-[22px] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Net Sales Revenue</span>
            <Banknote className="h-4 w-4 text-sky-400" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
            {formatCurrency(pulse.totalRev, activeCurrency)}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {pulse.activeCount} active orders · {pulse.unitsSold} units sold
          </div>
        </div>

        <div className="aurora-glass rounded-[22px] p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Collection Rate
              </div>
              <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
                {pulse.collectionRate}%
              </div>
              <div className="mt-1 text-xs text-emerald-300">
                {pulse.totalDue > 0
                  ? `${formatCurrency(pulse.totalDue, activeCurrency)} due`
                  : "100% settled"}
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
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
              />
            </svg>
          </div>
        </div>

        <div className="aurora-glass rounded-[22px] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Average Order Value</span>
            <Wallet className="h-4 w-4 text-amber-300" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
            {formatCurrency(pulse.aov, activeCurrency)}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Collected {formatCurrency(pulse.totalCollected, activeCurrency)}
          </div>
        </div>

        <div className="aurora-glass rounded-[22px] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Leading Channel</span>
            <Store className="h-4 w-4 text-indigo-300" />
          </div>
          <div className="mt-2 text-2xl font-semibold text-white">
            {pulse.topChannel}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {pulse.topChannelShare}% share of active sales
          </div>
        </div>
      </div>

      {/* Minimalist Two-Row Filter Toolbar (No Clipping on 1280px) */}
      <GlassCard padding="sm" overflow="visible" className="relative z-20 overflow-visible">
        <div className="flex flex-col gap-2.5">
          {/* Row 1: Search, Dropdowns & View Mode */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search invoice, customer, SKU..."
                className="h-9 w-full rounded-full border border-white/10 bg-white/[0.04] pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-sky-400/50 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <FilterDropdown
                label="Channel"
                value={channelFilter}
                icon={<Store className="h-3.5 w-3.5" />}
                options={[
                  { value: "all", label: "All Channels" },
                  ...CHANNELS.map((c) => ({ value: c, label: c })),
                ]}
                onChange={(val) => setChannelFilter(val)}
              />

              <FilterDropdown
                label="Window"
                value={datePreset}
                icon={<Calendar className="h-3.5 w-3.5" />}
                options={[
                  { value: "all", label: "All Dates" },
                  { value: "7d", label: "Last 7 Days" },
                  { value: "30d", label: "Last 30 Days" },
                ]}
                onChange={(val) => setDatePreset(val as DatePreset)}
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

          {/* Row 2: Unclipped Single-Line iOS Status Pills */}
          <div className="max-w-full overflow-x-auto">
            <div className="inline-flex flex-nowrap items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1">
              {(
                [
                  { key: "all", label: "All", count: pulse.counts.all },
                  { key: "paid", label: "Paid", count: pulse.counts.paid },
                  { key: "partial", label: "Partial", count: pulse.counts.partial },
                  { key: "unpaid", label: "Due", count: pulse.counts.unpaid },
                  { key: "returned", label: "Returned", count: pulse.counts.returned },
                ] as { key: StatusPill; label: string; count: number }[]
              ).map((pill) => {
                const active = statusFilter === pill.key;
                return (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={() => setStatusFilter(pill.key)}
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
                      {pill.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Sales Content: Cards or Ledger */}
      {loading ? (
        <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="aurora-glass h-44 animate-pulse rounded-[22px]" />
          ))}
        </div>
      ) : filteredSales.length === 0 ? (
        <GlassCard className="py-12 text-center">
          <Receipt className="mx-auto h-9 w-9 text-slate-500" />
          <p className="mt-3 text-sm font-medium text-white">No matching sales found</p>
          <p className="mt-1 text-xs text-slate-400">
            Adjust your filters or launch Quick POS Sale to record a transaction.
          </p>
          <div className="mt-4">
            <GlassButton size="sm" variant="primary" onClick={openPos}>
              <Plus className="h-3.5 w-3.5" />
              New POS Sale
            </GlassButton>
          </div>
        </GlassCard>
      ) : viewMode === "cards" ? (
        <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {filteredSales.map((sale) => {
            const custName = sale.customer_id
              ? customerMap.get(sale.customer_id) || "Customer"
              : "Walk-In Customer";
            const items = itemsBySaleId.get(sale.id) ?? [];
            const due = Math.max(
              0,
              Number(sale.grand_total) - Number(sale.paid_amount)
            );
            const paidPct =
              Number(sale.grand_total) > 0
                ? Math.min(
                    100,
                    Math.round(
                      (Number(sale.paid_amount) / Number(sale.grand_total)) * 100
                    )
                  )
                : 100;

            return (
              <div
                key={sale.id}
                onClick={() => setSelectedSaleId(sale.id)}
                className="aurora-glass group cursor-pointer rounded-[22px] p-4 transition-all hover:border-sky-400/35 hover:bg-white/[0.06]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-sky-300">
                        {sale.invoice_number}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {formatUtcDate(sale.sale_date)}
                      </span>
                    </div>
                    <h3 className="mt-1 truncate text-sm font-semibold text-white">
                      {custName}
                    </h3>
                  </div>

                  <GlassBadge
                    tone={
                      sale.payment_status === "paid"
                        ? "success"
                        : sale.payment_status === "partial"
                          ? "warning"
                          : "danger"
                    }
                    dot
                  >
                    {sale.payment_status}
                  </GlassBadge>
                </div>

                {/* Line Items Preview */}
                <div className="mt-3 space-y-1 rounded-2xl border border-white/[0.06] bg-white/[0.025] px-3 py-2 text-xs text-slate-300">
                  {items.slice(0, 2).map((it) => (
                    <div key={it.id} className="flex items-center justify-between gap-2">
                      <span className="truncate">
                        {it.product_name_snapshot} × {it.quantity}
                      </span>
                      <span className="shrink-0 tabular-nums text-slate-400">
                        {formatCurrency(Number(it.line_total), activeCurrency)}
                      </span>
                    </div>
                  ))}
                  {items.length > 2 && (
                    <div className="text-[11px] text-slate-500">
                      +{items.length - 2} more item(s)
                    </div>
                  )}
                  {items.length === 0 && (
                    <div className="text-[11px] text-slate-500">
                      Standard order receipt
                    </div>
                  )}
                </div>

                {/* Payment Bar for Partial/Unpaid */}
                {due > 0 && (
                  <div className="mt-3">
                    <div className="mb-1 flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">Collected {paidPct}%</span>
                      <span className="font-medium text-amber-300 tabular-nums">
                        Due {formatCurrency(due, activeCurrency)}
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-amber-400 transition-all"
                        style={{ width: `${paidPct}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Footer */}
                <div className="mt-3.5 flex items-center justify-between border-t border-white/[0.07] pt-3">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[11px] text-slate-300">
                      {sale.channel}
                    </span>
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[11px] text-slate-400">
                      {sale.payment_method}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-base font-semibold tabular-nums text-white">
                      {formatCurrency(Number(sale.grand_total), activeCurrency)}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        downloadInvoicePdf(sale);
                      }}
                      className="rounded-full border border-white/10 bg-white/[0.05] p-1.5 text-slate-300 transition hover:bg-white/15 hover:text-white"
                      aria-label="Download PDF receipt"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <GlassCard>
          <DataTable
            columns={columns}
            data={filteredSales}
            searchPlaceholder="Filter ledger by invoice, channel, status..."
            pageSize={10}
          />
        </GlassCard>
      )}

      {/* Sale Detail Slide-Over Inspector */}
      <Drawer
        open={Boolean(selectedSale)}
        onOpenChange={(open) => !open && setSelectedSaleId(null)}
        title={selectedSale ? `Receipt ${selectedSale.invoice_number}` : ""}
        description={
          selectedSale
            ? `${selectedSale.channel} · ${formatUtcDate(selectedSale.sale_date)} · ${selectedSale.payment_method}`
            : ""
        }
        footer={
          selectedSale && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {selectedSale.order_status !== "cancelled" &&
                  selectedSale.order_status !== "returned" && (
                    <>
                      <GlassButton
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setActionTarget({ sale: selectedSale, mode: "return" })
                        }
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Return
                      </GlassButton>
                      <GlassButton
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setActionTarget({ sale: selectedSale, mode: "cancel" })
                        }
                      >
                        <Ban className="h-3.5 w-3.5 text-rose-400" />
                        Cancel
                      </GlassButton>
                    </>
                  )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <GlassButton
                  size="sm"
                  variant="secondary"
                  onClick={() => shareSaleWhatsApp(selectedSale)}
                >
                  <MessageCircle className="h-3.5 w-3.5 text-emerald-400" />
                  WhatsApp
                </GlassButton>
                <GlassButton
                  size="sm"
                  variant="secondary"
                  onClick={() => printSaleThermal(selectedSale)}
                >
                  <Printer className="h-3.5 w-3.5" />
                  80mm Thermal
                </GlassButton>
                <GlassButton
                  size="sm"
                  variant="secondary"
                  onClick={() => copyReceiptSummary(selectedSale)}
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </GlassButton>
                <GlassButton
                  size="sm"
                  variant="primary"
                  onClick={() => downloadInvoicePdf(selectedSale)}
                >
                  <Download className="h-3.5 w-3.5" />
                  PDF
                </GlassButton>
              </div>
            </div>
          )
        }
      >
        {selectedSale && (() => {
          const items = itemsBySaleId.get(selectedSale.id) ?? [];
          const due = Math.max(
            0,
            Number(selectedSale.grand_total) - Number(selectedSale.paid_amount)
          );
          const custName = selectedSale.customer_id
            ? customerMap.get(selectedSale.customer_id) || "Customer"
            : "Walk-In Customer";

          return (
            <div className="space-y-4">
              {/* Status Badges */}
              <div className="flex flex-wrap items-center gap-2">
                <GlassBadge
                  tone={
                    selectedSale.payment_status === "paid"
                      ? "success"
                      : selectedSale.payment_status === "partial"
                        ? "warning"
                        : "danger"
                  }
                  dot
                >
                  Payment: {selectedSale.payment_status}
                </GlassBadge>
                <GlassBadge
                  tone={
                    selectedSale.order_status === "completed"
                      ? "success"
                      : selectedSale.order_status === "returned" ||
                          selectedSale.order_status === "cancelled"
                        ? "danger"
                        : "accent"
                  }
                >
                  Order: {selectedSale.order_status}
                </GlassBadge>
                <GlassBadge tone="info">{selectedSale.channel}</GlassBadge>
              </div>

              {/* Customer Summary */}
              <div className="aurora-glass-subtle rounded-2xl p-3.5">
                <div className="text-[11px] uppercase tracking-wider text-slate-400">
                  Customer
                </div>
                <div className="mt-0.5 text-sm font-semibold text-white">
                  {custName}
                </div>
                {selectedSale.notes && (
                  <p className="mt-1.5 text-xs text-slate-400">
                    {selectedSale.notes}
                  </p>
                )}
              </div>

              {/* Line Items */}
              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Purchased Items ({items.length})
                </div>
                {items.map((it) => (
                  <div
                    key={it.id}
                    className="aurora-glass-subtle flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium text-white">
                        {it.product_name_snapshot}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        {it.sku_snapshot} · {it.quantity} ×{" "}
                        {formatCurrency(Number(it.unit_price), activeCurrency)}
                        {Number(it.discount_amount) > 0 &&
                          ` (−${formatCurrency(Number(it.discount_amount), activeCurrency)})`}
                      </div>
                    </div>
                    <div className="shrink-0 font-semibold tabular-nums text-white">
                      {formatCurrency(Number(it.line_total), activeCurrency)}
                    </div>
                  </div>
                ))}
              </div>

              {/* Financial Breakdown */}
              <div className="aurora-glass-subtle space-y-1.5 rounded-2xl p-4 text-xs">
                <div className="flex justify-between text-slate-400">
                  <span>Subtotal</span>
                  <span className="tabular-nums">
                    {formatCurrency(Number(selectedSale.subtotal), activeCurrency)}
                  </span>
                </div>
                {Number(selectedSale.discount_total) > 0 && (
                  <div className="flex justify-between text-emerald-300">
                    <span>Discount</span>
                    <span className="tabular-nums">
                      −{formatCurrency(Number(selectedSale.discount_total), activeCurrency)}
                    </span>
                  </div>
                )}
                {Number(selectedSale.tax_total) > 0 && (
                  <div className="flex justify-between text-slate-400">
                    <span>Tax / VAT</span>
                    <span className="tabular-nums">
                      {formatCurrency(Number(selectedSale.tax_total), activeCurrency)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-white/10 pt-2 text-sm font-semibold text-white">
                  <span>Grand Total</span>
                  <span className="tabular-nums">
                    {formatCurrency(Number(selectedSale.grand_total), activeCurrency)}
                  </span>
                </div>
                <div className="flex justify-between text-emerald-300">
                  <span>Paid</span>
                  <span className="tabular-nums">
                    {formatCurrency(Number(selectedSale.paid_amount), activeCurrency)}
                  </span>
                </div>
                {due > 0 && (
                  <div className="flex justify-between font-semibold text-amber-300">
                    <span>Outstanding Due</span>
                    <span className="tabular-nums">
                      {formatCurrency(due, activeCurrency)}
                    </span>
                  </div>
                )}
              </div>

              {/* Quick Due Payment Collection */}
              {due > 0 &&
                selectedSale.order_status !== "cancelled" &&
                selectedSale.order_status !== "returned" && (
                  <div className="rounded-2xl border border-amber-400/25 bg-amber-500/10 p-3.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-amber-200">
                      <CreditCard className="h-3.5 w-3.5" />
                      Collect Outstanding Balance
                    </div>
                    <div className="mt-2.5 flex items-center gap-2">
                      <GlassInput
                        type="number"
                        min={1}
                        max={due}
                        value={collectAmount}
                        onChange={(e) =>
                          setCollectAmount(Number(e.target.value) || 0)
                        }
                        className="h-9 flex-1 text-xs"
                      />
                      <GlassButton
                        size="sm"
                        variant="primary"
                        loading={collecting}
                        onClick={() => void handleRecordPayment()}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Record Payment
                      </GlassButton>
                    </div>
                  </div>
                )}
            </div>
          );
        })()}
      </Drawer>

      {/* Quick POS Checkout Slide-Over Drawer */}
      <Drawer
        open={posOpen}
        onOpenChange={setPosOpen}
        title="Quick POS Checkout"
        description="Tap products to build an instant multi-item bill and generate a receipt."
      >
        {/* USB / Bluetooth Barcode & SKU Scanner Bar (outside form so Enter never submits sale) */}
        <div className="mb-4 rounded-2xl border border-sky-400/20 bg-sky-500/[0.06] p-2.5">
          <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-sky-300">
            <span className="flex items-center gap-1.5">
              <Barcode className="h-3.5 w-3.5" />
              Barcode / SKU Scanner
            </span>
            <span className="text-slate-400">Press Enter to add</span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  e.stopPropagation();
                  handleBarcodeScan(barcodeInput);
                }
              }}
              placeholder="Scan barcode or type SKU (e.g. COM-KEY-75) + Enter..."
              className="h-9 flex-1 rounded-xl border border-white/10 bg-white/[0.05] px-3 font-mono text-xs text-white placeholder:text-slate-500 focus:border-sky-400/50 focus:outline-none"
            />
            <GlassButton
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => handleBarcodeScan(barcodeInput)}
            >
              Add
            </GlassButton>
          </div>
        </div>

        <form onSubmit={handleCompleteSale} className="space-y-4">
          {/* Quick Tap Catalog Shelf */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                1-Tap Product Shelf
              </span>
              <span className="text-[11px] text-slate-500">
                {products.length} catalog SKUs
              </span>
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={posSearch}
                onChange={(e) => setPosSearch(e.target.value)}
                placeholder="Filter product or SKU..."
                className="h-9 w-full rounded-2xl border border-white/10 bg-white/[0.04] pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-sky-400/50 focus:outline-none"
              />
            </div>
            <div className="grid max-h-40 grid-cols-2 gap-2 overflow-y-auto pr-0.5">
              {filteredPosProducts.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => quickTapProduct(p)}
                  className="rounded-2xl border border-white/10 bg-white/[0.03] p-2.5 text-left transition hover:border-sky-400/40 hover:bg-white/[0.07]"
                >
                  <div className="truncate text-xs font-medium text-white">
                    {p.name}
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px]">
                    <span className="font-mono text-slate-500">{p.sku}</span>
                    <span className="font-semibold text-sky-300 tabular-nums">
                      {formatCurrency(Number(p.selling_price), activeCurrency)}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Cart Items */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Active Cart ({lines.length})
              </span>
              {lines.length > 0 && (
                <button
                  type="button"
                  onClick={() => setLines([])}
                  className="text-[11px] text-rose-300 hover:underline"
                >
                  Clear Cart
                </button>
              )}
            </div>

            {lines.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/15 py-5 text-center text-xs text-slate-400">
                <ShoppingBag className="mx-auto mb-1.5 h-5 w-5 text-slate-500" />
                Tap any product above to add it to the bill
              </div>
            ) : (
              <div className="space-y-2">
                {lines.map((line, idx) => {
                  const prod = products.find((p) => p.id === line.product_id);
                  return (
                    <div
                      key={`${line.product_id}-${idx}`}
                      className="aurora-glass-subtle space-y-2 rounded-2xl p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold text-white">
                            {prod?.name ?? "Catalog Product"}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {formatCurrency(line.unit_price, activeCurrency)} / unit
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setLines((p) => p.filter((_, i) => i !== idx))
                          }
                          className="rounded-full p-1 text-rose-400 hover:bg-rose-500/15"
                          aria-label="Remove item"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-1.5 py-1">
                          <button
                            type="button"
                            onClick={() =>
                              setLines((p) =>
                                p.map((r, i) =>
                                  i === idx
                                    ? { ...r, quantity: Math.max(1, r.quantity - 1) }
                                    : r
                                )
                              )
                            }
                            className="rounded p-0.5 text-slate-300 hover:bg-white/10"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="text-xs font-semibold tabular-nums text-white">
                            {line.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setLines((p) =>
                                p.map((r, i) =>
                                  i === idx ? { ...r, quantity: r.quantity + 1 } : r
                                )
                              )
                            }
                            className="rounded p-0.5 text-slate-300 hover:bg-white/10"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <GlassInput
                          type="number"
                          min={0}
                          value={line.unit_price}
                          onChange={(e) =>
                            setLines((p) =>
                              p.map((r, i) =>
                                i === idx
                                  ? { ...r, unit_price: Number(e.target.value) || 0 }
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
                          value={line.discount}
                          onChange={(e) =>
                            setLines((p) =>
                              p.map((r, i) =>
                                i === idx
                                  ? { ...r, discount: Number(e.target.value) || 0 }
                                  : r
                              )
                            )
                          }
                          placeholder="Discount"
                          className="h-8 text-xs"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Customer & Date */}
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Customer">
              <GlassSelect
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                options={[
                  { value: "", label: "Walk-In Customer" },
                  ...customers.map((c) => ({ value: c.id, label: c.full_name })),
                ]}
              />
            </FormField>
            <FormField label="Sale Date">
              <GlassInput
                type="date"
                value={saleDate}
                onChange={(e) => setSaleDate(e.target.value)}
              />
            </FormField>
          </div>

          {/* Channel Pills */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-medium text-slate-400">
              Sales Channel
            </label>
            <div className="flex flex-wrap gap-1.5">
              {CHANNELS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setChannel(c)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    channel === c
                      ? "bg-sky-400 text-slate-950"
                      : "border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Payment Method & Status Pills */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-[11px] font-medium text-slate-400">
                Payment Method
              </label>
              <div className="flex flex-wrap gap-1.5">
                {PAYMENT_METHODS.map((pm) => (
                  <button
                    key={pm}
                    type="button"
                    onClick={() => setPaymentMethod(pm)}
                    className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                      paymentMethod === pm
                        ? "bg-white text-slate-950"
                        : "border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]"
                    }`}
                  >
                    {pm}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-medium text-slate-400">
                Payment Status
              </label>
              <div className="flex flex-wrap gap-1.5">
                {(["paid", "partial", "unpaid"] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setPaymentStatus(st)}
                    className={`rounded-full px-3 py-1 text-xs font-medium capitalize transition ${
                      paymentStatus === st
                        ? "bg-emerald-400 text-slate-950"
                        : "border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {paymentStatus === "partial" && (
            <FormField label={`Paid Amount (${activeCurrency})`}>
              <GlassInput
                type="number"
                min={0}
                max={posTotals.grandTotal}
                value={paidAmount}
                onChange={(e) => setPaidAmount(Number(e.target.value) || 0)}
              />
            </FormField>
          )}

          <FormField label="Order / Receipt Note">
            <GlassInput
              value={saleNotes}
              onChange={(e) => setSaleNotes(e.target.value)}
              placeholder="Optional delivery note or gift instruction..."
            />
          </FormField>

          {!isPreviewInteractive && (
            <GlassSwitch
              checked={overrideNegative}
              onCheckedChange={setOverrideNegative}
              label="Allow negative stock override"
              description="Enable only if physical stock exists outside recorded vault balance."
            />
          )}

          {/* Live Checkout Summary */}
          <div className="rounded-2xl border border-sky-400/25 bg-sky-500/10 p-4">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>Subtotal</span>
              <span className="tabular-nums">
                {formatCurrency(posTotals.subtotal, activeCurrency)}
              </span>
            </div>
            {posTotals.discountTotal > 0 && (
              <div className="mt-1 flex items-center justify-between text-xs text-emerald-300">
                <span>Discount</span>
                <span className="tabular-nums">
                  −{formatCurrency(posTotals.discountTotal, activeCurrency)}
                </span>
              </div>
            )}
            <div className="mt-2 flex items-center justify-between border-t border-white/10 pt-2 text-base font-semibold text-white">
              <span>Total Payable</span>
              <span className="tabular-nums">
                {formatCurrency(posTotals.grandTotal, activeCurrency)}
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <GlassButton
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setPosOpen(false)}
            >
              Cancel
            </GlassButton>
            <GlassButton
              type="submit"
              variant="primary"
              size="sm"
              loading={submitting}
              disabled={lines.length === 0}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Complete Sale
            </GlassButton>
          </div>
        </form>
      </Drawer>

      {/* Cancel / Return Confirm Dialog */}
      <ConfirmDialog
        open={Boolean(actionTarget)}
        onOpenChange={(open) => !open && setActionTarget(null)}
        title={
          actionTarget?.mode === "cancel"
            ? "Cancel Sale & Restock?"
            : "Process Sales Return?"
        }
        description={
          actionTarget
            ? `Invoice ${actionTarget.sale.invoice_number} will be marked ${
                actionTarget.mode === "cancel" ? "cancelled" : "returned"
              } and item quantities restored.`
            : ""
        }
        confirmLabel={
          actionTarget?.mode === "cancel" ? "Cancel Sale" : "Confirm Return"
        }
        tone="danger"
        onConfirm={handleReturnOrCancel}
      />
    </div>
  );
}

export default function SalesPage() {
  return (
    <BackendConnectionGuard moduleTitle="Sales Register & POS">
      <SalesWorkspace />
    </BackendConnectionGuard>
  );
}
