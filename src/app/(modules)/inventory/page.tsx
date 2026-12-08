"use client";

import * as React from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Box,
  CalendarClock,
  CheckCircle2,
  Download,
  History,
  LayoutGrid,
  List,
  PackageCheck,
  Plus,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Upload,
  Warehouse,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { resolveIndustryKey, useWorkspace } from "@/context/WorkspaceContext";
import { cn } from "@/lib/utils/cn";
import { formatCurrency } from "@/lib/utils/format";
import {
  exportRowsToCsv,
  exportRowsToExcel,
  parseSpreadsheetFile,
} from "@/lib/operations/exports";
import type {
  InventoryRow,
  MovementRow,
  ProductSummary,
  WarehouseRow,
} from "@/data/demo/inventory-sample";
import { getInventorySampleForIndustry } from "@/data/demo/industry-profiles";
import { BackendConnectionGuard } from "@/components/operations/BackendConnectionGuard";
import {
  DataTable,
  Drawer,
  FormField,
  GlassBadge,
  GlassButton,
  GlassDialog,
  GlassInput,
  GlassSelect,
  GlassSwitch,
  PageHeader,
  useToast,
} from "@/components/ui";

type StockStatusFilter = "all" | "healthy" | "low" | "out" | "expiring";

interface EnrichedInventoryRow extends InventoryRow {
  sku: string;
  productName: string;
  warehouseName: string;
  warehouseCode: string;
  minStock: number;
  sellingPrice: number;
  unitLabel: string;
  valuation: number;
  retailValue: number;
  status: "Healthy" | "Low Stock" | "Out of Stock";
  daysToExpiry: number | null;
  isExpiringSoon: boolean;
}

function computeDaysToExpiry(
  expiryDate: string | null | undefined,
  referenceMs: number | null
): number | null {
  if (!expiryDate || referenceMs === null) return null;
  const target = new Date(expiryDate).getTime();
  if (Number.isNaN(target)) return null;
  return Math.ceil((target - referenceMs) / (1000 * 60 * 60 * 24));
}

function formatMovementLabel(type: string): string {
  switch (type) {
    case "stock_in":
      return "Stock In";
    case "stock_out":
      return "Stock Out";
    case "transfer_out":
      return "Transfer Out";
    case "transfer_in":
      return "Transfer In";
    case "adjustment":
      return "Adjustment";
    default:
      return type.replace(/_/g, " ");
  }
}

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  });
}

