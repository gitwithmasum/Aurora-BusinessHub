"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  Globe,
  LayoutGrid,
  List,
  PackageCheck,
  Plus,
  Search,
  Send,
  Sparkles,
  Trash2,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { resolveIndustryKey, useWorkspace } from "@/context/WorkspaceContext";
import {
  getSupplyLogisticsSampleForIndustry,
  type SamplePoItemRow,
  type SamplePoRow,
} from "@/data/demo/supply-logistics-sample";
import { hasPermission } from "@/lib/auth/rbac";
import { calculatePurchaseOrderTotal } from "@/lib/operations/calculations";
import { formatCurrency } from "@/lib/utils/format";
import { exportDocumentPdf, exportRowsToCsv } from "@/lib/operations/exports";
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

interface PoRow {
  id: string;
  supplier_id: string;
  po_number: string;
  status: string;
  purchase_date: string;
  expected_delivery: string | null;
  currency: string;
  exchange_rate?: number;
  shipping_cost: number;
  additional_costs: number;
  total_amount: number;
  payment_terms: string;
  notes: string;
  incoterm?: string;
}

interface PoItemRow {
  id: string;
  po_id: string;
  product_id: string;
  product_name_snapshot: string;
  sku_snapshot: string;
  quantity_ordered: number;
  quantity_received: number;
  unit_price: number;
}

interface SupplierOpt {
  id: string;
  name: string;
  currency: string;
}

interface ProductOpt {
  id: string;
  sku: string;
  name: string;
  purchase_cost: number;
}

interface WarehouseOpt {
  id: string;
  name: string;
}

interface DraftPoLine {
  productId: string;
  quantity: number;
  unitPrice: number;
}

type PoStatusPill =
  | "all"
  | "draft"
  | "submitted"
  | "approved"
  | "partially_received"
  | "received";

