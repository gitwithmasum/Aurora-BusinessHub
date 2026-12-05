"use client";

import * as React from "react";
import {
  AlertTriangle,
  Box,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Globe,
  Package,
  Plane,
  Save,
  Scale,
  ShieldAlert,
  Ship,
  Truck,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { resolveIndustryKey, useWorkspace } from "@/context/WorkspaceContext";
import {
  getSupplyLogisticsSampleForIndustry,
  type SampleShipmentRow,
} from "@/data/demo/supply-logistics-sample";
import {
  calculateShippingEstimate,
  type ShippingMethod,
} from "@/lib/finance/calculations";
import { formatCurrency } from "@/lib/utils/format";
import { exportDocumentPdf } from "@/lib/operations/exports";
import { BackendConnectionGuard } from "@/components/operations/BackendConnectionGuard";
import {
  FormField,
  GlassBadge,
  GlassButton,
  GlassCard,
  GlassCardContent,
  GlassCardDescription,
  GlassCardHeader,
  GlassCardTitle,
  GlassInput,
  GlassSwitch,
  GlassTextarea,
  useToast,
} from "@/components/ui";

interface ShipmentRow {
  id: string;
  title: string;
  origin_country?: string;
  destination_country?: string;
  shipping_method: ShippingMethod | string;
  carrier_name: string;
  packages_count?: number;
  gross_weight_kg?: number;
  volumetric_weight_kg?: number;
  chargeable_weight_kg: number;
  total_shipping_cost: number;
  cost_per_unit: number;
  unit_count?: number;
  estimated_delivery_days: string;
  dg_review_required: boolean;
  dg_carrier_confirmed: boolean;
  incoterm?: string;
  created_at: string;
}

const MODE_META: Record<
  ShippingMethod,
  { label: string; subtitle: string; icon: React.ComponentType<{ className?: string }> }
> = {
  air_freight: {
    label: "Air Freight",
    subtitle: "IATA 6000 divisor · Airport-to-Airport",
    icon: Plane,
  },
  courier: {
    label: "Express Courier",
    subtitle: "5000 divisor · Door-to-Door DHL/FedEx",
    icon: Truck,
  },
  sea_freight: {
    label: "Sea Freight (LCL/FCL)",
    subtitle: "CBM / 1000 divisor · Port-to-Port",
    icon: Ship,
  },
  freight_forwarder: {
    label: "Consolidated Forwarder",
    subtitle: "6000 divisor · Multi-vendor hub",
    icon: Package,
  },
};

const INCOTERMS = ["EXW", "FOB", "CFR", "CIF", "DDP"];

const EXPORT_DOC_ITEMS = [
  { key: "commercial_invoice", label: "Commercial Invoice (HS Codes & Values)" },
  { key: "packing_list", label: "Itemized Packing List (Gross/Net Weight & CBM)" },
  { key: "transport_doc", label: "Air Waybill (AWB) or Bill of Lading (B/L)" },
  { key: "origin_cert", label: "Certificate of Origin (Chamber / EUR.1)" },
  { key: "compliance_cert", label: "SDS / UN38.3 Battery / Product Compliance Cert" },
] as const;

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

function ShippingLogisticsWorkspace() {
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
  const [shipments, setShipments] = React.useState<ShipmentRow[]>(
    industrySample.savedShipments as SampleShipmentRow[]
  );
  const [saving, setSaving] = React.useState(false);

  // Shipment Form State
  const [title, setTitle] = React.useState(industrySample.defaultShipment.title);
  const [originCountry, setOriginCountry] = React.useState(
    industrySample.defaultShipment.originCountry
  );
  const [destinationCountry, setDestinationCountry] = React.useState(
    industrySample.defaultShipment.destinationCountry
  );
  const [incoterm, setIncoterm] = React.useState("FOB");
  const [shippingMethod, setShippingMethod] = React.useState<ShippingMethod>(
    industrySample.defaultShipment.shippingMethod
  );
  const [carrierName, setCarrierName] = React.useState(
    industrySample.defaultShipment.carrierName
  );
  const [packagesCount, setPackagesCount] = React.useState(
    industrySample.defaultShipment.packagesCount
  );
  const [grossWeightKg, setGrossWeightKg] = React.useState(
    industrySample.defaultShipment.grossWeightKg
  );
  const [lengthCm, setLengthCm] = React.useState(
    industrySample.defaultShipment.lengthCm
  );
  const [widthCm, setWidthCm] = React.useState(
    industrySample.defaultShipment.widthCm
  );
  const [heightCm, setHeightCm] = React.useState(
    industrySample.defaultShipment.heightCm
  );
  const [freightRatePerKg, setFreightRatePerKg] = React.useState(
    industrySample.defaultShipment.freightRatePerKg
  );
  const [insurance, setInsurance] = React.useState(1800);
  const [handlingFee, setHandlingFee] = React.useState(2500);
  const [dgSurcharge, setDgSurcharge] = React.useState(0);
  const [otherCharges, setOtherCharges] = React.useState(0);
  const [unitCount, setUnitCount] = React.useState(
    industrySample.defaultShipment.unitCount
  );
  const [containsRestrictedCargo, setContainsRestrictedCargo] = React.useState(
    industrySample.defaultShipment.containsDg
  );
  const [dgCarrierConfirmed, setDgCarrierConfirmed] = React.useState(false);
  const [notes, setNotes] = React.useState("");

  // Export Documentation Checklist
  const [docChecklist, setDocChecklist] = React.useState<Record<string, boolean>>({
    commercial_invoice: true,
    packing_list: true,
    transport_doc: false,
    origin_cert: true,
    compliance_cert: false,
  });

  const applySampleData = React.useCallback(() => {
    const def = industrySample.defaultShipment;
    setTitle(def.title);
    setOriginCountry(def.originCountry);
    setDestinationCountry(def.destinationCountry);
    setCarrierName(def.carrierName);
    setShippingMethod(def.shippingMethod);
    setPackagesCount(def.packagesCount);
    setGrossWeightKg(def.grossWeightKg);
    setLengthCm(def.lengthCm);
    setWidthCm(def.widthCm);
    setHeightCm(def.heightCm);
    setFreightRatePerKg(def.freightRatePerKg);
    setUnitCount(def.unitCount);
    setContainsRestrictedCargo(def.containsDg);
    setShipments(industrySample.savedShipments as SampleShipmentRow[]);
  }, [industrySample]);

  const loadShipments = React.useCallback(async () => {
    if (!activeOrg) {
      applySampleData();
      setSampleMode(true);
      return;
    }
    const res = await fetch(
      `/api/shipments?organizationId=${activeOrg.organizationId}`
    );
    const json = await res.json();
    if (res.ok) {
      const dbShip: ShipmentRow[] = json.shipments ?? [];
      if (dbShip.length === 0 && sampleMode) {
        applySampleData();
      } else {
        setShipments(dbShip);
      }
    }
  }, [activeOrg, sampleMode, applySampleData]);

  React.useEffect(() => {
    void loadShipments();
  }, [loadShipments]);

  const isPreviewInteractive = !activeOrg || sampleMode;

  const totalCbm = React.useMemo(() => {
    const singleCbm = (lengthCm * widthCm * heightCm) / 1_000_000;
    return Number((singleCbm * Math.max(1, packagesCount)).toFixed(3));
  }, [lengthCm, widthCm, heightCm, packagesCount]);

  const estimate = React.useMemo(
    () =>
      calculateShippingEstimate({
        shippingMethod,
        packagesCount,
        grossWeightKg,
        lengthCm,
        widthCm,
        heightCm,
        freightRatePerKg,
        insurance,
        handlingFee,
        dgSurcharge,
        otherCharges,
        unitCount,
        containsAlcoholPerfume: containsRestrictedCargo,
        dgCarrierConfirmed,
      }),
    [
      shippingMethod,
      packagesCount,
      grossWeightKg,
      lengthCm,
      widthCm,
      heightCm,
      freightRatePerKg,
      insurance,
      handlingFee,
      dgSurcharge,
      otherCharges,
      unitCount,
      containsRestrictedCargo,
      dgCarrierConfirmed,
    ]
  );

  const methodComparison = React.useMemo(
    () =>
      (
        ["air_freight", "courier", "sea_freight", "freight_forwarder"] as ShippingMethod[]
      ).map((m) => ({
        method: m,
        ...calculateShippingEstimate({
          shippingMethod: m,
          packagesCount,
          grossWeightKg,
          lengthCm,
          widthCm,
          heightCm,
          freightRatePerKg:
            m === "sea_freight"
              ? Math.round(freightRatePerKg * 0.28)
              : m === "courier"
                ? Math.round(freightRatePerKg * 1.18)
                : freightRatePerKg,
          insurance,
          handlingFee,
          dgSurcharge,
          otherCharges,
          unitCount,
          containsAlcoholPerfume: containsRestrictedCargo,
          dgCarrierConfirmed,
        }),
      })),
    [
      packagesCount,
      grossWeightKg,
      lengthCm,
      widthCm,
      heightCm,
      freightRatePerKg,
      insurance,
      handlingFee,
      dgSurcharge,
      otherCharges,
      unitCount,
      containsRestrictedCargo,
      dgCarrierConfirmed,
    ]
  );

  const docsCompletedCount = React.useMemo(
    () => Object.values(docChecklist).filter(Boolean).length,
    [docChecklist]
  );

  const isVolumetricGoverning =
    estimate.volumetricWeightKg > grossWeightKg;

  const handleSave = async () => {
    setSaving(true);
    try {
      if (isPreviewInteractive) {
        const created: ShipmentRow = {
          id: `sh-preview-${Date.now()}`,
          title,
          origin_country: originCountry,
          destination_country: destinationCountry,
          shipping_method: shippingMethod,
          carrier_name: carrierName || MODE_META[shippingMethod].label,
          packages_count: packagesCount,
          gross_weight_kg: grossWeightKg,
          volumetric_weight_kg: estimate.volumetricWeightKg,
          chargeable_weight_kg: estimate.chargeableWeightKg,
          total_shipping_cost: estimate.totalShippingCost,
          cost_per_unit: estimate.costPerUnit,
          unit_count: unitCount,
          estimated_delivery_days: estimate.estimatedDeliveryDays,
          dg_review_required: estimate.dgReviewRequired,
          dg_carrier_confirmed: estimate.dgCarrierConfirmed,
          incoterm,
          created_at: new Date().toISOString().slice(0, 10),
        };
        setShipments((prev) => [created, ...prev]);
        toast({
          title: "Freight quote saved (Preview Mode)",
          description: `${title} stored in shipment history.`,
          tone: "success",
        });
        return;
      }

      const res = await fetch("/api/shipments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId: activeOrg!.organizationId,
          title,
          originCountry,
          destinationCountry,
          shippingMethod,
          carrierName,
          packagesCount,
          grossWeightKg,
          lengthCm,
          widthCm,
          heightCm,
          freightRatePerKg,
          insurance,
          handlingFee,
          dgSurcharge,
          otherCharges,
          unitCount,
          containsAlcoholPerfume: containsRestrictedCargo,
          dgCarrierConfirmed,
          notes: `[${incoterm}] ${notes}`.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: json.error || "Failed to save shipment", tone: "error" });
        return;
      }
      toast({ title: "Shipment estimate saved", tone: "success" });
      await loadShipments();
    } finally {
      setSaving(false);
    }
  };

  const exportFreightPdf = () => {
    exportDocumentPdf({
      title: "INTERNATIONAL FREIGHT & LOGISTICS QUOTE",
      subtitle: `${title} · ${MODE_META[shippingMethod].label} (${incoterm})`,
      businessName: activeOrg?.organizationName ?? activeWorkspace.name,
      meta: [
        { label: "Trade Lane", value: `${originCountry} → ${destinationCountry}` },
        { label: "Carrier / Mode", value: `${carrierName || "TBD"} (${MODE_META[shippingMethod].label})` },
        { label: "Packages & CBM", value: `${packagesCount} carton(s) · ${totalCbm} m³` },
        { label: "Gross / Volumetric", value: `${grossWeightKg} kg / ${estimate.volumetricWeightKg} kg` },
        { label: "Chargeable Weight", value: `${estimate.chargeableWeightKg} kg` },
        { label: "Total Freight Cost", value: formatCurrency(estimate.totalShippingCost, activeCurrency) },
      ],
      columns: ["Charge Component", "Basis", "Amount"],
      rows: [
        ["Base Freight", `${estimate.chargeableWeightKg} kg × ${freightRatePerKg}`, formatCurrency(estimate.freightCharge, activeCurrency)],
        ["Marine / Cargo Insurance", "Declared Coverage", formatCurrency(insurance, activeCurrency)],
        ["Origin & Terminal Handling", `${packagesCount} package(s)`, formatCurrency(handlingFee, activeCurrency)],
        ["DG / Restricted Surcharge", containsRestrictedCargo ? "Applicable" : "Standard Cargo", formatCurrency(dgSurcharge, activeCurrency)],
        ["Other Charges", "Misc", formatCurrency(otherCharges, activeCurrency)],
      ],
      footerNote: `Estimated Transit: ${estimate.estimatedDeliveryDays}. Cost per unit (${unitCount} units): ${formatCurrency(estimate.costPerUnit, activeCurrency)}.`,
      filename: "aurora-freight-quote.pdf",
    });
  };

  return (
    <div className="space-y-5">
      {/* Minimalist iOS Header */}
      <div className="aurora-glass flex flex-col gap-4 rounded-[26px] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
              Global Shipping &amp; Freight Studio
            </h1>
            <GlassBadge
              tone={
                !containsRestrictedCargo || dgCarrierConfirmed
                  ? "success"
                  : "warning"
              }
              dot
            >
              {!containsRestrictedCargo
                ? "Standard General Cargo"
                : dgCarrierConfirmed
                  ? "DG Confirmed"
                  : "DG Review Required"}
            </GlassBadge>
          </div>
          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
            CBM volume, volumetric vs. gross chargeable weight, 4-mode carrier matrix, and international export readiness.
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
          <GlassButton size="sm" variant="secondary" onClick={exportFreightPdf}>
            <Download className="h-3.5 w-3.5" />
            Freight PDF
          </GlassButton>
          <GlassButton
            size="sm"
            variant="primary"
            loading={saving}
            onClick={() => void handleSave()}
          >
            <Save className="h-3.5 w-3.5" />
            Save Quote
          </GlassButton>
        </div>
      </div>

      {/* 4 Live Freight KPIs */}
      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="aurora-glass rounded-[22px] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Chargeable Weight</span>
            <Scale className="h-4 w-4 text-sky-400" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
            {estimate.chargeableWeightKg} kg
          </div>
          <div className="mt-1 text-xs text-sky-300">
            {isVolumetricGoverning
              ? `Volumetric governs (Gross ${grossWeightKg} kg)`
              : `Gross governs (Vol ${estimate.volumetricWeightKg} kg)`}
          </div>
        </div>

        <div className="aurora-glass rounded-[22px] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Total Volume (CBM)</span>
            <Box className="h-4 w-4 text-indigo-300" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
            {totalCbm} m³
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {packagesCount} carton(s) · {lengthCm}×{widthCm}×{heightCm} cm
          </div>
        </div>

        <div className="aurora-glass rounded-[22px] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Total Shipping Cost</span>
            <Globe className="h-4 w-4 text-amber-300" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
            {formatCurrency(estimate.totalShippingCost, activeCurrency)}
          </div>
          <div className="mt-1 truncate text-xs text-slate-400">
            {estimate.estimatedDeliveryDays}
          </div>
        </div>

        <div className="aurora-glass rounded-[22px] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Freight Cost / Unit</span>
            <ClipboardCheck className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-emerald-300">
            {formatCurrency(estimate.costPerUnit, activeCurrency)}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Across {unitCount} units · {docsCompletedCount}/{EXPORT_DOC_ITEMS.length} docs ready
          </div>
        </div>
      </div>

      {/* Interactive 4-Mode Carrier Comparison Matrix */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {methodComparison.map((m) => {
          const meta = MODE_META[m.method];
          const Icon = meta.icon;
          const active = shippingMethod === m.method;
          return (
            <button
              key={m.method}
              type="button"
              onClick={() => setShippingMethod(m.method)}
              className={`rounded-[22px] border p-4 text-left transition-all ${
                active
                  ? "border-sky-400/60 bg-sky-500/15 shadow-lg shadow-sky-500/10"
                  : "border-white/10 bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.06]"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-white">
                  <Icon className="h-4 w-4 text-sky-300" />
                  {meta.label}
                </span>
                {active && <GlassBadge tone="info">Active</GlassBadge>}
              </div>
              <div className="mt-2 text-lg font-bold tabular-nums text-white">
                {formatCurrency(m.totalShippingCost, activeCurrency)}
              </div>
              <div className="mt-1 text-[11px] text-slate-400">
                {m.chargeableWeightKg} kg · {formatCurrency(m.costPerUnit, activeCurrency)}/unit
              </div>
              <div className="mt-1 truncate text-[10px] text-slate-500">
                {meta.subtitle}
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Configurator & Compliance Panel */}
      <div className="grid gap-5 lg:grid-cols-3">
        <GlassCard className="lg:col-span-2">
          <GlassCardHeader>
            <div>
              <GlassCardTitle>Trade Lane, Dimensions &amp; Charges</GlassCardTitle>
              <GlassCardDescription>
                Adjust carton dimensions, gross weight, freight rates, and Incoterms 2020.
              </GlassCardDescription>
            </div>
            <GlassBadge tone="info">{incoterm}</GlassBadge>
          </GlassCardHeader>
          <GlassCardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <FormField label="Shipment Reference" className="sm:col-span-2">
                <GlassInput
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </FormField>
              <FormField label="Carrier / Forwarder">
                <GlassInput
                  value={carrierName}
                  onChange={(e) => setCarrierName(e.target.value)}
                  placeholder="DHL, FedEx, Maersk..."
                />
              </FormField>
              <FormField label="Origin Country / Port">
                <GlassInput
                  value={originCountry}
                  onChange={(e) => setOriginCountry(e.target.value)}
                />
              </FormField>
              <FormField label="Destination Country / Port">
                <GlassInput
                  value={destinationCountry}
                  onChange={(e) => setDestinationCountry(e.target.value)}
                />
              </FormField>
              <FormField label="Total Units in Shipment">
                <GlassInput
                  type="number"
                  min={1}
                  value={unitCount}
                  onChange={(e) => setUnitCount(Math.max(1, Number(e.target.value) || 1))}
                />
              </FormField>
            </div>

            {/* Incoterms Strip */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Incoterms:
              </span>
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

            <div className="grid gap-3 sm:grid-cols-4">
              <FormField label="Packages / Cartons">
                <GlassInput
                  type="number"
                  min={1}
                  value={packagesCount}
                  onChange={(e) =>
                    setPackagesCount(Math.max(1, Number(e.target.value) || 1))
                  }
                />
              </FormField>
              <FormField label="Total Gross Wt (kg)">
                <GlassInput
                  type="number"
                  min={0.1}
                  step="0.1"
                  value={grossWeightKg}
                  onChange={(e) =>
                    setGrossWeightKg(Number(e.target.value) || 0)
                  }
                />
              </FormField>
              <FormField label="Length (cm)">
                <GlassInput
                  type="number"
                  min={1}
                  value={lengthCm}
                  onChange={(e) => setLengthCm(Number(e.target.value) || 1)}
                />
              </FormField>
              <FormField label="Width (cm)">
                <GlassInput
                  type="number"
                  min={1}
                  value={widthCm}
                  onChange={(e) => setWidthCm(Number(e.target.value) || 1)}
                />
              </FormField>
              <FormField label="Height (cm)">
                <GlassInput
                  type="number"
                  min={1}
                  value={heightCm}
                  onChange={(e) => setHeightCm(Number(e.target.value) || 1)}
                />
              </FormField>
              <FormField label={`Rate / kg (${activeCurrency})`}>
                <GlassInput
                  type="number"
                  min={0}
                  value={freightRatePerKg}
                  onChange={(e) =>
                    setFreightRatePerKg(Number(e.target.value) || 0)
                  }
                />
              </FormField>
              <FormField label={`Insurance (${activeCurrency})`}>
                <GlassInput
                  type="number"
                  min={0}
                  value={insurance}
                  onChange={(e) => setInsurance(Number(e.target.value) || 0)}
                />
              </FormField>
              <FormField label={`Handling Fee (${activeCurrency})`}>
                <GlassInput
                  type="number"
                  min={0}
                  value={handlingFee}
                  onChange={(e) => setHandlingFee(Number(e.target.value) || 0)}
                />
              </FormField>
              <FormField label={`DG Surcharge (${activeCurrency})`}>
                <GlassInput
                  type="number"
                  min={0}
                  value={dgSurcharge}
                  onChange={(e) => setDgSurcharge(Number(e.target.value) || 0)}
                />
              </FormField>
              <FormField label={`Other Misc (${activeCurrency})`}>
                <GlassInput
                  type="number"
                  min={0}
                  value={otherCharges}
                  onChange={(e) => setOtherCharges(Number(e.target.value) || 0)}
                />
              </FormField>
            </div>

            <div className="space-y-2.5 pt-1">
              <GlassSwitch
                checked={containsRestrictedCargo}
                onCheckedChange={setContainsRestrictedCargo}
                label="Hazardous / Restricted Cargo (Batteries UN3481, Flammable Liquids Class 3, Aerosols)"
                description="Enable for lithium batteries, alcohol-based fragrances, or regulated chemicals to trigger carrier DG review."
              />
              {containsRestrictedCargo && (
                <GlassSwitch
                  checked={dgCarrierConfirmed}
                  onCheckedChange={setDgCarrierConfirmed}
                  label="Carrier Written DG Acceptance & SDS Confirmed"
                  description="Check only after receiving carrier booking approval and SDS/packaging certification."
                />
              )}
            </div>

            <FormField label="Freight Booking Notes">
              <GlassTextarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="AWB reference, customs broker contact, temperature controls..."
              />
            </FormField>
          </GlassCardContent>
        </GlassCard>

        {/* Right Column: Export Documentation Readiness & DG Advisory */}
        <GlassCard variant="elevated">
          <GlassCardHeader>
            <div>
              <GlassCardTitle>Export Compliance &amp; Docs</GlassCardTitle>
              <GlassCardDescription>
                International shipping readiness checklist
              </GlassCardDescription>
            </div>
            <GlassBadge
              tone={
                docsCompletedCount === EXPORT_DOC_ITEMS.length
                  ? "success"
                  : "info"
              }
            >
              {docsCompletedCount}/{EXPORT_DOC_ITEMS.length} Ready
            </GlassBadge>
          </GlassCardHeader>
          <GlassCardContent className="space-y-3 text-xs">
            {/* Progress Bar */}
            <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-emerald-400 transition-all"
                style={{
                  width: `${Math.round(
                    (docsCompletedCount / EXPORT_DOC_ITEMS.length) * 100
                  )}%`,
                }}
              />
            </div>

            <div className="space-y-2">
              {EXPORT_DOC_ITEMS.map((doc) => {
                const checked = Boolean(docChecklist[doc.key]);
                return (
                  <button
                    key={doc.key}
                    type="button"
                    onClick={() =>
                      setDocChecklist((prev) => ({
                        ...prev,
                        [doc.key]: !prev[doc.key],
                      }))
                    }
                    className={`flex w-full items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 text-left transition ${
                      checked
                        ? "border-emerald-400/30 bg-emerald-500/10 text-white"
                        : "border-white/10 bg-white/[0.025] text-slate-400 hover:bg-white/[0.05]"
                    }`}
                  >
                    <span className="text-xs leading-snug">{doc.label}</span>
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${
                        checked ? "text-emerald-400" : "text-slate-600"
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            {containsRestrictedCargo && (
              <div
                className={`flex items-start gap-2 rounded-2xl border p-3 text-[11px] leading-relaxed ${
                  dgCarrierConfirmed
                    ? "border-emerald-400/25 bg-emerald-500/10 text-emerald-200"
                    : "border-amber-400/30 bg-amber-500/10 text-amber-200"
                }`}
              >
                {dgCarrierConfirmed ? (
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                )}
                <span>
                  {dgCarrierConfirmed
                    ? "Operator confirmed written carrier DG acceptance and SDS/UN packaging compliance."
                    : "Restricted/DG cargo requires carrier acceptance, SDS/UN38.3 documentation, and compliant IATA/IMDG packaging prior to tender."}
                </span>
              </div>
            )}

            <div className="space-y-1.5 border-t border-white/10 pt-3">
              <div className="flex justify-between text-slate-400">
                <span>Base Freight</span>
                <span className="tabular-nums text-white">
                  {formatCurrency(estimate.freightCharge, activeCurrency)}
                </span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Insurance + Handling</span>
                <span className="tabular-nums text-white">
                  {formatCurrency(insurance + handlingFee, activeCurrency)}
                </span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>DG + Misc Surcharges</span>
                <span className="tabular-nums text-white">
                  {formatCurrency(dgSurcharge + otherCharges, activeCurrency)}
                </span>
              </div>
              <div className="flex justify-between border-t border-white/10 pt-2 text-sm font-semibold text-white">
                <span>Total Quote</span>
                <span className="tabular-nums text-sky-300">
                  {formatCurrency(estimate.totalShippingCost, activeCurrency)}
                </span>
              </div>
            </div>
          </GlassCardContent>
        </GlassCard>
      </div>

      {/* Saved Shipments History */}
      {shipments.length > 0 && (
        <GlassCard>
          <GlassCardHeader>
            <div>
              <GlassCardTitle>Saved Freight Estimates ({shipments.length})</GlassCardTitle>
              <GlassCardDescription>
                Historical shipping lanes, chargeable weights, and per-unit landed freight costs
              </GlassCardDescription>
            </div>
          </GlassCardHeader>
          <GlassCardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {shipments.map((s) => (
              <div
                key={s.id}
                className="aurora-glass-subtle space-y-2 rounded-2xl p-3.5 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-white">{s.title}</div>
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      {s.carrier_name || s.shipping_method} · {formatUtcDate(s.created_at)}
                    </div>
                  </div>
                  <GlassBadge tone={s.dg_review_required && !s.dg_carrier_confirmed ? "warning" : "info"}>
                    {s.incoterm || "FOB"}
                  </GlassBadge>
                </div>
                <div className="flex items-center justify-between border-t border-white/10 pt-2">
                  <span className="text-slate-400">
                    {s.chargeable_weight_kg} kg · {formatCurrency(Number(s.cost_per_unit), activeCurrency)}/unit
                  </span>
                  <strong className="tabular-nums text-sky-300">
                    {formatCurrency(Number(s.total_shipping_cost), activeCurrency)}
                  </strong>
                </div>
              </div>
            ))}
          </GlassCardContent>
        </GlassCard>
      )}
    </div>
  );
}

export default function ShippingLogisticsPage() {
  return (
    <BackendConnectionGuard moduleTitle="Shipping & Logistics">
      <ShippingLogisticsWorkspace />
    </BackendConnectionGuard>
  );
}
