"use client";

import * as React from "react";
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  CheckCircle2,
  Download,
  Globe,
  Layers,
  Percent,
  PlaneLanding,
  Plus,
  Save,
  Scale,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { resolveIndustryKey, useWorkspace } from "@/context/WorkspaceContext";
import {
  getSupplyLogisticsSampleForIndustry,
  type SampleImportScenario,
  type SampleTaxConfig,
} from "@/data/demo/supply-logistics-sample";
import {
  calculateBangladeshCustomsEstimate,
  calculateImportCostScenario,
  type ImportItemInput,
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
  GlassSelect,
  GlassSwitch,
  GlassTextarea,
  useToast,
} from "@/components/ui";

interface SavedScenarioRow {
  id: string;
  title: string;
  origin_country?: string;
  destination_country?: string;
  fx_currency: string;
  exchange_rate: number;
  total_landed_cost_bdt: number;
  total_import_cost_bdt: number;
  created_at: string;
  incoterm?: string;
}

interface SavedTaxConfigRow {
  id: string;
  name: string;
  hs_code: string;
  product_description: string;
  country_of_origin: string;
  effective_date: string;
  customs_duty_pct: number;
  regulatory_duty_pct: number;
  supplementary_duty_pct: number;
  vat_pct: number;
  advance_tax_pct: number;
  other_tax_pct: number;
  is_verified_by_user: boolean;
}

const INCOTERM_INFO: Record<string, { label: string; desc: string }> = {
  EXW: {
    label: "EXW",
    desc: "Ex Works — Buyer covers origin pickup, export clearance, freight, insurance & import duties.",
  },
  FOB: {
    label: "FOB",
    desc: "Free On Board — Seller delivers to export port; buyer covers international freight, insurance & duties.",
  },
  CFR: {
    label: "CFR",
    desc: "Cost & Freight — Seller pays main carriage to destination port; buyer covers insurance & clearance.",
  },
  CIF: {
    label: "CIF",
    desc: "Cost, Insurance & Freight — Seller covers freight + marine insurance; buyer handles destination customs.",
  },
  DDP: {
    label: "DDP",
    desc: "Delivered Duty Paid — Seller handles door-to-door freight, duties & taxes to buyer's warehouse.",
  },
};

const FX_PRESETS: Record<string, number> = {
  USD: 120,
  EUR: 129,
  GBP: 152,
  CNY: 16.6,
  AED: 32.7,
  SAR: 32.5,
  JPY: 0.79,
};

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