const INCOTERMS = ["EXW", "FOB", "CFR", "CIF", "DDP"];
const FX_PRESETS: Record<string, number> = {
  USD: 120,
  EUR: 129,
  GBP: 152,
  SAR: 32.5,
  AED: 32.7,
  CNY: 16.6,
  BDT: 1,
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

function PurchasesWorkspace() {
  const { activeOrg } = useAuth();
  const { activeWorkspace } = useWorkspace();
  const { toast } = useToast();

  const industryKey = resolveIndustryKey(
    activeOrg?.categorySlug,
    activeWorkspace.industryKey
  );
  const industrySample = React.useMemo(
    () => getSupplyLogisticsSampleForIndustry(industryKey),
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
  const [pos, setPos] = React.useState<PoRow[]>(
    industrySample.purchaseOrders as SamplePoRow[]
  );
  const [poItems, setPoItems] = React.useState<PoItemRow[]>(
    industrySample.poItems as SamplePoItemRow[]
  );
  const [suppliers, setSuppliers] = React.useState<SupplierOpt[]>(
    industrySample.suppliers.map((s) => ({
      id: s.id,
      name: s.name,
      currency: s.currency,
    }))
  );
  const [products, setProducts] = React.useState<ProductOpt[]>(
    industrySample.products
  );
  const [warehouses, setWarehouses] = React.useState<WarehouseOpt[]>(
    industrySample.warehouses
  );

  // Filters & View State
  const [statusPill, setStatusPill] = React.useState<PoStatusPill>("all");
  const [currencyFilter, setCurrencyFilter] = React.useState("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [viewMode, setViewMode] = React.useState<"cards" | "ledger">("cards");

  // Drawers
  const [createOpen, setCreateOpen] = React.useState(false);
  const [receivePoId, setReceivePoId] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  // Create Multi-Line PO State
  const [supplierId, setSupplierId] = React.useState(
    industrySample.suppliers[0]?.id ?? ""
  );
  const [purchaseDate, setPurchaseDate] = React.useState("2026-12-05");
  const [expectedDelivery, setExpectedDelivery] = React.useState("2026-12-18");
  const [currency, setCurrency] = React.useState("USD");
  const [exchangeRate, setExchangeRate] = React.useState(120);
  const [incoterm, setIncoterm] = React.useState("FOB");
  const [shippingCost, setShippingCost] = React.useState(250);
  const [additionalCosts, setAdditionalCosts] = React.useState(50);
  const [paymentTerms, setPaymentTerms] = React.useState("30% Deposit / 70% BL");
  const [notes, setNotes] = React.useState("");
  const [draftLines, setDraftLines] = React.useState<DraftPoLine[]>([]);

  // GRN Receiving State
  const [recvWarehouseId, setRecvWarehouseId] = React.useState(
    industrySample.warehouses[0]?.id ?? ""
  );
  const [recvBatch, setRecvBatch] = React.useState("GRN-BATCH-01");
  const [recvQtyMap, setRecvQtyMap] = React.useState<Record<string, number>>({});

  React.useEffect(() => {
    const today = new Date();
    const eta = new Date(today.getTime() + 12 * 86400000);
    setPurchaseDate(today.toISOString().slice(0, 10));
    setExpectedDelivery(eta.toISOString().slice(0, 10));

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("action") === "new") {
        const reqSku = params.get("sku")?.trim();
        const reqQty = Math.max(1, Number(params.get("qty")) || 20);
        const matchedProd = reqSku
          ? industrySample.products.find(
              (p) => p.sku.toLowerCase() === reqSku.toLowerCase()
            ) ?? industrySample.products[0]
          : industrySample.products[0];
        if (matchedProd) {
          setDraftLines([
            {
              productId: matchedProd.id,
              quantity: reqQty,
              unitPrice: Number(matchedProd.purchase_cost) || 25,
            },
          ]);
        }
        if (reqSku) {
          setNotes(`Replenishment PO triggered from Inventory alert (${reqSku})`);
          toast({
            title: `Reorder PO pre-filled for ${reqSku}`,
            description: `Quantity set to ${reqQty} units. Review supplier and submit.`,
            tone: "info",
          });
        }
        setCreateOpen(true);
        window.history.replaceState({}, "", "/purchases");
      }
    }
  }, [industrySample.products, toast]);

  const canApprove = activeOrg
    ? hasPermission(activeOrg.roleKey, "purchases.write") &&
      ["owner", "admin", "manager"].includes(activeOrg.roleKey)
    : true;

  const applySampleData = React.useCallback(() => {
    setPos(industrySample.purchaseOrders as SamplePoRow[]);
    setPoItems(industrySample.poItems as SamplePoItemRow[]);
    setSuppliers(
      industrySample.suppliers.map((s) => ({
        id: s.id,
        name: s.name,
        currency: s.currency,
      }))
    );
    setProducts(industrySample.products);
    setWarehouses(industrySample.warehouses);
    setSupplierId(industrySample.suppliers[0]?.id ?? "");
    setRecvWarehouseId(industrySample.warehouses[0]?.id ?? "");
    setReceivePoId(null);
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
        `/api/purchase-orders?organizationId=${activeOrg.organizationId}`
      );
      const json = await res.json();
      if (res.ok) {
        const dbPos: PoRow[] = json.purchaseOrders ?? [];
        if (dbPos.length === 0 && sampleMode) {
          applySampleData();
        } else {
          setPos(dbPos);
          setPoItems(json.poItems ?? []);
          setSuppliers(json.suppliers ?? []);
          setProducts(json.products ?? []);
          setWarehouses(json.warehouses ?? []);
          if (json.suppliers?.[0]?.id) {
            setSupplierId((prev) => prev || json.suppliers[0].id);
          }
          if (json.warehouses?.[0]?.id) {
            setRecvWarehouseId((prev) => prev || json.warehouses[0].id);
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

  const supplierMap = React.useMemo(
    () => new Map(suppliers.map((s) => [s.id, s])),
    [suppliers]
  );

  const itemsByPoId = React.useMemo(() => {
    const map = new Map<string, PoItemRow[]>();
    for (const it of poItems) {
      const arr = map.get(it.po_id) ?? [];
      arr.push(it);
      map.set(it.po_id, arr);
    }
    return map;
  }, [poItems]);

  const receivePo = React.useMemo(
    () => pos.find((p) => p.id === receivePoId) ?? null,
    [pos, receivePoId]
  );

  const currencies = React.useMemo(() => {
    const set = new Set<string>();
    for (const p of pos) set.add(p.currency || "USD");
    return Array.from(set).sort();
  }, [pos]);

  // Procurement KPIs
  const stats = React.useMemo(() => {
    const openPos = pos.filter(
      (p) => p.status !== "received" && p.status !== "cancelled"
    );
    const openValueLocal = openPos.reduce((acc, p) => {
      const fx = Number(p.exchange_rate || FX_PRESETS[p.currency] || 1);
      return acc + Number(p.total_amount) * fx;
    }, 0);
    const pendingApprovals = pos.filter(
      (p) => p.status === "draft" || p.status === "submitted"
    ).length;

    const totalOrdered = poItems.reduce(
      (acc, it) => acc + Number(it.quantity_ordered),
      0
    );
    const totalReceived = poItems.reduce(
      (acc, it) => acc + Number(it.quantity_received),
      0
    );
    const recvPct =
      totalOrdered > 0
        ? Math.min(100, Math.round((totalReceived / totalOrdered) * 100))
        : 0;

    const counts: Record<PoStatusPill, number> = {
      all: pos.length,
      draft: pos.filter((p) => p.status === "draft").length,
      submitted: pos.filter((p) => p.status === "submitted").length,
      approved: pos.filter((p) => p.status === "approved").length,
      partially_received: pos.filter((p) => p.status === "partially_received").length,
      received: pos.filter((p) => p.status === "received").length,
    };

    return {
      openValueLocal,
      openCount: openPos.length,
      pendingApprovals,
      totalOrdered,
      totalReceived,
      recvPct,
      counts,
    };
  }, [pos, poItems]);

  const filteredPos = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return pos.filter((p) => {
      if (statusPill !== "all" && p.status !== statusPill) return false;
      if (currencyFilter !== "all" && p.currency !== currencyFilter) return false;
      if (!q) return true;
      const supName = supplierMap.get(p.supplier_id)?.name ?? "";
      const lineMatch = (itemsByPoId.get(p.id) ?? []).some(
        (it) =>
          it.product_name_snapshot.toLowerCase().includes(q) ||
          it.sku_snapshot.toLowerCase().includes(q)
      );
      return (
        p.po_number.toLowerCase().includes(q) ||
        supName.toLowerCase().includes(q) ||
        p.payment_terms.toLowerCase().includes(q) ||
        lineMatch
      );
    });
  }, [pos, statusPill, currencyFilter, searchQuery, supplierMap, itemsByPoId]);

  const draftPoTotal = React.useMemo(
    () =>
      calculatePurchaseOrderTotal({
        items: draftLines.map((l) => ({
          quantity: l.quantity,
          unitPrice: l.unitPrice,
        })),
        shippingCost,
        additionalCosts,
      }),
    [draftLines, shippingCost, additionalCosts]
  );

  const openCreateDrawer = () => {
    const defaultSup = suppliers[0];
    const defaultCur = defaultSup?.currency || "USD";
    setSupplierId(defaultSup?.id ?? "");
    setCurrency(defaultCur);
    setExchangeRate(FX_PRESETS[defaultCur] ?? 120);
    setIncoterm("FOB");
    setShippingCost(250);
    setAdditionalCosts(50);
    setPaymentTerms("30% Deposit / 70% BL");
    setNotes("");
    if (products[0]) {
      setDraftLines([
        {
          productId: products[0].id,
          quantity: 25,
          unitPrice: Number(products[0].purchase_cost || 50),
        },
      ]);
    } else {
      setDraftLines([]);
    }
    setCreateOpen(true);
  };

  const handleCreatePo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierId || draftLines.length === 0) {
      toast({ title: "Select a supplier and add at least one line item", tone: "warning" });
      return;
    }
    setSaving(true);
    try {
      const payloadItems = draftLines
        .map((l) => {
          const prod = products.find((p) => p.id === l.productId);
          if (!prod) return null;
          return {
            productId: prod.id,
            productName: prod.name,
            sku: prod.sku,
            quantity: l.quantity,
            unitPrice: l.unitPrice,
          };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x));

      if (payloadItems.length === 0) return;

      if (isPreviewInteractive) {
        const poId = `po-preview-${Date.now()}`;
        const poNum = `PO-2026-${Math.floor(1000 + Math.random() * 8999)}`;
        const createdPo: PoRow = {
          id: poId,
          supplier_id: supplierId,
          po_number: poNum,
          status: "draft",
          purchase_date: purchaseDate,
          expected_delivery: expectedDelivery || null,
          currency,
          exchange_rate: exchangeRate,
          shipping_cost: shippingCost,
          additional_costs: additionalCosts,
          total_amount: draftPoTotal,
          payment_terms: paymentTerms,
          notes: notes.trim() || `${incoterm} international purchase order.`,
          incoterm,
        };
        const createdItems: PoItemRow[] = payloadItems.map((it, idx) => ({
          id: `poi-preview-${Date.now()}-${idx}`,
          po_id: poId,
          product_id: it.productId,
          product_name_snapshot: it.productName,
          sku_snapshot: it.sku,
          quantity_ordered: it.quantity,
          quantity_received: 0,
          unit_price: it.unitPrice,
        }));
        setPos((prev) => [createdPo, ...prev]);
        setPoItems((prev) => [...createdItems, ...prev]);
        setCreateOpen(false);
        toast({
          title: `${poNum} created as Draft (Preview Mode)`,
          tone: "success",
        });
        return;
      }

      const res = await fetch("/api/purchase-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId: activeOrg!.organizationId,
          supplierId,
          purchaseDate,
          expectedDelivery: expectedDelivery || null,
          currency,
          exchangeRate,
          shippingCost,
          additionalCosts,
          paymentTerms,
          notes: `${incoterm ? `[${incoterm}] ` : ""}${notes}`.trim(),
          items: payloadItems,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: json.error || "PO creation failed", tone: "error" });
        return;
      }
      toast({
        title: `Purchase Order ${json.purchaseOrder?.po_number || ""} created`,
        tone: "success",
      });
      setCreateOpen(false);
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleTransition = async (po: PoRow, nextStatus: string) => {
    if (isPreviewInteractive) {
      setPos((prev) =>
        prev.map((p) => (p.id === po.id ? { ...p, status: nextStatus } : p))
      );
      toast({
        title: `${po.po_number} → ${nextStatus.toUpperCase()}`,
        tone: "success",
      });
      return;
    }

    const res = await fetch("/api/purchase-orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "status",
        organizationId: activeOrg!.organizationId,
        poId: po.id,
        nextStatus,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast({ title: json.error || "Status update failed", tone: "error" });
      return;
    }
    toast({ title: `PO moved to ${nextStatus}`, tone: "success" });
    await loadData();
  };

  const openReceiveDrawer = (po: PoRow) => {
    const lines = itemsByPoId.get(po.id) ?? [];
    const map: Record<string, number> = {};
    for (const l of lines) {
      map[l.id] = Math.max(0, Number(l.quantity_ordered) - Number(l.quantity_received));
    }
    setRecvQtyMap(map);
    setRecvBatch(`GRN-${po.po_number.slice(-4)}`);
    setReceivePoId(po.id);
  };

  const handleReceiveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!receivePo) return;
    const lines = (itemsByPoId.get(receivePo.id) ?? [])
      .map((l) => ({
        po_item_id: l.id,
        quantity: Number(recvQtyMap[l.id] || 0),
        batch_number: recvBatch || "DEFAULT",
      }))
      .filter((x) => x.quantity > 0);

    if (lines.length === 0) {
      toast({ title: "Enter at least one quantity to receive", tone: "warning" });
      return;
    }

    setSaving(true);
    try {
      if (isPreviewInteractive) {
        const updatedItems = poItems.map((it) => {
          const match = lines.find((l) => l.po_item_id === it.id);
          if (!match) return it;
          return {
            ...it,
            quantity_received: Math.min(
              it.quantity_ordered,
              it.quantity_received + match.quantity
            ),
          };
        });
        const poLinesAfter = updatedItems.filter((it) => it.po_id === receivePo.id);
        const allReceived = poLinesAfter.every(
          (it) => it.quantity_received >= it.quantity_ordered
        );
        setPoItems(updatedItems);
        setPos((prev) =>
          prev.map((p) =>
            p.id === receivePo.id
              ? { ...p, status: allReceived ? "received" : "partially_received" }
              : p
          )
        );
        setReceivePoId(null);
        toast({
          title: `GRN posted for ${receivePo.po_number} (Preview Mode)`,
          description: allReceived
            ? "All ordered units received into storage vault."
            : "Partial stock received; remaining units stay open.",
          tone: "success",
        });
        return;
      }

      const res = await fetch("/api/purchase-orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "receive",
          organizationId: activeOrg!.organizationId,
          poId: receivePo.id,
          warehouseId: recvWarehouseId,
          additionalCosts: 0,
          notes: `GRN received batch ${recvBatch}`,
          items: lines,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: json.error || "Receiving failed", tone: "error" });
        return;
      }
      toast({
        title: `Stock received for ${receivePo.po_number}`,
        description: "Inventory ledger and weighted landed costs updated.",
        tone: "success",
      });
      setReceivePoId(null);
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const downloadPoPdf = React.useCallback(
    (po: PoRow) => {
      const sup = supplierMap.get(po.supplier_id);
      const lines = itemsByPoId.get(po.id) ?? [];
      exportDocumentPdf({
        title: "INTERNATIONAL PURCHASE ORDER",
        subtitle: `${po.po_number} (${po.status.replace("_", " ").toUpperCase()})`,
        businessName: activeOrg?.organizationName ?? activeWorkspace.name,
        meta: [
          { label: "Vendor", value: sup?.name || "Supplier" },
          { label: "PO Date", value: po.purchase_date },
          { label: "Expected ETA", value: po.expected_delivery || "TBD" },
          { label: "Currency / Terms", value: `${po.currency} · ${po.payment_terms || "Standard"}` },
          { label: "Total PO Value", value: `${po.currency} ${Number(po.total_amount).toLocaleString()}` },
        ],
        columns: ["SKU", "Item Description", "Ordered", "Received", "Unit Price", "Subtotal"],
        rows: lines.map((it) => [
          it.sku_snapshot,
          it.product_name_snapshot,
          it.quantity_ordered,
          it.quantity_received,
          `${po.currency} ${it.unit_price}`,
          `${po.currency} ${(it.quantity_ordered * it.unit_price).toLocaleString()}`,
        ]),
        footerNote: po.notes || "Please cite PO number on commercial invoice and packing list.",
        filename: `${po.po_number}.pdf`,
      });
    },
    [supplierMap, itemsByPoId, activeOrg, activeWorkspace.name]
  );

  const columns = React.useMemo<ColumnDef<PoRow>[]>(
    () => [
      {
        accessorKey: "po_number",
        header: "PO Number",
        cell: ({ row }) => (
          <div>
            <div className="font-mono text-xs font-semibold text-sky-300">
              {row.original.po_number}
            </div>
            <div className="text-[11px] text-slate-400">
              {formatUtcDate(row.original.purchase_date)}
            </div>
          </div>
        ),
      },
      {
        id: "supplier",
        header: "Supplier",
        cell: ({ row }) => (
          <div className="text-sm font-medium text-white">
            {supplierMap.get(row.original.supplier_id)?.name || "Supplier"}
          </div>
        ),
      },
      {
        accessorKey: "status",
        header: "Stage",
        cell: ({ row }) => (
          <GlassBadge
            tone={
              row.original.status === "received"
                ? "success"
                : row.original.status === "approved" ||
                    row.original.status === "partially_received"
                  ? "info"
                  : row.original.status === "submitted"
                    ? "warning"
                    : "neutral"
            }
            dot
          >
            {row.original.status.replace("_", " ")}
          </GlassBadge>
        ),
      },
      {
        accessorKey: "total_amount",
        header: "PO Total",
        cell: ({ row }) => (
          <span className="font-semibold tabular-nums text-white">
            {row.original.currency} {Number(row.original.total_amount).toLocaleString()}
          </span>
        ),
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-1.5">
            {row.original.status === "draft" && (
              <GlassButton
                size="sm"
                variant="secondary"
                onClick={() => void handleTransition(row.original, "submitted")}
              >
                Submit
              </GlassButton>
            )}
            {row.original.status === "submitted" && canApprove && (
              <GlassButton
                size="sm"
                variant="primary"
                onClick={() => void handleTransition(row.original, "approved")}
              >
                Approve
              </GlassButton>
            )}
            {(row.original.status === "approved" ||
              row.original.status === "partially_received") && (
              <GlassButton
                size="sm"
                variant="primary"
                onClick={() => openReceiveDrawer(row.original)}
              >
                Receive
              </GlassButton>
            )}
            <GlassButton
              size="icon"
              variant="ghost"
              aria-label="Download PO PDF"
              onClick={() => downloadPoPdf(row.original)}
            >
              <Download className="h-3.5 w-3.5" />
            </GlassButton>
          </div>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [supplierMap, canApprove, downloadPoPdf]
  );

  const ringCirc = 2 * Math.PI * 18;
  const ringOffset = ringCirc - (stats.recvPct / 100) * ringCirc;

  return (
    <div className="space-y-5">
      {/* Minimalist iOS Header */}
      <div className="aurora-glass flex flex-col gap-4 rounded-[26px] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
              Procurement &amp; Goods Receiving
            </h1>
            <GlassBadge tone={isPreviewInteractive ? "warning" : "success"} dot>
              {isPreviewInteractive ? "Interactive Preview" : "Live PostgreSQL"}
            </GlassBadge>
          </div>
          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
            Multi-currency Purchase Orders, approval workflow, Incoterms, and partial/full GRN warehouse receiving.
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
                "aurora-purchase-orders.csv",
                filteredPos.map((p) => ({
                  poNumber: p.po_number,
                  supplier: supplierMap.get(p.supplier_id)?.name || "",
                  status: p.status,
                  date: p.purchase_date,
                  eta: p.expected_delivery || "",
                  currency: p.currency,
                  total: p.total_amount,
                  terms: p.payment_terms,
                }))
              )
            }
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </GlassButton>
          <GlassButton size="sm" variant="primary" onClick={openCreateDrawer}>
            <Plus className="h-3.5 w-3.5" />
            New Purchase Order
          </GlassButton>
        </div>
      </div>

      {/* 4 Procurement KPIs */}
      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="aurora-glass rounded-[22px] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Open PO Pipeline</span>
            <Wallet className="h-4 w-4 text-sky-400" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
            {formatCurrency(Math.round(stats.openValueLocal), activeCurrency)}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {stats.openCount} active procurement order(s)
          </div>
        </div>

        <div className="aurora-glass rounded-[22px] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Awaiting Approval</span>
            <Clock className="h-4 w-4 text-amber-300" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
            {stats.pendingApprovals}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Draft &amp; submitted POs in queue
          </div>
        </div>

        <div className="aurora-glass rounded-[22px] p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                GRN Receiving Rate
              </div>
              <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
                {stats.recvPct}%
              </div>
              <div className="mt-1 text-xs text-emerald-300">
                {stats.totalReceived} / {stats.totalOrdered} units received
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
                stroke="rgb(56, 189, 248)"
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
            <span>Trade Currencies</span>
            <Globe className="h-4 w-4 text-indigo-300" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
            {currencies.length}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {currencies.join(" · ") || "Multi-FX ready"}
          </div>
        </div>
      </div>

      {/* Two-Row Unclipped Toolbar */}
      <GlassCard padding="sm" overflow="visible" className="relative z-20 overflow-visible">
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search PO #, vendor, SKU, terms..."
                className="h-9 w-full rounded-full border border-white/10 bg-white/[0.04] pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-sky-400/50 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <FilterDropdown
                label="Currency"
                value={currencyFilter}
                icon={<Globe className="h-3.5 w-3.5" />}
                options={[
                  { value: "all", label: "All Currencies" },
                  ...currencies.map((c) => ({ value: c, label: c })),
                ]}
                onChange={(val) => setCurrencyFilter(val)}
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
                  { key: "draft", label: "Draft" },
                  { key: "submitted", label: "Submitted" },
                  { key: "approved", label: "Approved" },
                  { key: "partially_received", label: "Partial" },
                  { key: "received", label: "Received" },
                ] as { key: PoStatusPill; label: string }[]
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

      {/* PO Cards or Ledger */}
      {loading ? (
        <div className="grid gap-3.5 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="aurora-glass h-48 animate-pulse rounded-[22px]" />
          ))}
        </div>
      ) : filteredPos.length === 0 ? (
        <GlassCard className="py-12 text-center">
          <ClipboardCheck className="mx-auto h-9 w-9 text-slate-500" />
          <p className="mt-3 text-sm font-medium text-white">No purchase orders match</p>
          <p className="mt-1 text-xs text-slate-400">
            Create a multi-currency Purchase Order for your domestic or international suppliers.
          </p>
          <div className="mt-4">
            <GlassButton size="sm" variant="primary" onClick={openCreateDrawer}>
              <Plus className="h-3.5 w-3.5" />
              New Purchase Order
            </GlassButton>
          </div>
        </GlassCard>
      ) : viewMode === "cards" ? (
        <div className="grid gap-3.5 md:grid-cols-2">
          {filteredPos.map((po) => {
            const sup = supplierMap.get(po.supplier_id);
            const lines = itemsByPoId.get(po.id) ?? [];
            const ordered = lines.reduce((s, l) => s + Number(l.quantity_ordered), 0);
            const received = lines.reduce((s, l) => s + Number(l.quantity_received), 0);
            const pct = ordered > 0 ? Math.min(100, Math.round((received / ordered) * 100)) : 0;
            const fx = Number(po.exchange_rate || FX_PRESETS[po.currency] || 1);
            const localEst = Math.round(Number(po.total_amount) * fx);

            return (
              <div
                key={po.id}
                className="aurora-glass rounded-[22px] p-4 transition-all hover:border-sky-400/35"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="shrink-0 whitespace-nowrap font-mono text-xs font-semibold text-sky-300">
                        {po.po_number}
                      </span>
                      {po.incoterm && (
                        <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                          {po.incoterm}
                        </span>
                      )}
                      <span className="text-[11px] text-slate-500">
                        ETA {formatUtcDate(po.expected_delivery)}
                      </span>
                    </div>
                    <h3 className="mt-1 truncate text-sm font-semibold text-white">
                      {sup?.name || "Vendor"}
                    </h3>
                  </div>

                  <GlassBadge
                    tone={
                      po.status === "received"
                        ? "success"
                        : po.status === "approved" ||
                            po.status === "partially_received"
                          ? "info"
                          : po.status === "submitted"
                            ? "warning"
                            : "neutral"
                    }
                    dot
                  >
                    {po.status.replace("_", " ")}
                  </GlassBadge>
                </div>

                {/* Line Preview */}
                <div className="mt-3 space-y-1 rounded-2xl border border-white/[0.06] bg-white/[0.025] px-3 py-2 text-xs text-slate-300">
                  {lines.slice(0, 2).map((l) => (
                    <div key={l.id} className="flex items-center justify-between gap-2">
                      <span className="truncate">
                        {l.product_name_snapshot} × {l.quantity_ordered}
                      </span>
                      <span className="shrink-0 tabular-nums text-slate-400">
                        {po.currency} {(l.quantity_ordered * l.unit_price).toLocaleString()}
                      </span>
                    </div>
                  ))}
                  {lines.length > 2 && (
                    <div className="text-[11px] text-slate-500">
                      +{lines.length - 2} more line(s)
                    </div>
                  )}
                </div>

                {/* Goods Receiving Progress */}
                <div className="mt-3">
                  <div className="mb-1 flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">
                      Goods Receipt ({received}/{ordered} units)
                    </span>
                    <span className="font-semibold tabular-nums text-sky-300">
                      {pct}%
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div
                      className={`h-full rounded-full transition-all ${
                        pct === 100 ? "bg-emerald-400" : "bg-sky-400"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {/* Footer & Lifecycle Controls */}
                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-3">
                  <div>
                    <div className="text-sm font-semibold tabular-nums text-white">
                      {po.currency} {Number(po.total_amount).toLocaleString()}
                    </div>
                    {po.currency !== activeCurrency && (
                      <div className="text-[11px] tabular-nums text-slate-400">
                        ≈ {formatCurrency(localEst, activeCurrency)}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {po.status === "draft" && (
                      <GlassButton
                        size="sm"
                        variant="secondary"
                        onClick={() => void handleTransition(po, "submitted")}
                      >
                        <Send className="h-3.5 w-3.5" />
                        Submit
                      </GlassButton>
                    )}
                    {po.status === "submitted" && canApprove && (
                      <GlassButton
                        size="sm"
                        variant="primary"
                        onClick={() => void handleTransition(po, "approved")}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Approve
                      </GlassButton>
                    )}
                    {(po.status === "approved" ||
                      po.status === "partially_received") && (
                      <GlassButton
                        size="sm"
                        variant="primary"
                        onClick={() => openReceiveDrawer(po)}
                      >
                        <PackageCheck className="h-3.5 w-3.5" />
                        Receive (GRN)
                      </GlassButton>
                    )}
                    <GlassButton
                      size="icon"
                      variant="ghost"
                      aria-label="Download PO PDF"
                      onClick={() => downloadPoPdf(po)}
                    >
                      <Download className="h-3.5 w-3.5" />
                    </GlassButton>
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
            data={filteredPos}
            searchPlaceholder="Filter purchase orders..."
            pageSize={10}
          />
        </GlassCard>
      )}

      {/* Multi-Line Purchase Order Builder Drawer */}
      <Drawer
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="New International Purchase Order"
        description="Configure vendor, trade currency, Incoterms, and multi-line replenishment quantities."
      >
        <form onSubmit={handleCreatePo} className="space-y-4">
          <FormField label="Supplier / Vendor" required>
            <GlassSelect
              value={supplierId}
              onChange={(e) => {
                setSupplierId(e.target.value);
                const found = supplierMap.get(e.target.value);
                if (found?.currency) {
                  setCurrency(found.currency);
                  setExchangeRate(FX_PRESETS[found.currency] ?? 120);
                }
              }}
              options={suppliers.map((s) => ({
                value: s.id,
                label: `${s.name} (${s.currency})`,
              }))}
            />
          </FormField>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="PO Date">
              <GlassInput
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
              />
            </FormField>
            <FormField label="Expected Delivery (ETA)">
              <GlassInput
                type="date"
                value={expectedDelivery}
                onChange={(e) => setExpectedDelivery(e.target.value)}
              />
            </FormField>
            <FormField label="Currency">
              <GlassSelect
                value={currency}
                onChange={(e) => {
                  setCurrency(e.target.value);
                  setExchangeRate(FX_PRESETS[e.target.value] ?? 120);
                }}
                options={Object.keys(FX_PRESETS).map((cur) => ({
                  value: cur,
                  label: cur,
                }))}
              />
            </FormField>
            <FormField label={`FX Rate (1 ${currency} → ${activeCurrency})`}>
              <GlassInput
                type="number"
                step="0.01"
                min={0.01}
                value={exchangeRate}
                onChange={(e) => setExchangeRate(Number(e.target.value) || 1)}
              />
            </FormField>
          </div>

          {/* Incoterms Pills */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-medium text-slate-400">
              Incoterms 2020
            </label>
            <div className="flex flex-wrap gap-1.5">
              {INCOTERMS.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => setIncoterm(term)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    incoterm === term
                      ? "bg-sky-400 text-slate-950"
                      : "border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]"
                  }`}
                >
                  {term}
                </button>
              ))}
            </div>
          </div>

          {/* Multi-Line Items */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Order Line Items ({draftLines.length})
              </span>
              <GlassButton
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => {
                  const first = products[0];
                  if (!first) return;
                  setDraftLines((prev) => [
                    ...prev,
                    {
                      productId: first.id,
                      quantity: 10,
                      unitPrice: Number(first.purchase_cost || 0),
                    },
                  ]);
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                Add Line
              </GlassButton>
            </div>

            {draftLines.map((line, idx) => (
              <div
                key={idx}
                className="aurora-glass-subtle space-y-2 rounded-2xl p-3"
              >
                <div className="flex items-center gap-2">
                  <div className="flex-1">
                    <GlassSelect
                      value={line.productId}
                      onChange={(e) => {
                        const prod = products.find((p) => p.id === e.target.value);
                        setDraftLines((prev) =>
                          prev.map((r, i) =>
                            i === idx
                              ? {
                                  ...r,
                                  productId: e.target.value,
                                  unitPrice: prod
                                    ? Number(prod.purchase_cost)
                                    : r.unitPrice,
                                }
                              : r
                          )
                        );
                      }}
                      options={products.map((p) => ({
                        value: p.id,
                        label: `${p.name} (${p.sku})`,
                      }))}
                    />
                  </div>
                  <button
                    type="button"
                    disabled={draftLines.length <= 1}
                    onClick={() =>
                      setDraftLines((p) => p.filter((_, i) => i !== idx))
                    }
                    className="rounded-full p-1 text-rose-400 hover:bg-rose-500/15 disabled:opacity-30"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <FormField label="Quantity">
                    <GlassInput
                      type="number"
                      min={1}
                      value={line.quantity}
                      onChange={(e) =>
                        setDraftLines((p) =>
                          p.map((r, i) =>
                            i === idx
                              ? { ...r, quantity: Math.max(1, Number(e.target.value) || 1) }
                              : r
                          )
                        )
                      }
                      className="h-8 text-xs"
                    />
                  </FormField>
                  <FormField label={`Unit Cost (${currency})`}>
                    <GlassInput
                      type="number"
                      min={0}
                      step="0.01"
                      value={line.unitPrice}
                      onChange={(e) =>
                        setDraftLines((p) =>
                          p.map((r, i) =>
                            i === idx
                              ? { ...r, unitPrice: Number(e.target.value) || 0 }
                              : r
                          )
                        )
                      }
                      className="h-8 text-xs"
                    />
                  </FormField>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <FormField label={`Freight (${currency})`}>
              <GlassInput
                type="number"
                min={0}
                value={shippingCost}
                onChange={(e) => setShippingCost(Number(e.target.value) || 0)}
              />
            </FormField>
            <FormField label={`Additional Costs (${currency})`}>
              <GlassInput
                type="number"
                min={0}
                value={additionalCosts}
                onChange={(e) => setAdditionalCosts(Number(e.target.value) || 0)}
              />
            </FormField>
          </div>

          <FormField label="Payment Terms">
            <GlassInput
              value={paymentTerms}
              onChange={(e) => setPaymentTerms(e.target.value)}
              placeholder="30% Deposit / 70% BL, LC at Sight, Net 30..."
            />
          </FormField>

          <FormField label="Procurement Notes">
            <GlassTextarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Packing, labeling, or inspection instructions..."
            />
          </FormField>

          <div className="rounded-2xl border border-sky-400/25 bg-sky-500/10 p-4 text-xs">
            <div className="flex items-center justify-between text-sm font-semibold text-white">
              <span>PO Total ({currency})</span>
              <span className="tabular-nums">
                {currency} {draftPoTotal.toLocaleString()}
              </span>
            </div>
            {currency !== activeCurrency && (
              <div className="mt-1 flex items-center justify-between text-slate-300">
                <span>Estimated Local Value</span>
                <span className="tabular-nums">
                  ≈ {formatCurrency(Math.round(draftPoTotal * exchangeRate), activeCurrency)}
                </span>
              </div>
            )}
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
              Create Draft PO
            </GlassButton>
          </div>
        </form>
      </Drawer>

      {/* Goods Receipt Note (GRN) Drawer */}
      <Drawer
        open={Boolean(receivePo)}
        onOpenChange={(open) => !open && setReceivePoId(null)}
        title={receivePo ? `Receive Goods — ${receivePo.po_number}` : ""}
        description="Post partial or full warehouse goods receipt and update landed stock batches."
      >
        {receivePo && (
          <form onSubmit={handleReceiveSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Destination Warehouse">
                <GlassSelect
                  value={recvWarehouseId}
                  onChange={(e) => setRecvWarehouseId(e.target.value)}
                  options={warehouses.map((w) => ({
                    value: w.id,
                    label: w.name,
                  }))}
                />
              </FormField>
              <FormField label="Batch / Lot Number">
                <GlassInput
                  value={recvBatch}
                  onChange={(e) => setRecvBatch(e.target.value)}
                  required
                />
              </FormField>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Received Quantities
              </div>
              {(itemsByPoId.get(receivePo.id) ?? []).map((it) => {
                const remaining = Math.max(
                  0,
                  Number(it.quantity_ordered) - Number(it.quantity_received)
                );
                return (
                  <div
                    key={it.id}
                    className="aurora-glass-subtle flex items-center justify-between gap-3 rounded-2xl p-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium text-white">
                        {it.product_name_snapshot}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {it.sku_snapshot} · Remaining: {remaining} of{" "}
                        {it.quantity_ordered}
                      </div>
                    </div>
                    <GlassInput
                      type="number"
                      min={0}
                      max={remaining}
                      value={recvQtyMap[it.id] ?? 0}
                      onChange={(e) =>
                        setRecvQtyMap((prev) => ({
                          ...prev,
                          [it.id]: Number(e.target.value) || 0,
                        }))
                      }
                      className="h-8 w-20 text-xs"
                    />
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <GlassButton
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setReceivePoId(null)}
              >
                Cancel
              </GlassButton>
              <GlassButton
                type="submit"
                variant="primary"
                size="sm"
                loading={saving}
              >
                <PackageCheck className="h-3.5 w-3.5" />
                Post Goods Receipt
              </GlassButton>
            </div>
          </form>
        )}
      </Drawer>
    </div>
  );
}

export default function PurchasesPage() {
  return (
    <BackendConnectionGuard moduleTitle="Procurement & POs">
      <PurchasesWorkspace />
    </BackendConnectionGuard>
  );
}
