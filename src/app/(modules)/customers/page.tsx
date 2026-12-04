"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  ArrowUpDown,
  ArrowUpRight,
  CalendarClock,
  Crown,
  Download,
  Edit3,
  LayoutGrid,
  List,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  Receipt,
  Search,
  Trash2,
  Users,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { resolveIndustryKey, useWorkspace } from "@/context/WorkspaceContext";
import {
  getSalesCrmSampleForIndustry,
  type SampleCustomerRow,
} from "@/data/demo/sales-crm-sample";
import { formatCurrency } from "@/lib/utils/format";
import { exportRowsToCsv } from "@/lib/operations/exports";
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
  GlassTextarea,
  useToast,
} from "@/components/ui";

interface CustomerRow {
  id: string;
  customer_code: string;
  full_name: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  customer_type: "retail" | "wholesale";
  segment: "new" | "regular" | "vip" | "inactive" | "wholesale";
  total_orders: number;
  total_purchase_value: number;
  outstanding_balance: number;
  last_purchase_at: string | null;
  follow_up_at: string | null;
  notes: string;
  created_at: string;
}

interface CustomerSaleRow {
  id: string;
  customer_id: string | null;
  invoice_number: string;
  sale_date: string;
  grand_total: number;
  order_status: string;
  payment_status: string;
}

type SegmentPill =
  | "all"
  | "vip"
  | "wholesale"
  | "regular"
  | "new"
  | "inactive"
  | "due";
type SortKey = "ltv_desc" | "orders_desc" | "due_desc" | "name_asc";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CU";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getAvatarTone(segment: CustomerRow["segment"]): string {
  switch (segment) {
    case "vip":
      return "bg-amber-400/20 text-amber-200 ring-1 ring-amber-400/35";
    case "wholesale":
      return "bg-sky-400/20 text-sky-200 ring-1 ring-sky-400/35";
    case "regular":
      return "bg-emerald-400/20 text-emerald-200 ring-1 ring-emerald-400/35";
    case "new":
      return "bg-violet-400/20 text-violet-200 ring-1 ring-violet-400/35";
    default:
      return "bg-slate-400/15 text-slate-300 ring-1 ring-white/15";
  }
}

function getLoyaltyTier(spend: number): {
  label: string;
  nextLabel: string;
  pct: number;
} {
  if (spend >= 250000) {
    return { label: "Enterprise Platinum", nextLabel: "Top Tier", pct: 100 };
  }
  if (spend >= 100000) {
    return {
      label: "Gold VIP",
      nextLabel: "Enterprise Platinum",
      pct: Math.min(99, Math.round(((spend - 100000) / 150000) * 100)),
    };
  }
  if (spend >= 30000) {
    return {
      label: "Silver Member",
      nextLabel: "Gold VIP",
      pct: Math.min(99, Math.round(((spend - 30000) / 70000) * 100)),
    };
  }
  return {
    label: "Starter Member",
    nextLabel: "Silver Member",
    pct: Math.min(99, Math.round((spend / 30000) * 100)),
  };
}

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

function cleanPhoneForWhatsApp(phone: string): string {
  return phone.replace(/[^0-9]/g, "");
}