function ImportManagementWorkspace() {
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
  const [tab, setTab] = React.useState<"import" | "customs" | "saved">("import");
  const [scenarios, setScenarios] = React.useState<SavedScenarioRow[]>(
    industrySample.savedScenarios as SampleImportScenario[]
  );
  const [taxConfigs, setTaxConfigs] = React.useState<SavedTaxConfigRow[]>(
    industrySample.taxConfigurations as SampleTaxConfig[]
  );
  const [saving, setSaving] = React.useState(false);

  // Import Calculator State
  const [title, setTitle] = React.useState(industrySample.defaultImportTitle);
  const [originCountry, setOriginCountry] = React.useState(
    industrySample.defaultOriginCountry
  );
  const [destinationCountry, setDestinationCountry] = React.useState("Bangladesh");
  const [incoterm, setIncoterm] = React.useState("FOB");
  const [fxCurrency, setFxCurrency] = React.useState(
    industrySample.defaultFxCurrency
  );
  const [exchangeRate, setExchangeRate] = React.useState(
    industrySample.defaultFxRate
  );
  const [allocationMethod, setAllocationMethod] = React.useState<
    "value" | "quantity" | "equal"
  >("value");
  const [supplierFees, setSupplierFees] = React.useState(40);
  const [originHandling, setOriginHandling] = React.useState(65);
  const [freightCost, setFreightCost] = React.useState(380);
  const [insurance, setInsurance] = React.useState(45);
  const [customsAssessableValueBdt, setCustomsAssessableValueBdt] =
    React.useState(0);
  const [customsDutyBdt, setCustomsDutyBdt] = React.useState(24500);
  const [applicableTaxesBdt, setApplicableTaxesBdt] = React.useState(18200);
  const [clearingForwardingBdt, setClearingForwardingBdt] = React.useState(8500);
  const [localTransportBdt, setLocalTransportBdt] = React.useState(3200);
  const [otherExpensesBdt, setOtherExpensesBdt] = React.useState(0);
  const [targetMarginPct, setTargetMarginPct] = React.useState(38);
  const [items, setItems] = React.useState<ImportItemInput[]>(
    industrySample.defaultImportItems
  );

  // Customs & VAT Estimator State (no hardcoded official statutory claims)
  const [taxName, setTaxName] = React.useState(
    industrySample.taxConfigurations[0]?.name || "Custom HS Clearance Rule"
  );
  const [hsCode, setHsCode] = React.useState(
    industrySample.taxConfigurations[0]?.hs_code || ""
  );
  const [productDesc, setProductDesc] = React.useState(
    industrySample.taxConfigurations[0]?.product_description ||
      "General commercial merchandise"
  );
  const [taxOriginCountry, setTaxOriginCountry] = React.useState(
    industrySample.defaultOriginCountry
  );
  const [assessableForeign, setAssessableForeign] = React.useState(2400);
  const [taxFxRate, setTaxFxRate] = React.useState(industrySample.defaultFxRate);
  const [cdPct, setCdPct] = React.useState(
    industrySample.taxConfigurations[0]?.customs_duty_pct ?? 25
  );
  const [rdPct, setRdPct] = React.useState(
    industrySample.taxConfigurations[0]?.regulatory_duty_pct ?? 3
  );
  const [sdPct, setSdPct] = React.useState(
    industrySample.taxConfigurations[0]?.supplementary_duty_pct ?? 0
  );
  const [vatPct, setVatPct] = React.useState(
    industrySample.taxConfigurations[0]?.vat_pct ?? 15
  );
  const [atPct, setAtPct] = React.useState(
    industrySample.taxConfigurations[0]?.advance_tax_pct ?? 5
  );
  const [otherTaxPct, setOtherTaxPct] = React.useState(0);
  const [effectiveDate, setEffectiveDate] = React.useState("2026-12-05");
  const [assumptionsNote, setAssumptionsNote] = React.useState(
    "User-entered tariff rates for landed-cost modeling only. Verify HS classification and statutory SRO/VAT schedules with a licensed customs broker before filing."
  );
  const [verifiedByUser, setVerifiedByUser] = React.useState(false);

  React.useEffect(() => {
    setEffectiveDate(new Date().toISOString().slice(0, 10));
  }, []);

  const applySampleData = React.useCallback(() => {
    setTitle(industrySample.defaultImportTitle);
    setOriginCountry(industrySample.defaultOriginCountry);
    setFxCurrency(industrySample.defaultFxCurrency);
    setExchangeRate(industrySample.defaultFxRate);
    setItems(industrySample.defaultImportItems);
    setScenarios(industrySample.savedScenarios as SampleImportScenario[]);
    setTaxConfigs(industrySample.taxConfigurations as SampleTaxConfig[]);
    const firstTax = industrySample.taxConfigurations[0];
    if (firstTax) {
      setTaxName(firstTax.name);
      setHsCode(firstTax.hs_code);
      setProductDesc(firstTax.product_description);
      setTaxOriginCountry(firstTax.country_of_origin);
      setTaxFxRate(industrySample.defaultFxRate);
      setCdPct(firstTax.customs_duty_pct);
      setRdPct(firstTax.regulatory_duty_pct);
      setSdPct(firstTax.supplementary_duty_pct);
      setVatPct(firstTax.vat_pct);
      setAtPct(firstTax.advance_tax_pct);
    }
  }, [industrySample]);

  const loadData = React.useCallback(async () => {
    if (!activeOrg) {
      applySampleData();
      setSampleMode(true);
      return;
    }
    const res = await fetch(
      `/api/imports?organizationId=${activeOrg.organizationId}`
    );
    const json = await res.json();
    if (res.ok) {
      const dbScen: SavedScenarioRow[] = json.scenarios ?? [];
      const dbTax: SavedTaxConfigRow[] = json.taxConfigurations ?? [];
      if (dbScen.length === 0 && dbTax.length === 0 && sampleMode) {
        applySampleData();
      } else {
        setScenarios(dbScen);
        setTaxConfigs(dbTax);
      }
    }
  }, [activeOrg, sampleMode, applySampleData]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const isPreviewInteractive = !activeOrg || sampleMode;

  const importCalc = React.useMemo(
    () =>
      calculateImportCostScenario({
        fxCurrency,
        exchangeRate,
        allocationMethod,
        supplierFeesForeign: supplierFees,
        originHandlingForeign: originHandling,
        freightCostForeign: freightCost,
        insuranceForeign: insurance,
        customsAssessableValueBdt,
        customsDutyBdt,
        applicableTaxesBdt,
        clearingForwardingBdt,
        localTransportBdt,
        otherExpensesBdt,
        defaultTargetMarginPct: targetMarginPct,
        items,
      }),
    [
      fxCurrency,
      exchangeRate,
      allocationMethod,
      supplierFees,
      originHandling,
      freightCost,
      insurance,
      customsAssessableValueBdt,
      customsDutyBdt,
      applicableTaxesBdt,
      clearingForwardingBdt,
      localTransportBdt,
      otherExpensesBdt,
      targetMarginPct,
      items,
    ]
  );

  const customsCalc = React.useMemo(
    () =>
      calculateBangladeshCustomsEstimate({
        assessableValueForeign: assessableForeign,
        exchangeRate: taxFxRate,
        customsDutyPct: cdPct,
        regulatoryDutyPct: rdPct,
        supplementaryDutyPct: sdPct,
        vatPct,
        advanceTaxPct: atPct,
        otherTaxPct,
        effectiveDate,
        assumptionsNote,
      }),
    [
      assessableForeign,
      taxFxRate,
      cdPct,
      rdPct,
      sdPct,
      vatPct,
      atPct,
      otherTaxPct,
      effectiveDate,
      assumptionsNote,
    ]
  );

  // Stacked Cost Share Percentages
  const costShares = React.useMemo(() => {
    const total = Math.max(1, importCalc.totalLandedCostBdt);
    const goodsPct = Math.round((importCalc.purchaseCostBdt / total) * 100);
    const freightIns =
      importCalc.totalFreightBdt +
      importCalc.insuranceBdt +
      (supplierFees + originHandling) * exchangeRate;
    const freightPct = Math.round((freightIns / total) * 100);
    const dutiesTaxes =
      importCalc.estimatedCustomsDutyBdt + importCalc.estimatedTaxesBdt;
    const dutyPct = Math.round((dutiesTaxes / total) * 100);
    const localPct = Math.max(0, 100 - goodsPct - freightPct - dutyPct);
    const upliftPct =
      importCalc.purchaseCostBdt > 0
        ? ((importCalc.totalImportCostBdt / importCalc.purchaseCostBdt) * 100).toFixed(1)
        : "0.0";
    const totalProfit = importCalc.items.reduce(
      (s, it) => s + it.expectedGrossProfitBdt,
      0
    );
    return { goodsPct, freightPct, dutyPct, localPct, upliftPct, totalProfit };
  }, [importCalc, supplierFees, originHandling, exchangeRate]);

  const handleSaveScenario = async () => {
    setSaving(true);
    try {
      if (isPreviewInteractive) {
        const created: SavedScenarioRow = {
          id: `sc-preview-${Date.now()}`,
          title,
          origin_country: originCountry,
          destination_country: destinationCountry,
          fx_currency: fxCurrency,
          exchange_rate: exchangeRate,
          total_landed_cost_bdt: importCalc.totalLandedCostBdt,
          total_import_cost_bdt: importCalc.totalImportCostBdt,
          created_at: new Date().toISOString().slice(0, 10),
          incoterm,
        };
        setScenarios((prev) => [created, ...prev]);
        toast({
          title: "Import scenario saved (Preview Mode)",
          description: `${title} snapshot stored in Saved Scenarios.`,
          tone: "success",
        });
        return;
      }

      const res = await fetch("/api/imports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "import_scenario",
          organizationId: activeOrg!.organizationId,
          title,
          scenarioMode: items.length > 1 ? "bulk" : "single",
          originCountry,
          destinationCountry,
          fxCurrency,
          exchangeRate,
          allocationMethod,
          supplierFeesForeign: supplierFees,
          originHandlingForeign: originHandling,
          freightCostForeign: freightCost,
          insuranceForeign: insurance,
          customsAssessableValueBdt,
          customsDutyBdt,
          applicableTaxesBdt,
          clearingForwardingBdt,
          localTransportBdt,
          otherExpensesBdt,
          defaultTargetMarginPct: targetMarginPct,
          items,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: json.error || "Save failed", tone: "error" });
        return;
      }
      toast({ title: "Import scenario saved to database", tone: "success" });
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleSaveTaxConfig = async () => {
    setSaving(true);
    try {
      if (isPreviewInteractive) {
        const created: SavedTaxConfigRow = {
          id: `tx-preview-${Date.now()}`,
          name: taxName,
          hs_code: hsCode,
          product_description: productDesc,
          country_of_origin: taxOriginCountry,
          effective_date: effectiveDate,
          customs_duty_pct: cdPct,
          regulatory_duty_pct: rdPct,
          supplementary_duty_pct: sdPct,
          vat_pct: vatPct,
          advance_tax_pct: atPct,
          other_tax_pct: otherTaxPct,
          is_verified_by_user: verifiedByUser,
        };
        setTaxConfigs((prev) => [created, ...prev]);
        toast({ title: "Customs tariff profile saved (Preview Mode)", tone: "success" });
        return;
      }

      const res = await fetch("/api/imports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "tax_config",
          organizationId: activeOrg!.organizationId,
          name: taxName,
          hsCode,
          productDescription: productDesc,
          countryOfOrigin: taxOriginCountry,
          effectiveDate,
          customsDutyPct: cdPct,
          regulatoryDutyPct: rdPct,
          supplementaryDutyPct: sdPct,
          vatPct,
          advanceTaxPct: atPct,
          otherTaxPct,
          assumptionsNote,
          isVerifiedByUser: verifiedByUser,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: json.error || "Failed to save tariff rule", tone: "error" });
        return;
      }
      toast({ title: "Customs tariff rule saved", tone: "success" });
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const applyCustomsToImport = () => {
    setCustomsAssessableValueBdt(customsCalc.assessableValueBdt);
    setCustomsDutyBdt(customsCalc.customsDutyBdt + customsCalc.regulatoryDutyBdt);
    setApplicableTaxesBdt(
      customsCalc.supplementaryDutyBdt +
        customsCalc.vatBdt +
        customsCalc.advanceTaxBdt +
        customsCalc.otherTaxesBdt
    );
    setTab("import");
    toast({
      title: "Estimated duties applied to Landed Cost Studio",
      description: `Total duties & taxes: ${formatCurrency(customsCalc.totalEstimatedTaxesBdt, activeCurrency)}`,
      tone: "success",
    });
  };

  const applySavedTaxPreset = (cfg: SavedTaxConfigRow) => {
    setTaxName(cfg.name);
    setHsCode(cfg.hs_code);
    setProductDesc(cfg.product_description);
    setTaxOriginCountry(cfg.country_of_origin);
    setCdPct(cfg.customs_duty_pct);
    setRdPct(cfg.regulatory_duty_pct);
    setSdPct(cfg.supplementary_duty_pct);
    setVatPct(cfg.vat_pct);
    setAtPct(cfg.advance_tax_pct);
    setOtherTaxPct(cfg.other_tax_pct);
    setVerifiedByUser(cfg.is_verified_by_user);
    toast({ title: `Loaded preset: ${cfg.name}`, tone: "info" });
  };

  const exportImportPdf = () => {
    exportDocumentPdf({
      title: "INTERNATIONAL LANDED COST ESTIMATE",
      subtitle: `${title} · ${incoterm} (${originCountry} → ${destinationCountry})`,
      businessName: activeOrg?.organizationName ?? activeWorkspace.name,
      meta: [
        { label: "Trade Corridor", value: `${originCountry} → ${destinationCountry} (${incoterm})` },
        { label: "Exchange Rate", value: `1 ${fxCurrency} = ${exchangeRate} ${activeCurrency}` },
        { label: "Allocation", value: allocationMethod.toUpperCase() },
        { label: "FOB Purchase", value: `${importCalc.purchaseCostForeign} ${fxCurrency} (${formatCurrency(importCalc.purchaseCostBdt, activeCurrency)})` },
        { label: "Total Overhead", value: `${formatCurrency(importCalc.totalImportCostBdt, activeCurrency)} (+${costShares.upliftPct}%)` },
        { label: "Total Landed Cost", value: formatCurrency(importCalc.totalLandedCostBdt, activeCurrency) },
      ],
      columns: ["SKU", "Product", "Qty", "Landed / Unit", "Rec. Price", "Exp. Profit"],
      rows: importCalc.items.map((it) => [
        it.sku || "—",
        it.productName,
        it.quantity,
        formatCurrency(it.landedCostPerUnitBdt, activeCurrency),
        formatCurrency(it.recommendedSellingPriceBdt, activeCurrency),
        formatCurrency(it.expectedGrossProfitBdt, activeCurrency),
      ]),
      footerNote: "ESTIMATE ONLY: Verify HS classification, duties, and VAT with customs authorities or a licensed C&F broker before filing.",
      filename: "aurora-international-landed-cost.pdf",
    });
  };

  return (
    <div className="space-y-5">
      {/* Minimalist iOS Header */}
      <div className="aurora-glass flex flex-col gap-4 rounded-[26px] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
              Import Cost &amp; Customs Studio
            </h1>
            <GlassBadge tone="warning" dot>
              Estimate Only · Multi-FX
            </GlassBadge>
          </div>
          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
            International Incoterms 2020 landed cost allocation, HS duty modeling, and per-SKU retail pricing.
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
          <GlassButton size="sm" variant="secondary" onClick={exportImportPdf}>
            <Download className="h-3.5 w-3.5" />
            Export PDF
          </GlassButton>
          <GlassButton
            size="sm"
            variant="primary"
            loading={saving}
            onClick={() => void handleSaveScenario()}
          >
            <Save className="h-3.5 w-3.5" />
            Save Snapshot
          </GlassButton>
        </div>
      </div>

      {/* 4 Live Landed Cost KPIs */}
      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="aurora-glass rounded-[22px] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>FOB Goods Value</span>
            <Globe className="h-4 w-4 text-sky-400" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
            {formatCurrency(importCalc.purchaseCostBdt, activeCurrency)}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {fxCurrency} {importCalc.purchaseCostForeign.toLocaleString()} @ {exchangeRate}
          </div>
        </div>

        <div className="aurora-glass rounded-[22px] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Import Overhead</span>
            <Percent className="h-4 w-4 text-amber-300" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
            {formatCurrency(importCalc.totalImportCostBdt, activeCurrency)}
          </div>
          <div className="mt-1 text-xs text-amber-300">
            +{costShares.upliftPct}% landed uplift over FOB
          </div>
        </div>

        <div className="aurora-glass rounded-[22px] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Total Landed Cost</span>
            <PlaneLanding className="h-4 w-4 text-indigo-300" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
            {formatCurrency(importCalc.totalLandedCostBdt, activeCurrency)}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {incoterm} · {originCountry} → {destinationCountry}
          </div>
        </div>

        <div className="aurora-glass rounded-[22px] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Projected Gross Profit</span>
            <TrendingUp className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-emerald-300">
            {formatCurrency(Math.round(costShares.totalProfit), activeCurrency)}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            At {targetMarginPct}% target gross margin
          </div>
        </div>
      </div>

      {/* Single-Line Workspace Switch */}
      <GlassCard padding="sm">
        <div className="max-w-full overflow-x-auto">
          <div className="inline-flex flex-nowrap items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1">
            {[
              { key: "import", label: "Landed Cost Studio", icon: Calculator },
              { key: "customs", label: "HS Customs & VAT Estimator", icon: Scale },
              { key: "saved", label: `Saved Scenarios (${scenarios.length})`, icon: Layers },
            ].map((t) => {
              const Icon = t.icon;
              const active = tab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key as "import" | "customs" | "saved")}
                  className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? "bg-white text-slate-950 shadow-sm"
                      : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>
      </GlassCard>

      {tab === "import" && (
        <div className="grid gap-5 lg:grid-cols-3">
          {/* Left 2 Columns: Inputs & Multi-SKU Lines */}
          <div className="space-y-5 lg:col-span-2">
            <GlassCard>
              <GlassCardHeader>
                <div>
                  <GlassCardTitle>Trade Corridor, FX &amp; Incoterms 2020</GlassCardTitle>
                  <GlassCardDescription>
                    Configure international origin, trade terms, currency rate, and allocation split.
                  </GlassCardDescription>
                </div>
                <GlassBadge tone="info">{incoterm}</GlassBadge>
              </GlassCardHeader>
              <GlassCardContent className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <FormField label="Scenario Title" className="sm:col-span-3">
                    <GlassInput
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                    />
                  </FormField>
                  <FormField label="Origin Country">
                    <GlassInput
                      value={originCountry}
                      onChange={(e) => setOriginCountry(e.target.value)}
                    />
                  </FormField>
                  <FormField label="Destination Country">
                    <GlassInput
                      value={destinationCountry}
                      onChange={(e) => setDestinationCountry(e.target.value)}
                    />
                  </FormField>
                  <FormField label="Target Gross Margin %">
                    <GlassInput
                      type="number"
                      min={0}
                      max={85}
                      value={targetMarginPct}
                      onChange={(e) =>
                        setTargetMarginPct(Number(e.target.value) || 0)
                      }
                    />
                  </FormField>
                  <FormField label="Foreign Currency">
                    <GlassSelect
                      value={fxCurrency}
                      onChange={(e) => {
                        setFxCurrency(e.target.value);
                        setExchangeRate(FX_PRESETS[e.target.value] ?? 120);
                      }}
                      options={Object.keys(FX_PRESETS).map((cur) => ({
                        value: cur,
                        label: cur,
                      }))}
                    />
                  </FormField>
                  <FormField label={`FX Rate (1 ${fxCurrency} → ${activeCurrency})`}>
                    <GlassInput
                      type="number"
                      step="0.01"
                      min={0.01}
                      value={exchangeRate}
                      onChange={(e) =>
                        setExchangeRate(Number(e.target.value) || 1)
                      }
                    />
                  </FormField>
                  <FormField label="Cost Allocation Method">
                    <GlassSelect
                      value={allocationMethod}
                      onChange={(e) =>
                        setAllocationMethod(
                          e.target.value as "value" | "quantity" | "equal"
                        )
                      }
                      options={[
                        { value: "value", label: "Proportional by Value" },
                        { value: "quantity", label: "Proportional by Qty" },
                        { value: "equal", label: "Equal Line Split" },
                      ]}
                    />
                  </FormField>
                </div>

                {/* Incoterms 2020 Pill Bar */}
                <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Incoterms 2020:
                    </span>
                    {Object.keys(INCOTERM_INFO).map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => setIncoterm(code)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                          incoterm === code
                            ? "bg-sky-400 text-slate-950"
                            : "border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]"
                        }`}
                      >
                        {code}
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-slate-400">
                    {INCOTERM_INFO[incoterm]?.desc}
                  </p>
                </div>

                {/* International Charges Grid */}
                <div className="grid gap-3 sm:grid-cols-3">
                  <FormField label={`Supplier Fees (${fxCurrency})`}>
                    <GlassInput
                      type="number"
                      min={0}
                      value={supplierFees}
                      onChange={(e) => setSupplierFees(Number(e.target.value) || 0)}
                    />
                  </FormField>
                  <FormField label={`Origin Handling (${fxCurrency})`}>
                    <GlassInput
                      type="number"
                      min={0}
                      value={originHandling}
                      onChange={(e) =>
                        setOriginHandling(Number(e.target.value) || 0)
                      }
                    />
                  </FormField>
                  <FormField label={`Int'l Freight (${fxCurrency})`}>
                    <GlassInput
                      type="number"
                      min={0}
                      value={freightCost}
                      onChange={(e) => setFreightCost(Number(e.target.value) || 0)}
                    />
                  </FormField>
                  <FormField label={`Cargo Insurance (${fxCurrency})`}>
                    <GlassInput
                      type="number"
                      min={0}
                      value={insurance}
                      onChange={(e) => setInsurance(Number(e.target.value) || 0)}
                    />
                  </FormField>
                  <FormField label={`Est. Customs Duty (${activeCurrency})`}>
                    <GlassInput
                      type="number"
                      min={0}
                      value={customsDutyBdt}
                      onChange={(e) =>
                        setCustomsDutyBdt(Number(e.target.value) || 0)
                      }
                    />
                  </FormField>
                  <FormField label={`Est. VAT & Taxes (${activeCurrency})`}>
                    <GlassInput
                      type="number"
                      min={0}
                      value={applicableTaxesBdt}
                      onChange={(e) =>
                        setApplicableTaxesBdt(Number(e.target.value) || 0)
                      }
                    />
                  </FormField>
                  <FormField label={`C&F / Brokerage (${activeCurrency})`}>
                    <GlassInput
                      type="number"
                      min={0}
                      value={clearingForwardingBdt}
                      onChange={(e) =>
                        setClearingForwardingBdt(Number(e.target.value) || 0)
                      }
                    />
                  </FormField>
                  <FormField label={`Local Delivery (${activeCurrency})`}>
                    <GlassInput
                      type="number"
                      min={0}
                      value={localTransportBdt}
                      onChange={(e) =>
                        setLocalTransportBdt(Number(e.target.value) || 0)
                      }
                    />
                  </FormField>
                  <FormField label={`Other Misc (${activeCurrency})`}>
                    <GlassInput
                      type="number"
                      min={0}
                      value={otherExpensesBdt}
                      onChange={(e) =>
                        setOtherExpensesBdt(Number(e.target.value) || 0)
                      }
                    />
                  </FormField>
                </div>
              </GlassCardContent>
            </GlassCard>

            {/* Consignment Line Items */}
            <GlassCard>
              <GlassCardHeader>
                <div>
                  <GlassCardTitle>Consignment Line Items ({items.length})</GlassCardTitle>
                  <GlassCardDescription>
                    Add all SKUs in this shipment to calculate exact per-unit landed costs.
                  </GlassCardDescription>
                </div>
                <GlassButton
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    setItems((prev) => [
                      ...prev,
                      {
                        sku: `SKU-${prev.length + 1}`,
                        productName: "New Line Item",
                        brandName: "",
                        quantity: 12,
                        unitPurchasePriceForeign: 35,
                      },
                    ])
                  }
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add SKU
                </GlassButton>
              </GlassCardHeader>
              <GlassCardContent className="space-y-2.5">
                {items.map((it, idx) => (
                  <div
                    key={idx}
                    className="aurora-glass-subtle grid gap-2 rounded-2xl p-3 sm:grid-cols-12"
                  >
                    <div className="sm:col-span-2">
                      <GlassInput
                        placeholder="SKU"
                        value={it.sku}
                        onChange={(e) =>
                          setItems((p) =>
                            p.map((r, i) =>
                              i === idx ? { ...r, sku: e.target.value } : r
                            )
                          )
                        }
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <GlassInput
                        placeholder="Product Name"
                        value={it.productName}
                        onChange={(e) =>
                          setItems((p) =>
                            p.map((r, i) =>
                              i === idx ? { ...r, productName: e.target.value } : r
                            )
                          )
                        }
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <GlassInput
                        placeholder="Brand"
                        value={it.brandName}
                        onChange={(e) =>
                          setItems((p) =>
                            p.map((r, i) =>
                              i === idx ? { ...r, brandName: e.target.value } : r
                            )
                          )
                        }
                      />
                    </div>
                    <div className="sm:col-span-1">
                      <GlassInput
                        type="number"
                        min={1}
                        value={it.quantity}
                        onChange={(e) =>
                          setItems((p) =>
                            p.map((r, i) =>
                              i === idx
                                ? { ...r, quantity: Number(e.target.value) || 1 }
                                : r
                            )
                          )
                        }
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <GlassInput
                        type="number"
                        min={0}
                        step="0.01"
                        value={it.unitPurchasePriceForeign}
                        onChange={(e) =>
                          setItems((p) =>
                            p.map((r, i) =>
                              i === idx
                                ? {
                                    ...r,
                                    unitPurchasePriceForeign:
                                      Number(e.target.value) || 0,
                                  }
                                : r
                            )
                          )
                        }
                      />
                    </div>
                    <div className="flex items-center justify-end sm:col-span-1">
                      <GlassButton
                        size="icon"
                        variant="ghost"
                        disabled={items.length <= 1}
                        onClick={() =>
                          setItems((p) => p.filter((_, i) => i !== idx))
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                      </GlassButton>
                    </div>
                  </div>
                ))}
              </GlassCardContent>
            </GlassCard>
          </div>

          {/* Right Column: Live Cost Breakdown & Per-SKU Economics */}
          <GlassCard variant="elevated">
            <GlassCardHeader>
              <div>
                <GlassCardTitle>Landed Economics Summary</GlassCardTitle>
                <GlassCardDescription>
                  Live cost allocation &amp; recommended retail pricing
                </GlassCardDescription>
              </div>
            </GlassCardHeader>
            <GlassCardContent className="space-y-4 text-xs">
              {/* Visual Stacked Cost Composition Bar */}
              <div className="space-y-2">
                <div className="flex h-2.5 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="bg-sky-400"
                    style={{ width: `${costShares.goodsPct}%` }}
                    title={`FOB Goods ${costShares.goodsPct}%`}
                  />
                  <div
                    className="bg-indigo-400"
                    style={{ width: `${costShares.freightPct}%` }}
                    title={`Freight & Insurance ${costShares.freightPct}%`}
                  />
                  <div
                    className="bg-amber-400"
                    style={{ width: `${costShares.dutyPct}%` }}
                    title={`Duties & Taxes ${costShares.dutyPct}%`}
                  />
                  <div
                    className="bg-emerald-400"
                    style={{ width: `${costShares.localPct}%` }}
                    title={`Clearing & Local ${costShares.localPct}%`}
                  />
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-sky-400" />
                    Goods {costShares.goodsPct}%
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-indigo-400" />
                    Freight {costShares.freightPct}%
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-amber-400" />
                    Duties {costShares.dutyPct}%
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    Local {costShares.localPct}%
                  </span>
                </div>
              </div>

              {/* Totals */}
              <div className="space-y-1.5 border-t border-white/10 pt-3">
                <div className="flex justify-between text-slate-300">
                  <span>FOB Purchase</span>
                  <strong className="tabular-nums text-white">
                    {formatCurrency(importCalc.purchaseCostBdt, activeCurrency)}
                  </strong>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Freight &amp; Insurance</span>
                  <span className="tabular-nums">
                    {formatCurrency(
                      importCalc.totalFreightBdt + importCalc.insuranceBdt,
                      activeCurrency
                    )}
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Est. Duties &amp; Taxes</span>
                  <span className="tabular-nums">
                    {formatCurrency(
                      importCalc.estimatedCustomsDutyBdt +
                        importCalc.estimatedTaxesBdt,
                      activeCurrency
                    )}
                  </span>
                </div>
                <div className="flex justify-between border-t border-white/10 pt-2 text-sm font-semibold text-white">
                  <span>Total Landed Cost</span>
                  <span className="tabular-nums">
                    {formatCurrency(importCalc.totalLandedCostBdt, activeCurrency)}
                  </span>
                </div>
              </div>

              {/* Per-SKU Breakdown Cards */}
              <div className="space-y-2 border-t border-white/10 pt-3">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Per-SKU Landed Pricing
                </div>
                {importCalc.items.map((line, i) => (
                  <div
                    key={i}
                    className="aurora-glass-subtle space-y-1 rounded-2xl p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-semibold text-white">
                        {line.productName}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] text-slate-400">
                        ×{line.quantity}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Landed / Unit</span>
                      <strong className="tabular-nums text-white">
                        {formatCurrency(line.landedCostPerUnitBdt, activeCurrency)}
                      </strong>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Rec. Retail ({targetMarginPct}% GM)</span>
                      <strong className="tabular-nums text-sky-300">
                        {formatCurrency(
                          line.recommendedSellingPriceBdt,
                          activeCurrency
                        )}
                      </strong>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Expected Profit</span>
                      <strong className="tabular-nums text-emerald-300">
                        {formatCurrency(
                          line.expectedGrossProfitBdt,
                          activeCurrency
                        )}
                      </strong>
                    </div>
                  </div>
                ))}
              </div>
            </GlassCardContent>
          </GlassCard>
        </div>
      )}

      {tab === "customs" && (
        <div className="grid gap-5 lg:grid-cols-3">
          <GlassCard className="lg:col-span-2">
            <GlassCardHeader>
              <div>
                <GlassCardTitle>Configurable HS Customs &amp; VAT Estimator</GlassCardTitle>
                <GlassCardDescription>
                  No official statutory rates are hardcoded. Model user-verified HS duty schedules with dated assumptions.
                </GlassCardDescription>
              </div>
              <GlassBadge tone="warning">Estimate Only</GlassBadge>
            </GlassCardHeader>
            <GlassCardContent className="space-y-4">
              <div className="aurora-glass-subtle flex items-start gap-2.5 rounded-2xl p-3 text-xs text-amber-300">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Different product categories, packaging types, and HS headings receive different customs treatment per country. Verify with Customs authorities or a licensed C&amp;F broker before filing.
                </span>
              </div>

              {taxConfigs.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-medium text-slate-400">
                    Load Saved Tariff Profile:
                  </span>
                  {taxConfigs.map((cfg) => (
                    <button
                      key={cfg.id}
                      type="button"
                      onClick={() => applySavedTaxPreset(cfg)}
                      className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-sky-200 transition hover:bg-white/10"
                    >
                      {cfg.hs_code ? `HS ${cfg.hs_code} · ` : ""}
                      {cfg.name}
                    </button>
                  ))}
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-3">
                <FormField label="Rule / Profile Name" className="sm:col-span-2">
                  <GlassInput
                    value={taxName}
                    onChange={(e) => setTaxName(e.target.value)}
                  />
                </FormField>
                <FormField label="Effective Date">
                  <GlassInput
                    type="date"
                    value={effectiveDate}
                    onChange={(e) => setEffectiveDate(e.target.value)}
                  />
                </FormField>
                <FormField label="HS Code (User Entered)">
                  <GlassInput
                    value={hsCode}
                    onChange={(e) => setHsCode(e.target.value)}
                    placeholder="e.g. 8518.30 / 6205.90"
                  />
                </FormField>
                <FormField label="Origin Country">
                  <GlassInput
                    value={taxOriginCountry}
                    onChange={(e) => setTaxOriginCountry(e.target.value)}
                  />
                </FormField>
                <FormField label="Product Description">
                  <GlassInput
                    value={productDesc}
                    onChange={(e) => setProductDesc(e.target.value)}
                  />
                </FormField>
                <FormField label={`Assessable Value (${fxCurrency})`}>
                  <GlassInput
                    type="number"
                    min={0}
                    value={assessableForeign}
                    onChange={(e) =>
                      setAssessableForeign(Number(e.target.value) || 0)
                    }
                  />
                </FormField>
                <FormField label="Exchange Rate">
                  <GlassInput
                    type="number"
                    step="0.01"
                    min={0.01}
                    value={taxFxRate}
                    onChange={(e) => setTaxFxRate(Number(e.target.value) || 1)}
                  />
                </FormField>
                <FormField label="Customs Duty (CD %)">
                  <GlassInput
                    type="number"
                    min={0}
                    step="0.1"
                    value={cdPct}
                    onChange={(e) => setCdPct(Number(e.target.value) || 0)}
                  />
                </FormField>
                <FormField label="Regulatory Duty (RD %)">
                  <GlassInput
                    type="number"
                    min={0}
                    step="0.1"
                    value={rdPct}
                    onChange={(e) => setRdPct(Number(e.target.value) || 0)}
                  />
                </FormField>
                <FormField label="Supplementary Duty (SD %)">
                  <GlassInput
                    type="number"
                    min={0}
                    step="0.1"
                    value={sdPct}
                    onChange={(e) => setSdPct(Number(e.target.value) || 0)}
                  />
                </FormField>
                <FormField label="VAT / GST (%)">
                  <GlassInput
                    type="number"
                    min={0}
                    step="0.1"
                    value={vatPct}
                    onChange={(e) => setVatPct(Number(e.target.value) || 0)}
                  />
                </FormField>
                <FormField label="Advance Tax (AT %)">
                  <GlassInput
                    type="number"
                    min={0}
                    step="0.1"
                    value={atPct}
                    onChange={(e) => setAtPct(Number(e.target.value) || 0)}
                  />
                </FormField>
                <FormField label="Other Surcharge (%)">
                  <GlassInput
                    type="number"
                    min={0}
                    step="0.1"
                    value={otherTaxPct}
                    onChange={(e) => setOtherTaxPct(Number(e.target.value) || 0)}
                  />
                </FormField>
              </div>

              <FormField label="Assumptions & Tariff Citation Note">
                <GlassTextarea
                  rows={2}
                  value={assumptionsNote}
                  onChange={(e) => setAssumptionsNote(e.target.value)}
                />
              </FormField>

              <GlassSwitch
                checked={verifiedByUser}
                onCheckedChange={setVerifiedByUser}
                label="Verified by Operator / Customs Broker"
                description="Mark only after confirming HS code rates against official customs schedule."
              />
            </GlassCardContent>
          </GlassCard>

          <GlassCard variant="elevated">
            <GlassCardHeader>
              <div>
                <GlassCardTitle>Estimated Duty Breakdown</GlassCardTitle>
                <GlassCardDescription>
                  Compounded customs &amp; VAT cascade
                </GlassCardDescription>
              </div>
            </GlassCardHeader>
            <GlassCardContent className="space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Assessable Value</span>
                <strong className="tabular-nums text-white">
                  {formatCurrency(customsCalc.assessableValueBdt, activeCurrency)}
                </strong>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Customs Duty ({cdPct}%)</span>
                <span className="tabular-nums">
                  {formatCurrency(customsCalc.customsDutyBdt, activeCurrency)}
                </span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Regulatory Duty ({rdPct}%)</span>
                <span className="tabular-nums">
                  {formatCurrency(customsCalc.regulatoryDutyBdt, activeCurrency)}
                </span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Supplementary Duty ({sdPct}%)</span>
                <span className="tabular-nums">
                  {formatCurrency(
                    customsCalc.supplementaryDutyBdt,
                    activeCurrency
                  )}
                </span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>VAT / GST ({vatPct}%)</span>
                <span className="tabular-nums">
                  {formatCurrency(customsCalc.vatBdt, activeCurrency)}
                </span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Advance Tax ({atPct}%)</span>
                <span className="tabular-nums">
                  {formatCurrency(customsCalc.advanceTaxBdt, activeCurrency)}
                </span>
              </div>
              <div className="flex justify-between border-t border-white/10 pt-2 text-sm font-semibold text-amber-300">
                <span>Total Est. Duties &amp; Taxes</span>
                <span className="tabular-nums">
                  {formatCurrency(
                    customsCalc.totalEstimatedTaxesBdt,
                    activeCurrency
                  )}
                </span>
              </div>
              <div className="flex justify-between text-sm font-semibold text-white">
                <span>CIF + Total Taxes</span>
                <span className="tabular-nums">
                  {formatCurrency(
                    customsCalc.totalImportPlusTaxBdt,
                    activeCurrency
                  )}
                </span>
              </div>

              <div className="flex flex-col gap-2 pt-3">
                <GlassButton
                  size="sm"
                  variant="primary"
                  onClick={applyCustomsToImport}
                >
                  Apply to Landed Cost Studio
                  <ArrowRight className="h-3.5 w-3.5" />
                </GlassButton>
                <GlassButton
                  size="sm"
                  variant="secondary"
                  loading={saving}
                  onClick={() => void handleSaveTaxConfig()}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Save Tariff Profile
                </GlassButton>
              </div>
            </GlassCardContent>
          </GlassCard>
        </div>
      )}

      {tab === "saved" && (
        <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {scenarios.length === 0 ? (
            <GlassCard className="col-span-full py-12 text-center">
              <Layers className="mx-auto h-9 w-9 text-slate-500" />
              <p className="mt-3 text-sm font-medium text-white">
                No saved import snapshots yet
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Configure a consignment in Landed Cost Studio and click Save Snapshot.
              </p>
            </GlassCard>
          ) : (
            scenarios.map((s) => (
              <div key={s.id} className="aurora-glass rounded-[22px] p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-white">{s.title}</h3>
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      {s.origin_country || "Origin"} →{" "}
                      {s.destination_country || "Destination"} ·{" "}
                      {formatUtcDate(s.created_at)}
                    </div>
                  </div>
                  <GlassBadge tone="info">{s.incoterm || s.fx_currency}</GlassBadge>
                </div>
                <div className="grid grid-cols-2 gap-2 rounded-2xl border border-white/[0.06] bg-white/[0.025] p-2.5 text-xs">
                  <div>
                    <div className="text-[10px] text-slate-500">FX Rate</div>
                    <div className="font-semibold text-white">
                      1 {s.fx_currency} = {s.exchange_rate}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500">Total Landed</div>
                    <div className="font-semibold text-sky-300 tabular-nums">
                      {formatCurrency(
                        Number(s.total_landed_cost_bdt),
                        activeCurrency
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export default function ImportManagementPage() {
  return (
    <BackendConnectionGuard moduleTitle="Import Management">
      <ImportManagementWorkspace />
    </BackendConnectionGuard>
  );
}
