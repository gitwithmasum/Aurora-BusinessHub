"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Download,
  Megaphone,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { resolveIndustryKey, useWorkspace } from "@/context/WorkspaceContext";
import {
  getFinanceGrowthSampleForIndustry,
  type SampleCampaignRow,
  type SampleMetricRow,
} from "@/data/demo/finance-growth-sample";
import { formatCompactNumber, formatCurrency } from "@/lib/utils/format";
import { calculateMarketingRoi } from "@/lib/finance/calculations";
import { exportRowsToCsv } from "@/lib/operations/exports";
import { BackendConnectionGuard } from "@/components/operations/BackendConnectionGuard";
import {
  Drawer,
  FormField,
  GlassBadge,
  GlassButton,
  GlassCard,
  GlassCardContent,
  GlassCardDescription,
  GlassCardHeader,
  GlassCardTitle,
  GlassChartTooltip,
  GlassInput,
  GlassSelect,
  useToast,
} from "@/components/ui";

interface CampaignRow {
  id: string;
  name: string;
  platform: string;
  budget: number;
  start_date: string;
  objective?: string;
}

interface MetricRow {
  id: string;
  campaign_id: string;
  actual_spend: number;
  impressions: number;
  reach: number;
  clicks: number;
  leads: number;
  orders: number;
  revenue: number;
  product_costs: number;
  other_variable_costs: number;
}

const PLATFORMS = [
  "Meta / Facebook",
  "Google Search",
  "Instagram",
  "TikTok",
  "YouTube",
  "Email / CRM",
];

