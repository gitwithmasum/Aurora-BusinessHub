"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  Award,
  CheckCircle2,
  Download,
  Edit3,
  Globe2,
  Layers,
  LayoutGrid,
  List,
  Plus,
  Search,
  Sliders,
  Sparkles,
  Tag,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { resolveIndustryKey, useWorkspace } from "@/context/WorkspaceContext";
import { cn } from "@/lib/utils/cn";
import { formatCurrency } from "@/lib/utils/format";
import { validateStorageUpload } from "@/lib/storage/buckets";
import { exportRowsToCsv, exportRowsToExcel } from "@/lib/operations/exports";
import type {
  AttributeRow,
  BrandProductPreview,
  BrandRow,
  CategoryRow,
} from "@/data/demo/categories-brands-sample";
import { getCategoriesBrandsSampleForIndustry } from "@/data/demo/industry-profiles";
import { BackendConnectionGuard } from "@/components/operations/BackendConnectionGuard";
import {
  ConfirmDialog,
  DataTable,
  Drawer,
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

function buildMonogram(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "BR";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

function CategoriesBrandsWorkspace() {
  const { activeOrg } = useAuth();
  const { activeWorkspace } = useWorkspace();
  const { toast } = useToast();

  const industryKey = React.useMemo(
    () => resolveIndustryKey(activeOrg?.categorySlug, activeWorkspace.industryKey),
    [activeOrg?.categorySlug, activeWorkspace.industryKey]
  );

  const industrySample = React.useMemo(
    () => getCategoriesBrandsSampleForIndustry(industryKey),
    [industryKey]
  );

  const [sampleMode, setSampleMode] = React.useState(!activeOrg);
  const [loading, setLoading] = React.useState(false);

  const [brands, setBrands] = React.useState<BrandRow[]>(
    () => industrySample.brands
  );
  const [categories, setCategories] = React.useState<CategoryRow[]>(
    () => industrySample.categories
  );
  const [attributes, setAttributes] = React.useState<AttributeRow[]>(
    () => industrySample.attributes
  );
  const [brandProducts, setBrandProducts] = React.useState<BrandProductPreview[]>(
    () => industrySample.brandProducts
  );

  // Minimalist iOS Workspace Navigation & Filters
  const [activeTab, setActiveTab] = React.useState<"brands" | "categories">("brands");
  const [brandView, setBrandView] = React.useState<"cards" | "table">("cards");
  const [originFilter, setOriginFilter] = React.useState<string>("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedBrandId, setSelectedBrandId] = React.useState<string | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = React.useState<string>(
    industrySample.categories[0]?.id ?? ""
  );

  // Modals & CRUD State
  const [brandModalOpen, setBrandModalOpen] = React.useState(false);
  const [editingBrandId, setEditingBrandId] = React.useState<string | null>(null);
  const [catModalOpen, setCatModalOpen] = React.useState(false);
  const [attrModalOpen, setAttrModalOpen] = React.useState(false);
  const [deleteBrand, setDeleteBrand] = React.useState<BrandRow | null>(null);
  const [saving, setSaving] = React.useState(false);

  // Brand Form
  const [brandName, setBrandName] = React.useState("");
  const [brandCountry, setBrandCountry] = React.useState("");
  const [brandDesc, setBrandDesc] = React.useState("");
  const [brandLogo, setBrandLogo] = React.useState<string | null>(null);

  // Category Form
  const [catName, setCatName] = React.useState("");
  const [catDesc, setCatDesc] = React.useState("");

  // Attribute Form
  const [attrLabel, setAttrLabel] = React.useState("");
  const [attrKey, setAttrKey] = React.useState("");
  const [attrType, setAttrType] = React.useState<
    "text" | "number" | "select" | "boolean" | "date"
  >("text");
  const [attrUnit, setAttrUnit] = React.useState("");
  const [attrOptions, setAttrOptions] = React.useState("");
  const [attrRequired, setAttrRequired] = React.useState(false);

  const applySampleData = React.useCallback(() => {
    setBrands(industrySample.brands);
    setCategories(industrySample.categories);
    setAttributes(industrySample.attributes);
    setBrandProducts(industrySample.brandProducts);
    setOriginFilter("all");
    setSelectedBrandId(null);
    setSelectedCategoryId(industrySample.categories[0]?.id || "");
  }, [industrySample]);

  const loadAll = React.useCallback(async () => {
    if (!activeOrg) {
      applySampleData();
      setSampleMode(true);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [bRes, cRes] = await Promise.all([
        fetch(`/api/brands?organizationId=${activeOrg.organizationId}`),
        fetch(`/api/categories?organizationId=${activeOrg.organizationId}`),
      ]);
      const [bJson, cJson] = await Promise.all([bRes.json(), cRes.json()]);

      const dbBrands: BrandRow[] = bRes.ok ? (bJson.brands ?? []) : [];
      const dbCats: CategoryRow[] = cRes.ok ? (cJson.categories ?? []) : [];
      const dbAttrs: AttributeRow[] = cRes.ok ? (cJson.attributes ?? []) : [];

      const isDbEmpty = dbBrands.length === 0 && dbCats.length === 0;
      if (isDbEmpty && sampleMode) {
        applySampleData();
      } else {
        setBrands(dbBrands);
        setCategories(dbCats);
        setAttributes(dbAttrs);
        if (dbCats[0]?.id) {
          setSelectedCategoryId((prev) =>
            dbCats.some((c) => c.id === prev) ? prev : dbCats[0].id
          );
        }
      }
    } finally {
      setLoading(false);
    }
  }, [activeOrg, sampleMode, applySampleData]);

  React.useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const isPreviewInteractive = !activeOrg || sampleMode;

  const openAddBrand = () => {
    setEditingBrandId(null);
    setBrandName("");
    setBrandCountry("");
    setBrandDesc("");
    setBrandLogo(null);
    setBrandModalOpen(true);
  };

  const openEditBrand = React.useCallback((b: BrandRow) => {
    setEditingBrandId(b.id);
    setBrandName(b.name);
    setBrandCountry(b.country_of_origin ?? "");
    setBrandDesc(b.description ?? "");
    setBrandLogo(b.logo_path);
    setSelectedBrandId(null);
    setBrandModalOpen(true);
  }, []);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!activeOrg) {
      toast({
        title: "Sign in to upload brand logos",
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
    if (res.ok) {
      setBrandLogo(json.path);
      toast({ title: "Brand logo uploaded", tone: "success" });
    } else {
      toast({ title: json.error || "Upload failed", tone: "error" });
    }
  };

  const handleSaveBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (isPreviewInteractive) {
        if (editingBrandId) {
          setBrands((prev) =>
            prev.map((b) =>
              b.id === editingBrandId
                ? {
                    ...b,
                    name: brandName.trim(),
                    country_of_origin: brandCountry.trim() || null,
                    description: brandDesc.trim(),
                    logo_path: brandLogo,
                  }
                : b
            )
          );
          toast({ title: `Brand "${brandName}" updated (Preview Mode)`, tone: "success" });
        } else {
          const created: BrandRow = {
            id: `br-${Date.now()}`,
            name: brandName.trim(),
            country_of_origin: brandCountry.trim() || "Global",
            description: brandDesc.trim(),
            logo_path: brandLogo,
            skuCount: 0,
            avgMarginPct: 48,
          };
          setBrands((prev) => [created, ...prev]);
          toast({ title: `Brand "${created.name}" created (Preview Mode)`, tone: "success" });
        }
        setBrandModalOpen(false);
        return;
      }

      if (!activeOrg) return;
      const res = await fetch("/api/brands", {
        method: editingBrandId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingBrandId ?? undefined,
          organizationId: activeOrg.organizationId,
          name: brandName,
          countryOfOrigin: brandCountry,
          description: brandDesc,
          logoPath: brandLogo,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: json.error || "Failed to save brand", tone: "error" });
        return;
      }
      toast({
        title: editingBrandId
          ? `Brand "${brandName}" updated`
          : `Brand "${brandName}" created`,
        tone: "success",
      });
      setBrandModalOpen(false);
      await loadAll();
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBrand = async () => {
    if (!deleteBrand) return;
    if (isPreviewInteractive) {
      setBrands((prev) => prev.filter((b) => b.id !== deleteBrand.id));
      if (selectedBrandId === deleteBrand.id) setSelectedBrandId(null);
      toast({ title: "Brand removed (Preview Mode)", tone: "success" });
      setDeleteBrand(null);
      return;
    }

    if (!activeOrg) return;
    const res = await fetch(
      `/api/brands?organizationId=${activeOrg.organizationId}&id=${deleteBrand.id}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      if (selectedBrandId === deleteBrand.id) setSelectedBrandId(null);
      toast({ title: "Brand deleted", tone: "success" });
      setDeleteBrand(null);
      await loadAll();
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (isPreviewInteractive) {
        const slug = catName
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");
        const created: CategoryRow = {
          id: `cat-${Date.now()}`,
          slug: slug || `custom-${Date.now()}`,
          name: catName.trim(),
          description: catDesc.trim() || "Custom product category schema.",
          is_system_preset: false,
        };
        setCategories((prev) => [...prev, created]);
        setSelectedCategoryId(created.id);
        setActiveTab("categories");
        toast({ title: `Category "${created.name}" created (Preview Mode)`, tone: "success" });
        setCatModalOpen(false);
        setCatName("");
        setCatDesc("");
        return;
      }

      if (!activeOrg) return;
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "category",
          organizationId: activeOrg.organizationId,
          name: catName,
          description: catDesc,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: json.error || "Failed to create category", tone: "error" });
        return;
      }
      toast({ title: `Category "${catName}" created`, tone: "success" });
      setCatModalOpen(false);
      setCatName("");
      setCatDesc("");
      setActiveTab("categories");
      await loadAll();
    } finally {
      setSaving(false);
    }
  };

  const handleCreateAttribute = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetCategory =
      categories.find((c) => c.id === selectedCategoryId) ?? categories[0];
    if (!targetCategory) {
      toast({ title: "Create a category first", tone: "warning" });
      return;
    }

    const sanitizedKey = (
      attrKey.trim() ||
      attrLabel
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_|_$/g, "")
    ).toLowerCase();

    const parsedOptions =
      attrType === "select"
        ? attrOptions
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

    setSaving(true);
    try {
      if (isPreviewInteractive) {
        const created: AttributeRow = {
          id: `attr-${Date.now()}`,
          category_id: targetCategory.id,
          key: sanitizedKey || "custom_field",
          label: attrLabel.trim(),
          data_type: attrType,
          options: parsedOptions,
          unit: attrUnit.trim() || null,
          is_required: attrRequired,
        };
        setAttributes((prev) => [...prev, created]);
        toast({
          title: `Added "${created.label}" to ${targetCategory.name} (Preview Mode)`,
          tone: "success",
        });
        setAttrModalOpen(false);
        setAttrLabel("");
        setAttrKey("");
        setAttrUnit("");
        setAttrOptions("");
        setAttrRequired(false);
        return;
      }

      if (!activeOrg) return;
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "attribute",
          organizationId: activeOrg.organizationId,
          categoryId: targetCategory.id,
          key: sanitizedKey,
          label: attrLabel.trim(),
          dataType: attrType,
          unit: attrUnit.trim() || null,
          options: parsedOptions,
          isRequired: attrRequired,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: json.error || "Failed to add attribute", tone: "error" });
        return;
      }
      toast({ title: `Added attribute "${attrLabel}"`, tone: "success" });
      setAttrModalOpen(false);
      setAttrLabel("");
      setAttrKey("");
      setAttrUnit("");
      setAttrOptions("");
      setAttrRequired(false);
      await loadAll();
    } finally {
      setSaving(false);
    }
  };

  // Derived origins & KPI metrics
  const origins = React.useMemo(() => {
    const counts = new Map<string, number>();
    for (const b of brands) {
      const c = (b.country_of_origin || "Unspecified").trim();
      counts.set(c, (counts.get(c) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([country, count]) => ({ country, count }))
      .sort((a, b) => b.count - a.count);
  }, [brands]);

  const topOrigin = origins[0] ?? { country: "Global", count: 0 };
  const activeCategory =
    categories.find((c) => c.id === selectedCategoryId) ?? categories[0] ?? null;
  const activeCategoryAttributes = React.useMemo(
    () =>
      activeCategory
        ? attributes.filter((a) => a.category_id === activeCategory.id)
        : [],
    [attributes, activeCategory]
  );

  const categoriesWithAttributesCount = React.useMemo(() => {
    return categories.filter((c) =>
      attributes.some((a) => a.category_id === c.id)
    ).length;
  }, [categories, attributes]);

  const schemaCoveragePct =
    categories.length > 0
      ? Math.round((categoriesWithAttributesCount / categories.length) * 100)
      : 100;

  const filteredBrands = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return brands.filter((b) => {
      const origin = (b.country_of_origin || "Unspecified").trim();
      if (originFilter !== "all" && origin !== originFilter) return false;
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        origin.toLowerCase().includes(q) ||
        (b.description ?? "").toLowerCase().includes(q)
      );
    });
  }, [brands, originFilter, searchQuery]);

  const selectedBrand = React.useMemo(
    () => brands.find((b) => b.id === selectedBrandId) ?? null,
    [brands, selectedBrandId]
  );

  const selectedBrandProducts = React.useMemo(
    () =>
      selectedBrand
        ? brandProducts.filter((p) => p.brandId === selectedBrand.id)
        : [],
    [brandProducts, selectedBrand]
  );

  const ringRadius = 19;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (schemaCoveragePct / 100) * ringCircumference;

  const brandColumns = React.useMemo<ColumnDef<BrandRow>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Brand House",
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => setSelectedBrandId(row.original.id)}
            className="flex cursor-pointer items-center gap-3 text-left group"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border border-amber-300/20 bg-amber-400/10 font-mono text-[11px] font-semibold text-amber-200">
              {buildMonogram(row.original.name)}
            </div>
            <div className="min-w-0">
              <div className="font-medium text-[var(--aurora-text-strong)] group-hover:text-[var(--aurora-accent)] transition-colors">
                {row.original.name}
              </div>
              <div className="max-w-xs truncate text-[11px] text-[var(--aurora-text-muted)]">
                {row.original.description || "No description"}
              </div>
            </div>
          </button>
        ),
      },
      {
        accessorKey: "country_of_origin",
        header: "Origin",
        cell: ({ row }) => (
          <GlassBadge tone="info">
            {row.original.country_of_origin || "Unspecified"}
          </GlassBadge>
        ),
      },
      {
        accessorKey: "skuCount",
        header: "Portfolio",
        cell: ({ row }) => (
          <span className="font-mono text-xs tabular-nums text-[var(--aurora-text-strong)]">
            {row.original.skuCount ?? 0} SKUs
          </span>
        ),
      },
      {
        accessorKey: "avgMarginPct",
        header: "Avg Margin",
        cell: ({ row }) =>
          row.original.avgMarginPct != null ? (
            <GlassBadge
              tone={row.original.avgMarginPct >= 45 ? "success" : "warning"}
            >
              {row.original.avgMarginPct}%
            </GlassBadge>
          ) : (
            <span className="text-xs text-slate-500">—</span>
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
              onClick={() => openEditBrand(row.original)}
              className="cursor-pointer rounded-full border border-white/[0.08] bg-white/[0.04] p-1.5 text-slate-300 transition-colors hover:text-white"
              title="Edit brand"
              aria-label="Edit brand"
            >
              <Edit3 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setDeleteBrand(row.original)}
              className="cursor-pointer rounded-full border border-white/[0.08] bg-white/[0.04] p-1.5 text-rose-400 transition-colors hover:bg-rose-500/15"
              title="Delete brand"
              aria-label="Delete brand"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ),
      },
    ],
    [openEditBrand]
  );

  return (
    <div className="space-y-6">
      {/* Minimalist Page Header */}
      <PageHeader
        title="Brands & Category Schema"
        subtitle="Manage your brands, origin portfolios, custom product categories, and dynamic attributes for any industry."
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
                    toast({ title: "Demo Houses & Schema Active", tone: "info" });
                  } else {
                    void loadAll();
                    toast({ title: "Synced Live Registry", tone: "info" });
                  }
                }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                {sampleMode ? "Demo Registry" : "Sample"}
              </GlassButton>
            )}
            <GlassButton
              variant="secondary"
              size="sm"
              className="rounded-full"
              onClick={() =>
                exportRowsToCsv(
                  "aurora-brands.csv",
                  filteredBrands.map((b) => ({
                    name: b.name,
                    origin: b.country_of_origin ?? "",
                    skus: b.skuCount ?? 0,
                    avg_margin_pct: b.avgMarginPct ?? "",
                    description: b.description,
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
                  "aurora-brands.xlsx",
                  "Brands",
                  filteredBrands.map((b) => ({
                    Brand: b.name,
                    Origin: b.country_of_origin ?? "",
                    SKUs: b.skuCount ?? 0,
                    AvgMarginPct: b.avgMarginPct ?? 0,
                    Description: b.description,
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
              onClick={() => setCatModalOpen(true)}
            >
              <Plus className="h-3.5 w-3.5" />
              New Category
            </GlassButton>
            <GlassButton
              variant="primary"
              size="sm"
              className="rounded-full shadow-[0_0_16px_rgba(245,186,75,0.22)]"
              onClick={openAddBrand}
            >
              <Plus className="h-3.5 w-3.5" />
              Add Brand
            </GlassButton>
          </div>
        }
      />

      {/* 1. Minimalist Catalog Architecture KPI Strip */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[24px] border border-white/[0.08] bg-slate-900/50 p-5 backdrop-blur-2xl shadow-[inset_0_1px_0_0_rgba(255,255,255,0.07)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">
              Brand Houses
            </span>
            <Award className="h-4 w-4 text-amber-300/80" />
          </div>
          <div className="mt-2.5 text-2xl font-semibold tracking-tight tabular-nums text-white">
            {brands.length}
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            Spanning {origins.length} global origin{origins.length === 1 ? "" : "s"}
          </p>
        </div>

        <div className="rounded-[24px] border border-white/[0.08] bg-slate-900/50 p-5 backdrop-blur-2xl shadow-[inset_0_1px_0_0_rgba(255,255,255,0.07)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">
              Categories
            </span>
            <Layers className="h-4 w-4 text-sky-400/80" />
          </div>
          <div className="mt-2.5 text-2xl font-semibold tracking-tight tabular-nums text-white">
            {categories.length}
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            Shared product architecture
          </p>
        </div>

        {/* Minimalist Schema Coverage Ring */}
        <div className="rounded-[24px] border border-white/[0.08] bg-slate-900/50 p-5 backdrop-blur-2xl shadow-[inset_0_1px_0_0_rgba(255,255,255,0.07)]">
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">
                Schema Fields
              </span>
              <div className="mt-2.5 text-2xl font-semibold tracking-tight tabular-nums text-white">
                {attributes.length}
              </div>
              <p className="mt-1 text-[11px] text-emerald-400/90">
                {schemaCoveragePct}% category coverage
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
                  stroke="#34d399"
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

        {/* Clickable Top Origin Hub Tile */}
        <button
          type="button"
          onClick={() => {
            setActiveTab("brands");
            setOriginFilter((prev) =>
              prev === topOrigin.country ? "all" : topOrigin.country
            );
          }}
          className={cn(
            "cursor-pointer rounded-[24px] border p-5 text-left backdrop-blur-2xl shadow-[inset_0_1px_0_0_rgba(255,255,255,0.07)] transition-all",
            originFilter === topOrigin.country
              ? "border-sky-400/45 bg-sky-500/[0.08]"
              : "border-white/[0.08] bg-slate-900/50 hover:border-amber-300/30"
          )}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">
              Top Origin Hub
            </span>
            <Globe2 className="h-4 w-4 text-sky-400" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="truncate text-2xl font-semibold tracking-tight text-white">
              {topOrigin.country}
            </span>
            <span className="shrink-0 text-[11px] text-sky-300/90">
              {topOrigin.count} houses
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            Tap to filter brands by origin
          </p>
        </button>
      </div>

      {/* 2. Main Frosted Surface with Single-Line iOS Segmented Workspace Switcher */}
      <div className="rounded-[26px] border border-white/[0.08] bg-slate-900/50 p-5 backdrop-blur-2xl shadow-[inset_0_1px_0_0_rgba(255,255,255,0.07)] space-y-5">
        {/* Top Row: Segmented Workspace Switcher + Contextual Controls */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="overflow-x-auto pb-0.5 md:pb-0">
            <div className="inline-flex shrink-0 flex-nowrap items-center gap-0.5 rounded-full border border-white/[0.08] bg-black/30 p-1">
              <button
                type="button"
                onClick={() => setActiveTab("brands")}
                className={cn(
                  "inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition-all",
                  activeTab === "brands"
                    ? "bg-white text-slate-950 shadow-sm"
                    : "text-slate-400 hover:text-white"
                )}
              >
                Brand Houses
                <span
                  className={cn(
                    "ml-1.5 font-mono text-[10px]",
                    activeTab === "brands" ? "text-slate-600" : "text-slate-500"
                  )}
                >
                  {brands.length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("categories")}
                className={cn(
                  "inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition-all",
                  activeTab === "categories"
                    ? "bg-white text-slate-950 shadow-sm"
                    : "text-slate-400 hover:text-white"
                )}
              >
                Categories &amp; Schema
                <span
                  className={cn(
                    "ml-1.5 font-mono text-[10px]",
                    activeTab === "categories" ? "text-slate-600" : "text-slate-500"
                  )}
                >
                  {categories.length}
                </span>
              </button>
            </div>
          </div>

          {activeTab === "brands" ? (
            <div className="flex items-center gap-2.5">
              <div className="relative min-w-0 flex-1 md:w-64 md:flex-none">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search brand house or origin..."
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
                  onClick={() => setBrandView("cards")}
                  className={cn(
                    "inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-all",
                    brandView === "cards"
                      ? "bg-white/[0.15] text-white shadow-sm"
                      : "text-slate-400 hover:text-white"
                  )}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  Cards
                </button>
                <button
                  type="button"
                  onClick={() => setBrandView("table")}
                  className={cn(
                    "inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-all",
                    brandView === "table"
                      ? "bg-white/[0.15] text-white shadow-sm"
                      : "text-slate-400 hover:text-white"
                  )}
                >
                  <List className="h-3.5 w-3.5" />
                  Directory
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <GlassButton
                variant="primary"
                size="sm"
                className="rounded-full"
                onClick={() => setAttrModalOpen(true)}
                disabled={!activeCategory}
              >
                <Sliders className="h-3.5 w-3.5" />
                Add Attribute
              </GlassButton>
            </div>
          )}
        </div>

        {/* === TAB 1: LUXURY BRAND HOUSES === */}
        {activeTab === "brands" && (
          <div className="space-y-4">
            {/* Origin Filter Pills Row */}
            <div className="flex flex-wrap items-center gap-1.5 border-t border-white/[0.06] pt-3">
              <button
                type="button"
                onClick={() => setOriginFilter("all")}
                className={cn(
                  "cursor-pointer whitespace-nowrap rounded-full border px-3 py-1 text-[11px] font-medium transition-all",
                  originFilter === "all"
                    ? "border-amber-300/45 bg-amber-400/12 text-amber-200"
                    : "border-white/[0.07] bg-white/[0.02] text-slate-400 hover:text-white"
                )}
              >
                All Origins ({brands.length})
              </button>
              {origins.map((o) => (
                <button
                  key={o.country}
                  type="button"
                  onClick={() => setOriginFilter(o.country)}
                  className={cn(
                    "cursor-pointer whitespace-nowrap rounded-full border px-3 py-1 text-[11px] font-medium transition-all",
                    originFilter === o.country
                      ? "border-amber-300/45 bg-amber-400/12 text-amber-200"
                      : "border-white/[0.07] bg-white/[0.02] text-slate-400 hover:text-white"
                  )}
                >
                  {o.country}
                  <span className="ml-1 font-mono text-[10px] opacity-70">
                    {o.count}
                  </span>
                </button>
              ))}
            </div>

            {brandView === "cards" ? (
              filteredBrands.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-[20px] border border-dashed border-white/[0.1] py-14 text-center">
                  <Award className="h-7 w-7 text-slate-500" />
                  <p className="mt-2.5 text-sm font-medium text-white">
                    No brand houses match this filter
                  </p>
                  <GlassButton
                    variant="ghost"
                    size="sm"
                    className="mt-3 rounded-full"
                    onClick={() => {
                      setOriginFilter("all");
                      setSearchQuery("");
                    }}
                  >
                    Reset Filters
                  </GlassButton>
                </div>
              ) : (
                <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredBrands.map((brand) => (
                    <div
                      key={brand.id}
                      onClick={() => setSelectedBrandId(brand.id)}
                      className="group flex cursor-pointer flex-col justify-between rounded-[22px] border border-white/[0.07] bg-white/[0.025] p-4 transition-all hover:border-white/[0.18] hover:bg-white/[0.045]"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] border border-amber-300/25 bg-gradient-to-br from-amber-400/15 via-slate-900/70 to-slate-950 font-mono text-xs font-semibold text-amber-200 shadow-[0_0_16px_rgba(245,186,75,0.1)]">
                              {buildMonogram(brand.name)}
                            </div>
                            <div className="min-w-0">
                              <h3 className="truncate text-sm font-semibold text-white group-hover:text-amber-200 transition-colors">
                                {brand.name}
                              </h3>
                              <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400">
                                <Globe2 className="h-3 w-3 text-sky-400/80" />
                                <span>{brand.country_of_origin || "Global"}</span>
                              </div>
                            </div>
                          </div>
                          {brand.avgMarginPct != null && (
                            <span
                              className={cn(
                                "shrink-0 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold",
                                brand.avgMarginPct >= 45
                                  ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-300"
                                  : "border-amber-400/30 bg-amber-500/10 text-amber-300"
                              )}
                            >
                              {brand.avgMarginPct}% avg
                            </span>
                          )}
                        </div>

                        <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-400">
                          {brand.description || "Curated luxury house registered in your catalog."}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3">
                        <span className="font-mono text-[11px] text-slate-400">
                          {brand.skuCount ?? 0} active SKUs
                        </span>
                        <div
                          className="flex items-center gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => openEditBrand(brand)}
                            className="cursor-pointer rounded-full border border-white/[0.08] bg-white/[0.04] p-1.5 text-slate-300 transition-colors hover:text-white"
                            title="Edit brand"
                            aria-label="Edit brand"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteBrand(brand)}
                            className="cursor-pointer rounded-full border border-white/[0.08] bg-white/[0.04] p-1.5 text-rose-400 transition-colors hover:bg-rose-500/15"
                            title="Delete brand"
                            aria-label="Delete brand"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )
            ) : (
              <DataTable
                columns={brandColumns}
                data={filteredBrands}
                loading={loading}
                searchPlaceholder="Filter brand directory..."
              />
            )}
          </div>
        )}

        {/* === TAB 2: CATEGORIES & DYNAMIC ATTRIBUTE SCHEMA STUDIO (iOS Master-Detail) === */}
        {activeTab === "categories" && (
          <div className="grid gap-5 border-t border-white/[0.06] pt-4 lg:grid-cols-12">
            {/* Left Master Rail: Categories */}
            <div className="space-y-2 lg:col-span-4">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  Product Categories
                </span>
                <button
                  type="button"
                  onClick={() => setCatModalOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-amber-300 hover:underline"
                >
                  <Plus className="h-3 w-3" />
                  New
                </button>
              </div>

              <div className="space-y-1.5">
                {categories.map((cat) => {
                  const selected = activeCategory?.id === cat.id;
                  const count = attributes.filter((a) => a.category_id === cat.id).length;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategoryId(cat.id)}
                      className={cn(
                        "flex w-full cursor-pointer items-center justify-between gap-2 rounded-[18px] border px-3.5 py-3 text-left transition-all",
                        selected
                          ? "border-amber-300/40 bg-amber-400/[0.09] text-white shadow-[0_0_20px_rgba(245,186,75,0.1)]"
                          : "border-white/[0.06] bg-white/[0.02] text-slate-300 hover:border-white/[0.14] hover:text-white"
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Tag
                          className={cn(
                            "h-3.5 w-3.5 shrink-0",
                            selected ? "text-amber-300" : "text-slate-400"
                          )}
                        />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold">
                            {cat.name}
                          </div>
                          <div className="truncate font-mono text-[10px] text-slate-500">
                            {cat.slug}
                          </div>
                        </div>
                      </div>
                      <span
                        className={cn(
                          "shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px]",
                          selected
                            ? "bg-amber-300/20 text-amber-200"
                            : "bg-white/[0.06] text-slate-400"
                        )}
                      >
                        {count} fields
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Detail Canvas: Typed Attributes for Selected Category */}
            <div className="space-y-4 lg:col-span-8">
              {activeCategory ? (
                <>
                  <div className="rounded-[22px] border border-white/[0.08] bg-white/[0.03] p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-semibold text-white">
                            {activeCategory.name}
                          </h3>
                          <span className="rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] text-slate-400">
                            {activeCategory.slug}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-400">
                          {activeCategory.description ||
                            "Dynamic attributes automatically appear in the Product form when this category is chosen."}
                        </p>
                      </div>
                      <GlassBadge tone="accent">
                        {activeCategoryAttributes.length} Attributes
                      </GlassBadge>
                    </div>
                  </div>

                  {activeCategoryAttributes.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-[22px] border border-dashed border-white/[0.1] py-12 text-center">
                      <Sliders className="h-6 w-6 text-slate-500" />
                      <p className="mt-2 text-sm font-medium text-white">
                        No attributes defined yet
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Add custom fields like Volume, Concentration, or Origin for{" "}
                        {activeCategory.name}.
                      </p>
                      <GlassButton
                        variant="primary"
                        size="sm"
                        className="mt-3 rounded-full"
                        onClick={() => setAttrModalOpen(true)}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Define First Attribute
                      </GlassButton>
                    </div>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {activeCategoryAttributes.map((attr) => (
                        <div
                          key={attr.id}
                          className="rounded-[20px] border border-white/[0.07] bg-white/[0.025] p-4 space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-white">
                                {attr.label}
                              </div>
                              <div className="mt-0.5 font-mono text-[11px] text-slate-400">
                                {attr.key} · {attr.data_type}
                                {attr.unit ? ` (${attr.unit})` : ""}
                              </div>
                            </div>
                            {attr.is_required ? (
                              <span className="shrink-0 rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[10px] font-medium text-amber-200">
                                Required
                              </span>
                            ) : (
                              <span className="shrink-0 rounded-full border border-white/[0.07] bg-white/[0.03] px-2 py-0.5 text-[10px] text-slate-400">
                                Optional
                              </span>
                            )}
                          </div>

                          {attr.data_type === "select" &&
                            Array.isArray(attr.options) &&
                            attr.options.length > 0 && (
                              <div className="flex flex-wrap gap-1 pt-1 border-t border-white/[0.05]">
                                {attr.options.slice(0, 4).map((opt) => (
                                  <span
                                    key={opt}
                                    className="rounded-full bg-white/[0.04] px-2 py-0.5 text-[10px] text-slate-300"
                                  >
                                    {opt}
                                  </span>
                                ))}
                              </div>
                            )}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="py-12 text-center text-xs text-slate-400">
                  Select or create a category to manage its dynamic attributes.
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 3. iOS Slide-Over Brand House Detail Drawer */}
      <Drawer
        open={Boolean(selectedBrand)}
        onOpenChange={(open) => {
          if (!open) setSelectedBrandId(null);
        }}
        title={selectedBrand?.name ?? "Brand House"}
        description={
          selectedBrand
            ? `Origin: ${selectedBrand.country_of_origin || "Global"}`
            : undefined
        }
        footer={
          selectedBrand && (
            <>
              <GlassButton
                variant="danger"
                size="sm"
                className="rounded-full"
                onClick={() => {
                  const target = selectedBrand;
                  setSelectedBrandId(null);
                  setDeleteBrand(target);
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </GlassButton>
              <GlassButton
                variant="primary"
                size="sm"
                className="rounded-full"
                onClick={() => openEditBrand(selectedBrand)}
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit Brand
              </GlassButton>
            </>
          )
        }
      >
        {selectedBrand && (
          <div className="space-y-5">
            <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-[16px] border border-amber-300/30 bg-gradient-to-br from-amber-400/20 via-slate-900 to-slate-950 font-mono text-base font-bold text-amber-200">
                  {buildMonogram(selectedBrand.name)}
                </div>
                <div>
                  <div className="text-base font-semibold text-white">
                    {selectedBrand.name}
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-400">
                    <span>{selectedBrand.country_of_origin || "Global"}</span>
                    <span>·</span>
                    <span>{selectedBrand.skuCount ?? 0} active SKUs</span>
                  </div>
                </div>
              </div>
              {selectedBrand.description && (
                <p className="mt-3 text-xs leading-relaxed text-slate-300">
                  {selectedBrand.description}
                </p>
              )}
            </div>

            <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.025] divide-y divide-white/[0.06] text-xs">
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-slate-400">Origin Country</span>
                <span className="font-medium text-white">
                  {selectedBrand.country_of_origin || "Unspecified"}
                </span>
              </div>
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-slate-400">Portfolio Avg. Margin</span>
                <span className="font-semibold text-emerald-400">
                  {selectedBrand.avgMarginPct != null
                    ? `${selectedBrand.avgMarginPct}%`
                    : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-slate-400">Brand Emblem</span>
                <span className="text-slate-200">
                  {selectedBrand.logo_path ? "Custom Logo Uploaded" : "Auto Monogram"}
                </span>
              </div>
            </div>

            {/* Featured SKUs under this Brand House */}
            <div className="space-y-2.5">
              <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                Featured Catalog Lines
              </div>
              {selectedBrandProducts.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Assign products to {selectedBrand.name} in the Products studio to view them here.
                </p>
              ) : (
                <div className="divide-y divide-white/[0.06] rounded-[18px] border border-white/[0.07] bg-white/[0.02] px-3.5">
                  {selectedBrandProducts.map((p) => (
                    <div
                      key={p.sku}
                      className="flex items-center justify-between gap-2 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium text-white">{p.name}</div>
                        <div className="font-mono text-[10px] text-slate-500">{p.sku}</div>
                      </div>
                      <div className="shrink-0 text-right tabular-nums">
                        <div className="font-semibold text-white">
                          {formatCurrency(p.sellingPrice)}
                        </div>
                        <div className="text-[10px] text-emerald-400">
                          {p.marginPct}% margin
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Drawer>

      {/* Add / Edit Brand Modal */}
      <GlassDialog
        open={brandModalOpen}
        onOpenChange={setBrandModalOpen}
        title={editingBrandId ? "Edit Brand House" : "Add Brand House"}
      >
        <form onSubmit={handleSaveBrand} className="space-y-3.5">
          <FormField label="Brand Name" required>
            <GlassInput
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              placeholder="e.g. AeroPulse Tech, Nordic Loom"
              required
            />
          </FormField>
          <FormField label="Country of Origin">
            <GlassInput
              value={brandCountry}
              onChange={(e) => setBrandCountry(e.target.value)}
              placeholder="e.g. Bangladesh, Japan, Germany, UAE"
            />
          </FormField>
          <FormField label="Brand Logo">
            <label className="aurora-glass-subtle flex h-10 cursor-pointer items-center gap-2 rounded-[16px] border border-dashed border-[var(--aurora-glass-border-strong)] px-3.5 text-xs">
              <Upload className="h-3.5 w-3.5 text-[var(--aurora-accent)]" />
              <span className="truncate">
                {brandLogo ? brandLogo : "Upload PNG/JPEG/WebP (optional)"}
              </span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={handleLogoUpload}
              />
            </label>
          </FormField>
          <FormField label="Brand Overview / Description">
            <GlassTextarea
              value={brandDesc}
              onChange={(e) => setBrandDesc(e.target.value)}
              placeholder="Brief overview of the brand's product lines and sourcing..."
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <GlassButton
              variant="ghost"
              size="sm"
              className="rounded-full"
              onClick={() => setBrandModalOpen(false)}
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
              {editingBrandId ? "Update Brand" : "Save Brand"}
            </GlassButton>
          </div>
        </form>
      </GlassDialog>

      {/* Create Custom Category Modal */}
      <GlassDialog
        open={catModalOpen}
        onOpenChange={setCatModalOpen}
        title="Create Product Category"
      >
        <form onSubmit={handleCreateCategory} className="space-y-3.5">
          <FormField label="Category Name" required>
            <GlassInput
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="e.g. Smart Accessories, Apparel, Skincare"
              required
            />
          </FormField>
          <FormField label="Description">
            <GlassTextarea
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              placeholder="Describe the products that belong to this category..."
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <GlassButton
              variant="ghost"
              size="sm"
              className="rounded-full"
              onClick={() => setCatModalOpen(false)}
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
              Create Category
            </GlassButton>
          </div>
        </form>
      </GlassDialog>

      {/* Define Dynamic Attribute Modal with 1-Click Quick Presets */}
      <GlassDialog
        open={attrModalOpen}
        onOpenChange={setAttrModalOpen}
        title="Define Dynamic Attribute"
        description={
          activeCategory
            ? `Adds a typed field to "${activeCategory.name}" products.`
            : undefined
        }
        maxWidth="md"
      >
        <form onSubmit={handleCreateAttribute} className="space-y-4">
          {/* 1-Click Industry-Adaptive Attribute Presets */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-medium text-slate-400">
              1-Click Attribute Presets ({activeWorkspace.category})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {industrySample.presets.map((preset) => (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => {
                    setAttrLabel(preset.label);
                    setAttrKey(preset.key);
                    setAttrType(preset.dataType);
                    setAttrUnit(preset.unit);
                    setAttrOptions(preset.options);
                    setAttrRequired(preset.required);
                  }}
                  className="cursor-pointer rounded-full border border-white/[0.1] bg-white/[0.04] px-2.5 py-1 text-[11px] text-slate-200 transition-colors hover:border-amber-300/40 hover:text-amber-200"
                >
                  + {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Attribute Label" required>
              <GlassInput
                value={attrLabel}
                onChange={(e) => {
                  const val = e.target.value;
                  setAttrLabel(val);
                  if (!attrKey) {
                    setAttrKey(
                      val
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "_")
                        .replace(/^_|_$/g, "")
                    );
                  }
                }}
                placeholder="e.g. Warranty Period, Size, Color"
                required
              />
            </FormField>
            <FormField label="Schema Key" required>
              <GlassInput
                value={attrKey}
                onChange={(e) => setAttrKey(e.target.value)}
                placeholder="e.g. warranty_months"
                required
              />
            </FormField>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Data Type">
              <GlassSelect
                value={attrType}
                onChange={(e) =>
                  setAttrType(
                    e.target.value as
                      | "text"
                      | "number"
                      | "select"
                      | "boolean"
                      | "date"
                  )
                }
                options={[
                  { value: "text", label: "Text" },
                  { value: "number", label: "Number" },
                  { value: "select", label: "Dropdown Select" },
                  { value: "boolean", label: "Yes / No Switch" },
                  { value: "date", label: "Date" },
                ]}
              />
            </FormField>
            <FormField label="Unit (optional)">
              <GlassInput
                value={attrUnit}
                onChange={(e) => setAttrUnit(e.target.value)}
                placeholder="ml, g, hrs, %"
              />
            </FormField>
          </div>

          {attrType === "select" && (
            <FormField label="Dropdown Options (comma-separated)">
              <GlassInput
                value={attrOptions}
                onChange={(e) => setAttrOptions(e.target.value)}
                placeholder="Extrait, EDP, EDT, Pure Oil"
              />
            </FormField>
          )}

          <GlassSwitch
            checked={attrRequired}
            onCheckedChange={setAttrRequired}
            label="Required Field"
            description="Require users to fill this field when adding a product in this category."
          />

          <div className="flex justify-end gap-2">
            <GlassButton
              variant="ghost"
              size="sm"
              className="rounded-full"
              onClick={() => setAttrModalOpen(false)}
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
              Add Attribute
            </GlassButton>
          </div>
        </form>
      </GlassDialog>

      <ConfirmDialog
        open={Boolean(deleteBrand)}
        onOpenChange={(open) => !open && setDeleteBrand(null)}
        title="Delete Brand House?"
        description={`Remove "${deleteBrand?.name}" from this organization?`}
        confirmLabel="Delete"
        onConfirm={() => void handleDeleteBrand()}
      />
    </div>
  );
}

export default function CategoriesBrandsPage() {
  return (
    <BackendConnectionGuard moduleTitle="Categories & Brands">
      <CategoriesBrandsWorkspace />
    </BackendConnectionGuard>
  );
}