function CustomersWorkspace() {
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
  const [customers, setCustomers] = React.useState<CustomerRow[]>(
    industrySample.customers as SampleCustomerRow[]
  );
  const [sales, setSales] = React.useState<CustomerSaleRow[]>(
    industrySample.sales.map((s) => ({
      id: s.id,
      customer_id: s.customer_id,
      invoice_number: s.invoice_number,
      sale_date: s.sale_date,
      grand_total: s.grand_total,
      order_status: s.order_status,
      payment_status: s.payment_status,
    }))
  );

  // Filters & View State
  const [segmentFilter, setSegmentFilter] = React.useState<SegmentPill>("all");
  const [sortBy, setSortBy] = React.useState<SortKey>("ltv_desc");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [viewMode, setViewMode] = React.useState<"cards" | "directory">("cards");

  // Modal / Drawer State
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [detailCustomerId, setDetailCustomerId] = React.useState<string | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = React.useState<CustomerRow | null>(null);
  const [saving, setSaving] = React.useState(false);

  // Form Fields
  const [customerCode, setCustomerCode] = React.useState("");
  const [fullName, setFullName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [address, setAddress] = React.useState("");
  const [city, setCity] = React.useState("");
  const [customerType, setCustomerType] = React.useState<"retail" | "wholesale">(
    "retail"
  );
  const [segment, setSegment] = React.useState<CustomerRow["segment"]>("new");
  const [followUpAt, setFollowUpAt] = React.useState("");
  const [notes, setNotes] = React.useState("");

  const applySampleData = React.useCallback(() => {
    setCustomers(industrySample.customers as SampleCustomerRow[]);
    setSales(
      industrySample.sales.map((s) => ({
        id: s.id,
        customer_id: s.customer_id,
        invoice_number: s.invoice_number,
        sale_date: s.sale_date,
        grand_total: s.grand_total,
        order_status: s.order_status,
        payment_status: s.payment_status,
      }))
    );
    setDetailCustomerId(null);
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
        `/api/customers?organizationId=${activeOrg.organizationId}`
      );
      const json = await res.json();
      if (!res.ok) {
        toast({ title: json.error || "Failed to load customers", tone: "error" });
        return;
      }
      const dbCustomers: CustomerRow[] = json.customers ?? [];
      if (dbCustomers.length === 0 && sampleMode) {
        applySampleData();
      } else {
        setCustomers(dbCustomers);
        setSales(json.customerSales ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [activeOrg, sampleMode, applySampleData, toast]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const isPreviewInteractive = !activeOrg || sampleMode;

  const detailCustomer = React.useMemo(
    () => customers.find((c) => c.id === detailCustomerId) ?? null,
    [customers, detailCustomerId]
  );

  const resetForm = () => {
    setEditingId(null);
    setCustomerCode(`CUS-${Math.floor(1000 + Math.random() * 8999)}`);
    setFullName("");
    setPhone("");
    setEmail("");
    setAddress("");
    setCity("");
    setCustomerType("retail");
    setSegment("new");
    setFollowUpAt("");
    setNotes("");
  };

  const openAdd = () => {
    resetForm();
    setModalOpen(true);
  };

  const openEdit = React.useCallback((c: CustomerRow) => {
    setEditingId(c.id);
    setCustomerCode(c.customer_code);
    setFullName(c.full_name);
    setPhone(c.phone);
    setEmail(c.email);
    setAddress(c.address);
    setCity(c.city);
    setCustomerType(c.customer_type);
    setSegment(c.segment);
    setFollowUpAt(c.follow_up_at ? c.follow_up_at.slice(0, 10) : "");
    setNotes(c.notes);
    setDetailCustomerId(null);
    setModalOpen(true);
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (isPreviewInteractive) {
        if (editingId) {
          setCustomers((prev) =>
            prev.map((c) =>
              c.id === editingId
                ? {
                    ...c,
                    customer_code: customerCode.trim(),
                    full_name: fullName.trim(),
                    phone: phone.trim(),
                    email: email.trim(),
                    address: address.trim(),
                    city: city.trim(),
                    customer_type: customerType,
                    segment,
                    follow_up_at: followUpAt || null,
                    notes: notes.trim(),
                  }
                : c
            )
          );
          toast({ title: "Customer updated (Preview Mode)", tone: "success" });
        } else {
          const created: CustomerRow = {
            id: `cust-preview-${Date.now()}`,
            customer_code: customerCode.trim(),
            full_name: fullName.trim(),
            phone: phone.trim(),
            email: email.trim(),
            address: address.trim(),
            city: city.trim(),
            customer_type: customerType,
            segment,
            total_orders: 0,
            total_purchase_value: 0,
            outstanding_balance: 0,
            last_purchase_at: null,
            follow_up_at: followUpAt || null,
            notes: notes.trim(),
            created_at: new Date().toISOString().slice(0, 10),
          };
          setCustomers((prev) => [created, ...prev]);
          toast({ title: "Customer created (Preview Mode)", tone: "success" });
        }
        setModalOpen(false);
        return;
      }

      const res = await fetch("/api/customers", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingId ? { id: editingId } : {}),
          organizationId: activeOrg!.organizationId,
          customerCode: customerCode.trim(),
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          address: address.trim(),
          city: city.trim(),
          customerType,
          segment,
          followUpAt: followUpAt || null,
          notes: notes.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: json.error || "Save failed", tone: "error" });
        return;
      }
      toast({
        title: editingId ? "Customer updated" : "Customer added",
        tone: "success",
      });
      setModalOpen(false);
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    if (isPreviewInteractive) {
      setCustomers((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      if (detailCustomerId === deleteTarget.id) setDetailCustomerId(null);
      setDeleteTarget(null);
      toast({ title: "Customer removed (Preview Mode)", tone: "info" });
      return;
    }

    const res = await fetch(
      `/api/customers?organizationId=${activeOrg!.organizationId}&id=${deleteTarget.id}`,
      { method: "DELETE" }
    );
    if (!res.ok) {
      const json = await res.json();
      toast({ title: json.error || "Delete failed", tone: "error" });
      return;
    }
    toast({ title: "Customer deleted", tone: "info" });
    setDeleteTarget(null);
    await loadData();
  };

  // CRM Metrics & Counts
  const crmStats = React.useMemo(() => {
    const vipCount = customers.filter(
      (c) => c.segment === "vip" || c.segment === "wholesale"
    ).length;
    const totalLtv = customers.reduce(
      (s, c) => s + Number(c.total_purchase_value),
      0
    );
    const totalDue = customers.reduce(
      (s, c) => s + Number(c.outstanding_balance),
      0
    );
    const dueAccounts = customers.filter(
      (c) => Number(c.outstanding_balance) > 0
    ).length;
    const followUpCount = customers.filter((c) => Boolean(c.follow_up_at)).length;
    const wholesaleCount = customers.filter(
      (c) => c.customer_type === "wholesale"
    ).length;

    const counts: Record<SegmentPill, number> = {
      all: customers.length,
      vip: customers.filter((c) => c.segment === "vip").length,
      wholesale: customers.filter((c) => c.segment === "wholesale").length,
      regular: customers.filter((c) => c.segment === "regular").length,
      new: customers.filter((c) => c.segment === "new").length,
      inactive: customers.filter((c) => c.segment === "inactive").length,
      due: dueAccounts,
    };

    return {
      vipCount,
      totalLtv,
      totalDue,
      dueAccounts,
      followUpCount,
      wholesaleCount,
      counts,
    };
  }, [customers]);

  // Filtered & Sorted Customers
  const filteredCustomers = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = customers.filter((c) => {
      if (segmentFilter === "due") {
        if (Number(c.outstanding_balance) <= 0) return false;
      } else if (segmentFilter !== "all" && c.segment !== segmentFilter) {
        return false;
      }
      if (!q) return true;
      return (
        c.full_name.toLowerCase().includes(q) ||
        c.customer_code.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "orders_desc") return b.total_orders - a.total_orders;
      if (sortBy === "due_desc") {
        return Number(b.outstanding_balance) - Number(a.outstanding_balance);
      }
      if (sortBy === "name_asc") return a.full_name.localeCompare(b.full_name);
      return Number(b.total_purchase_value) - Number(a.total_purchase_value);
    });
  }, [customers, segmentFilter, searchQuery, sortBy]);

  const columns = React.useMemo<ColumnDef<CustomerRow>[]>(
    () => [
      {
        accessorKey: "full_name",
        header: "Customer",
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => setDetailCustomerId(row.original.id)}
            className="flex items-center gap-2.5 text-left"
          >
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${getAvatarTone(
                row.original.segment
              )}`}
            >
              {getInitials(row.original.full_name)}
            </div>
            <div>
              <div className="font-semibold text-white hover:underline">
                {row.original.full_name}
              </div>
              <div className="text-[11px] text-slate-400">
                {row.original.customer_code} · {row.original.city || "—"}
              </div>
            </div>
          </button>
        ),
      },
      {
        accessorKey: "phone",
        header: "Contact",
        cell: ({ row }) => (
          <div className="text-xs">
            <div className="text-slate-200">{row.original.phone || "—"}</div>
            <div className="text-[11px] text-slate-400">
              {row.original.email || "—"}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "segment",
        header: "Segment",
        cell: ({ row }) => (
          <GlassBadge
            tone={
              row.original.segment === "vip"
                ? "accent"
                : row.original.segment === "wholesale"
                  ? "info"
                  : row.original.segment === "regular"
                    ? "success"
                    : row.original.segment === "inactive"
                      ? "warning"
                      : "neutral"
            }
          >
            {row.original.segment}
          </GlassBadge>
        ),
      },
      {
        accessorKey: "total_orders",
        header: "Orders",
        cell: ({ row }) => (
          <span className="tabular-nums text-slate-200">
            {row.original.total_orders}
          </span>
        ),
      },
      {
        accessorKey: "total_purchase_value",
        header: "Lifetime Value",
        cell: ({ row }) => (
          <span className="font-semibold tabular-nums text-white">
            {formatCurrency(Number(row.original.total_purchase_value), activeCurrency)}
          </span>
        ),
      },
      {
        accessorKey: "outstanding_balance",
        header: "Due",
        cell: ({ row }) => (
          <span
            className={`tabular-nums ${
              Number(row.original.outstanding_balance) > 0
                ? "font-semibold text-amber-300"
                : "text-slate-500"
            }`}
          >
            {formatCurrency(Number(row.original.outstanding_balance), activeCurrency)}
          </span>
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
              aria-label="Inspect customer"
              onClick={() => setDetailCustomerId(row.original.id)}
            >
              <ArrowUpRight className="h-3.5 w-3.5" />
            </GlassButton>
            <GlassButton
              size="icon"
              variant="ghost"
              aria-label="Edit customer"
              onClick={() => openEdit(row.original)}
            >
              <Edit3 className="h-3.5 w-3.5" />
            </GlassButton>
            <GlassButton
              size="icon"
              variant="ghost"
              aria-label="Delete customer"
              onClick={() => setDeleteTarget(row.original)}
            >
              <Trash2 className="h-3.5 w-3.5 text-rose-400" />
            </GlassButton>
          </div>
        ),
      },
    ],
    [activeCurrency, openEdit]
  );

  const detailSales = React.useMemo(
    () =>
      detailCustomer
        ? sales.filter((s) => s.customer_id === detailCustomer.id)
        : [],
    [detailCustomer, sales]
  );

  return (
    <div className="space-y-5">
      {/* Minimalist iOS Header */}
      <div className="aurora-glass flex flex-col gap-4 rounded-[26px] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
              Customer 360° CRM &amp; Retention
            </h1>
            <GlassBadge tone={isPreviewInteractive ? "warning" : "success"} dot>
              {isPreviewInteractive ? "Interactive Preview" : "Live PostgreSQL"}
            </GlassBadge>
          </div>
          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
            Unified retail &amp; wholesale client profiles, lifetime value tiers, due balances, and follow-ups.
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
                "aurora-customers.csv",
                filteredCustomers.map((c) => ({
                  code: c.customer_code,
                  name: c.full_name,
                  phone: c.phone,
                  email: c.email,
                  city: c.city,
                  type: c.customer_type,
                  segment: c.segment,
                  orders: c.total_orders,
                  lifetimeValue: c.total_purchase_value,
                  due: c.outstanding_balance,
                }))
              )
            }
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </GlassButton>
          <GlassButton size="sm" variant="primary" onClick={openAdd}>
            <Plus className="h-3.5 w-3.5" />
            Add Customer
          </GlassButton>
        </div>
      </div>

      {/* 4 CRM Intelligence KPI Cards */}
      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="aurora-glass rounded-[22px] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Total Directory</span>
            <Users className="h-4 w-4 text-sky-400" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
            {customers.length}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {customers.length - crmStats.wholesaleCount} retail ·{" "}
            {crmStats.wholesaleCount} wholesale
          </div>
        </div>

        <div className="aurora-glass rounded-[22px] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Cumulative LTV</span>
            <Crown className="h-4 w-4 text-amber-300" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
            {formatCurrency(crmStats.totalLtv, activeCurrency)}
          </div>
          <div className="mt-1 text-xs text-amber-200">
            {crmStats.vipCount} VIP &amp; wholesale accounts
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            setSegmentFilter((prev) => (prev === "due" ? "all" : "due"))
          }
          className="aurora-glass rounded-[22px] p-4 text-left transition hover:border-amber-400/40"
        >
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Receivables Due</span>
            <Wallet className="h-4 w-4 text-rose-300" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
            {formatCurrency(crmStats.totalDue, activeCurrency)}
          </div>
          <div className="mt-1 text-xs text-amber-300">
            {crmStats.dueAccounts} account(s) · tap to filter
          </div>
        </button>

        <div className="aurora-glass rounded-[22px] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Follow-Up Queue</span>
            <CalendarClock className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
            {crmStats.followUpCount}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Scheduled retention reminders
          </div>
        </div>
      </div>

      {/* Minimalist Two-Row Filter Toolbar (No Clipping on 1280px) */}
      <GlassCard padding="sm" overflow="visible" className="relative z-20 overflow-visible">
        <div className="flex flex-col gap-2.5">
          {/* Row 1: Search, Sort & View Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, phone, email, city..."
                className="h-9 w-full rounded-full border border-white/10 bg-white/[0.04] pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-sky-400/50 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <FilterDropdown
                label="Sort"
                value={sortBy}
                icon={<ArrowUpDown className="h-3.5 w-3.5" />}
                options={[
                  { value: "ltv_desc", label: "Highest LTV" },
                  { value: "orders_desc", label: "Most Orders" },
                  { value: "due_desc", label: "Highest Due" },
                  { value: "name_asc", label: "Name (A–Z)" },
                ]}
                onChange={(val) => setSortBy(val as SortKey)}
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

          {/* Row 2: Unclipped Single-Line iOS Segment Pills */}
          <div className="max-w-full overflow-x-auto">
            <div className="inline-flex flex-nowrap items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1">
              {(
                [
                  { key: "all", label: "All" },
                  { key: "vip", label: "VIP" },
                  { key: "wholesale", label: "Wholesale" },
                  { key: "regular", label: "Regular" },
                  { key: "new", label: "New" },
                  { key: "inactive", label: "At-Risk" },
                  { key: "due", label: "Has Due" },
                ] as { key: SegmentPill; label: string }[]
              ).map((pill) => {
                const active = segmentFilter === pill.key;
                return (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={() => setSegmentFilter(pill.key)}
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
                      {crmStats.counts[pill.key]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Customer Cards or Directory Table */}
      {loading ? (
        <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="aurora-glass h-48 animate-pulse rounded-[22px]" />
          ))}
        </div>
      ) : filteredCustomers.length === 0 ? (
        <GlassCard className="py-12 text-center">
          <Users className="mx-auto h-9 w-9 text-slate-500" />
          <p className="mt-3 text-sm font-medium text-white">No customers match</p>
          <p className="mt-1 text-xs text-slate-400">
            Clear your segment filter or add a new client profile.
          </p>
          <div className="mt-4">
            <GlassButton size="sm" variant="primary" onClick={openAdd}>
              <Plus className="h-3.5 w-3.5" />
              Add Customer
            </GlassButton>
          </div>
        </GlassCard>
      ) : viewMode === "cards" ? (
        <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {filteredCustomers.map((c) => {
            const waNumber = cleanPhoneForWhatsApp(c.phone);
            return (
              <div
                key={c.id}
                onClick={() => setDetailCustomerId(c.id)}
                className="aurora-glass cursor-pointer rounded-[22px] p-4 transition-all hover:border-sky-400/35 hover:bg-white/[0.06]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-sm font-bold ${getAvatarTone(
                        c.segment
                      )}`}
                    >
                      {getInitials(c.full_name)}
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-white">
                        {c.full_name}
                      </h3>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400">
                        <span className="shrink-0 whitespace-nowrap font-mono text-slate-500">
                          {c.customer_code}
                        </span>
                        {c.city && (
                          <>
                            <span className="shrink-0">·</span>
                            <span className="inline-flex min-w-0 items-center gap-0.5 truncate">
                              <MapPin className="h-2.5 w-2.5 shrink-0" />
                              <span className="truncate">{c.city}</span>
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <GlassBadge
                    tone={
                      c.segment === "vip"
                        ? "accent"
                        : c.segment === "wholesale"
                          ? "info"
                          : c.segment === "regular"
                            ? "success"
                            : c.segment === "inactive"
                              ? "warning"
                              : "neutral"
                    }
                  >
                    {c.segment}
                  </GlassBadge>
                </div>

                {/* 3-Column Metrics Strip */}
                <div className="mt-3.5 grid grid-cols-3 gap-2 rounded-2xl border border-white/[0.06] bg-white/[0.025] p-2.5 text-center">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">
                      Orders
                    </div>
                    <div className="mt-0.5 text-sm font-semibold tabular-nums text-white">
                      {c.total_orders}
                    </div>
                  </div>
                  <div className="border-x border-white/[0.06]">
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">
                      Lifetime
                    </div>
                    <div className="mt-0.5 text-sm font-semibold tabular-nums text-white">
                      {formatCurrency(Number(c.total_purchase_value), activeCurrency)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">
                      Due
                    </div>
                    <div
                      className={`mt-0.5 text-sm font-semibold tabular-nums ${
                        Number(c.outstanding_balance) > 0
                          ? "text-amber-300"
                          : "text-slate-400"
                      }`}
                    >
                      {formatCurrency(Number(c.outstanding_balance), activeCurrency)}
                    </div>
                  </div>
                </div>

                {/* Quick Contact & Follow-Up Footer */}
                <div className="mt-3.5 flex items-center justify-between border-t border-white/[0.07] pt-3">
                  <div className="flex items-center gap-1.5">
                    {c.phone && (
                      <a
                        href={`tel:${c.phone}`}
                        onClick={(e) => e.stopPropagation()}
                        className="rounded-full border border-white/10 bg-white/[0.04] p-1.5 text-slate-300 transition hover:bg-white/15 hover:text-white"
                        aria-label={`Call ${c.full_name}`}
                      >
                        <Phone className="h-3.5 w-3.5" />
                      </a>
                    )}
                    {waNumber && (
                      <a
                        href={`https://wa.me/${waNumber}`}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="rounded-full border border-white/10 bg-white/[0.04] p-1.5 text-emerald-300 transition hover:bg-emerald-500/20"
                        aria-label={`WhatsApp ${c.full_name}`}
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                      </a>
                    )}
                    {c.email && (
                      <a
                        href={`mailto:${c.email}`}
                        onClick={(e) => e.stopPropagation()}
                        className="rounded-full border border-white/10 bg-white/[0.04] p-1.5 text-sky-300 transition hover:bg-sky-500/20"
                        aria-label={`Email ${c.full_name}`}
                      >
                        <Mail className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    {c.follow_up_at ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2.5 py-0.5 text-sky-200">
                        <CalendarClock className="h-3 w-3" />
                        {formatUtcDate(c.follow_up_at)}
                      </span>
                    ) : (
                      <span>Last: {formatUtcDate(c.last_purchase_at)}</span>
                    )}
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
            data={filteredCustomers}
            searchPlaceholder="Search directory by name, code, city..."
            pageSize={10}
          />
        </GlassCard>
      )}

      {/* Customer 360° Slide-Over Drawer */}
      <Drawer
        open={Boolean(detailCustomer)}
        onOpenChange={(open) => !open && setDetailCustomerId(null)}
        title={detailCustomer?.full_name || ""}
        description={
          detailCustomer
            ? `${detailCustomer.customer_code} · ${detailCustomer.customer_type.toUpperCase()} · ${detailCustomer.segment.toUpperCase()}`
            : ""
        }
        footer={
          detailCustomer && (
            <div className="flex items-center justify-between gap-2">
              <GlassButton
                size="sm"
                variant="ghost"
                onClick={() => setDeleteTarget(detailCustomer)}
              >
                <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                Delete
              </GlassButton>
              <GlassButton
                size="sm"
                variant="primary"
                onClick={() => openEdit(detailCustomer)}
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit Profile
              </GlassButton>
            </div>
          )
        }
      >
        {detailCustomer && (() => {
          const tier = getLoyaltyTier(Number(detailCustomer.total_purchase_value));
          const waNumber = cleanPhoneForWhatsApp(detailCustomer.phone);
          return (
            <div className="space-y-4">
              {/* Quick 1-Tap Contact Bar */}
              <div className="grid grid-cols-3 gap-2">
                <a
                  href={detailCustomer.phone ? `tel:${detailCustomer.phone}` : "#"}
                  className="aurora-glass-subtle flex items-center justify-center gap-1.5 rounded-2xl py-2.5 text-xs font-medium text-white transition hover:bg-white/10"
                >
                  <Phone className="h-3.5 w-3.5 text-sky-300" />
                  Call
                </a>
                <a
                  href={waNumber ? `https://wa.me/${waNumber}` : "#"}
                  target="_blank"
                  rel="noreferrer"
                  className="aurora-glass-subtle flex items-center justify-center gap-1.5 rounded-2xl py-2.5 text-xs font-medium text-emerald-200 transition hover:bg-emerald-500/15"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-emerald-400" />
                  WhatsApp
                </a>
                <a
                  href={detailCustomer.email ? `mailto:${detailCustomer.email}` : "#"}
                  className="aurora-glass-subtle flex items-center justify-center gap-1.5 rounded-2xl py-2.5 text-xs font-medium text-sky-200 transition hover:bg-sky-500/15"
                >
                  <Mail className="h-3.5 w-3.5 text-sky-300" />
                  Email
                </a>
              </div>

              {/* Loyalty / CLV Tier Progress */}
              <div className="aurora-glass-subtle rounded-2xl p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-amber-200">
                    <Crown className="h-3.5 w-3.5" />
                    {tier.label}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {tier.pct}% → {tier.nextLabel}
                  </span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-300 to-sky-400"
                    style={{ width: `${tier.pct}%` }}
                  />
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 border-t border-white/10 pt-3 text-center text-xs">
                  <div>
                    <div className="text-[10px] text-slate-400">Orders</div>
                    <div className="font-semibold text-white">
                      {detailCustomer.total_orders}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">Lifetime Spend</div>
                    <div className="font-semibold text-white">
                      {formatCurrency(
                        Number(detailCustomer.total_purchase_value),
                        activeCurrency
                      )}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">Due Balance</div>
                    <div className="font-semibold text-amber-300">
                      {formatCurrency(
                        Number(detailCustomer.outstanding_balance),
                        activeCurrency
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Profile Details & Follow-Up */}
              <div className="aurora-glass-subtle space-y-2 rounded-2xl p-4 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Phone</span>
                  <span className="text-white">{detailCustomer.phone || "—"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Email</span>
                  <span className="text-white">{detailCustomer.email || "—"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Location</span>
                  <span className="text-right text-white">
                    {[detailCustomer.address, detailCustomer.city]
                      .filter(Boolean)
                      .join(", ") || "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Next Follow-Up</span>
                  <span className="text-sky-300">
                    {formatUtcDate(detailCustomer.follow_up_at)}
                  </span>
                </div>
                {detailCustomer.notes && (
                  <p className="border-t border-white/10 pt-2 text-slate-300">
                    {detailCustomer.notes}
                  </p>
                )}
              </div>

              {/* Purchase History Timeline */}
              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Purchase History ({detailSales.length})
                </div>
                {detailSales.length === 0 ? (
                  <div className="aurora-glass-subtle rounded-2xl p-4 text-center text-xs text-slate-400">
                    <Receipt className="mx-auto mb-1 h-4 w-4 text-slate-500" />
                    No recorded orders linked to this client yet.
                  </div>
                ) : (
                  detailSales.map((s) => (
                    <div
                      key={s.id}
                      className="aurora-glass-subtle flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <div className="font-mono font-semibold text-sky-300">
                          {s.invoice_number}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {formatUtcDate(s.sale_date)} · {s.order_status}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold tabular-nums text-white">
                          {formatCurrency(Number(s.grand_total), activeCurrency)}
                        </div>
                        <GlassBadge
                          tone={s.payment_status === "paid" ? "success" : "warning"}
                        >
                          {s.payment_status}
                        </GlassBadge>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })()}
      </Drawer>

      {/* Add / Edit Customer Modal */}
      <GlassDialog
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editingId ? "Edit Customer Profile" : "Add Customer"}
        description="Save retail or wholesale client details, segmentation, and retention reminders."
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Customer Code" required>
              <GlassInput
                value={customerCode}
                onChange={(e) => setCustomerCode(e.target.value)}
                required
              />
            </FormField>
            <FormField label="Full Name / Company" required>
              <GlassInput
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </FormField>
            <FormField label="Phone / WhatsApp">
              <GlassInput
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+8801..."
              />
            </FormField>
            <FormField label="Email">
              <GlassInput
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="client@example.com"
              />
            </FormField>
            <FormField label="City">
              <GlassInput
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Dhaka, Chattogram..."
              />
            </FormField>
            <FormField label="Customer Type">
              <GlassSelect
                value={customerType}
                onChange={(e) =>
                  setCustomerType(e.target.value as "retail" | "wholesale")
                }
                options={[
                  { value: "retail", label: "Retail" },
                  { value: "wholesale", label: "Wholesale / B2B" },
                ]}
              />
            </FormField>
            <FormField label="Segment">
              <GlassSelect
                value={segment}
                onChange={(e) =>
                  setSegment(e.target.value as CustomerRow["segment"])
                }
                options={[
                  { value: "new", label: "New" },
                  { value: "regular", label: "Regular" },
                  { value: "vip", label: "VIP" },
                  { value: "wholesale", label: "Wholesale" },
                  { value: "inactive", label: "At-Risk / Inactive" },
                ]}
              />
            </FormField>
            <FormField label="Follow-Up Reminder">
              <GlassInput
                type="date"
                value={followUpAt}
                onChange={(e) => setFollowUpAt(e.target.value)}
              />
            </FormField>
          </div>
          <FormField label="Address">
            <GlassInput
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street address or commercial building"
            />
          </FormField>
          <FormField label="Preferences & CRM Notes">
            <GlassTextarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Delivery preferences, payment terms, favorite categories..."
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
              {editingId ? "Save Changes" : "Create Customer"}
            </GlassButton>
          </div>
        </form>
      </GlassDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Customer?"
        description={`Remove "${deleteTarget?.full_name}" from your CRM directory? Historical invoices remain preserved.`}
        confirmLabel="Delete"
        tone="danger"
        onConfirm={handleDelete}
      />
    </div>
  );
}

export default function CustomersPage() {
  return (
    <BackendConnectionGuard moduleTitle="Customer CRM">
      <CustomersWorkspace />
    </BackendConnectionGuard>
  );
}
