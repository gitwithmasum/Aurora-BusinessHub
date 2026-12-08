"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  Archive,
  ArrowUpDown,
  Barcode,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  Layers,
  LayoutGrid,
  List,
  Percent,
  Plus,
  Printer,
  Search,
  Sparkles,
  Tag,
  Trash2,
  TrendingUp,
  Upload,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { resolveIndustryKey, useWorkspace } from "@/context/WorkspaceContext";
import { cn } from "@/lib/utils/cn";
import { formatCurrency } from "@/lib/utils/format";
import { validateStorageUpload } from "@/lib/storage/buckets";
import { exportRowsToCsv, exportRowsToExcel } from "@/lib/operations/exports";
import { printBulkPriceTagSheet } from "@/lib/operations/print-tools";
import type {
  AttributeDef,
  AttrValueRow,
  BrandRow,
  CategoryRow,
  ProductRow,
  SupplierRow,
} from "@/data/demo/products-sample";
import { getProductsSampleForIndustry } from "@/data/demo/industry-profiles";
import { BackendConnectionGuard } from "@/components/operations/BackendConnectionGuard";
import {
  ConfirmDialog,
  DataTable,
  Drawer,
  FilterDropdown,
  FormField,
  GlassBadge,
  GlassButton,
  GlassDialog,
  GlassInput,
  GlassSelect,
  GlassSwitch,
  GlassTextarea,
  PageHeader,
  useToast,
} from "@/components/ui";

type ProductStatusFilter = "all" | "active" | "draft" | "archived" | "high_margin";
type ProductSortKey = "default" | "margin_desc" | "price_desc" | "price_asc" | "name_asc";

interface EnrichedProduct extends ProductRow {
  categoryName: string;
  brandName: string;
  supplierName: string;
  unitProfit: number;
  marginPct: number;
  markupPct: number;
  attrChips: { label: string; value: string }[];
}

function computeProductEconomics(cost: number, price: number) {
  const safeCost = Math.max(0, Number(cost) || 0);
  const safePrice = Math.max(0, Number(price) || 0);
  const unitProfit = safePrice - safeCost;
  const marginPct = safePrice > 0 ? Math.round((unitProfit / safePrice) * 100) : 0;
  const markupPct = safeCost > 0 ? Math.round((unitProfit / safeCost) * 100) : 0;
  return { unitProfit, marginPct, markupPct };
}

function buildDeterministicBarcodeBars(code: string): number[] {
  const seed = code || "AURORA000000";
  const bars: number[] = [2, 1, 2, 1];
  for (let i = 0; i < seed.length; i++) {
    const ch = seed.charCodeAt(i);
    bars.push((ch % 3) + 1, ((ch >> 2) % 2) + 1, ((ch >> 4) % 3) + 1);
  }
  bars.push(1, 2, 1, 2);
  return bars;
}

function MinimalistBarcodeSvg({ code }: { code: string }) {
  const bars = React.useMemo(() => buildDeterministicBarcodeBars(code), [code]);
  let x = 4;
  const rects: { x: number; w: number }[] = [];
  bars.forEach((width, idx) => {
    if (idx % 2 === 0) {
      rects.push({ x, w: width * 1.4 });
    }
    x += width * 1.4 + 0.6;
  });
  const totalWidth = x + 4;

  return (
    <svg
      viewBox={`0 0 ${totalWidth} 36`}
      className="h-9 w-full max-w-[220px]"
      aria-label={`Barcode ${code}`}
    >
      {rects.map((r, i) => (
        <rect
          key={i}
          x={r.x}
          y={2}
          width={r.w}
          height={32}
          rx={0.4}
          fill="currentColor"
        />
      ))}
    </svg>
  );
}

