"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  FileCheck2,
  FileSpreadsheet,
  Globe,
  LayoutGrid,
  List,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Star,
  Tag,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { resolveIndustryKey, useWorkspace } from "@/context/WorkspaceContext";
import {
  getSupplyLogisticsSampleForIndustry,
  type SampleSupplierDoc,
  type SampleSupplierQuote,
  type SampleSupplierRow,
} from "@/data/demo/supply-logistics-sample";
import { exportRowsToCsv, exportRowsToExcel } from "@/lib/operations/exports";
import { validateStorageUpload } from "@/lib/storage/buckets";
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
  GlassDialog,
  GlassInput,
  GlassSelect,
  GlassSwitch,
  GlassTextarea,
  useToast,
} from "@/components/ui";

interface SupplierRow {
  id: string;
  supplier_code: string;
  name: string;
  country: string;
  city: string;
  address: string;
  contact_person: string;
  phone: string;
  whatsapp: string;
  email: string;
  website: string;
  registration_reference: string;
  brands_supplied: string[];
  product_categories: string[];
  moq: number;
  wholesale_price_hint: number | null;
  retail_price_hint: number | null;
  currency: string;
  lead_time_days: number;
  payment_terms: string;
  export_capable: boolean;
  verification_status: "unverified" | "pending_review" | "verified";
  partnership_status: "prospect" | "active" | "paused" | "archived";
  rating: number | null;
  remarks: string;
  is_demo: boolean;
  incoterm?: string;
}

interface PriceQuoteRow {
  id: string;
  supplier_id: string;
  product_label: string;
  currency: string;
  wholesale_price: number;
  quoted_at: string;
}

interface SupplierDocRow {
  id: string;
  supplier_id: string;
  title: string;
  document_type: string;
  storage_path: string;
  created_at: string;
}

type StatusPill = "all" | "active" | "verified" | "pending_review" | "prospect" | "export";