function MarketingAdsWorkspace() {
  const { activeOrg } = useAuth();
  const { activeWorkspace } = useWorkspace();
  const { toast } = useToast();

  const industryKey = resolveIndustryKey(
    activeOrg?.categorySlug,
    activeWorkspace.industryKey
  );
  const industrySample = React.useMemo(
    () => getFinanceGrowthSampleForIndustry(industryKey),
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
  const [campaigns, setCampaigns] = React.useState<CampaignRow[]>(
    industrySample.campaigns as SampleCampaignRow[]
  );
  const [metrics, setMetrics] = React.useState<MetricRow[]>(
    industrySample.metrics as SampleMetricRow[]
  );
  const [platformFilter, setPlatformFilter] = React.useState("all");
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  // Campaign Builder Form State
  const [name, setName] = React.useState("");
  const [platform, setPlatform] = React.useState("Meta / Facebook");
  const [startDate, setStartDate] = React.useState("2026-12-05");
  const [budget, setBudget] = React.useState(35000);
  const [actualSpend, setActualSpend] = React.useState(28000);
  const [impressions, setImpressions] = React.useState(180000);
  const reach = Math.round(impressions * 0.72);
  const [clicks, setClicks] = React.useState(4200);
  const [leads, setLeads] = React.useState(290);
  const [orders, setOrders] = React.useState(62);
  const [revenue, setRevenue] = React.useState(215000);
  const [productCosts, setProductCosts] = React.useState(118000);
  const [otherVariableCosts, setOtherVariableCosts] = React.useState(9500);

  React.useEffect(() => {
    setStartDate(new Date().toISOString().slice(0, 10));
  }, []);

  const applySampleData = React.useCallback(() => {
    setCampaigns(industrySample.campaigns as SampleCampaignRow[]);
    setMetrics(industrySample.metrics as SampleMetricRow[]);
    setPlatformFilter("all");
  }, [industrySample]);

  const loadData = React.useCallback(async () => {
    if (!activeOrg) {
      applySampleData();
      setSampleMode(true);
      return;
    }
    const res = await fetch(
      `/api/marketing?organizationId=${activeOrg.organizationId}`
    );
    const json = await res.json();
    if (res.ok) {
      const dbCamps: CampaignRow[] = json.campaigns ?? [];
      if (dbCamps.length === 0 && sampleMode) {
        applySampleData();
      } else {
        setCampaigns(dbCamps);
        setMetrics(json.metrics ?? []);
      }
    }
  }, [activeOrg, sampleMode, applySampleData]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const isPreviewInteractive = !activeOrg || sampleMode;

  const draftPreviewRoi = React.useMemo(
    () =>
      calculateMarketingRoi({
        actualSpend,
        impressions,
        clicks,
        leads,
        orders,
        revenue,
        productCosts,
        otherVariableCosts,
      }),
    [
      actualSpend,
      impressions,
      clicks,
      leads,
      orders,
      revenue,
      productCosts,
      otherVariableCosts,
    ]
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      if (isPreviewInteractive) {
        const cmpId = `cmp-preview-${Date.now()}`;
        const createdCamp: CampaignRow = {
          id: cmpId,
          name: name.trim(),
          platform,
          budget: Number(budget),
          start_date: startDate,
          objective: "Conversions",
        };
        const createdMetric: MetricRow = {
          id: `met-preview-${Date.now()}`,
          campaign_id: cmpId,
          actual_spend: Number(actualSpend),
          impressions: Number(impressions),
          reach: Number(reach),
          clicks: Number(clicks),
          leads: Number(leads),
          orders: Number(orders),
          revenue: Number(revenue),
          product_costs: Number(productCosts),
          other_variable_costs: Number(otherVariableCosts),
        };
        setCampaigns((prev) => [createdCamp, ...prev]);
        setMetrics((prev) => [createdMetric, ...prev]);
        setDrawerOpen(false);
        setName("");
        toast({ title: "Campaign logged (Preview Mode)", tone: "success" });
        return;
      }

      const res = await fetch("/api/marketing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId: activeOrg!.organizationId,
          name: name.trim(),
          platform,
          startDate,
          budget: Number(budget),
          actualSpend: Number(actualSpend),
          impressions: Number(impressions),
          reach: Number(reach),
          clicks: Number(clicks),
          leads: Number(leads),
          orders: Number(orders),
          revenue: Number(revenue),
          productCosts: Number(productCosts),
          otherVariableCosts: Number(otherVariableCosts),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: json.error || "Failed to save campaign", tone: "error" });
        return;
      }
      toast({ title: "Campaign ROI metrics saved", tone: "success" });
      setDrawerOpen(false);
      setName("");
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const enriched = React.useMemo(
    () =>
      campaigns.map((c) => {
        const m = metrics.find((x) => x.campaign_id === c.id);
        const spend = Number(m?.actual_spend ?? 0);
        const rev = Number(m?.revenue ?? 0);
        const cogs = Number(m?.product_costs ?? 0);
        const otherVar = Number(m?.other_variable_costs ?? 0);
        const roi = calculateMarketingRoi({
          actualSpend: spend,
          impressions: Number(m?.impressions ?? 0),
          clicks: Number(m?.clicks ?? 0),
          leads: Number(m?.leads ?? 0),
          orders: Number(m?.orders ?? 0),
          revenue: rev,
          productCosts: cogs,
          otherVariableCosts: otherVar,
        });
        const marginBeforeAds = rev > 0 ? (rev - cogs - otherVar) / rev : 0;
        const breakEvenRoas =
          marginBeforeAds > 0 ? Number((1 / marginBeforeAds).toFixed(2)) : 0;
        const verdict: "Scale" | "Optimize" | "Pause / Fix" =
          roi.contributionAfterAdvertising <= 0
            ? "Pause / Fix"
            : roi.roas >= Math.max(3.5, breakEvenRoas * 1.5)
              ? "Scale"
              : "Optimize";

        return {
          ...c,
          spend,
          revenue: rev,
          orders: Number(m?.orders ?? 0),
          breakEvenRoas,
          verdict,
          roi,
        };
      }),
    [campaigns, metrics]
  );

  const visible = React.useMemo(
    () =>
      platformFilter === "all"
        ? enriched
        : enriched.filter((c) => c.platform === platformFilter),
    [enriched, platformFilter]
  );

  const totals = React.useMemo(() => {
    const spend = visible.reduce((s, c) => s + c.spend, 0);
    const rev = visible.reduce((s, c) => s + c.revenue, 0);
    const contrib = visible.reduce(
      (s, c) => s + c.roi.contributionAfterAdvertising,
      0
    );
    const ordersTotal = visible.reduce((s, c) => s + c.orders, 0);
    const blendedRoas = spend > 0 ? (rev / spend).toFixed(2) : "0.00";
    const blendedCac = ordersTotal > 0 ? Math.round(spend / ordersTotal) : 0;
    const totalBudget = visible.reduce((s, c) => s + Number(c.budget), 0);
    const pacingPct =
      totalBudget > 0 ? Math.min(100, Math.round((spend / totalBudget) * 100)) : 0;

    return {
      spend,
      rev,
      contrib,
      ordersTotal,
      blendedRoas,
      blendedCac,
      pacingPct,
    };
  }, [visible]);

  const activePlatforms = React.useMemo(() => {
    const set = new Set<string>();
    for (const c of enriched) set.add(c.platform);
    return Array.from(set);
  }, [enriched]);

  const chartData = React.useMemo(
    () =>
      visible.map((c) => ({
        name: c.name.length > 18 ? `${c.name.slice(0, 18)}…` : c.name,
        Spend: c.spend,
        Revenue: c.revenue,
        NetContribution: Math.max(0, c.roi.contributionAfterAdvertising),
      })),
    [visible]
  );

  return (
    <div className="space-y-5">
      {/* Minimalist iOS Header */}
      <div className="aurora-glass flex flex-col gap-4 rounded-[26px] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
              Omnichannel Growth &amp; Attribution
            </h1>
            <GlassBadge tone={isPreviewInteractive ? "warning" : "success"} dot>
              {isPreviewInteractive ? "Interactive Preview" : "Live PostgreSQL"}
            </GlassBadge>
          </div>
          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
            Measure true post-ad net contribution after COGS — separating profitable scale from vanity ROAS.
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
                "aurora-marketing-attribution.csv",
                visible.map((c) => ({
                  campaign: c.name,
                  platform: c.platform,
                  spend: c.spend,
                  revenue: c.revenue,
                  roas: c.roi.roas,
                  breakEvenRoas: c.breakEvenRoas,
                  cac: c.roi.customerAcquisitionCost,
                  netContribution: c.roi.contributionAfterAdvertising,
                  verdict: c.verdict,
                }))
              )
            }
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </GlassButton>
          <GlassButton
            size="sm"
            variant="primary"
            onClick={() => setDrawerOpen(true)}
          >
            <Plus className="h-3.5 w-3.5" />
            Log Campaign
          </GlassButton>
        </div>
      </div>

      {/* 4 Calm Growth KPIs */}
      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="aurora-glass rounded-[22px] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Total Ad Spend</span>
            <Megaphone className="h-4 w-4 text-sky-400" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
            {formatCurrency(totals.spend, activeCurrency)}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {totals.pacingPct}% of allocated budget
          </div>
        </div>

        <div className="aurora-glass rounded-[22px] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Blended ROAS</span>
            <TrendingUp className="h-4 w-4 text-indigo-300" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
            {totals.blendedRoas}x
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Revenue {formatCompactNumber(totals.rev)} (not net profit)
          </div>
        </div>

        <div className="aurora-glass rounded-[22px] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Net Contribution</span>
            <Wallet className="h-4 w-4 text-emerald-400" />
          </div>
          <div
            className={`mt-2 text-2xl font-semibold tabular-nums ${
              totals.contrib >= 0 ? "text-emerald-300" : "text-rose-400"
            }`}
          >
            {totals.contrib >= 0 ? "+" : "−"}
            {formatCurrency(Math.abs(totals.contrib), activeCurrency)}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            After COGS, fulfillment &amp; ad spend
          </div>
        </div>

        <div className="aurora-glass rounded-[22px] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Blended CAC</span>
            <Target className="h-4 w-4 text-amber-300" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-white">
            {formatCurrency(totals.blendedCac, activeCurrency)}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Across {totals.ordersTotal} attributed orders
          </div>
        </div>
      </div>

      {/* Unclipped Platform Filter Pills */}
      <GlassCard padding="sm">
        <div className="max-w-full overflow-x-auto">
          <div className="inline-flex flex-nowrap items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1">
            <button
              type="button"
              onClick={() => setPlatformFilter("all")}
              className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                platformFilter === "all"
                  ? "bg-white text-slate-950 shadow-sm"
                  : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
              }`}
            >
              All Channels ({enriched.length})
            </button>
            {activePlatforms.map((plat) => {
              const active = platformFilter === plat;
              return (
                <button
                  key={plat}
                  type="button"
                  onClick={() => setPlatformFilter(plat)}
                  className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? "bg-white text-slate-950 shadow-sm"
                      : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
                  }`}
                >
                  {plat}
                </button>
              );
            })}
          </div>
        </div>
      </GlassCard>

      {/* Visual Spend vs Revenue vs True Contribution Chart */}
      <GlassCard>
        <GlassCardHeader>
          <div>
            <GlassCardTitle>Spend vs. Revenue vs. True Net Contribution</GlassCardTitle>
            <GlassCardDescription>
              Spot campaigns with high revenue but thin or negative post-COGS profitability
            </GlassCardDescription>
          </div>
          <GlassBadge tone="info">Contribution View</GlassBadge>
        </GlassCardHeader>
        <GlassCardContent>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
              >
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis
                  dataKey="name"
                  stroke="#94a3b8"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="#94a3b8"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => formatCompactNumber(Number(v))}
                />
                <Tooltip content={<GlassChartTooltip />} />
                <Bar dataKey="Spend" fill="#fbbf24" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Revenue" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                <Bar
                  dataKey="NetContribution"
                  name="Net Contribution"
                  fill="#34d399"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCardContent>
      </GlassCard>

      {/* Campaign Cards Grid with Automated Scale / Optimize / Pause Verdicts */}
      <div className="grid gap-3.5 md:grid-cols-2">
        {visible.map((c) => {
          const pacing =
            c.budget > 0 ? Math.min(100, Math.round((c.spend / c.budget) * 100)) : 0;
          return (
            <div
              key={c.id}
              className="aurora-glass rounded-[22px] p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <GlassBadge tone="info">{c.platform}</GlassBadge>
                    <span className="text-[11px] text-slate-400">
                      Break-even ROAS: {c.breakEvenRoas}x
                    </span>
                  </div>
                  <h3 className="mt-1.5 truncate text-sm font-semibold text-white">
                    {c.name}
                  </h3>
                </div>

                <GlassBadge
                  tone={
                    c.verdict === "Scale"
                      ? "success"
                      : c.verdict === "Optimize"
                        ? "warning"
                        : "danger"
                  }
                  dot
                >
                  {c.verdict}
                </GlassBadge>
              </div>

              <div className="grid grid-cols-4 gap-2 rounded-2xl border border-white/[0.06] bg-white/[0.025] p-2.5 text-center">
                <div>
                  <div className="text-[10px] text-slate-500">ROAS</div>
                  <div className="mt-0.5 text-xs font-semibold tabular-nums text-white">
                    {c.roi.roas}x
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">CAC</div>
                  <div className="mt-0.5 text-xs font-semibold tabular-nums text-white">
                    {formatCurrency(c.roi.customerAcquisitionCost, activeCurrency)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">CTR</div>
                  <div className="mt-0.5 text-xs font-semibold tabular-nums text-white">
                    {c.roi.ctrPct}%
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Net Profit</div>
                  <div
                    className={`mt-0.5 text-xs font-semibold tabular-nums ${
                      c.roi.contributionAfterAdvertising >= 0
                        ? "text-emerald-300"
                        : "text-rose-400"
                    }`}
                  >
                    {c.roi.contributionAfterAdvertising >= 0 ? "+" : "−"}
                    {formatCompactNumber(
                      Math.abs(c.roi.contributionAfterAdvertising)
                    )}
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">
                    Spend {formatCurrency(c.spend, activeCurrency)} /{" "}
                    {formatCurrency(Number(c.budget), activeCurrency)}
                  </span>
                  <span className="tabular-nums text-slate-300">
                    {c.orders} orders · {pacing}% paced
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div
                    className={`h-full rounded-full ${
                      c.verdict === "Scale"
                        ? "bg-emerald-400"
                        : c.verdict === "Optimize"
                          ? "bg-amber-400"
                          : "bg-rose-400"
                    }`}
                    style={{ width: `${pacing}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Log Campaign Slide-Over Drawer */}
      <Drawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        title="Log Omnichannel Campaign"
        description="Track paid social, search, or CRM performance with live net-contribution calculation."
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <FormField label="Campaign Name" required>
            <GlassInput
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Q1 High-Intent Search Launch"
              required
            />
          </FormField>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="Platform">
              <GlassSelect
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                options={PLATFORMS.map((p) => ({ value: p, label: p }))}
              />
            </FormField>
            <FormField label="Start Date">
              <GlassInput
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </FormField>
            <FormField label={`Budget (${activeCurrency})`}>
              <GlassInput
                type="number"
                min={0}
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value) || 0)}
              />
            </FormField>
            <FormField label={`Actual Spend (${activeCurrency})`}>
              <GlassInput
                type="number"
                min={0}
                value={actualSpend}
                onChange={(e) => setActualSpend(Number(e.target.value) || 0)}
              />
            </FormField>
            <FormField label="Impressions">
              <GlassInput
                type="number"
                min={0}
                value={impressions}
                onChange={(e) => setImpressions(Number(e.target.value) || 0)}
              />
            </FormField>
            <FormField label="Clicks">
              <GlassInput
                type="number"
                min={0}
                value={clicks}
                onChange={(e) => setClicks(Number(e.target.value) || 0)}
              />
            </FormField>
            <FormField label="Leads">
              <GlassInput
                type="number"
                min={0}
                value={leads}
                onChange={(e) => setLeads(Number(e.target.value) || 0)}
              />
            </FormField>
            <FormField label="Attributed Orders">
              <GlassInput
                type="number"
                min={0}
                value={orders}
                onChange={(e) => setOrders(Number(e.target.value) || 0)}
              />
            </FormField>
            <FormField label={`Revenue (${activeCurrency})`}>
              <GlassInput
                type="number"
                min={0}
                value={revenue}
                onChange={(e) => setRevenue(Number(e.target.value) || 0)}
              />
            </FormField>
            <FormField label={`Product COGS (${activeCurrency})`}>
              <GlassInput
                type="number"
                min={0}
                value={productCosts}
                onChange={(e) => setProductCosts(Number(e.target.value) || 0)}
              />
            </FormField>
          </div>

          <FormField label={`Other Variable Costs (${activeCurrency})`}>
            <GlassInput
              type="number"
              min={0}
              value={otherVariableCosts}
              onChange={(e) =>
                setOtherVariableCosts(Number(e.target.value) || 0)
              }
            />
          </FormField>

          <div className="rounded-2xl border border-sky-400/25 bg-sky-500/10 p-3.5 text-xs space-y-1">
            <div className="flex justify-between text-slate-300">
              <span>Live ROAS</span>
              <strong className="text-white">{draftPreviewRoi.roas}x</strong>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Estimated CAC</span>
              <strong className="text-white">
                {formatCurrency(
                  draftPreviewRoi.customerAcquisitionCost,
                  activeCurrency
                )}
              </strong>
            </div>
            <div className="flex justify-between border-t border-white/10 pt-1.5 text-sm font-semibold">
              <span className="text-white">True Net Contribution</span>
              <span
                className={
                  draftPreviewRoi.contributionAfterAdvertising >= 0
                    ? "text-emerald-300"
                    : "text-rose-400"
                }
              >
                {formatCurrency(
                  draftPreviewRoi.contributionAfterAdvertising,
                  activeCurrency
                )}
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <GlassButton
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setDrawerOpen(false)}
            >
              Cancel
            </GlassButton>
            <GlassButton type="submit" variant="primary" size="sm" loading={saving}>
              <Sparkles className="h-3.5 w-3.5" />
              Save Campaign
            </GlassButton>
          </div>
        </form>
      </Drawer>
    </div>
  );
}

export default function MarketingAdsPage() {
  return (
    <BackendConnectionGuard moduleTitle="Marketing & Growth">
      <MarketingAdsWorkspace />
    </BackendConnectionGuard>
  );
}