function InventoryWorkspace() {
  const { activeOrg } = useAuth();
  const { activeWorkspace } = useWorkspace();
  const { toast } = useToast();

  const industryKey = React.useMemo(
    () => resolveIndustryKey(activeOrg?.categorySlug, activeWorkspace.industryKey),
    [activeOrg?.categorySlug, activeWorkspace.industryKey]
  );

  const industrySample = React.useMemo(
    () => getInventorySampleForIndustry(industryKey),
    [industryKey]
  );

  const [sampleMode, setSampleMode] = React.useState(!activeOrg);
  const [loading, setLoading] = React.useState(false);
  const [nowMs, setNowMs] = React.useState<number | null>(null);

  React.useEffect(() => {
    setNowMs(Date.now());
  }, []);

  const [inventory, setInventory] = React.useState<InventoryRow[]>(
    () => industrySample.inventory
  );
  const [warehouses, setWarehouses] = React.useState<WarehouseRow[]>(
    () => industrySample.warehouses
  );
  const [products, setProducts] = React.useState<ProductSummary[]>(
    () => industrySample.products
  );
  const [movements, setMovements] = React.useState<MovementRow[]>(
    () => industrySample.movements
  );

  // Minimalist iOS View & Filter State
  const [selectedWarehouseId, setSelectedWarehouseId] = React.useState<string>("all");
  const [statusFilter, setStatusFilter] = React.useState<StockStatusFilter>("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [viewMode, setViewMode] = React.useState<"cards" | "table">("cards");
  const [activityView, setActivityView] = React.useState<"timeline" | "table">("timeline");
  const [selectedItemId, setSelectedItemId] = React.useState<string | null>(null);

  // Dialog & Form State
  const [moveOpen, setMoveOpen] = React.useState(false);
  const [whOpen, setWhOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  const [movementType, setMovementType] = React.useState<
    "stock_in" | "stock_out" | "adjustment" | "transfer_out"
  >("stock_in");
  const [productId, setProductId] = React.useState(
    industrySample.products[0]?.id ?? ""
  );
  const [warehouseId, setWarehouseId] = React.useState(
    industrySample.warehouses[0]?.id ?? ""
  );
  const [targetWarehouseId, setTargetWarehouseId] = React.useState("");
  const [quantity, setQuantity] = React.useState(10);
  const [batchNumber, setBatchNumber] = React.useState("DEFAULT");
  const [unitCost, setUnitCost] = React.useState(0);
  const [notes, setNotes] = React.useState("");
  const [overrideNegative, setOverrideNegative] = React.useState(false);

  const [whName, setWhName] = React.useState("");
  const [whCode, setWhCode] = React.useState("");
  const [whAddress, setWhAddress] = React.useState("");

  const applySampleData = React.useCallback(() => {
    setInventory(industrySample.inventory);
    setWarehouses(industrySample.warehouses);
    setProducts(industrySample.products);
    setMovements(industrySample.movements);
    setSelectedWarehouseId("all");
    setSelectedItemId(null);
    setProductId(industrySample.products[0]?.id || "");
    setWarehouseId(industrySample.warehouses[0]?.id || "");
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
        `/api/inventory?organizationId=${activeOrg.organizationId}`
      );
      const json = await res.json();
      if (!res.ok) {
        toast({ title: json.error || "Failed to load inventory", tone: "error" });
        return;
      }

      const dbInv: InventoryRow[] = json.inventory ?? [];
      const dbWh: WarehouseRow[] = json.warehouses ?? [];
      const dbProd: ProductSummary[] = json.products ?? [];
      const dbMov: MovementRow[] = json.movements ?? [];

      const isDbEmpty = dbInv.length === 0 && dbProd.length === 0;
      if (isDbEmpty && sampleMode) {
        applySampleData();
      } else {
        setInventory(dbInv);
        setWarehouses(dbWh);
        setProducts(dbProd);
        setMovements(dbMov);
        if (dbProd[0]?.id) setProductId((prev) => prev || dbProd[0].id);
        if (dbWh[0]?.id) setWarehouseId((prev) => prev || dbWh[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, [activeOrg, sampleMode, applySampleData, toast]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const isPreviewInteractive = !activeOrg || sampleMode;

  const openQuickMovement = (
    item: EnrichedInventoryRow,
    type: "stock_in" | "stock_out" | "adjustment" | "transfer_out",
    suggestedQty?: number
  ) => {
    setMovementType(type);
    setProductId(item.product_id);
    setWarehouseId(item.warehouse_id);
    setTargetWarehouseId(
      warehouses.find((w) => w.id !== item.warehouse_id)?.id ?? ""
    );
    setBatchNumber(item.batch_number || "DEFAULT");
    setUnitCost(Number(item.unit_landed_cost || 0));
    setQuantity(
      suggestedQty ??
        (type === "stock_in"
          ? Math.max(10, item.minStock * 2 - item.quantity_on_hand)
          : Math.min(5, Math.max(1, item.quantity_on_hand)))
    );
    setNotes("");
    setMoveOpen(true);
  };

  const commitMovementPayload = async (payload: {
    productId: string;
    warehouseId: string;
    movementType: "stock_in" | "stock_out" | "adjustment" | "transfer_out";
    quantity: number;
    batchNumber: string;
    unitCost: number;
    targetWarehouseId: string | null;
    notes: string;
    overrideNegative: boolean;
  }) => {
    if (isPreviewInteractive) {
      const qtyNum = Number(payload.quantity);
      const existing = inventory.find(
        (r) =>
          r.product_id === payload.productId &&
          r.warehouse_id === payload.warehouseId &&
          r.batch_number === payload.batchNumber
      );
      const currentQty = Number(existing?.quantity_on_hand ?? 0);
      let nextQty = currentQty;
      let delta = qtyNum;

      if (payload.movementType === "stock_in") {
        nextQty = currentQty + qtyNum;
        delta = qtyNum;
      } else if (
        payload.movementType === "stock_out" ||
        payload.movementType === "transfer_out"
      ) {
        if (!payload.overrideNegative && currentQty - qtyNum < 0) {
          toast({
            title: "Insufficient stock",
            description: `Only ${currentQty} units available in this vault.`,
            tone: "error",
          });
          return false;
        }
        nextQty = currentQty - qtyNum;
        delta = -qtyNum;
      } else {
        delta = qtyNum - currentQty;
        nextQty = qtyNum;
      }

      setInventory((prev) => {
        const updated = existing
          ? prev.map((r) =>
              r.id === existing.id
                ? {
                    ...r,
                    quantity_on_hand: nextQty,
                    unit_landed_cost: payload.unitCost || r.unit_landed_cost,
                  }
                : r
            )
          : [
              {
                id: `inv-${Date.now()}`,
                product_id: payload.productId,
                warehouse_id: payload.warehouseId,
                batch_number: payload.batchNumber || "DEFAULT",
                quantity_on_hand: nextQty,
                unit_landed_cost: payload.unitCost || 2500,
              },
              ...prev,
            ];

        if (
          payload.movementType === "transfer_out" &&
          payload.targetWarehouseId
        ) {
          const targetRow = updated.find(
            (r) =>
              r.product_id === payload.productId &&
              r.warehouse_id === payload.targetWarehouseId &&
              r.batch_number === payload.batchNumber
          );
          if (targetRow) {
            return updated.map((r) =>
              r.id === targetRow.id
                ? { ...r, quantity_on_hand: r.quantity_on_hand + qtyNum }
                : r
            );
          }
          return [
            {
              id: `inv-t-${Date.now()}`,
              product_id: payload.productId,
              warehouse_id: payload.targetWarehouseId,
              batch_number: payload.batchNumber || "DEFAULT",
              quantity_on_hand: qtyNum,
              unit_landed_cost:
                payload.unitCost || existing?.unit_landed_cost || 2500,
              expiry_date: existing?.expiry_date ?? null,
            },
            ...updated,
          ];
        }
        return updated;
      });

      const newMov: MovementRow = {
        id: `mov-${Date.now()}`,
        product_id: payload.productId,
        warehouse_id: payload.warehouseId,
        batch_number: payload.batchNumber || "DEFAULT",
        movement_type: payload.movementType,
        quantity_delta: delta,
        quantity_after: nextQty,
        notes: payload.notes || "Preview quick stock update",
        created_at: new Date().toISOString(),
      };
      setMovements((prev) => [newMov, ...prev]);

      toast({
        title: "Stock updated (Preview Mode)",
        description: `New on-hand quantity: ${nextQty} units`,
        tone: "success",
      });
      return true;
    }

    if (!activeOrg) return false;
    const res = await fetch("/api/inventory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "movement",
        organizationId: activeOrg.organizationId,
        ...payload,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast({ title: json.error || "Movement failed", tone: "error" });
      return false;
    }
    toast({
      title: "Stock updated atomically",
      description: `New quantity on hand: ${json.result?.quantity_after}`,
      tone: "success",
    });
    await loadData();
    return true;
  };

  const handleMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const ok = await commitMovementPayload({
        productId,
        warehouseId,
        movementType,
        quantity: Number(quantity),
        batchNumber,
        unitCost: Number(unitCost) || 0,
        targetWarehouseId:
          movementType === "transfer_out" ? targetWarehouseId || null : null,
        notes,
        overrideNegative,
      });
      if (ok) {
        setMoveOpen(false);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleOneClickRestock = async (item: EnrichedInventoryRow, addQty: number) => {
    setSubmitting(true);
    try {
      await commitMovementPayload({
        productId: item.product_id,
        warehouseId: item.warehouse_id,
        movementType: "stock_in",
        quantity: addQty,
        batchNumber: item.batch_number || "DEFAULT",
        unitCost: Number(item.unit_landed_cost || 0),
        targetWarehouseId: null,
        notes: `1-Click quick restock (+${addQty})`,
        overrideNegative: false,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateWarehouse = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (isPreviewInteractive) {
        const created: WarehouseRow = {
          id: `wh-${Date.now()}`,
          name: whName.trim(),
          code: whCode.trim().toUpperCase(),
          address: whAddress.trim(),
          capacity: 300,
        };
        setWarehouses((prev) => [...prev, created]);
        toast({
          title: `Vault "${created.name}" added (Preview Mode)`,
          tone: "success",
        });
        setWhOpen(false);
        setWhName("");
        setWhCode("");
        setWhAddress("");
        return;
      }

      if (!activeOrg) return;
      const res = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "warehouse",
          organizationId: activeOrg.organizationId,
          name: whName,
          code: whCode,
          address: whAddress,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: json.error || "Warehouse creation failed", tone: "error" });
        return;
      }
      toast({ title: `Warehouse "${whName}" created`, tone: "success" });
      setWhOpen(false);
      setWhName("");
      setWhCode("");
      setWhAddress("");
      await loadData();
    } finally {
      setSubmitting(false);
    }
  };

  const handleBulkImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!activeOrg) {
      toast({
        title: "Sign in for bulk PostgreSQL import",
        description: "Connect your live organization to bulk import CSV/Excel spreadsheets.",
        tone: "warning",
      });
      return;
    }
    const { rows, duplicates } = await parseSpreadsheetFile(file);
    if (duplicates.length > 0) {
      toast({
        title: "Duplicate SKUs detected in spreadsheet",
        description: `Duplicates: ${duplicates.slice(0, 5).join(", ")}`,
        tone: "error",
      });
      return;
    }

    let imported = 0;
    for (const r of rows) {
      const sku = String(r.sku ?? r.SKU ?? "").trim();
      const qty = Number(r.quantity ?? r.Quantity ?? 0);
      const prod = products.find((p) => p.sku.toLowerCase() === sku.toLowerCase());
      if (!prod || !warehouseId || qty <= 0) continue;
      const res = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "movement",
          organizationId: activeOrg.organizationId,
          productId: prod.id,
          warehouseId,
          movementType: "stock_in",
          quantity: qty,
          batchNumber: String(r.batch ?? "DEFAULT"),
          notes: "Bulk CSV/Excel import",
        }),
      });
      if (res.ok) imported += 1;
    }
    toast({
      title: `Bulk stock-in processed (${imported} rows matched)`,
      tone: imported > 0 ? "success" : "warning",
    });
    await loadData();
  };

  const enrichedInventory = React.useMemo<EnrichedInventoryRow[]>(
    () =>
      inventory.map((row) => {
        const prod = products.find((p) => p.id === row.product_id);
        const wh = warehouses.find((w) => w.id === row.warehouse_id);
        const qty = Number(row.quantity_on_hand);
        const min = Number(prod?.min_stock ?? 0);
        const unitCostVal = Number(row.unit_landed_cost || prod?.purchase_cost || 0);
        const sellingPrice = Number(prod?.selling_price || Math.round(unitCostVal * 1.85));
        const status: EnrichedInventoryRow["status"] =
          qty <= 0 ? "Out of Stock" : qty <= min ? "Low Stock" : "Healthy";
        const daysToExpiry = computeDaysToExpiry(row.expiry_date, nowMs);
        const isExpiringSoon = daysToExpiry !== null && daysToExpiry <= 120;
        return {
          ...row,
          sku: prod?.sku ?? "—",
          productName: prod?.name ?? "Product",
          warehouseName: wh?.name ?? "Warehouse",
          warehouseCode: wh?.code ?? "WH",
          minStock: min,
          sellingPrice,
          unitLabel: prod?.unit ?? "unit",
          valuation: qty * unitCostVal,
          retailValue: qty * sellingPrice,
          status,
          daysToExpiry,
          isExpiringSoon,
        };
      }),
    [inventory, products, warehouses, nowMs]
  );

  // Scoped to selected warehouse for KPI & status counts
  const warehouseScoped = React.useMemo(
    () =>
      selectedWarehouseId === "all"
        ? enrichedInventory
        : enrichedInventory.filter((r) => r.warehouse_id === selectedWarehouseId),
    [enrichedInventory, selectedWarehouseId]
  );

  const filteredInventory = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return warehouseScoped.filter((row) => {
      if (statusFilter === "healthy" && row.status !== "Healthy") return false;
      if (statusFilter === "low" && row.status !== "Low Stock") return false;
      if (statusFilter === "out" && row.status !== "Out of Stock") return false;
      if (statusFilter === "expiring" && !row.isExpiringSoon) return false;
      if (!q) return true;
      return (
        row.sku.toLowerCase().includes(q) ||
        row.productName.toLowerCase().includes(q) ||
        row.batch_number.toLowerCase().includes(q) ||
        row.warehouseName.toLowerCase().includes(q)
      );
    });
  }, [warehouseScoped, statusFilter, searchQuery]);

  const filteredMovements = React.useMemo(
    () =>
      selectedWarehouseId === "all"
        ? movements
        : movements.filter((m) => m.warehouse_id === selectedWarehouseId),
    [movements, selectedWarehouseId]
  );

  const selectedItem = React.useMemo(
    () => enrichedInventory.find((r) => r.id === selectedItemId) ?? null,
    [enrichedInventory, selectedItemId]
  );

  const selectedItemMovements = React.useMemo(() => {
    if (!selectedItem) return [];
    return movements.filter((m) => m.product_id === selectedItem.product_id).slice(0, 8);
  }, [movements, selectedItem]);

  // Metrics
  const totalUnits = warehouseScoped.reduce((s, r) => s + Number(r.quantity_on_hand), 0);
  const totalValuation = warehouseScoped.reduce((s, r) => s + r.valuation, 0);
  const totalRetailPotential = warehouseScoped.reduce((s, r) => s + r.retailValue, 0);
  const healthyCount = warehouseScoped.filter((r) => r.status === "Healthy").length;
  const lowCount = warehouseScoped.filter((r) => r.status === "Low Stock").length;
  const outCount = warehouseScoped.filter((r) => r.status === "Out of Stock").length;
  const expiringCount = warehouseScoped.filter((r) => r.isExpiringSoon).length;
  const attentionCount = lowCount + outCount;
  const healthScorePct =
    warehouseScoped.length > 0
      ? Math.round((healthyCount / warehouseScoped.length) * 100)
      : 100;

  // Warehouse vault summaries
  const vaultCards = React.useMemo(() => {
    return warehouses.map((w) => {
      const items = enrichedInventory.filter((r) => r.warehouse_id === w.id);
      const units = items.reduce((s, r) => s + r.quantity_on_hand, 0);
      const val = items.reduce((s, r) => s + r.valuation, 0);
      const alerts = items.filter((r) => r.status !== "Healthy").length;
      const cap = w.capacity ?? Math.max(150, Math.round(units * 1.6));
      const fillPct = Math.min(100, Math.round((units / cap) * 100));
      return {
        ...w,
        skuCount: items.length,
        units,
        valuation: val,
        alerts,
        capacity: cap,
        fillPct,
      };
    });
  }, [warehouses, enrichedInventory]);

  // Priority watchlist (Out of stock -> Low stock -> Expiring soon)
  const priorityWatchlist = React.useMemo(() => {
    return warehouseScoped
      .filter((r) => r.status !== "Healthy" || r.isExpiringSoon)
      .sort((a, b) => {
        const rank = (x: EnrichedInventoryRow) =>
          x.status === "Out of Stock" ? 0 : x.status === "Low Stock" ? 1 : 2;
        return rank(a) - rank(b);
      });
  }, [warehouseScoped]);

  // SVG Ring calc for minimalist Apple Health Stock Readiness Ring
  const ringRadius = 19;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (healthScorePct / 100) * ringCircumference;

  const invColumns: ColumnDef<EnrichedInventoryRow>[] = [
    {
      accessorKey: "productName",
      header: "Product & SKU",
      cell: ({ row }) => (
        <button
          type="button"
          onClick={() => setSelectedItemId(row.original.id)}
          className="text-left group cursor-pointer"
        >
          <div className="font-medium text-[var(--aurora-text-strong)] group-hover:text-[var(--aurora-accent)] transition-colors">
            {row.original.productName}
          </div>
          <div className="mt-0.5 font-mono text-[11px] text-[var(--aurora-text-muted)]">
            {row.original.sku} · {row.original.batch_number}
          </div>
        </button>
      ),
    },
    {
      accessorKey: "warehouseName",
      header: "Vault",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--aurora-text-muted)]">
          {row.original.warehouseName}
        </span>
      ),
    },
    {
      accessorKey: "quantity_on_hand",
      header: "Stock Level",
      cell: ({ row }) => {
        const r = row.original;
        const pct =
          r.minStock > 0
            ? Math.min(100, Math.round((r.quantity_on_hand / (r.minStock * 2)) * 100))
            : r.quantity_on_hand > 0
              ? 85
              : 0;
        const barColor =
          r.status === "Out of Stock"
            ? "bg-rose-400"
            : r.status === "Low Stock"
              ? "bg-amber-400"
              : "bg-emerald-400";
        return (
          <div className="w-28 space-y-1">
            <div className="flex items-baseline justify-between text-xs tabular-nums">
              <span className="font-semibold text-[var(--aurora-text-strong)]">
                {r.quantity_on_hand}
              </span>
              <span className="text-[10px] text-[var(--aurora-text-muted)]">
                min {r.minStock}
              </span>
            </div>
            <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className={cn("h-full rounded-full transition-all", barColor)}
                style={{ width: `${Math.max(r.quantity_on_hand > 0 ? 8 : 0, pct)}%` }}
              />
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "valuation",
      header: "Valuation",
      cell: ({ row }) => (
        <span className="font-medium tabular-nums text-[var(--aurora-text-strong)]">
          {formatCurrency(row.original.valuation)}
        </span>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <GlassBadge
            dot
            tone={
              row.original.status === "Out of Stock"
                ? "danger"
                : row.original.status === "Low Stock"
                  ? "warning"
                  : "success"
            }
          >
            {row.original.status}
          </GlassBadge>
          {row.original.isExpiringSoon && (
            <GlassBadge tone="warning">
              {row.original.daysToExpiry}d exp
            </GlassBadge>
          )}
        </div>
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => openQuickMovement(row.original, "stock_in")}
            className="cursor-pointer rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-emerald-300 transition-colors hover:bg-emerald-500/15"
          >
            + In
          </button>
          <button
            type="button"
            onClick={() => setSelectedItemId(row.original.id)}
            className="cursor-pointer rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-[var(--aurora-text-muted)] transition-colors hover:text-white"
          >
            Details
          </button>
        </div>
      ),
    },
  ];

  const movColumns: ColumnDef<MovementRow>[] = [
    {
      accessorKey: "product_id",
      header: "Product & Activity",
      cell: ({ row }) => (
        <div className="min-w-0">
          <div className="truncate font-medium text-[var(--aurora-text-strong)]">
            {products.find((p) => p.id === row.original.product_id)?.name ?? "Product"}
          </div>
          <div className="mt-0.5 truncate text-[11px] text-[var(--aurora-text-muted)]">
            {formatShortDate(row.original.created_at)} · {row.original.notes || row.original.batch_number}
          </div>
        </div>
      ),
    },
    {
      accessorKey: "movement_type",
      header: "Type",
      cell: ({ row }) => (
        <GlassBadge
          tone={
            row.original.movement_type === "stock_in"
              ? "success"
              : row.original.movement_type === "stock_out"
                ? "danger"
                : row.original.movement_type === "transfer_out"
                  ? "info"
                  : "warning"
          }
        >
          {formatMovementLabel(row.original.movement_type)}
        </GlassBadge>
      ),
    },
    {
      accessorKey: "quantity_delta",
      header: "Delta",
      cell: ({ row }) => {
        const d = Number(row.original.quantity_delta);
        return (
          <span
            className={cn(
              "font-mono text-xs font-semibold tabular-nums",
              d > 0 ? "text-emerald-400" : d < 0 ? "text-rose-400" : "text-amber-300"
            )}
          >
            {d > 0 ? `+${d}` : d}
          </span>
        );
      },
    },
    {
      accessorKey: "quantity_after",
      header: "Bal",
      cell: ({ row }) => (
        <span className="font-mono text-xs tabular-nums text-[var(--aurora-text-strong)]">
          {row.original.quantity_after}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Minimalist Page Header */}
      <PageHeader
        title="Inventory & Vault Control"
        subtitle="Minimalist multi-warehouse stock intelligence, batch freshness, and atomic movements."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {activeOrg && (
              <GlassButton
                variant={sampleMode ? "primary" : "ghost"}
                size="sm"
                onClick={() => {
                  const next = !sampleMode;
                  setSampleMode(next);
                  if (next) {
                    applySampleData();
                    toast({ title: "Demo Vault Active", tone: "info" });
                  } else {
                    void loadData();
                    toast({ title: "Synced Live Inventory", tone: "info" });
                  }
                }}
                className="rounded-full"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {sampleMode ? "Demo Vault" : "Sample"}
              </GlassButton>
            )}
            <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.1] bg-white/[0.04] px-3 text-xs font-medium text-[var(--aurora-text-strong)] backdrop-blur-md transition-colors hover:bg-white/[0.08]">
              <Upload className="h-3.5 w-3.5 text-[var(--aurora-text-muted)]" />
              Import
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                className="hidden"
                onChange={handleBulkImport}
              />
            </label>
            <GlassButton
              variant="secondary"
              size="sm"
              className="rounded-full"
              onClick={() =>
                exportRowsToCsv("aurora-inventory.csv", filteredInventory)
              }
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </GlassButton>
            <GlassButton
              variant="secondary"
              size="sm"
              className="rounded-full"
              onClick={() =>
                exportRowsToExcel("aurora-inventory.xlsx", "Inventory", filteredInventory)
              }
            >
              <Download className="h-3.5 w-3.5" />
              Excel
            </GlassButton>
            <GlassButton
              variant="secondary"
              size="sm"
              className="rounded-full"
              onClick={() => setWhOpen(true)}
            >
              <Warehouse className="h-3.5 w-3.5" />
              New Vault
            </GlassButton>
            <GlassButton
              variant="primary"
              size="sm"
              className="rounded-full shadow-[0_0_16px_rgba(245,186,75,0.22)]"
              onClick={() => {
                setMovementType("stock_in");
                setMoveOpen(true);
              }}
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              Stock Movement
            </GlassButton>
          </div>
        }
      />

      {/* 1. Minimalist iOS KPI & Stock Readiness Ring Strip */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[24px] border border-white/[0.08] bg-slate-900/50 p-5 backdrop-blur-2xl shadow-[inset_0_1px_0_0_rgba(255,255,255,0.07)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">
              Total Units
            </span>
            <Box className="h-4 w-4 text-sky-400/80" />
          </div>
          <div className="mt-2.5 text-2xl font-semibold tracking-tight tabular-nums text-white">
            {totalUnits.toLocaleString()}
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            Across {warehouseScoped.length} active batch lines
          </p>
        </div>

        <div className="rounded-[24px] border border-white/[0.08] bg-slate-900/50 p-5 backdrop-blur-2xl shadow-[inset_0_1px_0_0_rgba(255,255,255,0.07)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">
              Landed Valuation
            </span>
            <PackageCheck className="h-4 w-4 text-amber-300/80" />
          </div>
          <div className="mt-2.5 text-2xl font-semibold tracking-tight tabular-nums text-white">
            {formatCurrency(totalValuation)}
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            Est. retail {formatCurrency(totalRetailPotential)}
          </p>
        </div>

        {/* Apple Health-Style Minimalist Stock Readiness Ring */}
        <div className="rounded-[24px] border border-white/[0.08] bg-slate-900/50 p-5 backdrop-blur-2xl shadow-[inset_0_1px_0_0_rgba(255,255,255,0.07)]">
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">
                Stock Readiness
              </span>
              <div className="mt-2.5 text-2xl font-semibold tracking-tight tabular-nums text-white">
                {healthScorePct}%
              </div>
              <p className="mt-1 text-[11px] text-emerald-400/90">
                {healthyCount} of {warehouseScoped.length} lines healthy
              </p>
            </div>
            <div className="relative flex h-13 w-13 shrink-0 items-center justify-center">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 48 48">
                <circle
                  cx="24"
                  cy="24"
                  r={ringRadius}
                  fill="none"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="4.5"
                />
                <circle
                  cx="24"
                  cy="24"
                  r={ringRadius}
                  fill="none"
                  stroke={
                    healthScorePct >= 75
                      ? "#34d399"
                      : healthScorePct >= 50
                        ? "#fbbf24"
                        : "#fb7185"
                  }
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-700"
                />
              </svg>
              <CheckCircle2 className="absolute h-4 w-4 text-emerald-300/90" />
            </div>
          </div>
        </div>

        {/* Clickable Attention Required Tile */}
        <button
          type="button"
          onClick={() =>
            setStatusFilter((prev) =>
              prev === "low" ? "out" : prev === "out" ? "all" : "low"
            )
          }
          className="cursor-pointer rounded-[24px] border border-white/[0.08] bg-slate-900/50 p-5 text-left backdrop-blur-2xl shadow-[inset_0_1px_0_0_rgba(255,255,255,0.07)] transition-all hover:border-amber-400/30 hover:bg-slate-900/70"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">
              Attention Queue
            </span>
            <AlertTriangle
              className={cn(
                "h-4 w-4",
                attentionCount > 0 ? "text-amber-400" : "text-emerald-400"
              )}
            />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2.5">
            <span className="text-2xl font-semibold tracking-tight tabular-nums text-white">
              {attentionCount}
            </span>
            <span className="text-[11px] text-slate-400">
              {lowCount} low · {outCount} out
            </span>
          </div>
          <p className="mt-1 text-[11px] text-amber-300/85">
            {expiringCount > 0
              ? `${expiringCount} batch${expiringCount > 1 ? "es" : ""} expiring soon`
              : "Tap to filter priority lines"}
          </p>
        </button>
      </div>

      {/* 2. Minimalist Warehouse Vault Switcher (Apple Wallet Style Squircle Strip) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
            Storage Vaults
          </h2>
          <span className="text-[11px] text-slate-500">
            Select a vault to scope inventory
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => setSelectedWarehouseId("all")}
            className={cn(
              "cursor-pointer rounded-[20px] border p-4 text-left backdrop-blur-xl transition-all",
              selectedWarehouseId === "all"
                ? "border-amber-300/45 bg-amber-400/[0.08] shadow-[0_0_24px_rgba(245,186,75,0.12)]"
                : "border-white/[0.07] bg-slate-900/45 hover:border-white/[0.15]"
            )}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">All Vaults</span>
              <span className="rounded-full bg-white/[0.07] px-2 py-0.5 font-mono text-[10px] text-slate-300">
                {warehouses.length} LOC
              </span>
            </div>
            <div className="mt-2 flex items-baseline justify-between tabular-nums">
              <span className="text-lg font-semibold text-white">
                {enrichedInventory.reduce((s, r) => s + r.quantity_on_hand, 0)}{" "}
                <span className="text-[11px] font-normal text-slate-400">units</span>
              </span>
              <span className="text-xs text-slate-400">
                {formatCurrency(
                  enrichedInventory.reduce((s, r) => s + r.valuation, 0)
                )}
              </span>
            </div>
            <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <div className="h-full w-full rounded-full bg-gradient-to-r from-amber-300/80 to-sky-400/80" />
            </div>
          </button>

          {vaultCards.map((v) => {
            const active = selectedWarehouseId === v.id;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => setSelectedWarehouseId(v.id)}
                className={cn(
                  "cursor-pointer rounded-[20px] border p-4 text-left backdrop-blur-xl transition-all",
                  active
                    ? "border-sky-400/45 bg-sky-400/[0.08] shadow-[0_0_24px_rgba(56,189,248,0.12)]"
                    : "border-white/[0.07] bg-slate-900/45 hover:border-white/[0.15]"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-semibold text-white">
                    {v.name}
                  </span>
                  <span className="shrink-0 font-mono text-[10px] text-slate-400">
                    {v.code}
                  </span>
                </div>
                <div className="mt-2 flex items-baseline justify-between tabular-nums">
                  <span className="text-lg font-semibold text-white">
                    {v.units}{" "}
                    <span className="text-[11px] font-normal text-slate-400">
                      units
                    </span>
                  </span>
                  <span className="text-xs text-slate-400">
                    {formatCurrency(v.valuation)}
                  </span>
                </div>
                <div className="mt-2.5 flex items-center gap-2">
                  <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/[0.08]">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all",
                        v.fillPct > 85
                          ? "bg-amber-400"
                          : "bg-sky-400/85"
                      )}
                      style={{ width: `${Math.max(6, v.fillPct)}%` }}
                    />
                  </div>
                  <span className="font-mono text-[10px] text-slate-400">
                    {v.fillPct}%
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Minimalist iOS Filter Bar & Dual View (Cards / Ledger) */}
      <div className="rounded-[26px] border border-white/[0.08] bg-slate-900/50 p-5 backdrop-blur-2xl shadow-[inset_0_1px_0_0_rgba(255,255,255,0.07)] space-y-5">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          {/* iOS Segmented Status Pills (strictly single-line) */}
          <div className="overflow-x-auto pb-0.5 xl:pb-0">
            <div className="inline-flex shrink-0 flex-nowrap items-center gap-0.5 rounded-full border border-white/[0.08] bg-black/30 p-1">
              {(
                [
                  { key: "all", label: "All", count: warehouseScoped.length },
                  { key: "healthy", label: "Healthy", count: healthyCount },
                  { key: "low", label: "Low", count: lowCount },
                  { key: "out", label: "Out", count: outCount },
                  { key: "expiring", label: "Expiring", count: expiringCount },
                ] as const
              ).map((pill) => (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => setStatusFilter(pill.key)}
                  className={cn(
                    "inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-all",
                    statusFilter === pill.key
                      ? "bg-white text-slate-950 shadow-sm"
                      : "text-slate-400 hover:text-white"
                  )}
                >
                  {pill.label}
                  <span
                    className={cn(
                      "ml-1.5 font-mono text-[10px]",
                      statusFilter === pill.key ? "text-slate-600" : "text-slate-500"
                    )}
                  >
                    {pill.count}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Minimalist Search + Cards/Ledger Segmented Toggle */}
          <div className="flex items-center gap-2.5">
            <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search SKU, product, batch..."
                className="h-9 w-full rounded-full border border-white/[0.08] bg-black/30 pl-9 pr-8 text-xs text-white placeholder:text-slate-500 transition-colors focus:border-amber-300/40 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-slate-400 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="inline-flex shrink-0 flex-nowrap items-center rounded-full border border-white/[0.08] bg-black/30 p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("cards")}
                className={cn(
                  "inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-all",
                  viewMode === "cards"
                    ? "bg-white/[0.15] text-white shadow-sm"
                    : "text-slate-400 hover:text-white"
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Cards
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={cn(
                  "inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-all",
                  viewMode === "table"
                    ? "bg-white/[0.15] text-white shadow-sm"
                    : "text-slate-400 hover:text-white"
                )}
              >
                <List className="h-3.5 w-3.5" />
                Ledger
              </button>
            </div>
          </div>
        </div>

        {/* Vault Cards Grid View */}
        {viewMode === "cards" ? (
          filteredInventory.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-[20px] border border-dashed border-white/[0.1] py-14 text-center">
              <Box className="h-7 w-7 text-slate-500" />
              <p className="mt-2.5 text-sm font-medium text-white">
                No inventory lines match this filter
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Try clearing your search or switching vaults.
              </p>
              <GlassButton
                variant="ghost"
                size="sm"
                className="mt-3 rounded-full"
                onClick={() => {
                  setStatusFilter("all");
                  setSelectedWarehouseId("all");
                  setSearchQuery("");
                }}
              >
                Reset Filters
              </GlassButton>
            </div>
          ) : (
            <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
              {filteredInventory.map((item) => {
                const ratio =
                  item.minStock > 0
                    ? Math.min(100, Math.round((item.quantity_on_hand / (item.minStock * 2)) * 100))
                    : item.quantity_on_hand > 0
                      ? 85
                      : 0;
                const dotColor =
                  item.status === "Out of Stock"
                    ? "bg-rose-400"
                    : item.status === "Low Stock"
                      ? "bg-amber-400"
                      : "bg-emerald-400";
                const barColor =
                  item.status === "Out of Stock"
                    ? "bg-rose-400"
                    : item.status === "Low Stock"
                      ? "bg-amber-400"
                      : "bg-emerald-400";

                return (
                  <div
                    key={item.id}
                    onClick={() => setSelectedItemId(item.id)}
                    className="group cursor-pointer rounded-[22px] border border-white/[0.07] bg-white/[0.025] p-4 transition-all hover:border-white/[0.18] hover:bg-white/[0.045]"
                  >
                    {/* Top Meta Row */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className={cn("h-2 w-2 shrink-0 rounded-full", dotColor)} />
                          <span className="truncate font-mono text-[11px] text-slate-400">
                            {item.sku}
                          </span>
                        </div>
                        <h3 className="mt-1 truncate text-sm font-semibold text-white group-hover:text-amber-200 transition-colors">
                          {item.productName}
                        </h3>
                      </div>
                      {item.isExpiringSoon && (
                        <span className="shrink-0 rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 font-mono text-[10px] text-amber-300">
                          {item.daysToExpiry}d exp
                        </span>
                      )}
                    </div>

                    {/* Stock Quantity + Minimalist Bar */}
                    <div className="mt-4 space-y-1.5">
                      <div className="flex items-baseline justify-between tabular-nums">
                        <div className="text-xl font-semibold text-white">
                          {item.quantity_on_hand}{" "}
                          <span className="text-[11px] font-normal text-slate-400">
                            / min {item.minStock}{" "}
                            {item.unitLabel.endsWith("s")
                              ? item.unitLabel
                              : `${item.unitLabel}s`}
                          </span>
                        </div>
                        <span className="text-xs font-medium text-slate-300">
                          {formatCurrency(item.valuation)}
                        </span>
                      </div>
                      <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.08]">
                        <div
                          className={cn("h-full rounded-full transition-all", barColor)}
                          style={{
                            width: `${Math.max(item.quantity_on_hand > 0 ? 6 : 0, ratio)}%`,
                          }}
                        />
                      </div>
                    </div>

                    {/* Footer: Vault + Batch + Micro Quick Actions */}
                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
                      <div className="min-w-0 truncate text-[11px] text-slate-400">
                        {item.warehouseName} ·{" "}
                        <span className="font-mono text-slate-500">
                          {item.batch_number}
                        </span>
                      </div>
                      <div
                        className="flex shrink-0 items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {(item.status === "Low Stock" || item.status === "Out of Stock") && (
                          <Link
                            href={`/purchases?action=new&sku=${encodeURIComponent(item.sku)}&qty=${Math.max(10, (item.minStock || 15) * 2 - item.quantity_on_hand)}`}
                            className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-500/15 px-2.5 py-1 text-[11px] font-medium text-amber-200 transition-colors hover:bg-amber-500/25"
                            title="Create replenishment Purchase Order"
                          >
                            <ShoppingBag className="h-3 w-3" />
                            Reorder PO
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => openQuickMovement(item, "stock_in")}
                          className="cursor-pointer rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-emerald-300 transition-colors hover:bg-emerald-500/15"
                        >
                          + In
                        </button>
                        <button
                          type="button"
                          onClick={() => openQuickMovement(item, "transfer_out")}
                          className="cursor-pointer rounded-full border border-white/[0.08] bg-white/[0.04] p-1 text-slate-300 transition-colors hover:bg-sky-500/15 hover:text-sky-300"
                          title="Transfer to another vault"
                          aria-label="Transfer to another vault"
                        >
                          <ArrowLeftRight className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : (
          <DataTable
            columns={invColumns}
            data={filteredInventory}
            loading={loading}
            searchPlaceholder="Filter ledger rows..."
          />
        )}
      </div>

      {/* 4. Bottom Minimalist Intelligence Split: Priority Restock/Expiry Radar & iOS Movement Feed */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Priority Restock & Batch Expiry Radar */}
        <div className="lg:col-span-5 rounded-[26px] border border-white/[0.08] bg-slate-900/50 p-5 backdrop-blur-2xl shadow-[inset_0_1px_0_0_rgba(255,255,255,0.07)]">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-white">
                Restock &amp; Expiry Radar
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Batches below threshold or nearing shelf-life window
              </p>
            </div>
            <CalendarClock className="h-4 w-4 text-amber-300/80" />
          </div>

          <div className="mt-4 divide-y divide-white/[0.06]">
            {priorityWatchlist.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                All inventory batches are healthy and well within shelf-life.
              </div>
            ) : (
              priorityWatchlist.slice(0, 6).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-0"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedItemId(item.id)}
                    className="min-w-0 flex-1 cursor-pointer text-left"
                  >
                    <div className="truncate text-xs font-medium text-white hover:text-amber-200 transition-colors">
                      {item.productName}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                      <span className="font-mono">{item.batch_number}</span>
                      <span>·</span>
                      {item.status === "Out of Stock" ? (
                        <span className="text-rose-400">0 on hand</span>
                      ) : item.status === "Low Stock" ? (
                        <span className="text-amber-300">
                          {item.quantity_on_hand} left (min {item.minStock})
                        </span>
                      ) : (
                        <span className="text-amber-300">
                          Expires in {item.daysToExpiry}d
                        </span>
                      )}
                    </div>
                  </button>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {(item.status === "Low Stock" || item.status === "Out of Stock") && (
                      <Link
                        href={`/purchases?action=new&sku=${encodeURIComponent(item.sku)}&qty=${Math.max(10, (item.minStock || 15) * 2 - item.quantity_on_hand)}`}
                        className="inline-flex items-center gap-1 rounded-full border border-sky-400/30 bg-sky-500/10 px-2.5 py-1 text-[11px] font-medium text-sky-300 transition-colors hover:bg-sky-500/20"
                      >
                        Reorder PO
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => openQuickMovement(item, "stock_in")}
                      className="shrink-0 cursor-pointer rounded-full border border-amber-300/30 bg-amber-400/10 px-3 py-1 text-[11px] font-medium text-amber-200 transition-colors hover:bg-amber-400/20"
                    >
                      Restock
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Minimalist iOS Grouped Activity Feed */}
        <div className="lg:col-span-7 rounded-[26px] border border-white/[0.08] bg-slate-900/50 p-5 backdrop-blur-2xl shadow-[inset_0_1px_0_0_rgba(255,255,255,0.07)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-white">
                Movement Timeline
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Immutable audit log of stock arrivals, sales deductions &amp; transfers
              </p>
            </div>
            <div className="inline-flex items-center rounded-full border border-white/[0.08] bg-black/25 p-0.5">
              <button
                type="button"
                onClick={() => setActivityView("timeline")}
                className={cn(
                  "cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-medium transition-all",
                  activityView === "timeline"
                    ? "bg-white/[0.14] text-white"
                    : "text-slate-400 hover:text-white"
                )}
              >
                Feed
              </button>
              <button
                type="button"
                onClick={() => setActivityView("table")}
                className={cn(
                  "cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-medium transition-all",
                  activityView === "table"
                    ? "bg-white/[0.14] text-white"
                    : "text-slate-400 hover:text-white"
                )}
              >
                Table
              </button>
            </div>
          </div>

          {activityView === "timeline" ? (
            <div className="mt-4 divide-y divide-white/[0.06]">
              {filteredMovements.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  No stock movements recorded for this vault yet.
                </div>
              ) : (
                filteredMovements.slice(0, 7).map((m) => {
                  const prodName =
                    products.find((p) => p.id === m.product_id)?.name ?? "Product";
                  const whNameLabel =
                    warehouses.find((w) => w.id === m.warehouse_id)?.name ?? "Vault";
                  const isPositive = m.quantity_delta > 0;
                  const isTransfer = m.movement_type.includes("transfer");
                  const isAdjust = m.movement_type === "adjustment";

                  return (
                    <div
                      key={m.id}
                      className="flex items-start justify-between gap-3 py-3 first:pt-1 last:pb-0"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <div
                          className={cn(
                            "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border",
                            isTransfer
                              ? "border-sky-400/25 bg-sky-500/10 text-sky-300"
                              : isAdjust
                                ? "border-amber-400/25 bg-amber-500/10 text-amber-300"
                                : isPositive
                                  ? "border-emerald-400/25 bg-emerald-500/10 text-emerald-300"
                                  : "border-rose-400/25 bg-rose-500/10 text-rose-300"
                          )}
                        >
                          {isTransfer ? (
                            <ArrowLeftRight className="h-3.5 w-3.5" />
                          ) : isAdjust ? (
                            <SlidersHorizontal className="h-3.5 w-3.5" />
                          ) : isPositive ? (
                            <ArrowDownLeft className="h-3.5 w-3.5" />
                          ) : (
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-xs font-medium text-white">
                            {prodName}
                          </div>
                          <p className="mt-0.5 truncate text-[11px] text-slate-400">
                            {m.notes || formatMovementLabel(m.movement_type)}
                          </p>
                          <div className="mt-0.5 text-[10px] text-slate-500">
                            {whNameLabel} · {m.batch_number} · {formatShortDate(m.created_at)}
                          </div>
                        </div>
                      </div>
                      <div className="shrink-0 text-right tabular-nums">
                        <div
                          className={cn(
                            "font-mono text-xs font-semibold",
                            isPositive
                              ? "text-emerald-400"
                              : m.quantity_delta < 0
                                ? "text-rose-400"
                                : "text-amber-300"
                          )}
                        >
                          {isPositive ? `+${m.quantity_delta}` : m.quantity_delta}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          Bal {m.quantity_after}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <div className="mt-4">
              <DataTable
                columns={movColumns}
                data={filteredMovements}
                loading={loading}
                searchPlaceholder="Filter movement audit..."
              />
            </div>
          )}
        </div>
      </div>

      {/* 5. iOS Slide-Over SKU Detail Drawer */}
      <Drawer
        open={Boolean(selectedItem)}
        onOpenChange={(open) => {
          if (!open) setSelectedItemId(null);
        }}
        title={selectedItem?.productName ?? "Stock Detail"}
        description={
          selectedItem
            ? `${selectedItem.sku} · ${selectedItem.warehouseName}`
            : undefined
        }
        footer={
          selectedItem && (
            <>
              <Link
                href={`/purchases?action=new&sku=${encodeURIComponent(selectedItem.sku)}&qty=${Math.max(10, (selectedItem.minStock || 15) * 2 - selectedItem.quantity_on_hand)}`}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/15 px-3 text-xs font-medium text-amber-200 transition-colors hover:bg-amber-500/25"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                Reorder PO
              </Link>
              <GlassButton
                variant="secondary"
                size="sm"
                className="rounded-full"
                onClick={() => openQuickMovement(selectedItem, "transfer_out")}
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                Transfer Vault
              </GlassButton>
              <GlassButton
                variant="primary"
                size="sm"
                className="rounded-full"
                onClick={() => openQuickMovement(selectedItem, "stock_in")}
              >
                <Plus className="h-3.5 w-3.5" />
                Record Movement
              </GlassButton>
            </>
          )
        }
      >
        {selectedItem && (
          <div className="space-y-5">
            {/* Hero Stock Readout */}
            <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-[0.12em] text-slate-400">
                  Available Stock
                </span>
                <GlassBadge
                  dot
                  tone={
                    selectedItem.status === "Out of Stock"
                      ? "danger"
                      : selectedItem.status === "Low Stock"
                        ? "warning"
                        : "success"
                  }
                >
                  {selectedItem.status}
                </GlassBadge>
              </div>
              <div className="mt-2 flex items-baseline gap-2 tabular-nums">
                <span className="text-3xl font-semibold text-white">
                  {selectedItem.quantity_on_hand}
                </span>
                <span className="text-xs text-slate-400">
                  {selectedItem.unitLabel.endsWith("s")
                    ? selectedItem.unitLabel
                    : `${selectedItem.unitLabel}s`}{" "}
                  (min {selectedItem.minStock})
                </span>
              </div>

              {/* 1-Click Quick Restock Pills */}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="text-[11px] text-slate-400">Quick Stock In:</span>
                {[10, 25, 50].map((qty) => (
                  <button
                    key={qty}
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleOneClickRestock(selectedItem, qty)}
                    className="cursor-pointer rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 font-mono text-xs font-medium text-emerald-300 transition-colors hover:bg-emerald-500/20 disabled:opacity-50"
                  >
                    +{qty}
                  </button>
                ))}
              </div>
            </div>

            {/* Minimalist iOS Grouped Specs List */}
            <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.025] divide-y divide-white/[0.06] text-xs">
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-slate-400">Batch Code</span>
                <span className="font-mono font-medium text-white">
                  {selectedItem.batch_number}
                </span>
              </div>
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-slate-400">Vault Location</span>
                <span className="font-medium text-white">
                  {selectedItem.warehouseName} ({selectedItem.warehouseCode})
                </span>
              </div>
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-slate-400">Unit Landed Cost</span>
                <span className="font-medium tabular-nums text-white">
                  {formatCurrency(selectedItem.unit_landed_cost)}
                </span>
              </div>
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-slate-400">Est. Retail Price</span>
                <span className="font-medium tabular-nums text-white">
                  {formatCurrency(selectedItem.sellingPrice)}
                </span>
              </div>
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-slate-400">Total Batch Valuation</span>
                <span className="font-semibold tabular-nums text-amber-300">
                  {formatCurrency(selectedItem.valuation)}
                </span>
              </div>
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-slate-400">Shelf-Life / Expiry</span>
                <span
                  className={cn(
                    "font-mono font-medium",
                    selectedItem.isExpiringSoon ? "text-amber-300" : "text-slate-200"
                  )}
                >
                  {selectedItem.expiry_date
                    ? `${selectedItem.expiry_date} (${selectedItem.daysToExpiry}d)`
                    : "Not tracked"}
                </span>
              </div>
            </div>

            {/* Recent SKU Movements */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                <History className="h-3.5 w-3.5 text-slate-400" />
                Recent SKU Activity
              </div>
              {selectedItemMovements.length === 0 ? (
                <p className="text-xs text-slate-500">No recent movements for this SKU.</p>
              ) : (
                <div className="divide-y divide-white/[0.06] rounded-[18px] border border-white/[0.07] bg-white/[0.02] px-3.5">
                  {selectedItemMovements.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-2 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-slate-200">
                          {m.notes || formatMovementLabel(m.movement_type)}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {formatShortDate(m.created_at)}
                        </div>
                      </div>
                      <span
                        className={cn(
                          "shrink-0 font-mono font-semibold tabular-nums",
                          m.quantity_delta > 0 ? "text-emerald-400" : "text-rose-400"
                        )}
                      >
                        {m.quantity_delta > 0 ? `+${m.quantity_delta}` : m.quantity_delta}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Drawer>

      {/* Stock Movement Modal */}
      <GlassDialog
        open={moveOpen}
        onOpenChange={setMoveOpen}
        title="Record Stock Movement"
        description={
          isPreviewInteractive
            ? "Interactive preview movement — updates local vault view immediately."
            : "Executes inside a PostgreSQL transaction with automatic movement logging."
        }
      >
        <form onSubmit={handleMovement} className="space-y-3.5">
          <FormField label="Movement Type">
            <GlassSelect
              value={movementType}
              onChange={(e) =>
                setMovementType(
                  e.target.value as
                    | "stock_in"
                    | "stock_out"
                    | "adjustment"
                    | "transfer_out"
                )
              }
              options={[
                { value: "stock_in", label: "Stock In" },
                { value: "stock_out", label: "Stock Out" },
                { value: "adjustment", label: "Stock Adjustment (Set Exact Qty)" },
                { value: "transfer_out", label: "Warehouse Transfer" },
              ]}
            />
          </FormField>
          <FormField label="Product" required>
            <GlassSelect
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              options={products.map((p) => ({
                value: p.id,
                label: `${p.sku} — ${p.name}`,
              }))}
            />
          </FormField>
          <FormField
            label={movementType === "transfer_out" ? "Source Vault" : "Vault"}
            required
          >
            <GlassSelect
              value={warehouseId}
              onChange={(e) => setWarehouseId(e.target.value)}
              options={warehouses.map((w) => ({ value: w.id, label: w.name }))}
            />
          </FormField>
          {movementType === "transfer_out" && (
            <FormField label="Destination Vault" required>
              <GlassSelect
                value={targetWarehouseId}
                onChange={(e) => setTargetWarehouseId(e.target.value)}
                options={[
                  { value: "", label: "Select destination..." },
                  ...warehouses
                    .filter((w) => w.id !== warehouseId)
                    .map((w) => ({ value: w.id, label: w.name })),
                ]}
              />
            </FormField>
          )}
          <div className="grid gap-3 sm:grid-cols-3">
            <FormField label="Quantity" required>
              <GlassInput
                type="number"
                min={0}
                step="0.01"
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                required
              />
            </FormField>
            <FormField label="Batch Number">
              <GlassInput
                value={batchNumber}
                onChange={(e) => setBatchNumber(e.target.value)}
              />
            </FormField>
            <FormField label="Unit Cost">
              <GlassInput
                type="number"
                min={0}
                step="0.01"
                value={unitCost}
                onChange={(e) => setUnitCost(Number(e.target.value))}
              />
            </FormField>
          </div>
          <FormField label="Notes">
            <GlassInput
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional shipment AWB, invoice, or audit note"
            />
          </FormField>
          <GlassSwitch
            checked={overrideNegative}
            onCheckedChange={setOverrideNegative}
            label="Authorize Negative Stock Override"
            description="Only succeeds if enabled in Business Settings and user is Owner/Admin/Manager."
          />
          <div className="flex justify-end gap-2">
            <GlassButton
              variant="ghost"
              size="sm"
              className="rounded-full"
              onClick={() => setMoveOpen(false)}
            >
              Cancel
            </GlassButton>
            <GlassButton
              type="submit"
              variant="primary"
              size="sm"
              className="rounded-full"
              loading={submitting}
            >
              Commit Movement
            </GlassButton>
          </div>
        </form>
      </GlassDialog>

      {/* New Warehouse Vault Modal */}
      <GlassDialog
        open={whOpen}
        onOpenChange={setWhOpen}
        title="Add Storage Vault"
      >
        <form onSubmit={handleCreateWarehouse} className="space-y-3.5">
          <FormField label="Vault Name" required>
            <GlassInput
              value={whName}
              onChange={(e) => setWhName(e.target.value)}
              placeholder="Sylhet Boutique Vault"
              required
            />
          </FormField>
          <FormField label="Vault Code" required>
            <GlassInput
              value={whCode}
              onChange={(e) => setWhCode(e.target.value)}
              placeholder="WH-SYL-04"
              required
            />
          </FormField>
          <FormField label="Address">
            <GlassInput
              value={whAddress}
              onChange={(e) => setWhAddress(e.target.value)}
              placeholder="Zindabazar, Sylhet"
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <GlassButton
              variant="ghost"
              size="sm"
              className="rounded-full"
              onClick={() => setWhOpen(false)}
            >
              Cancel
            </GlassButton>
            <GlassButton
              type="submit"
              variant="primary"
              size="sm"
              className="rounded-full"
              loading={submitting}
            >
              <Plus className="h-3.5 w-3.5" />
              Create Vault
            </GlassButton>
          </div>
        </form>
      </GlassDialog>
    </div>
  );
}

export default function InventoryPage() {
  return (
    <BackendConnectionGuard moduleTitle="Inventory Management">
      <InventoryWorkspace />
    </BackendConnectionGuard>
  );
}