function getSupplierMonogram(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "SP";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function cleanPhone(phone: string): string {
  return phone.replace(/[^0-9]/g, "");
}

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

function SuppliersWorkspace() {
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

  const [sampleMode, setSampleMode] = React.useState(!activeOrg);
  const [loading, setLoading] = React.useState(true);
  const [suppliers, setSuppliers] = React.useState<SupplierRow[]>(
    industrySample.suppliers as SampleSupplierRow[]
  );
  const [priceHistory, setPriceHistory] = React.useState<PriceQuoteRow[]>(
    industrySample.priceHistory as SampleSupplierQuote[]
  );
  const [documents, setDocuments] = React.useState<SupplierDocRow[]>(
    industrySample.documents as SampleSupplierDoc[]
  );

  // Filters & View State
  const [statusPill, setStatusPill] = React.useState<StatusPill>("all");
  const [countryFilter, setCountryFilter] = React.useState("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [viewMode, setViewMode] = React.useState<"cards" | "directory">("cards");

  // Modal & Inspector State
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [detailSupplierId, setDetailSupplierId] = React.useState<string | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = React.useState<SupplierRow | null>(null);
  const [saving, setSaving] = React.useState(false);

  // Supplier Form Fields
  const [supplierCode, setSupplierCode] = React.useState("");
  const [name, setName] = React.useState("");
  const [country, setCountry] = React.useState("");
  const [city, setCity] = React.useState("");
  const [address, setAddress] = React.useState("");
  const [contactPerson, setContactPerson] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [whatsapp, setWhatsapp] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [website, setWebsite] = React.useState("");
  const [regRef, setRegRef] = React.useState("");
  const [brandsText, setBrandsText] = React.useState("");
  const [categoriesText, setCategoriesText] = React.useState("");
  const [moq, setMoq] = React.useState(20);
  const [currency, setCurrency] = React.useState("USD");
  const [leadTimeDays, setLeadTimeDays] = React.useState(12);
  const [paymentTerms, setPaymentTerms] = React.useState("30% Deposit / 70% BL");
  const [exportCapable, setExportCapable] = React.useState(true);
  const [verificationStatus, setVerificationStatus] =
    React.useState<SupplierRow["verification_status"]>("pending_review");
  const [partnershipStatus, setPartnershipStatus] =
    React.useState<SupplierRow["partnership_status"]>("active");
  const [rating, setRating] = React.useState("4.8");
  const [remarks, setRemarks] = React.useState("");

  // Quick Quote Form inside Drawer
  const [quoteProduct, setQuoteProduct] = React.useState("");
  const [quotePrice, setQuotePrice] = React.useState("");

  const applySampleData = React.useCallback(() => {
    setSuppliers(industrySample.suppliers as SampleSupplierRow[]);
    setPriceHistory(industrySample.priceHistory as SampleSupplierQuote[]);
    setDocuments(industrySample.documents as SampleSupplierDoc[]);
    setCountryFilter("all");
    setDetailSupplierId(null);
  }, [industrySample]);

  const loadSuppliers = React.useCallback(async () => {
    if (!activeOrg) {
      applySampleData();
      setSampleMode(true);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(
        `/api/suppliers?organizationId=${activeOrg.organizationId}&page=1&pageSize=100`
      );
      const json = await res.json();
      if (!res.ok) {
        toast({ title: json.error || "Failed to load suppliers", tone: "error" });
        return;
      }
      const dbSuppliers: SupplierRow[] = json.suppliers ?? [];
      if (dbSuppliers.length === 0 && sampleMode) {
        applySampleData();
      } else {
        setSuppliers(dbSuppliers);
        setPriceHistory(json.priceHistory ?? []);
        setDocuments(json.documents ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [activeOrg, sampleMode, applySampleData, toast]);

  React.useEffect(() => {
    void loadSuppliers();
  }, [loadSuppliers]);

  const isPreviewInteractive = !activeOrg || sampleMode;

  const detailSupplier = React.useMemo(
    () => suppliers.find((s) => s.id === detailSupplierId) ?? null,
    [suppliers, detailSupplierId]
  );

  const countries = React.useMemo(() => {
    const set = new Set<string>();
    for (const s of suppliers) {
      if (s.country) set.add(s.country);
    }
    return Array.from(set).sort();
  }, [suppliers]);

  // Executive KPIs
  const metrics = React.useMemo(() => {
    const total = suppliers.length;
    const verified = suppliers.filter(
      (s) => s.verification_status === "verified"
    ).length;
    const verifiedPct = total > 0 ? Math.round((verified / total) * 100) : 0;
    const exportReady = suppliers.filter((s) => s.export_capable).length;
    const avgLead =
      total > 0
        ? Math.round(
            suppliers.reduce((acc, s) => acc + Number(s.lead_time_days || 0), 0) /
              total
          )
        : 0;

    const counts: Record<StatusPill, number> = {
      all: total,
      active: suppliers.filter((s) => s.partnership_status === "active").length,
      verified,
      pending_review: suppliers.filter(
        (s) => s.verification_status === "pending_review"
      ).length,
      prospect: suppliers.filter((s) => s.partnership_status === "prospect")
        .length,
      export: exportReady,
    };

    return {
      total,
      verified,
      verifiedPct,
      exportReady,
      avgLead,
      countryCount: countries.length,
      counts,
    };
  }, [suppliers, countries]);

  const filteredSuppliers = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return suppliers.filter((s) => {
      if (statusPill === "active" && s.partnership_status !== "active") return false;
      if (statusPill === "verified" && s.verification_status !== "verified") {
        return false;
      }
      if (
        statusPill === "pending_review" &&
        s.verification_status !== "pending_review"
      ) {
        return false;
      }
      if (statusPill === "prospect" && s.partnership_status !== "prospect") {
        return false;
      }
      if (statusPill === "export" && !s.export_capable) return false;
      if (countryFilter !== "all" && s.country !== countryFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.supplier_code.toLowerCase().includes(q) ||
        s.country.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q) ||
        (s.brands_supplied ?? []).some((b) => b.toLowerCase().includes(q)) ||
        (s.product_categories ?? []).some((c) => c.toLowerCase().includes(q))
      );
    });
  }, [suppliers, statusPill, countryFilter, searchQuery]);

  const openAdd = () => {
    setEditingId(null);
    setSupplierCode(`SUP-${Math.floor(1000 + Math.random() * 8999)}`);
    setName("");
    setCountry("");
    setCity("");
    setAddress("");
    setContactPerson("");
    setPhone("");
    setWhatsapp("");
    setEmail("");
    setWebsite("");
    setRegRef("");
    setBrandsText("");
    setCategoriesText("");
    setMoq(20);
    setCurrency("USD");
    setLeadTimeDays(12);
    setPaymentTerms("30% Deposit / 70% BL");
    setExportCapable(true);
    setVerificationStatus("pending_review");
    setPartnershipStatus("active");
    setRating("4.8");
    setRemarks("");
    setModalOpen(true);
  };

  const openEdit = React.useCallback((s: SupplierRow) => {
    setEditingId(s.id);
    setSupplierCode(s.supplier_code);
    setName(s.name);
    setCountry(s.country);
    setCity(s.city);
    setAddress(s.address);
    setContactPerson(s.contact_person);
    setPhone(s.phone);
    setWhatsapp(s.whatsapp);
    setEmail(s.email);
    setWebsite(s.website);
    setRegRef(s.registration_reference);
    setBrandsText((s.brands_supplied ?? []).join(", "));
    setCategoriesText((s.product_categories ?? []).join(", "));
    setMoq(Number(s.moq || 1));
    setCurrency(s.currency || "USD");
    setLeadTimeDays(Number(s.lead_time_days || 12));
    setPaymentTerms(s.payment_terms || "");
    setExportCapable(Boolean(s.export_capable));
    setVerificationStatus(s.verification_status);
    setPartnershipStatus(s.partnership_status);
    setRating(s.rating != null ? String(s.rating) : "4.5");
    setRemarks(s.remarks || "");
    setDetailSupplierId(null);
    setModalOpen(true);
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const brands = brandsText
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean);
      const cats = categoriesText
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean);

      if (isPreviewInteractive) {
        if (editingId) {
          setSuppliers((prev) =>
            prev.map((s) =>
              s.id === editingId
                ? {
                    ...s,
                    supplier_code: supplierCode.trim(),
                    name: name.trim(),
                    country: country.trim(),
                    city: city.trim(),
                    address: address.trim(),
                    contact_person: contactPerson.trim(),
                    phone: phone.trim(),
                    whatsapp: whatsapp.trim(),
                    email: email.trim(),
                    website: website.trim(),
                    registration_reference: regRef.trim(),
                    brands_supplied: brands,
                    product_categories: cats,
                    moq: Number(moq) || 1,
                    currency,
                    lead_time_days: Number(leadTimeDays) || 10,
                    payment_terms: paymentTerms.trim(),
                    export_capable: exportCapable,
                    verification_status: verificationStatus,
                    partnership_status: partnershipStatus,
                    rating: rating ? Number(rating) : null,
                    remarks: remarks.trim(),
                  }
                : s
            )
          );
          toast({ title: "Supplier updated (Preview Mode)", tone: "success" });
        } else {
          const created: SupplierRow = {
            id: `sup-preview-${Date.now()}`,
            supplier_code: supplierCode.trim(),
            name: name.trim(),
            country: country.trim() || "Global",
            city: city.trim(),
            address: address.trim(),
            contact_person: contactPerson.trim(),
            phone: phone.trim(),
            whatsapp: whatsapp.trim(),
            email: email.trim(),
            website: website.trim(),
            registration_reference: regRef.trim(),
            brands_supplied: brands,
            product_categories: cats,
            moq: Number(moq) || 1,
            wholesale_price_hint: null,
            retail_price_hint: null,
            currency,
            lead_time_days: Number(leadTimeDays) || 10,
            payment_terms: paymentTerms.trim(),
            export_capable: exportCapable,
            verification_status: verificationStatus,
            partnership_status: partnershipStatus,
            rating: rating ? Number(rating) : null,
            remarks: remarks.trim(),
            is_demo: true,
          };
          setSuppliers((prev) => [created, ...prev]);
          toast({ title: "Global supplier added (Preview Mode)", tone: "success" });
        }
        setModalOpen(false);
        return;
      }

      const res = await fetch("/api/suppliers", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingId ? { id: editingId } : {}),
          organizationId: activeOrg!.organizationId,
          supplierCode: supplierCode.trim(),
          name: name.trim(),
          country: country.trim(),
          city: city.trim(),
          address: address.trim(),
          contactPerson: contactPerson.trim(),
          phone: phone.trim(),
          whatsapp: whatsapp.trim(),
          email: email.trim(),
          website: website.trim(),
          registrationReference: regRef.trim(),
          brandsSupplied: brands,
          productCategories: cats,
          moq: Number(moq) || 1,
          currency,
          leadTimeDays: Number(leadTimeDays) || 10,
          paymentTerms: paymentTerms.trim(),
          exportCapable,
          verificationStatus,
          partnershipStatus,
          rating: rating ? Number(rating) : null,
          remarks: remarks.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: json.error || "Save failed", tone: "error" });
        return;
      }
      toast({
        title: editingId ? "Supplier updated" : "Supplier added",
        tone: "success",
      });
      setModalOpen(false);
      await loadSuppliers();
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVerify = async (sup: SupplierRow) => {
    const nextStatus: SupplierRow["verification_status"] =
      sup.verification_status === "verified" ? "pending_review" : "verified";

    if (isPreviewInteractive) {
      setSuppliers((prev) =>
        prev.map((s) =>
          s.id === sup.id ? { ...s, verification_status: nextStatus } : s
        )
      );
      toast({
        title:
          nextStatus === "verified"
            ? `${sup.name} verified`
            : `${sup.name} moved to pending review`,
        tone: "success",
      });
      return;
    }

    const res = await fetch("/api/suppliers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: sup.id,
        organizationId: activeOrg!.organizationId,
        supplierCode: sup.supplier_code,
        name: sup.name,
        country: sup.country,
        city: sup.city,
        address: sup.address,
        contactPerson: sup.contact_person,
        phone: sup.phone,
        whatsapp: sup.whatsapp,
        email: sup.email,
        website: sup.website,
        registrationReference: sup.registration_reference,
        brandsSupplied: sup.brands_supplied,
        productCategories: sup.product_categories,
        moq: sup.moq,
        currency: sup.currency,
        leadTimeDays: sup.lead_time_days,
        paymentTerms: sup.payment_terms,
        exportCapable: sup.export_capable,
        verificationStatus: nextStatus,
        partnershipStatus: sup.partnership_status,
        rating: sup.rating,
        remarks: sup.remarks,
      }),
    });
    if (res.ok) {
      toast({
        title: `Verification updated to ${nextStatus}`,
        tone: "success",
      });
      await loadSuppliers();
    }
  };

  const handleAddQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detailSupplier || !quoteProduct.trim() || !quotePrice) return;

    if (isPreviewInteractive) {
      const q: PriceQuoteRow = {
        id: `pq-preview-${Date.now()}`,
        supplier_id: detailSupplier.id,
        product_label: quoteProduct.trim(),
        currency: detailSupplier.currency || "USD",
        wholesale_price: Number(quotePrice),
        quoted_at: new Date().toISOString().slice(0, 10),
      };
      setPriceHistory((prev) => [q, ...prev]);
      setQuoteProduct("");
      setQuotePrice("");
      toast({ title: "Supplier quote logged (Preview Mode)", tone: "success" });
      return;
    }

    const res = await fetch("/api/suppliers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "price_quote",
        organizationId: activeOrg!.organizationId,
        supplierId: detailSupplier.id,
        productLabel: quoteProduct.trim(),
        currency: detailSupplier.currency || "USD",
        wholesalePrice: Number(quotePrice),
      }),
    });
    if (res.ok) {
      setQuoteProduct("");
      setQuotePrice("");
      toast({ title: "Price quote saved", tone: "success" });
      await loadSuppliers();
    }
  };

  const handleDocUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !detailSupplier) return;
    if (isPreviewInteractive) {
      const created: SupplierDocRow = {
        id: `doc-preview-${Date.now()}`,
        supplier_id: detailSupplier.id,
        title: file.name,
        document_type: "compliance",
        storage_path: `preview/${file.name}`,
        created_at: new Date().toISOString().slice(0, 10),
      };
      setDocuments((prev) => [created, ...prev]);
      toast({
        title: "Compliance document attached (Preview Mode)",
        tone: "success",
      });
      return;
    }

    const check = validateStorageUpload("supplier-documents", {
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
    fd.append("bucket", "supplier-documents");
    fd.append("file", file);
    const upRes = await fetch("/api/storage/upload", { method: "POST", body: fd });
    const upJson = await upRes.json();
    if (!upRes.ok) {
      toast({ title: upJson.error || "Upload failed", tone: "error" });
      return;
    }
    const docRes = await fetch("/api/suppliers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "document",
        organizationId: activeOrg!.organizationId,
        supplierId: detailSupplier.id,
        title: file.name,
        documentType: "compliance",
        storagePath: upJson.path,
      }),
    });
    if (docRes.ok) {
      toast({ title: "Compliance document stored", tone: "success" });
      await loadSuppliers();
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    if (isPreviewInteractive) {
      setSuppliers((prev) => prev.filter((s) => s.id !== deleteTarget.id));
      if (detailSupplierId === deleteTarget.id) setDetailSupplierId(null);
      setDeleteTarget(null);
      toast({ title: "Supplier removed (Preview Mode)", tone: "info" });
      return;
    }
    const res = await fetch(
      `/api/suppliers?organizationId=${activeOrg!.organizationId}&id=${deleteTarget.id}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      toast({ title: "Supplier deleted", tone: "info" });
      setDeleteTarget(null);
      await loadSuppliers();
    }
  };

  const columns = React.useMemo<ColumnDef<SupplierRow>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Supplier",
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => setDetailSupplierId(row.original.id)}
            className="text-left"
          >
            <div className="font-semibold text-white hover:underline">
              {row.original.name}
            </div>
            <div className="text-[11px] text-slate-400">
              {row.original.supplier_code} · {row.original.city}, {row.original.country}
            </div>
          </button>
        ),
      },
      {
        accessorKey: "brands_supplied",
        header: "Brands",
        cell: ({ row }) => (
          <span className="text-xs text-slate-300">
            {(row.original.brands_supplied ?? []).slice(0, 3).join(", ") || "—"}
          </span>
        ),
      },
      {
        accessorKey: "moq",
        header: "MOQ / Lead",
        cell: ({ row }) => (
          <span className="text-xs tabular-nums text-slate-300">
            {row.original.moq} units · {row.original.lead_time_days}d
          </span>
        ),
      },
      {
        accessorKey: "currency",
        header: "Terms",
        cell: ({ row }) => (
          <div className="text-xs">
            <span className="font-semibold text-sky-300">{row.original.currency}</span>
            <span className="text-slate-400">
              {" "}
              · {row.original.payment_terms || "Standard"}
            </span>
          </div>
        ),
      },
      {
        accessorKey: "verification_status",
        header: "Compliance",
        cell: ({ row }) => (
          <GlassBadge
            tone={
              row.original.verification_status === "verified"
                ? "success"
                : row.original.verification_status === "pending_review"
                  ? "warning"
                  : "neutral"
            }
            dot
          >
            {row.original.verification_status.replace("_", " ")}
          </GlassBadge>
        ),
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
              aria-label="Inspect supplier"
              onClick={() => setDetailSupplierId(row.original.id)}
            >
              <ArrowUpRight className="h-3.5 w-3.5" />
            </GlassButton>
            <GlassButton
              size="icon"
              variant="ghost"
              aria-label="Edit supplier"
              onClick={() => openEdit(row.original)}
            >
              <Edit3 className="h-3.5 w-3.5" />
            </GlassButton>
          </div>
        ),
      },
    ],
    [openEdit]
  );

  const ringCirc = 2 * Math.PI * 18;
  const ringOffset = ringCirc - (metrics.verifiedPct / 100) * ringCirc;

  return (
    <div className="space-y-5">
      {/* Minimalist iOS Header */}
      <div className="aurora-glass flex flex-col gap-4 rounded-[26px] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
              Global Suppliers &amp; Compliance
            </h1>
            <GlassBadge tone={isPreviewInteractive ? "warning" : "success"} dot>
              {isPreviewInteractive ? "Interactive Preview" : "Live PostgreSQL"}
            </GlassBadge>
          </div>
          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
            International vendor directory, compliance verification, multi-currency price quotes, and trade corridors.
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
                "aurora-global-suppliers.csv",
                filteredSuppliers.map((s) => ({
                  code: s.supplier_code,
                  name: s.name,
                  country: s.country,
                  city: s.city,
                  currency: s.currency,
                  moq: s.moq,
                  leadTimeDays: s.lead_time_days,
                  paymentTerms: s.payment_terms,
                  verification: s.verification_status,
                  brands: (s.brands_supplied ?? []).join("; "),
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
                "aurora-global-suppliers.xlsx",
                "Suppliers",
                filteredSuppliers.map((s) => ({
                  Code: s.supplier_code,
                  Name: s.name,
                  Country: s.country,
                  City: s.city,
                  Currency: s.currency,
                  MOQ: s.moq,
                  LeadDays: s.lead_time_days,
                  Terms: s.payment_terms,
                  Status: s.verification_status,
                }))
              )
            }
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Excel
          </GlassButton>
          <GlassButton size="sm" variant="primary" onClick={openAdd}>
            <Plus className="h-3.5 w-3.5" />
            Add Supplier
          </GlassButton>
        </div>
      </div>

      {/* 4 Executive Supply KPIs */}
      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="aurora-glass rounded-[22px] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Global Vendors</span>
            <Building2 className="h-4 w-4 text-sky-400" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
            {metrics.total}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {metrics.exportReady} international export-ready
          </div>
        </div>

        <div className="aurora-glass rounded-[22px] p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Verified Compliance
              </div>
              <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
                {metrics.verifiedPct}%
              </div>
              <div className="mt-1 text-xs text-emerald-300">
                {metrics.verified} of {metrics.total} partners audited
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
            <span>Avg. Lead Time</span>
            <Clock className="h-4 w-4 text-amber-300" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
            {metrics.avgLead} days
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Production &amp; port readiness
          </div>
        </div>

        <div className="aurora-glass rounded-[22px] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Trade Corridors</span>
            <Globe className="h-4 w-4 text-indigo-300" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
            {metrics.countryCount}
          </div>
          <div className="mt-1 truncate text-xs text-slate-400">
            {countries.slice(0, 3).join(" · ") || "Global sourcing"}
          </div>
        </div>
      </div>

      {/* Minimalist Two-Row Unclipped Toolbar */}
      <GlassCard padding="sm" overflow="visible" className="relative z-20 overflow-visible">
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search vendor, country, brand, code..."
                className="h-9 w-full rounded-full border border-white/10 bg-white/[0.04] pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-sky-400/50 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <FilterDropdown
                label="Country"
                value={countryFilter}
                icon={<Globe className="h-3.5 w-3.5" />}
                options={[
                  { value: "all", label: "All Countries" },
                  ...countries.map((c) => ({ value: c, label: c })),
                ]}
                onChange={(val) => setCountryFilter(val)}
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
                  onClick={() => setViewMode("directory")}
                  className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                    viewMode === "directory"
                      ? "bg-white/15 text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <List className="h-3.5 w-3.5" />
                  Directory
                </button>
              </div>
            </div>
          </div>

          <div className="max-w-full overflow-x-auto">
            <div className="inline-flex flex-nowrap items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1">
              {(
                [
                  { key: "all", label: "All" },
                  { key: "active", label: "Active" },
                  { key: "verified", label: "Verified" },
                  { key: "pending_review", label: "Pending Review" },
                  { key: "prospect", label: "Prospect" },
                  { key: "export", label: "Export Ready" },
                ] as { key: StatusPill; label: string }[]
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
                      {metrics.counts[pill.key]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Supplier Cards or Table */}
      {loading ? (
        <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="aurora-glass h-52 animate-pulse rounded-[22px]" />
          ))}
        </div>
      ) : filteredSuppliers.length === 0 ? (
        <GlassCard className="py-12 text-center">
          <Building2 className="mx-auto h-9 w-9 text-slate-500" />
          <p className="mt-3 text-sm font-medium text-white">No matching suppliers</p>
          <p className="mt-1 text-xs text-slate-400">
            Adjust filters or register a new domestic or international vendor.
          </p>
          <div className="mt-4">
            <GlassButton size="sm" variant="primary" onClick={openAdd}>
              <Plus className="h-3.5 w-3.5" />
              Add Supplier
            </GlassButton>
          </div>
        </GlassCard>
      ) : viewMode === "cards" ? (
        <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {filteredSuppliers.map((sup) => {
            const wa = cleanPhone(sup.whatsapp || sup.phone);
            return (
              <div
                key={sup.id}
                onClick={() => setDetailSupplierId(sup.id)}
                className="aurora-glass cursor-pointer rounded-[22px] p-4 transition-all hover:border-sky-400/35 hover:bg-white/[0.06]"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sky-400/15 text-sm font-bold text-sky-200 ring-1 ring-sky-400/30">
                      {getSupplierMonogram(sup.name)}
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-white">
                        {sup.name}
                      </h3>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400">
                        <span className="shrink-0 whitespace-nowrap font-mono text-slate-500">
                          {sup.supplier_code}
                        </span>
                        <span className="shrink-0">·</span>
                        <span className="inline-flex min-w-0 items-center gap-0.5 truncate">
                          <MapPin className="h-2.5 w-2.5 shrink-0" />
                          <span className="truncate">
                            {sup.city ? `${sup.city}, ` : ""}
                            {sup.country}
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <GlassBadge
                    tone={
                      sup.verification_status === "verified"
                        ? "success"
                        : sup.verification_status === "pending_review"
                          ? "warning"
                          : "neutral"
                    }
                    dot
                  >
                    {sup.verification_status === "verified"
                      ? "Verified"
                      : sup.verification_status === "pending_review"
                        ? "Review"
                        : "Unverified"}
                  </GlassBadge>
                </div>

                {/* Trade Terms Strip */}
                <div className="mt-3.5 grid grid-cols-3 gap-2 rounded-2xl border border-white/[0.06] bg-white/[0.025] p-2.5 text-center">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">
                      MOQ
                    </div>
                    <div className="mt-0.5 text-xs font-semibold tabular-nums text-white">
                      {sup.moq} units
                    </div>
                  </div>
                  <div className="border-x border-white/[0.06]">
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">
                      Lead Time
                    </div>
                    <div className="mt-0.5 text-xs font-semibold tabular-nums text-white">
                      {sup.lead_time_days} days
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">
                      Currency
                    </div>
                    <div className="mt-0.5 text-xs font-semibold text-sky-300">
                      {sup.currency}
                      {sup.incoterm ? ` · ${sup.incoterm}` : ""}
                    </div>
                  </div>
                </div>

                {/* Brand Chips */}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(sup.brands_supplied ?? []).slice(0, 3).map((b) => (
                    <span
                      key={b}
                      className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[11px] text-slate-300"
                    >
                      {b}
                    </span>
                  ))}
                  {sup.export_capable && (
                    <span className="rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] text-emerald-300">
                      Export Ready
                    </span>
                  )}
                </div>

                {/* Quick Contact & Rating Footer */}
                <div className="mt-3.5 flex items-center justify-between border-t border-white/[0.07] pt-3">
                  <div className="flex items-center gap-1.5">
                    {sup.phone && (
                      <a
                        href={`tel:${sup.phone}`}
                        onClick={(e) => e.stopPropagation()}
                        className="rounded-full border border-white/10 bg-white/[0.04] p-1.5 text-slate-300 transition hover:bg-white/15 hover:text-white"
                        aria-label="Call supplier"
                      >
                        <Phone className="h-3.5 w-3.5" />
                      </a>
                    )}
                    {wa && (
                      <a
                        href={`https://wa.me/${wa}`}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="rounded-full border border-white/10 bg-white/[0.04] p-1.5 text-emerald-300 transition hover:bg-emerald-500/20"
                        aria-label="WhatsApp supplier"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                      </a>
                    )}
                    {sup.email && (
                      <a
                        href={`mailto:${sup.email}`}
                        onClick={(e) => e.stopPropagation()}
                        className="rounded-full border border-white/10 bg-white/[0.04] p-1.5 text-sky-300 transition hover:bg-sky-500/20"
                        aria-label="Email supplier"
                      >
                        <Mail className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>

                  {sup.rating != null && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-amber-200">
                      <Star className="h-3 w-3 fill-amber-300 text-amber-300" />
                      {Number(sup.rating).toFixed(1)}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <GlassCard>
          <DataTable
            columns={columns}
            data={filteredSuppliers}
            searchPlaceholder="Filter directory by vendor, country, brand..."
            pageSize={10}
          />
        </GlassCard>
      )}

      {/* Supplier 360° Slide-Over Inspector */}
      <Drawer
        open={Boolean(detailSupplier)}
        onOpenChange={(open) => !open && setDetailSupplierId(null)}
        title={detailSupplier?.name || ""}
        description={
          detailSupplier
            ? `${detailSupplier.supplier_code} · ${detailSupplier.city}, ${detailSupplier.country}`
            : ""
        }
        footer={
          detailSupplier && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <GlassButton
                size="sm"
                variant="ghost"
                onClick={() => setDeleteTarget(detailSupplier)}
              >
                <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                Delete
              </GlassButton>
              <div className="flex items-center gap-2">
                <GlassButton
                  size="sm"
                  variant="secondary"
                  onClick={() => void handleToggleVerify(detailSupplier)}
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                  {detailSupplier.verification_status === "verified"
                    ? "Mark Pending"
                    : "Verify Partner"}
                </GlassButton>
                <GlassButton
                  size="sm"
                  variant="primary"
                  onClick={() => openEdit(detailSupplier)}
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </GlassButton>
              </div>
            </div>
          )
        }
      >
        {detailSupplier && (() => {
          const quotes = priceHistory.filter(
            (q) => q.supplier_id === detailSupplier.id
          );
          const docs = documents.filter(
            (d) => d.supplier_id === detailSupplier.id
          );
          return (
            <div className="space-y-4">
              {/* Compliance & Trade Terms */}
              <div className="aurora-glass-subtle space-y-2 rounded-2xl p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Compliance Status</span>
                  <GlassBadge
                    tone={
                      detailSupplier.verification_status === "verified"
                        ? "success"
                        : "warning"
                    }
                    dot
                  >
                    {detailSupplier.verification_status.replace("_", " ")}
                  </GlassBadge>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Contact Person</span>
                  <span className="text-white">
                    {detailSupplier.contact_person || "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Reg / Tax / EORI</span>
                  <span className="font-mono text-sky-300">
                    {detailSupplier.registration_reference || "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Payment Terms</span>
                  <span className="text-white">
                    {detailSupplier.payment_terms || "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">MOQ / Lead Time</span>
                  <span className="text-white">
                    {detailSupplier.moq} units · {detailSupplier.lead_time_days} days
                  </span>
                </div>
                {detailSupplier.remarks && (
                  <p className="border-t border-white/10 pt-2 text-slate-300">
                    {detailSupplier.remarks}
                  </p>
                )}
              </div>

              {/* Price Quote History + Quick Log */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <Tag className="h-3.5 w-3.5 text-sky-400" />
                  Wholesale Price Quotes ({quotes.length})
                </div>
                <form onSubmit={handleAddQuote} className="flex gap-2">
                  <GlassInput
                    value={quoteProduct}
                    onChange={(e) => setQuoteProduct(e.target.value)}
                    placeholder="Product / SKU name"
                    className="h-8 flex-1 text-xs"
                    required
                  />
                  <GlassInput
                    type="number"
                    min={0}
                    step="0.01"
                    value={quotePrice}
                    onChange={(e) => setQuotePrice(e.target.value)}
                    placeholder={detailSupplier.currency}
                    className="h-8 w-24 text-xs"
                    required
                  />
                  <GlassButton type="submit" size="sm" variant="secondary">
                    Log
                  </GlassButton>
                </form>

                {quotes.map((q) => (
                  <div
                    key={q.id}
                    className="aurora-glass-subtle flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <div className="font-medium text-white">
                        {q.product_label}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Quoted {formatUtcDate(q.quoted_at)}
                      </div>
                    </div>
                    <div className="font-semibold tabular-nums text-sky-300">
                      {q.currency} {Number(q.wholesale_price).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>

              {/* Compliance Document Vault */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    <FileCheck2 className="h-3.5 w-3.5 text-emerald-400" />
                    Compliance Vault ({docs.length})
                  </span>
                  <label className="cursor-pointer rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-1 text-[11px] font-medium text-sky-300 hover:bg-white/10">
                    + Attach Cert
                    <input
                      type="file"
                      className="hidden"
                      onChange={(e) => void handleDocUpload(e)}
                    />
                  </label>
                </div>

                {docs.length === 0 ? (
                  <div className="aurora-glass-subtle rounded-2xl p-3 text-center text-xs text-slate-400">
                    No compliance certificates attached yet (ISO, EORI, MSDS, Auth Letter).
                  </div>
                ) : (
                  docs.map((d) => (
                    <div
                      key={d.id}
                      className="aurora-glass-subtle flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium text-white">
                          {d.title}
                        </div>
                        <div className="text-[11px] capitalize text-slate-400">
                          {d.document_type} · {formatUtcDate(d.created_at)}
                        </div>
                      </div>
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })()}
      </Drawer>

      {/* Add / Edit Supplier Modal */}
      <GlassDialog
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editingId ? "Edit Supplier Profile" : "Add Global Supplier"}
        description="Register domestic or international manufacturers, distributors, and compliance details."
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Supplier Code" required>
              <GlassInput
                value={supplierCode}
                onChange={(e) => setSupplierCode(e.target.value)}
                required
              />
            </FormField>
            <FormField label="Company Name" required>
              <GlassInput
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Shenzhen AeroPulse Ltd."
                required
              />
            </FormField>
            <FormField label="Country" required>
              <GlassInput
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="China, Germany, UAE, Bangladesh..."
                required
              />
            </FormField>
            <FormField label="City">
              <GlassInput
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Shenzhen, Hamburg, Dubai..."
              />
            </FormField>
            <FormField label="Contact Person">
              <GlassInput
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
              />
            </FormField>
            <FormField label="Phone / WhatsApp">
              <GlassInput
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </FormField>
            <FormField label="Email">
              <GlassInput
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </FormField>
            <FormField label="Registration / EORI / Tax ID">
              <GlassInput
                value={regRef}
                onChange={(e) => setRegRef(e.target.value)}
                placeholder="CN-EXP / DE-EORI / VAT ID"
              />
            </FormField>
            <FormField label="Trade Currency">
              <GlassSelect
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                options={[
                  { value: "USD", label: "USD — US Dollar" },
                  { value: "EUR", label: "EUR — Euro" },
                  { value: "GBP", label: "GBP — British Pound" },
                  { value: "CNY", label: "CNY — Chinese Yuan" },
                  { value: "AED", label: "AED — UAE Dirham" },
                  { value: "SAR", label: "SAR — Saudi Riyal" },
                  { value: "BDT", label: "BDT — Bangladeshi Taka" },
                ]}
              />
            </FormField>
            <FormField label="Payment Terms">
              <GlassInput
                value={paymentTerms}
                onChange={(e) => setPaymentTerms(e.target.value)}
                placeholder="30/70 TT, LC at Sight, Net 30..."
              />
            </FormField>
            <FormField label="MOQ (Units)">
              <GlassInput
                type="number"
                min={1}
                value={moq}
                onChange={(e) => setMoq(Number(e.target.value) || 1)}
              />
            </FormField>
            <FormField label="Lead Time (Days)">
              <GlassInput
                type="number"
                min={0}
                value={leadTimeDays}
                onChange={(e) => setLeadTimeDays(Number(e.target.value) || 0)}
              />
            </FormField>
            <FormField label="Verification Status">
              <GlassSelect
                value={verificationStatus}
                onChange={(e) =>
                  setVerificationStatus(
                    e.target.value as SupplierRow["verification_status"]
                  )
                }
                options={[
                  { value: "verified", label: "Verified Partner" },
                  { value: "pending_review", label: "Pending Review" },
                  { value: "unverified", label: "Unverified" },
                ]}
              />
            </FormField>
            <FormField label="Partnership Status">
              <GlassSelect
                value={partnershipStatus}
                onChange={(e) =>
                  setPartnershipStatus(
                    e.target.value as SupplierRow["partnership_status"]
                  )
                }
                options={[
                  { value: "active", label: "Active" },
                  { value: "prospect", label: "Prospect" },
                  { value: "paused", label: "Paused" },
                  { value: "archived", label: "Archived" },
                ]}
              />
            </FormField>
          </div>

          <FormField label="Brands Supplied (comma-separated)">
            <GlassInput
              value={brandsText}
              onChange={(e) => setBrandsText(e.target.value)}
              placeholder="e.g. AeroPulse, VoltCore, Nordic Loom"
            />
          </FormField>

          <GlassSwitch
            checked={exportCapable}
            onCheckedChange={setExportCapable}
            label="International Export Capable"
            description="Supports commercial invoice, packing list, and cross-border freight handoff."
          />

          <FormField label="Compliance & Sourcing Remarks">
            <GlassTextarea
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Certifications, quality standards, preferred Incoterms..."
            />
          </FormField>

          <div className="flex justify-end gap-2 pt-2">
            <GlassButton
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </GlassButton>
            <GlassButton type="submit" variant="primary" size="sm" loading={saving}>
              {editingId ? "Save Changes" : "Create Supplier"}
            </GlassButton>
          </div>
        </form>
      </GlassDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Supplier?"
        description={`Remove "${deleteTarget?.name}" from your vendor directory?`}
        confirmLabel="Delete"
        tone="danger"
        onConfirm={handleDelete}
      />
    </div>
  );
}

export default function SuppliersPage() {
  return (
    <BackendConnectionGuard moduleTitle="Global Suppliers">
      <SuppliersWorkspace />
    </BackendConnectionGuard>
  );
}