function ProductsWorkspace() {
  const { activeOrg } = useAuth();
  const { activeWorkspace } = useWorkspace();
  const { toast } = useToast();

  const industryKey = React.useMemo(
    () => resolveIndustryKey(activeOrg?.categorySlug, activeWorkspace.industryKey),
    [activeOrg?.categorySlug, activeWorkspace.industryKey]
  );

  const industrySample = React.useMemo(
    () => getProductsSampleForIndustry(industryKey),
    [industryKey]
  );

  const [sampleMode, setSampleMode] = React.useState(!activeOrg);
  const [loading, setLoading] = React.useState(false);

  const [products, setProducts] = React.useState<ProductRow[]>(
    () => industrySample.products
  );
  const [categories, setCategories] = React.useState<CategoryRow[]>(
    () => industrySample.categories
  );
  const [attributes, setAttributes] = React.useState<AttributeDef[]>(
    () => industrySample.attributes
  );
  const [brands, setBrands] = React.useState<BrandRow[]>(
    () => industrySample.brands
  );
  const [suppliers, setSuppliers] = React.useState<SupplierRow[]>(
    () => industrySample.suppliers
  );
  const [attrValues, setAttrValues] = React.useState<AttrValueRow[]>(
    () => industrySample.attributeValues
  );

  // Minimalist iOS Filters, View Mode & Drawer
  const [statusFilter, setStatusFilter] = React.useState<ProductStatusFilter>("all");
  const [catFilter, setCatFilter] = React.useState("all");
  const [brandFilter, setBrandFilter] = React.useState("all");
  const [sortBy, setSortBy] = React.useState<ProductSortKey>("default");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [viewMode, setViewMode] = React.useState<"gallery" | "table">("gallery");
  const [selectedProductId, setSelectedProductId] = React.useState<string | null>(null);

  // Create / Edit / Delete state
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<ProductRow | null>(null);
  const [saving, setSaving] = React.useState(false);

  const [sku, setSku] = React.useState("");
  const [barcode, setBarcode] = React.useState("");
  const [name, setName] = React.useState("");
  const [categoryId, setCategoryId] = React.useState(
    industrySample.categories[0]?.id ?? ""
  );
  const [brandId, setBrandId] = React.useState("");
  const [supplierId, setSupplierId] = React.useState("");
  const [supplierInvoiceRef, setSupplierInvoiceRef] = React.useState("");
  const [imagePath, setImagePath] = React.useState<string | null>(null);
  const [description, setDescription] = React.useState("");
  const [unit, setUnit] = React.useState("unit");
  const [purchaseCost, setPurchaseCost] = React.useState(0);
  const [sellingPrice, setSellingPrice] = React.useState(0);
  const [minStock, setMinStock] = React.useState(10);
  const [status, setStatus] = React.useState<"active" | "draft" | "archived">("active");
  const [notes, setNotes] = React.useState("");
  const [attrMap, setAttrMap] = React.useState<Record<string, string | number | boolean>>({});

  const applySampleData = React.useCallback(() => {
    setProducts(industrySample.products);
    setCategories(industrySample.categories);
    setAttributes(industrySample.attributes);
    setBrands(industrySample.brands);
    setSuppliers(industrySample.suppliers);
    setAttrValues(industrySample.attributeValues);
    setCatFilter("all");
    setBrandFilter("all");
    setSelectedProductId(null);
    setCategoryId(industrySample.categories[0]?.id || "");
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
        `/api/products?organizationId=${activeOrg.organizationId}`
      );
      const json = await res.json();
      if (!res.ok) {
        toast({ title: json.error || "Failed to load products", tone: "error" });
        return;
      }

      const dbProducts: ProductRow[] = json.products ?? [];
      const dbCategories: CategoryRow[] = json.categories ?? [];
      const isDbEmpty = dbProducts.length === 0;

      if (isDbEmpty && sampleMode) {
        applySampleData();
      } else {
        setProducts(dbProducts);
        setCategories(dbCategories);
        setAttributes(json.attributes ?? []);
        setBrands(json.brands ?? []);
        setSuppliers(json.suppliers ?? []);
        setAttrValues(json.attributeValues ?? []);
        if (dbCategories[0]?.id) {
          setCategoryId((prev) => prev || dbCategories[0].id);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [activeOrg, sampleMode, applySampleData, toast]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("action") === "new") {
        setEditingId(null);
        setModalOpen(true);
        window.history.replaceState({}, "", "/products");
      }
    }
  }, []);

  const isPreviewInteractive = !activeOrg || sampleMode;

  const extractAttrMapForProduct = React.useCallback(
    (productId: string) => {
      const map: Record<string, string | number | boolean> = {};
      const pAttrs = attrValues.filter((v) => v.product_id === productId);
      for (const val of pAttrs) {
        const def = attributes.find((a) => a.id === val.attribute_id);
        if (!def) continue;
        if (def.data_type === "number" && val.value_number != null) {
          map[def.key] = val.value_number;
        } else if (def.data_type === "boolean" && val.value_boolean != null) {
          map[def.key] = val.value_boolean;
        } else if (val.value_text != null) {
          map[def.key] = val.value_text;
        }
      }
      return map;
    },
    [attrValues, attributes]
  );

  const resetForm = () => {
    setEditingId(null);
    setSku("");
    setBarcode("");
    setName("");
    setCategoryId(categories[0]?.id ?? "");
    setBrandId("");
    setSupplierId("");
    setSupplierInvoiceRef("");
    setImagePath(null);
    setDescription("");
    setUnit("bottle");
    setPurchaseCost(0);
    setSellingPrice(0);
    setMinStock(10);
    setStatus("active");
    setNotes("");
    setAttrMap({});
  };

  const openEdit = React.useCallback(
    (p: ProductRow) => {
      setEditingId(p.id);
      setSku(p.sku);
      setBarcode(p.barcode ?? "");
      setName(p.name);
      setCategoryId(p.category_id);
      setBrandId(p.brand_id ?? "");
      setSupplierId(p.default_supplier_id ?? "");
      setSupplierInvoiceRef(p.supplier_invoice_ref ?? "");
      setImagePath(p.image_path);
      setDescription(p.description ?? "");
      setUnit(p.unit ?? "bottle");
      setPurchaseCost(Number(p.purchase_cost));
      setSellingPrice(Number(p.selling_price));
      setMinStock(Number(p.min_stock));
      setStatus(p.status);
      setNotes(p.notes ?? "");
      setAttrMap(extractAttrMapForProduct(p.id));
      setModalOpen(true);
    },
    [extractAttrMapForProduct]
  );

  const openDuplicateVariant = React.useCallback(
    (p: ProductRow) => {
      setEditingId(null);
      setSku(`${p.sku}-V2`);
      setBarcode("");
      setName(`${p.name} (Variant)`);
      setCategoryId(p.category_id);
      setBrandId(p.brand_id ?? "");
      setSupplierId(p.default_supplier_id ?? "");
      setSupplierInvoiceRef(p.supplier_invoice_ref ?? "");
      setImagePath(p.image_path);
      setDescription(p.description ?? "");
      setUnit(p.unit ?? "bottle");
      setPurchaseCost(Number(p.purchase_cost));
      setSellingPrice(Number(p.selling_price));
      setMinStock(Number(p.min_stock));
      setStatus("draft");
      setNotes(p.notes ?? "");
      setAttrMap(extractAttrMapForProduct(p.id));
      setSelectedProductId(null);
      setModalOpen(true);
    },
    [extractAttrMapForProduct]
  );

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!activeOrg) {
      toast({
        title: "Sign in to upload product photos",
        description: "Live Supabase Storage uploads require an authenticated organization.",
        tone: "warning",
      });
      return;
    }
    const check = validateStorageUpload("product-images", {
      name: file.name,
      size: file.size,
      type: file.type,
    });
    if (!check.valid) {
      toast({ title: check.reason, tone: "error" });
      return;
    }
    const fd = new FormData();
    fd.append("organizationId", activeOrg.organizationId);
    fd.append("bucket", "product-images");
    fd.append("file", file);
    const res = await fetch("/api/storage/upload", { method: "POST", body: fd });
    const json = await res.json();
    if (!res.ok) {
      toast({ title: json.error || "Image upload failed", tone: "error" });
      return;
    }
    setImagePath(json.path);
    toast({ title: "Product image uploaded", tone: "success" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (isPreviewInteractive) {
        const nextId = editingId ?? `prod-${Date.now()}`;
        const nextRow: ProductRow = {
          id: nextId,
          sku: sku.trim().toUpperCase(),
          barcode: barcode.trim() || null,
          name: name.trim(),
          category_id: categoryId || categories[0]?.id || "cat-edp",
          brand_id: brandId || null,
          default_supplier_id: supplierId || null,
          supplier_invoice_ref: supplierInvoiceRef.trim(),
          image_path: imagePath,
          description: description.trim(),
          unit: unit.trim() || "bottle",
          purchase_cost: Number(purchaseCost) || 0,
          selling_price: Number(sellingPrice) || 0,
          min_stock: Number(minStock) || 0,
          status,
          notes: notes.trim(),
        };

        setProducts((prev) =>
          editingId
            ? prev.map((item) => (item.id === editingId ? nextRow : item))
            : [nextRow, ...prev]
        );

        // Update local attribute values for preview
        const catDefs = attributes.filter((a) => a.category_id === nextRow.category_id);
        setAttrValues((prev) => {
          const kept = prev.filter((v) => v.product_id !== nextId);
          const added: AttrValueRow[] = [];
          for (const def of catDefs) {
            const raw = attrMap[def.key];
            if (raw === undefined || raw === "") continue;
            added.push({
              product_id: nextId,
              attribute_id: def.id,
              value_text:
                def.data_type === "number" || def.data_type === "boolean"
                  ? null
                  : String(raw),
              value_number: def.data_type === "number" ? Number(raw) : null,
              value_boolean: def.data_type === "boolean" ? Boolean(raw) : null,
            });
          }
          return [...kept, ...added];
        });

        toast({
          title: editingId
            ? "Product updated (Preview Mode)"
            : "Product created (Preview Mode)",
          tone: "success",
        });
        setModalOpen(false);
        resetForm();
        return;
      }

      if (!activeOrg) return;
      const payload = {
        id: editingId ?? undefined,
        organizationId: activeOrg.organizationId,
        sku,
        barcode,
        name,
        categoryId,
        brandId: brandId || null,
        defaultSupplierId: supplierId || null,
        supplierInvoiceRef,
        imagePath,
        description,
        unit,
        purchaseCost: Number(purchaseCost) || 0,
        sellingPrice: Number(sellingPrice) || 0,
        minStock: Number(minStock) || 0,
        status,
        notes,
        attributes: attrMap,
      };
      const res = await fetch("/api/products", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: json.error || "Failed to save product", tone: "error" });
        return;
      }
      toast({
        title: editingId ? "Product updated" : "Product created",
        tone: "success",
      });
      setModalOpen(false);
      resetForm();
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleToggleArchive = async (p: ProductRow) => {
    const nextStatus: ProductRow["status"] =
      p.status === "archived" ? "active" : "archived";
    if (isPreviewInteractive) {
      setProducts((prev) =>
        prev.map((row) => (row.id === p.id ? { ...row, status: nextStatus } : row))
      );
      toast({
        title:
          nextStatus === "archived"
            ? `${p.sku} archived (Preview Mode)`
            : `${p.sku} activated (Preview Mode)`,
        tone: "info",
      });
      return;
    }

    if (!activeOrg) return;
    const res = await fetch("/api/products", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: p.id,
        organizationId: activeOrg.organizationId,
        sku: p.sku,
        barcode: p.barcode ?? "",
        name: p.name,
        categoryId: p.category_id,
        brandId: p.brand_id,
        defaultSupplierId: p.default_supplier_id,
        supplierInvoiceRef: p.supplier_invoice_ref,
        imagePath: p.image_path,
        description: p.description,
        unit: p.unit,
        purchaseCost: Number(p.purchase_cost),
        sellingPrice: Number(p.selling_price),
        minStock: Number(p.min_stock),
        status: nextStatus,
        notes: p.notes,
        attributes: extractAttrMapForProduct(p.id),
      }),
    });
    if (res.ok) {
      toast({
        title: nextStatus === "archived" ? "Product archived" : "Product activated",
        tone: "success",
      });
      await loadData();
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    if (isPreviewInteractive) {
      setProducts((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      if (selectedProductId === deleteTarget.id) setSelectedProductId(null);
      toast({ title: "Product removed (Preview Mode)", tone: "success" });
      setDeleteTarget(null);
      return;
    }

    if (!activeOrg) return;
    const res = await fetch(
      `/api/products?organizationId=${activeOrg.organizationId}&id=${deleteTarget.id}`,
      { method: "DELETE" }
    );
    const json = await res.json();
    if (!res.ok) {
      toast({ title: json.error || "Delete failed", tone: "error" });
      return;
    }
    if (selectedProductId === deleteTarget.id) setSelectedProductId(null);
    toast({ title: "Product deleted", tone: "success" });
    setDeleteTarget(null);
    await loadData();
  };

  const handlePrintPriceTag = (item: EnrichedProduct) => {
    const code = item.barcode || item.sku;
    const printWin = window.open("", "_blank", "width=420,height=340");
    if (!printWin) {
      toast({ title: "Allow pop-ups to print showroom tag", tone: "warning" });
      return;
    }
    printWin.document.write(`<!DOCTYPE html>
<html>
<head>
  <title>Tag — ${item.sku}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; margin: 24px; color: #0f172a; }
    .tag { border: 1.5px solid #0f172a; border-radius: 14px; padding: 16px 18px; width: 290px; }
    .brand { font-size: 9px; letter-spacing: 0.22em; text-transform: uppercase; color: #64748b; }
    .name { font-size: 14px; font-weight: 700; margin: 6px 0 2px; }
    .meta { font-size: 11px; color: #475569; margin-bottom: 12px; }
    .row { display: flex; justify-content: space-between; align-items: baseline; border-top: 1px dashed #cbd5e1; padding-top: 10px; }
    .sku { font-family: monospace; font-size: 11px; color: #334155; }
    .price { font-size: 18px; font-weight: 700; }
    .code { font-family: monospace; font-size: 11px; letter-spacing: 0.2em; margin-top: 8px; text-align: center; }
  </style>
</head>
<body>
  <div class="tag">
    <div class="brand">AURORA BUSINESS HUB</div>
    <div class="name">${item.name}</div>
    <div class="meta">${item.brandName} · ${item.categoryName}</div>
    <div class="row">
      <span class="sku">${item.sku}</span>
      <span class="price">${formatCurrency(item.selling_price)}</span>
    </div>
    <div class="code">||||| ${code} |||||</div>
  </div>
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`);
    printWin.document.close();
  };

  const enrichedProducts = React.useMemo<EnrichedProduct[]>(
    () =>
      products.map((p) => {
        const cat = categories.find((c) => c.id === p.category_id);
        const br = brands.find((b) => b.id === p.brand_id);
        const sup = suppliers.find((s) => s.id === p.default_supplier_id);
        const { unitProfit, marginPct, markupPct } = computeProductEconomics(
          p.purchase_cost,
          p.selling_price
        );

        const pVals = attrValues.filter((v) => v.product_id === p.id);
        const attrChips: { label: string; value: string }[] = [];
        for (const val of pVals) {
          const def = attributes.find((a) => a.id === val.attribute_id);
          if (!def) continue;
          let display = "";
          if (def.data_type === "number" && val.value_number != null) {
            display = def.unit ? `${val.value_number}${def.unit}` : String(val.value_number);
          } else if (def.data_type === "boolean" && val.value_boolean != null) {
            display = val.value_boolean ? "Yes" : "No";
          } else if (val.value_text) {
            display = val.value_text;
          }
          if (display) attrChips.push({ label: def.label, value: display });
        }

        return {
          ...p,
          categoryName: cat?.name ?? "Category",
          brandName: br?.name ?? "House Label",
          supplierName: sup?.name ?? "Unassigned",
          unitProfit,
          marginPct,
          markupPct,
          attrChips,
        };
      }),
    [products, categories, brands, suppliers, attrValues, attributes]
  );

  // KPI metrics
  const activeCount = enrichedProducts.filter((p) => p.status === "active").length;
  const draftCount = enrichedProducts.filter((p) => p.status === "draft").length;
  const archivedCount = enrichedProducts.filter((p) => p.status === "archived").length;
  const highMarginCount = enrichedProducts.filter((p) => p.marginPct >= 45).length;

  const avgMarginPct =
    enrichedProducts.length > 0
      ? Math.round(
          enrichedProducts.reduce((s, p) => s + p.marginPct, 0) /
            enrichedProducts.length
        )
      : 0;
  const avgRetailPrice =
    enrichedProducts.length > 0
      ? Math.round(
          enrichedProducts.reduce((s, p) => s + Number(p.selling_price), 0) /
            enrichedProducts.length
        )
      : 0;
  const avgUnitProfit =
    enrichedProducts.length > 0
      ? Math.round(
          enrichedProducts.reduce((s, p) => s + p.unitProfit, 0) /
            enrichedProducts.length
        )
      : 0;

  // Filtered & sorted catalog
  const filteredProducts = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = enrichedProducts.filter((p) => {
      if (statusFilter === "active" && p.status !== "active") return false;
      if (statusFilter === "draft" && p.status !== "draft") return false;
      if (statusFilter === "archived" && p.status !== "archived") return false;
      if (statusFilter === "high_margin" && p.marginPct < 45) return false;
      if (catFilter !== "all" && p.category_id !== catFilter) return false;
      if (brandFilter !== "all" && p.brand_id !== brandFilter) return false;
      if (!q) return true;
      return (
        p.sku.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.brandName.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        (p.barcode ?? "").toLowerCase().includes(q)
      );
    });

    if (sortBy === "margin_desc") {
      return [...list].sort((a, b) => b.marginPct - a.marginPct);
    }
    if (sortBy === "price_desc") {
      return [...list].sort((a, b) => b.selling_price - a.selling_price);
    }
    if (sortBy === "price_asc") {
      return [...list].sort((a, b) => a.selling_price - b.selling_price);
    }
    if (sortBy === "name_asc") {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [enrichedProducts, statusFilter, catFilter, brandFilter, searchQuery, sortBy]);

  const selectedProduct = React.useMemo(
    () => enrichedProducts.find((p) => p.id === selectedProductId) ?? null,
    [enrichedProducts, selectedProductId]
  );

  const activeCategoryAttrs = React.useMemo(
    () => attributes.filter((a) => a.category_id === categoryId),
    [attributes, categoryId]
  );

  // Live calculator in Add/Edit Modal
  const formEconomics = computeProductEconomics(purchaseCost, sellingPrice);

  // Margin ring calc
  const ringRadius = 19;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (Math.min(100, Math.max(0, avgMarginPct)) / 100) * ringCircumference;

  const columns = React.useMemo<ColumnDef<EnrichedProduct>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Product & SKU",
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => setSelectedProductId(row.original.id)}
            className="cursor-pointer text-left group"
          >
            <div className="font-medium text-[var(--aurora-text-strong)] group-hover:text-[var(--aurora-accent)] transition-colors">
              {row.original.name}
            </div>
            <div className="mt-0.5 font-mono text-[11px] text-[var(--aurora-text-muted)]">
              {row.original.sku} · {row.original.brandName}
            </div>
          </button>
        ),
      },
      {
        accessorKey: "categoryName",
        header: "Category",
        cell: ({ row }) => (
          <span className="text-xs text-[var(--aurora-text-muted)]">
            {row.original.categoryName}
          </span>
        ),
      },
      {
        accessorKey: "purchase_cost",
        header: "Cost",
        cell: ({ row }) => (
          <span className="tabular-nums text-xs text-[var(--aurora-text-muted)]">
            {formatCurrency(Number(row.original.purchase_cost))}
          </span>
        ),
      },
      {
        accessorKey: "selling_price",
        header: "Retail Price",
        cell: ({ row }) => (
          <span className="font-semibold tabular-nums text-[var(--aurora-text-strong)]">
            {formatCurrency(Number(row.original.selling_price))}
          </span>
        ),
      },
      {
        accessorKey: "marginPct",
        header: "Margin",
        cell: ({ row }) => (
          <GlassBadge
            tone={
              row.original.marginPct >= 45
                ? "success"
                : row.original.marginPct >= 25
                  ? "info"
                  : "warning"
            }
          >
            {row.original.marginPct}%
          </GlassBadge>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => (
          <GlassBadge
            dot
            tone={
              row.original.status === "active"
                ? "success"
                : row.original.status === "draft"
                  ? "warning"
                  : "neutral"
            }
          >
            {row.original.status}
          </GlassBadge>
        ),
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-1">
            <button
              type="button"
              onClick={() => openEdit(row.original)}
              className="cursor-pointer rounded-full border border-white/[0.08] bg-white/[0.04] p-1.5 text-slate-300 transition-colors hover:text-white"
              title="Edit product"
              aria-label="Edit product"
            >
              <Edit3 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => openDuplicateVariant(row.original)}
              className="cursor-pointer rounded-full border border-white/[0.08] bg-white/[0.04] p-1.5 text-slate-300 transition-colors hover:text-amber-300"
              title="Duplicate variant"
              aria-label="Duplicate variant"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setDeleteTarget(row.original)}
              className="cursor-pointer rounded-full border border-white/[0.08] bg-white/[0.04] p-1.5 text-rose-400 transition-colors hover:bg-rose-500/15"
              title="Delete product"
              aria-label="Delete product"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ),
      },
    ],
    [openEdit, openDuplicateVariant]
  );

  return (
    <div className="space-y-6">
      {/* Minimalist Header */}
      <PageHeader
        title="Product Catalog & Pricing Studio"
        subtitle="Universal product showcase, real-time unit economics, dynamic category specs, and printable tags."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {activeOrg && (
              <GlassButton
                variant={sampleMode ? "primary" : "ghost"}
                size="sm"
                className="rounded-full"
                onClick={() => {
                  const next = !sampleMode;
                  setSampleMode(next);
                  if (next) {
                    applySampleData();
                    toast({ title: "Demo Catalog Active", tone: "info" });
                  } else {
                    void loadData();
                    toast({ title: "Synced Live Catalog", tone: "info" });
                  }
                }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                {sampleMode ? "Demo Catalog" : "Sample"}
              </GlassButton>
            )}
            <GlassButton
              variant="secondary"
              size="sm"
              className="rounded-full"
              onClick={() =>
                exportRowsToCsv(
                  "aurora-products.csv",
                  filteredProducts.map((p) => ({
                    sku: p.sku,
                    barcode: p.barcode ?? "",
                    name: p.name,
                    brand: p.brandName,
                    category: p.categoryName,
                    purchase_cost: p.purchase_cost,
                    selling_price: p.selling_price,
                    margin_pct: `${p.marginPct}%`,
                    status: p.status,
                  }))
                )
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
                exportRowsToExcel(
                  "aurora-products.xlsx",
                  "Products",
                  filteredProducts.map((p) => ({
                    SKU: p.sku,
                    Barcode: p.barcode ?? "",
                    Product: p.name,
                    Brand: p.brandName,
                    Category: p.categoryName,
                    PurchaseCost: p.purchase_cost,
                    SellingPrice: p.selling_price,
                    UnitProfit: p.unitProfit,
                    MarginPct: p.marginPct,
                    Status: p.status,
                  }))
                )
              }
            >
              <Download className="h-3.5 w-3.5" />
              Excel
            </GlassButton>
            <GlassButton
              variant="secondary"
              size="sm"
              className="rounded-full"
              onClick={() => {
                const currency = (
                  activeOrg?.currency === "BDT" ||
                  activeOrg?.currency === "SAR" ||
                  activeOrg?.currency === "USD"
                    ? activeOrg.currency
                    : activeWorkspace.currency
                ) as "BDT" | "SAR" | "USD";
                const ok = printBulkPriceTagSheet(
                  activeOrg?.organizationName ?? activeWorkspace.name,
                  filteredProducts.map((p) => ({
                    sku: p.sku,
                    barcode: p.barcode,
                    name: p.name,
                    brand: p.brandName,
                    price: Number(p.selling_price),
                    currency,
                  }))
                );
                if (!ok) {
                  toast({
                    title:
                      filteredProducts.length === 0
                        ? "No products in current filter to print"
                        : "Allow pop-ups to print barcode tag sheet",
                    tone: "warning",
                  });
                }
              }}
            >
              <Printer className="h-3.5 w-3.5" />
              Print Tags
            </GlassButton>
            <GlassButton
              variant="primary"
              size="sm"
              className="rounded-full shadow-[0_0_16px_rgba(245,186,75,0.22)]"
              onClick={() => {
                resetForm();
                setModalOpen(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              Add Product
            </GlassButton>
          </div>
        }
      />

      {/* 1. Minimalist Catalog KPI Strip */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[24px] border border-white/[0.08] bg-slate-900/50 p-5 backdrop-blur-2xl shadow-[inset_0_1px_0_0_rgba(255,255,255,0.07)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">
              Catalog SKUs
            </span>
            <Layers className="h-4 w-4 text-sky-400/80" />
          </div>
          <div className="mt-2.5 text-2xl font-semibold tracking-tight tabular-nums text-white">
            {enrichedProducts.length}
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            {activeCount} active · {draftCount} draft · {archivedCount} archived
          </p>
        </div>

        {/* Minimalist Margin Ring */}
        <div className="rounded-[24px] border border-white/[0.08] bg-slate-900/50 p-5 backdrop-blur-2xl shadow-[inset_0_1px_0_0_rgba(255,255,255,0.07)]">
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">
                Avg. Gross Margin
              </span>
              <div className="mt-2.5 text-2xl font-semibold tracking-tight tabular-nums text-white">
                {avgMarginPct}%
              </div>
              <p className="mt-1 text-[11px] text-emerald-400/90">
                +{formatCurrency(avgUnitProfit)} avg profit/unit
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
                  stroke={avgMarginPct >= 40 ? "#34d399" : "#fbbf24"}
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-700"
                />
              </svg>
              <Percent className="absolute h-3.5 w-3.5 text-emerald-300/90" />
            </div>
          </div>
        </div>

        <div className="rounded-[24px] border border-white/[0.08] bg-slate-900/50 p-5 backdrop-blur-2xl shadow-[inset_0_1px_0_0_rgba(255,255,255,0.07)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">
              Avg. Retail Price
            </span>
            <Tag className="h-4 w-4 text-amber-300/80" />
          </div>
          <div className="mt-2.5 text-2xl font-semibold tracking-tight tabular-nums text-white">
            {formatCurrency(avgRetailPrice)}
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            Across {brands.length} active brands
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            setStatusFilter((prev) =>
              prev === "high_margin" ? "all" : "high_margin"
            )
          }
          className={cn(
            "cursor-pointer rounded-[24px] border p-5 text-left backdrop-blur-2xl shadow-[inset_0_1px_0_0_rgba(255,255,255,0.07)] transition-all",
            statusFilter === "high_margin"
              ? "border-emerald-400/45 bg-emerald-500/[0.08]"
              : "border-white/[0.08] bg-slate-900/50 hover:border-amber-300/30"
          )}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">
              High-Margin Stars
            </span>
            <TrendingUp className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl font-semibold tracking-tight tabular-nums text-white">
              {highMarginCount}
            </span>
            <span className="text-[11px] text-emerald-300/90">≥ 45% margin</span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            Tap to filter highest-profit SKUs
          </p>
        </button>
      </div>

      {/* 2. Main Minimalist Catalog Surface (Filters + Gallery / Ledger) */}
      <div className="rounded-[26px] border border-white/[0.08] bg-slate-900/50 p-5 backdrop-blur-2xl shadow-[inset_0_1px_0_0_rgba(255,255,255,0.07)] space-y-3.5">
        {/* Row 1: Single-line Status Segmented Control + Search + Gallery/Ledger Toggle */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 md:pb-0">
            <div className="inline-flex shrink-0 flex-nowrap items-center gap-0.5 rounded-full border border-white/[0.08] bg-black/30 p-1">
              {(
                [
                  { key: "all", label: "All", count: enrichedProducts.length },
                  { key: "active", label: "Active", count: activeCount },
                  { key: "draft", label: "Draft", count: draftCount },
                  { key: "archived", label: "Archived", count: archivedCount },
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

            {statusFilter === "high_margin" && (
              <button
                type="button"
                onClick={() => setStatusFilter("all")}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-200 transition-colors hover:bg-emerald-500/25"
              >
                ≥ 45% Margin
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative min-w-0 flex-1 md:w-64 md:flex-none">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search SKU, product, brand..."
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
                onClick={() => setViewMode("gallery")}
                className={cn(
                  "inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-all",
                  viewMode === "gallery"
                    ? "bg-white/[0.15] text-white shadow-sm"
                    : "text-slate-400 hover:text-white"
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Gallery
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

        {/* Row 2: Category Quick Pills + Minimalist Custom Brand & Sort Dropdowns */}
        <div className="flex flex-col gap-2.5 border-t border-white/[0.06] pt-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCatFilter("all")}
              className={cn(
                "cursor-pointer whitespace-nowrap rounded-full border px-3 py-1 text-[11px] font-medium transition-all",
                catFilter === "all"
                  ? "border-amber-300/45 bg-amber-400/12 text-amber-200"
                  : "border-white/[0.07] bg-white/[0.02] text-slate-400 hover:text-white"
              )}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCatFilter(cat.id)}
                className={cn(
                  "cursor-pointer whitespace-nowrap rounded-full border px-3 py-1 text-[11px] font-medium transition-all",
                  catFilter === cat.id
                    ? "border-amber-300/45 bg-amber-400/12 text-amber-200"
                    : "border-white/[0.07] bg-white/[0.02] text-slate-400 hover:text-white"
                )}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <FilterDropdown
              value={brandFilter}
              onChange={setBrandFilter}
              options={[
                { value: "all", label: "All Brands" },
                ...brands.map((b) => ({ value: b.id, label: b.name })),
              ]}
            />
            <FilterDropdown
              value={sortBy}
              onChange={(val) => setSortBy(val as ProductSortKey)}
              icon={<ArrowUpDown className="h-3.5 w-3.5" />}
              options={[
                { value: "default", label: "Featured Order" },
                { value: "margin_desc", label: "Highest Margin" },
                { value: "price_desc", label: "Price: High → Low" },
                { value: "price_asc", label: "Price: Low → High" },
                { value: "name_asc", label: "Name A → Z" },
              ]}
            />
          </div>
        </div>

        {/* 3. Gallery Showcase Cards or Clean Ledger */}
        {viewMode === "gallery" ? (
          filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-[20px] border border-dashed border-white/[0.1] py-14 text-center">
              <Tag className="h-7 w-7 text-slate-500" />
              <p className="mt-2.5 text-sm font-medium text-white">
                No products match your filters
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Try clearing filters or add a new product to your catalog.
              </p>
              <GlassButton
                variant="ghost"
                size="sm"
                className="mt-3 rounded-full"
                onClick={() => {
                  setStatusFilter("all");
                  setCatFilter("all");
                  setBrandFilter("all");
                  setSearchQuery("");
                }}
              >
                Reset Filters
              </GlassButton>
            </div>
          ) : (
            <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
              {filteredProducts.map((item) => {
                const monogram = item.brandName
                  .split(" ")
                  .map((w) => w[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase();
                const dotColor =
                  item.status === "active"
                    ? "bg-emerald-400"
                    : item.status === "draft"
                      ? "bg-amber-400"
                      : "bg-slate-500";

                return (
                  <div
                    key={item.id}
                    onClick={() => setSelectedProductId(item.id)}
                    className="group cursor-pointer rounded-[22px] border border-white/[0.07] bg-white/[0.025] p-4 transition-all hover:border-white/[0.18] hover:bg-white/[0.045]"
                  >
                    {/* Header: Monogram + Title + Margin Pill */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] border border-amber-300/20 bg-gradient-to-br from-amber-400/15 via-slate-900/70 to-slate-950 font-mono text-xs font-semibold text-amber-200">
                          {monogram}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className={cn("h-1.5 w-1.5 rounded-full", dotColor)} />
                            <span className="truncate font-mono text-[10px] text-slate-400">
                              {item.sku}
                            </span>
                          </div>
                          <h3 className="mt-0.5 truncate text-sm font-semibold text-white group-hover:text-amber-200 transition-colors">
                            {item.name}
                          </h3>
                          <p className="truncate text-[11px] text-slate-400">
                            {item.brandName} · {item.categoryName}
                          </p>
                        </div>
                      </div>
                      <span
                        className={cn(
                          "shrink-0 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold",
                          item.marginPct >= 45
                            ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-300"
                            : item.marginPct >= 25
                              ? "border-sky-400/30 bg-sky-500/10 text-sky-300"
                              : "border-amber-400/30 bg-amber-500/10 text-amber-300"
                        )}
                      >
                        {item.marginPct}%
                      </span>
                    </div>

                    {/* Dynamic Spec Chips */}
                    {item.attrChips.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {item.attrChips.slice(0, 3).map((chip) => (
                          <span
                            key={`${item.id}-${chip.label}`}
                            className="rounded-full border border-white/[0.06] bg-white/[0.03] px-2.5 py-0.5 text-[10px] text-slate-300"
                          >
                            {chip.value}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Price & Profit Strip */}
                    <div className="mt-4 flex items-baseline justify-between border-t border-white/[0.06] pt-3 tabular-nums">
                      <div>
                        <div className="text-lg font-semibold text-white">
                          {formatCurrency(item.selling_price)}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Cost {formatCurrency(item.purchase_cost)} ·{" "}
                          <span className="text-emerald-400">
                            +{formatCurrency(item.unitProfit)}
                          </span>
                        </div>
                      </div>
                      <div
                        className="flex items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          className="cursor-pointer rounded-full border border-white/[0.08] bg-white/[0.04] p-1.5 text-slate-300 transition-colors hover:text-white"
                          title="Edit product"
                          aria-label="Edit product"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openDuplicateVariant(item)}
                          className="cursor-pointer rounded-full border border-white/[0.08] bg-white/[0.04] p-1.5 text-slate-300 transition-colors hover:text-amber-300"
                          title="Duplicate variant"
                          aria-label="Duplicate variant"
                        >
                          <Copy className="h-3.5 w-3.5" />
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
            columns={columns}
            data={filteredProducts}
            loading={loading}
            searchPlaceholder="Filter catalog table..."
          />
        )}
      </div>

      {/* 4 & 5. iOS Slide-Over Product Detail Drawer + Unit Economics + Printable Price Tag */}
      <Drawer
        open={Boolean(selectedProduct)}
        onOpenChange={(open) => {
          if (!open) setSelectedProductId(null);
        }}
        title={selectedProduct?.name ?? "Product Detail"}
        description={
          selectedProduct
            ? `${selectedProduct.sku} · ${selectedProduct.brandName}`
            : undefined
        }
        footer={
          selectedProduct && (
            <>
              <GlassButton
                variant="ghost"
                size="sm"
                className="rounded-full"
                onClick={() => void handleToggleArchive(selectedProduct)}
              >
                <Archive className="h-3.5 w-3.5" />
                {selectedProduct.status === "archived" ? "Activate" : "Archive"}
              </GlassButton>
              <GlassButton
                variant="secondary"
                size="sm"
                className="rounded-full"
                onClick={() => openDuplicateVariant(selectedProduct)}
              >
                <Copy className="h-3.5 w-3.5" />
                Duplicate
              </GlassButton>
              <GlassButton
                variant="primary"
                size="sm"
                className="rounded-full"
                onClick={() => {
                  const target = selectedProduct;
                  setSelectedProductId(null);
                  openEdit(target);
                }}
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit
              </GlassButton>
            </>
          )
        }
      >
        {selectedProduct && (
          <div className="space-y-5">
            {/* Unit Economics Visual Breakdown */}
            <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-[0.12em] text-slate-400">
                  Unit Economics
                </span>
                <GlassBadge
                  dot
                  tone={
                    selectedProduct.status === "active"
                      ? "success"
                      : selectedProduct.status === "draft"
                        ? "warning"
                        : "neutral"
                  }
                >
                  {selectedProduct.status}
                </GlassBadge>
              </div>

              <div className="flex items-baseline justify-between tabular-nums">
                <div>
                  <div className="text-2xl font-semibold text-white">
                    {formatCurrency(selectedProduct.selling_price)}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Retail price per {selectedProduct.unit}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-base font-semibold text-emerald-400">
                    +{formatCurrency(selectedProduct.unitProfit)}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {selectedProduct.marginPct}% margin · {selectedProduct.markupPct}% markup
                  </div>
                </div>
              </div>

              {/* Cost vs Profit Capsule Bar */}
              <div className="space-y-1.5">
                <div className="flex h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
                  <div
                    className="h-full bg-slate-500"
                    style={{
                      width: `${Math.max(
                        0,
                        Math.min(100, 100 - selectedProduct.marginPct)
                      )}%`,
                    }}
                  />
                  <div
                    className="h-full bg-emerald-400"
                    style={{
                      width: `${Math.max(0, Math.min(100, selectedProduct.marginPct))}%`,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span>Cost: {formatCurrency(selectedProduct.purchase_cost)}</span>
                  <span className="text-emerald-300">
                    Net Margin: {selectedProduct.marginPct}%
                  </span>
                </div>
              </div>
            </div>

            {/* Minimalist Showroom Price Tag & Barcode Preview */}
            <div className="rounded-[20px] border border-amber-300/20 bg-gradient-to-br from-slate-900/90 via-slate-950/90 to-amber-950/20 p-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-200/80">
                  <Barcode className="h-3.5 w-3.5" />
                  Showroom Label Preview
                </span>
                <button
                  type="button"
                  onClick={() => handlePrintPriceTag(selectedProduct)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-amber-300/30 bg-amber-400/10 px-2.5 py-1 text-[11px] font-medium text-amber-200 transition-colors hover:bg-amber-400/20"
                >
                  <Printer className="h-3 w-3" />
                  Print Tag
                </button>
              </div>
              <div className="mt-3 rounded-[14px] border border-white/[0.08] bg-black/35 p-3.5 text-center">
                <div className="text-[9px] font-semibold uppercase tracking-[0.22em] text-slate-400">
                  AURORA BUSINESS HUB
                </div>
                <div className="mt-1 truncate text-xs font-semibold text-white">
                  {selectedProduct.name}
                </div>
                <div className="mt-2 flex justify-center text-slate-200">
                  <MinimalistBarcodeSvg
                    code={selectedProduct.barcode || selectedProduct.sku}
                  />
                </div>
                <div className="mt-1.5 flex items-center justify-between border-t border-white/[0.07] pt-2 text-xs">
                  <span className="font-mono text-[10px] text-slate-400">
                    {selectedProduct.barcode || selectedProduct.sku}
                  </span>
                  <span className="font-semibold tabular-nums text-amber-300">
                    {formatCurrency(selectedProduct.selling_price)}
                  </span>
                </div>
              </div>
            </div>

            {/* iOS Grouped Specifications */}
            <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.025] divide-y divide-white/[0.06] text-xs">
              <div className="flex items-center justify-between px-4 py-2.5">
                <span className="text-slate-400">Category</span>
                <span className="font-medium text-white">{selectedProduct.categoryName}</span>
              </div>
              <div className="flex items-center justify-between px-4 py-2.5">
                <span className="text-slate-400">Brand House</span>
                <span className="font-medium text-white">{selectedProduct.brandName}</span>
              </div>
              <div className="flex items-center justify-between px-4 py-2.5">
                <span className="text-slate-400">Default Supplier</span>
                <span className="font-medium text-white">{selectedProduct.supplierName}</span>
              </div>
              <div className="flex items-center justify-between px-4 py-2.5">
                <span className="text-slate-400">Min Stock Threshold</span>
                <span className="font-mono font-medium text-white">
                  {selectedProduct.min_stock} {selectedProduct.unit}s
                </span>
              </div>
              {selectedProduct.attrChips.map((chip) => (
                <div
                  key={chip.label}
                  className="flex items-center justify-between px-4 py-2.5"
                >
                  <span className="text-slate-400">{chip.label}</span>
                  <span className="font-medium text-amber-200">{chip.value}</span>
                </div>
              ))}
            </div>

            {selectedProduct.description && (
              <div className="space-y-1 px-1">
                <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  Product Description
                </div>
                <p className="text-xs leading-relaxed text-slate-300">
                  {selectedProduct.description}
                </p>
              </div>
            )}
          </div>
        )}
      </Drawer>

      {/* 6. Create / Edit Modal with Real-Time Margin Calculator */}
      <GlassDialog
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editingId ? "Edit Product" : "Create Product"}
        description="Live profit margin calculates automatically as you enter cost and retail price."
        maxWidth="xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Live Unit Margin Preview Pill */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[16px] border border-white/[0.08] bg-white/[0.03] px-4 py-2.5 text-xs">
            <div className="flex items-center gap-2 text-slate-300">
              <CheckCircle2
                className={cn(
                  "h-4 w-4",
                  formEconomics.unitProfit > 0 ? "text-emerald-400" : "text-amber-400"
                )}
              />
              <span>Live Unit Economics</span>
            </div>
            <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
              <span className="text-slate-300">
                Profit:{" "}
                <strong
                  className={
                    formEconomics.unitProfit >= 0 ? "text-emerald-400" : "text-rose-400"
                  }
                >
                  {formatCurrency(formEconomics.unitProfit)}
                </strong>
              </span>
              <span className="text-slate-300">
                Margin:{" "}
                <strong
                  className={
                    formEconomics.marginPct >= 35
                      ? "text-emerald-400"
                      : formEconomics.marginPct > 0
                        ? "text-amber-300"
                        : "text-rose-400"
                  }
                >
                  {formEconomics.marginPct}%
                </strong>
              </span>
              <span className="text-slate-400">
                Markup: {formEconomics.markupPct}%
              </span>
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-3">
            <FormField label="Product Name" required className="sm:col-span-2">
              <GlassInput
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. AeroPulse Wireless Headphones"
                required
              />
            </FormField>
            <FormField label="SKU" required>
              <GlassInput
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="e.g. SKU-2026-01"
                required
              />
            </FormField>
            <FormField label="Category" required>
              <GlassSelect
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                options={categories.map((c) => ({ value: c.id, label: c.name }))}
              />
            </FormField>
            <FormField label="Brand">
              <GlassSelect
                value={brandId}
                onChange={(e) => setBrandId(e.target.value)}
                options={[
                  { value: "", label: "Select brand..." },
                  ...brands.map((b) => ({ value: b.id, label: b.name })),
                ]}
              />
            </FormField>
            <FormField label="Default Supplier">
              <GlassSelect
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                options={[
                  { value: "", label: "Select supplier..." },
                  ...suppliers.map((s) => ({ value: s.id, label: s.name })),
                ]}
              />
            </FormField>
            <FormField label="Purchase Cost" required>
              <GlassInput
                type="number"
                min={0}
                step="0.01"
                value={purchaseCost}
                onChange={(e) => setPurchaseCost(Number(e.target.value))}
                required
              />
            </FormField>
            <FormField label="Selling Price" required>
              <GlassInput
                type="number"
                min={0}
                step="0.01"
                value={sellingPrice}
                onChange={(e) => setSellingPrice(Number(e.target.value))}
                required
              />
            </FormField>
            <FormField label="Min Stock">
              <GlassInput
                type="number"
                min={0}
                value={minStock}
                onChange={(e) => setMinStock(Number(e.target.value))}
              />
            </FormField>
            <FormField label="Barcode">
              <GlassInput
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                placeholder="EAN-13 / UPC"
              />
            </FormField>
            <FormField label="Unit">
              <GlassInput
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="unit / pcs / box"
              />
            </FormField>
            <FormField label="Supplier Invoice Ref">
              <GlassInput
                value={supplierInvoiceRef}
                onChange={(e) => setSupplierInvoiceRef(e.target.value)}
              />
            </FormField>
            <FormField label="Status">
              <GlassSelect
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as "active" | "draft" | "archived")
                }
                options={[
                  { value: "active", label: "Active" },
                  { value: "draft", label: "Draft" },
                  { value: "archived", label: "Archived" },
                ]}
              />
            </FormField>
            <FormField label="Product Image" className="sm:col-span-2">
              <label className="aurora-glass-subtle flex h-10 cursor-pointer items-center gap-2 rounded-[16px] border border-dashed border-[var(--aurora-glass-border-strong)] px-3.5 text-xs">
                <Upload className="h-3.5 w-3.5 text-[var(--aurora-accent)]" />
                <span className="truncate">
                  {imagePath ? `Uploaded: ${imagePath}` : "Upload PNG/JPEG/WebP (max 5MB)"}
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={handleImageUpload}
                />
              </label>
            </FormField>
          </div>

          {activeCategoryAttrs.length > 0 && (
            <div className="aurora-glass-subtle space-y-3 rounded-2xl p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--aurora-text-strong)]">
                <Sparkles className="h-3.5 w-3.5 text-[var(--aurora-accent)]" />
                Category Attributes ({activeCategoryAttrs.length})
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {activeCategoryAttrs.map((attr) => {
                  const val = attrMap[attr.key];
                  if (attr.data_type === "boolean") {
                    return (
                      <GlassSwitch
                        key={attr.id}
                        checked={Boolean(val)}
                        onCheckedChange={(checked) =>
                          setAttrMap((prev) => ({ ...prev, [attr.key]: checked }))
                        }
                        label={attr.label}
                      />
                    );
                  }
                  if (attr.data_type === "select" && Array.isArray(attr.options)) {
                    return (
                      <FormField
                        key={attr.id}
                        label={attr.label}
                        required={attr.is_required}
                      >
                        <GlassSelect
                          value={String(val ?? "")}
                          onChange={(e) =>
                            setAttrMap((prev) => ({
                              ...prev,
                              [attr.key]: e.target.value,
                            }))
                          }
                          options={[
                            { value: "", label: `Select ${attr.label}...` },
                            ...attr.options.map((o) => ({ value: o, label: o })),
                          ]}
                        />
                      </FormField>
                    );
                  }
                  return (
                    <FormField
                      key={attr.id}
                      label={attr.unit ? `${attr.label} (${attr.unit})` : attr.label}
                      required={attr.is_required}
                    >
                      <GlassInput
                        type={attr.data_type === "number" ? "number" : "text"}
                        value={val != null ? String(val) : ""}
                        onChange={(e) =>
                          setAttrMap((prev) => ({
                            ...prev,
                            [attr.key]:
                              attr.data_type === "number"
                                ? Number(e.target.value)
                                : e.target.value,
                          }))
                        }
                      />
                    </FormField>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Description">
              <GlassTextarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </FormField>
            <FormField label="Internal Notes">
              <GlassTextarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </FormField>
          </div>

          <div className="flex justify-end gap-2">
            <GlassButton
              variant="ghost"
              size="sm"
              className="rounded-full"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </GlassButton>
            <GlassButton
              type="submit"
              variant="primary"
              size="sm"
              className="rounded-full"
              loading={saving}
            >
              {editingId ? "Update Product" : "Create Product"}
            </GlassButton>
          </div>
        </form>
      </GlassDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Product?"
        description={`Delete "${deleteTarget?.name}" (${deleteTarget?.sku})? This cannot be undone if no transactions reference it.`}
        confirmLabel="Delete"
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
}

export default function ProductsPage() {
  return (
    <BackendConnectionGuard moduleTitle="Product Management">
      <ProductsWorkspace />
    </BackendConnectionGuard>
  );
}
