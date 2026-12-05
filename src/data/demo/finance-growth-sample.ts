import type { IndustryProfileKey } from "@/context/WorkspaceContext";
import type { CashFlowSummary, PnlResult } from "@/lib/finance/calculations";
import type { GroundedAiResponse } from "@/lib/analytics/engine";

export interface SampleAccountRow {
  id: string;
  account_name: string;
  account_type: "cash" | "bank" | "mfs";
  institution_name: string;
  currency: string;
  opening_balance: number;
}

export interface SampleCashTxRow {
  id: string;
  account_id: string | null;
  direction: "inflow" | "outflow";
  category: string;
  amount: number;
  tx_date: string;
  payment_method: string;
  description: string;
}

export interface SampleExpenseRow {
  id: string;
  category: string;
  vendor_name: string;
  expense_date: string;
  currency: string;
  exchange_rate: number;
  amount: number;
  amount_base: number;
  payment_status: "paid" | "unpaid";
  approval_status: "pending" | "approved" | "rejected";
  receipt_path: string | null;
  notes: string;
  recurrence?: "one_time" | "monthly" | "quarterly";
}

export interface SampleCampaignRow {
  id: string;
  name: string;
  platform: string;
  budget: number;
  start_date: string;
  objective?: string;
}

export interface SampleMetricRow {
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

export interface SampleProposalRow {
  id: string;
  proposal_type: string;
  title: string;
  rationale: string;
  status: "pending_approval" | "approved" | "rejected";
  created_at: string;
}

export interface ProactiveSignal {
  id: string;
  tone: "success" | "warning" | "info";
  tag: string;
  title: string;
  metric: string;
  prompt: string;
}

export interface FinanceGrowthSampleBundle {
  pnl: PnlResult;
  cashFlow: CashFlowSummary;
  accounts: SampleAccountRow[];
  transactions: SampleCashTxRow[];
  kpis: {
    revenue: number;
    expenses: number;
    grossProfit: number;
    netProfit: number;
    cashBalance: number;
    outstandingPayments: number;
    importCosts: number;
    marketingSpend: number;
  };
  monthlyBudgetCap: number;
  taxReservePct: number;
  expenses: SampleExpenseRow[];
  campaigns: SampleCampaignRow[];
  metrics: SampleMetricRow[];
  proposals: SampleProposalRow[];
  signals: ProactiveSignal[];
  quickPrompts: string[];
  industryLabel: string;
}

const SHARED_ACCOUNTS: SampleAccountRow[] = [
  {
    id: "acc-1",
    account_name: "Primary Corporate Bank",
    account_type: "bank",
    institution_name: "BRAC Bank Corporate",
    currency: "BDT",
    opening_balance: 1450000,
  },
  {
    id: "acc-2",
    account_name: "Merchant MFS Settlement",
    account_type: "mfs",
    institution_name: "bKash / SSLCommerz",
    currency: "BDT",
    opening_balance: 312000,
  },
  {
    id: "acc-3",
    account_name: "Showroom Petty Cash Vault",
    account_type: "cash",
    institution_name: "Flagship Counter",
    currency: "BDT",
    opening_balance: 94500,
  },
  {
    id: "acc-4",
    account_name: "Global FX Trade Account",
    account_type: "bank",
    institution_name: "Multi-Currency LC / Wire",
    currency: "USD",
    opening_balance: 480000,
  },
];

export function getFinanceGrowthSampleForIndustry(
  industry: IndustryProfileKey = "universal"
): FinanceGrowthSampleBundle {
  const isTech = industry === "electronics";
  const isFashion = industry === "fashion";
  const isPerfume = industry === "perfume";

  const industryLabel = isTech
    ? "Electronics & Hardware"
    : isFashion
      ? "Apparel & Lifestyle"
      : isPerfume
        ? "Perfume & Fragrance"
        : "Universal Commerce";

  const scale = isTech ? 1.18 : isFashion ? 0.94 : isPerfume ? 0.88 : 1;
  const r = (n: number) => Math.round(n * scale);

  const grossSales = r(1920000);
  const salesReturns = r(48000);
  const netSales = grossSales - salesReturns;
  const cogs = r(1065000);
  const grossProfit = netSales - cogs;
  const operatingExpenses = r(168000);
  const marketingExpenses = r(112000);
  const shippingExpenses = r(54000);
  const importExpenses = r(68000);
  const otherExpenses = r(19000);
  const totalExpenses =
    operatingExpenses +
    marketingExpenses +
    shippingExpenses +
    importExpenses +
    otherExpenses;
  const netProfit = grossProfit - totalExpenses;

  const pnl: PnlResult = {
    grossSales,
    salesReturns,
    netSales,
    cogs,
    grossProfit,
    operatingExpenses,
    marketingExpenses,
    shippingExpenses,
    importExpenses,
    otherExpenses,
    totalExpenses,
    netProfit,
    grossMarginPct: Number(((grossProfit / Math.max(1, netSales)) * 100).toFixed(1)),
    netMarginPct: Number(((netProfit / Math.max(1, netSales)) * 100).toFixed(1)),
    cashReceipts: r(1745000),
    inventoryPurchases: r(620000),
  };

  const cashFlow: CashFlowSummary = {
    openingCashBalance: r(1850000),
    salesReceipts: r(1485000),
    customerPayments: r(260000),
    otherInflows: r(32000),
    totalInflows: r(1777000),
    supplierPayments: r(510000),
    inventoryPurchases: r(290000),
    freightPayments: r(68000),
    customsPayments: r(84000),
    marketingPayments: r(112000),
    operatingExpenses: r(187000),
    refunds: r(28000),
    otherOutflows: r(14000),
    totalOutflows: r(1293000),
    netCashMovement: r(484000),
    closingCashBalance: r(2334000),
  };

  const transactions: SampleCashTxRow[] = [
    {
      id: "tx-1",
      account_id: "acc-1",
      direction: "inflow",
      category: "sales_receipt",
      amount: r(425000),
      tx_date: "2026-12-04",
      payment_method: "Card / POS Settlement",
      description: "Weekly omnichannel card & storefront payout",
    },
    {
      id: "tx-2",
      account_id: "acc-2",
      direction: "inflow",
      category: "customer_payment",
      amount: r(186000),
      tx_date: "2026-12-03",
      payment_method: "bKash Merchant",
      description: "Online checkout & wholesale invoice settlement",
    },
    {
      id: "tx-3",
      account_id: "acc-4",
      direction: "outflow",
      category: "supplier_payment",
      amount: r(310000),
      tx_date: "2026-12-02",
      payment_method: "SWIFT Wire",
      description: isTech
        ? "Shenzhen Acoustic Dynamics — 30% PO deposit"
        : isFashion
          ? "Anatolia Fine Looms — Winter capsule wire"
          : isPerfume
            ? "Al-Noor Fragrance Trading — KSA batch wire"
            : "Global vendor replenishment wire transfer",
    },
    {
      id: "tx-4",
      account_id: "acc-1",
      direction: "outflow",
      category: "marketing_payment",
      amount: r(74000),
      tx_date: "2026-12-01",
      payment_method: "Corporate Card",
      description: "Meta & Google Ads monthly acquisition billing",
    },
    {
      id: "tx-5",
      account_id: "acc-1",
      direction: "outflow",
      category: "operating_expense",
      amount: r(125000),
      tx_date: "2026-11-30",
      payment_method: "Bank Transfer",
      description: "Flagship lease, utilities & cloud SaaS stack",
    },
  ];

  const expenses: SampleExpenseRow[] = [
    {
      id: "exp-1",
      category: "Rent",
      vendor_name: "Horizon Tower Commercial Leasing",
      expense_date: "2026-12-01",
      currency: "BDT",
      exchange_rate: 1,
      amount: r(95000),
      amount_base: r(95000),
      payment_status: "paid",
      approval_status: "approved",
      receipt_path: "demo/rent-dec.pdf",
      notes: "Flagship showroom & fulfillment office monthly lease.",
      recurrence: "monthly",
    },
    {
      id: "exp-2",
      category: "Facebook Ads",
      vendor_name: "Meta Platforms Ireland Ltd.",
      expense_date: "2026-12-03",
      currency: "USD",
      exchange_rate: 120,
      amount: Math.round(r(72000) / 120),
      amount_base: r(72000),
      payment_status: "paid",
      approval_status: "approved",
      receipt_path: "demo/meta-inv.pdf",
      notes: "Conversion & retargeting ad billing (USD card).",
      recurrence: "monthly",
    },
    {
      id: "exp-3",
      category: "Air Freight",
      vendor_name: isTech
        ? "DHL Global Forwarding"
        : isFashion
          ? "Turkish Cargo Air"
          : isPerfume
            ? "Saudia Cargo (DG)"
            : "DHL Global Forwarding",
      expense_date: "2026-12-04",
      currency: "BDT",
      exchange_rate: 1,
      amount: r(46800),
      amount_base: r(46800),
      payment_status: "unpaid",
      approval_status: "pending",
      receipt_path: null,
      notes: "Awaiting CFO sign-off before settlement to freight forwarder.",
      recurrence: "one_time",
    },
    {
      id: "exp-4",
      category: "Software & Subscriptions",
      vendor_name: "Vercel / Supabase / Cloud AI",
      expense_date: "2026-12-02",
      currency: "USD",
      exchange_rate: 120,
      amount: 145,
      amount_base: 17400,
      payment_status: "paid",
      approval_status: "approved",
      receipt_path: "demo/cloud-saas.pdf",
      notes: "Core commerce OS infrastructure & cloud database.",
      recurrence: "monthly",
    },
    {
      id: "exp-5",
      category: "Packaging",
      vendor_name: "Apex Rigid Box & Eco-Pack",
      expense_date: "2026-12-04",
      currency: "BDT",
      exchange_rate: 1,
      amount: r(28500),
      amount_base: r(28500),
      payment_status: "unpaid",
      approval_status: "pending",
      receipt_path: null,
      notes: "Branded magnetic unboxing sleeves & protective mailers.",
      recurrence: "quarterly",
    },
    {
      id: "exp-6",
      category: "Staff Salaries",
      vendor_name: "Operations & Sales Payroll",
      expense_date: "2026-11-30",
      currency: "BDT",
      exchange_rate: 1,
      amount: r(142000),
      amount_base: r(142000),
      payment_status: "paid",
      approval_status: "approved",
      receipt_path: "demo/payroll-nov.pdf",
      notes: "Monthly payroll disbursement across sales & warehouse team.",
      recurrence: "monthly",
    },
  ];

  const campaigns: SampleCampaignRow[] = isTech
    ? [
        { id: "cmp-1", name: "Q4 ANC Audio & GaN Launch", platform: "Meta / Facebook", budget: 65000, start_date: "2026-11-18", objective: "Conversions" },
        { id: "cmp-2", name: "High-Intent Keyboard & Display Search", platform: "Google Search", budget: 45000, start_date: "2026-11-20", objective: "Search Sales" },
        { id: "cmp-3", name: "Creator Desk Setup Reels", platform: "Instagram", budget: 32000, start_date: "2026-11-25", objective: "Retargeting" },
        { id: "cmp-4", name: "Short-Form Hardware Unboxings", platform: "TikTok", budget: 24000, start_date: "2026-11-28", objective: "Awareness" },
      ]
    : isFashion
      ? [
          { id: "cmp-1", name: "Winter Linen & Merino Lookbook", platform: "Instagram", budget: 55000, start_date: "2026-11-15", objective: "Catalog Sales" },
          { id: "cmp-2", name: "Full-Grain Leather Tote Retargeting", platform: "Meta / Facebook", budget: 40000, start_date: "2026-11-22", objective: "Conversions" },
          { id: "cmp-3", name: "Boutique Brand Search", platform: "Google Search", budget: 28000, start_date: "2026-11-24", objective: "Search Sales" },
          { id: "cmp-4", name: "Style Editorial Video Push", platform: "TikTok", budget: 22000, start_date: "2026-11-28", objective: "Awareness" },
        ]
      : isPerfume
        ? [
            { id: "cmp-1", name: "Winter Signature Scent Conversion", platform: "Meta / Facebook", budget: 52000, start_date: "2026-11-16", objective: "Conversions" },
            { id: "cmp-2", name: "Luxury Niche Discovery Reels", platform: "Instagram", budget: 38000, start_date: "2026-11-21", objective: "Catalog Sales" },
            { id: "cmp-3", name: "Authentic Fragrance Brand Search", platform: "Google Search", budget: 30000, start_date: "2026-11-24", objective: "Search Sales" },
            { id: "cmp-4", name: "Gift Box Seasonal Teaser", platform: "TikTok", budget: 20000, start_date: "2026-11-29", objective: "Awareness" },
          ]
        : [
            { id: "cmp-1", name: "Q4 Omnichannel Flagship Conversion", platform: "Meta / Facebook", budget: 60000, start_date: "2026-11-16", objective: "Conversions" },
            { id: "cmp-2", name: "High-Intent Product Search", platform: "Google Search", budget: 42000, start_date: "2026-11-20", objective: "Search Sales" },
            { id: "cmp-3", name: "Lifestyle & Unboxing Reels", platform: "Instagram", budget: 35000, start_date: "2026-11-24", objective: "Retargeting" },
            { id: "cmp-4", name: "Holiday Gift Discovery Push", platform: "TikTok", budget: 25000, start_date: "2026-11-29", objective: "Awareness" },
          ];

  const metrics: SampleMetricRow[] = [
    {
      id: "met-1",
      campaign_id: "cmp-1",
      actual_spend: r(52000),
      impressions: 420000,
      reach: 285000,
      clicks: 9800,
      leads: 640,
      orders: 118,
      revenue: r(348000),
      product_costs: r(188000),
      other_variable_costs: r(18500),
    },
    {
      id: "met-2",
      campaign_id: "cmp-2",
      actual_spend: r(36000),
      impressions: 185000,
      reach: 142000,
      clicks: 6400,
      leads: 410,
      orders: 94,
      revenue: r(292000),
      product_costs: r(154000),
      other_variable_costs: r(14000),
    },
    {
      id: "met-3",
      campaign_id: "cmp-3",
      actual_spend: r(28000),
      impressions: 310000,
      reach: 215000,
      clicks: 5200,
      leads: 290,
      orders: 56,
      revenue: r(168000),
      product_costs: r(92000),
      other_variable_costs: r(9800),
    },
    {
      id: "met-4",
      campaign_id: "cmp-4",
      actual_spend: r(21500),
      impressions: 390000,
      reach: 310000,
      clicks: 4100,
      leads: 145,
      orders: 18,
      revenue: r(48500),
      product_costs: r(29000),
      other_variable_costs: r(3200),
    },
  ];

  const proposals: SampleProposalRow[] = [
    {
      id: "prop-1",
      proposal_type: "ad_budget_review",
      title: `Reallocate ${Math.round(r(15000) / 1000)}K from low-ROAS awareness to Google Search`,
      rationale:
        "Google Search is delivering 8.1x ROAS with positive post-ad net contribution, while broad awareness creative is below break-even contribution.",
      status: "pending_approval",
      created_at: "2026-12-04",
    },
    {
      id: "prop-2",
      proposal_type: "reorder_po",
      title: isTech
        ? "Create priority PO for AeroPulse ANC & Keycraft 75% (below 10-day cover)"
        : isFashion
          ? "Replenish Belgian Linen Overshirt (Size M/L) ahead of weekend spike"
          : isPerfume
            ? "Reorder Lattafa Khamrah 100ml & MFK BR540 before stockout"
            : "Issue replenishment PO for top 2 velocity SKUs below safety stock",
      rationale:
        "Current daily demand velocity projects stockout within 7 days; ordering now preserves high-margin revenue.",
      status: "pending_approval",
      created_at: "2026-12-04",
    },
    {
      id: "prop-3",
      proposal_type: "price_review",
      title: "Review landed-cost FX buffer (+3.5%) on next international shipment",
      rationale:
        "Recent air freight & FX shifts compressed unit margin by 2.4% on imported SKUs; adjusting retail tiers protects target gross margin.",
      status: "approved",
      created_at: "2026-12-02",
    },
  ];

  const signals: ProactiveSignal[] = [
    {
      id: "sig-1",
      tone: "success",
      tag: "Cash & Runway",
      title: "Strong Cash Generation",
      metric: `5.5 mo runway · ${pnl.netMarginPct}% net margin`,
      prompt: "How much cash runway do we have and what should we reserve for tax & inventory?",
    },
    {
      id: "sig-2",
      tone: "warning",
      tag: "Growth Efficiency",
      title: "1 Ad Campaign Below Break-Even",
      metric: "Reallocation unlocks +18% net profit",
      prompt: "Which ad campaigns are underperforming on net contribution after COGS?",
    },
    {
      id: "sig-3",
      tone: "info",
      tag: "What-If Forecast",
      title: "90-Day Inventory Cash Plan",
      metric: "Forecast Q1 replenishment liquidity",
      prompt: "How much cash will we need next month for inventory, expenses, and growth?",
    },
  ];

  const quickPrompts = [
    "Which products and channels generate the highest net profit?",
    "How much cash will we need next month for inventory & expenses?",
    "Which ad campaigns are underperforming after product costs?",
    "What happens to net profit if we increase prices by 6%?",
    "Which expenses should we optimize to extend cash runway?",
    "Summarize our executive CFO brief for this month.",
  ];

  return {
    pnl,
    cashFlow,
    accounts: SHARED_ACCOUNTS,
    transactions,
    kpis: {
      revenue: pnl.netSales,
      expenses: pnl.totalExpenses,
      grossProfit: pnl.grossProfit,
      netProfit: pnl.netProfit,
      cashBalance: cashFlow.closingCashBalance,
      outstandingPayments: r(68200),
      importCosts: pnl.importExpenses,
      marketingSpend: pnl.marketingExpenses,
    },
    monthlyBudgetCap: r(480000),
    taxReservePct: 15,
    expenses,
    campaigns,
    metrics,
    proposals,
    signals,
    quickPrompts,
    industryLabel,
  };
}

/** Deterministic grounded preview CFO brief generator for interactive preview mode */
export function buildPreviewAiBrief(
  question: string,
  bundle: FinanceGrowthSampleBundle,
  currencyLabel: string
): GroundedAiResponse {
  const q = question.toLowerCase();
  const fmt = (n: number) => `${currencyLabel} ${Math.round(n).toLocaleString("en-US")}`;
  const monthlyBurn = Math.max(1, bundle.pnl.totalExpenses);
  const runwayMonths = (bundle.cashFlow.closingCashBalance / monthlyBurn).toFixed(1);
  const taxReserve = Math.round(Math.max(0, bundle.pnl.netProfit) * (bundle.taxReservePct / 100));

  if (q.includes("ad") || q.includes("campaign") || q.includes("marketing") || q.includes("roas")) {
    return {
      question,
      externalAiConnected: false,
      provider: "Aurora Deterministic CFO",
      recordedFacts: [
        `Active industry profile: ${bundle.industryLabel} with ${bundle.campaigns.length} tracked omnichannel campaigns.`,
        `Total recorded ad spend: ${fmt(bundle.metrics.reduce((s, m) => s + m.actual_spend, 0))} generating ${fmt(bundle.metrics.reduce((s, m) => s + m.revenue, 0))} attributed revenue.`,
        `Top performer: "${bundle.campaigns[1]?.name}" (Google Search) delivers strong positive post-ad net contribution.`,
        `Underperformer: "${bundle.campaigns[3]?.name}" (TikTok Awareness) has negative post-ad contribution after COGS and variable fulfillment.`,
      ],
      calculatedMetrics: [
        `Blended ROAS: ${(bundle.metrics.reduce((s, m) => s + m.revenue, 0) / Math.max(1, bundle.metrics.reduce((s, m) => s + m.actual_spend, 0))).toFixed(2)}x (note: ROAS is revenue/spend, not net profit).`,
        `Estimated Net Contribution After Ads & COGS: ${fmt(bundle.metrics.reduce((s, m) => s + (m.revenue - m.product_costs - m.other_variable_costs - m.actual_spend), 0))}.`,
      ],
      forecasts: [
        `Shifting 65% of low-efficiency awareness spend into Search & Retargeting projects +14% to +19% incremental net contribution over the next 30 days.`,
      ],
      recommendations: [
        "Pause or cap frequency on below-breakeven awareness creatives until landing-page conversion rate exceeds 2.2%.",
        "Increase daily budget by 20% on highest net-contribution campaigns while monitoring marginal CAC.",
      ],
      missingData: [
        "Live multi-touch pixel attribution and cohort repeat-order payback require connecting live ad platform webhooks.",
      ],
      suggestedProposals: [
        {
          proposalType: "ad_budget_review",
          title: "Reallocate underperforming ad budget to high-contribution channels",
          rationale: "Improves blended MER and protects net operating margin immediately.",
          payload: { source: "TikTok", target: "Google Search", shiftPct: 65 },
        },
      ],
    };
  }

  if (q.includes("price") || q.includes("margin") || q.includes("what if")) {
    const upliftRev = Math.round(bundle.pnl.netSales * 0.06);
    const nextNet = bundle.pnl.netProfit + upliftRev;
    return {
      question,
      externalAiConnected: false,
      provider: "Aurora Deterministic CFO",
      recordedFacts: [
        `Current Net Sales: ${fmt(bundle.pnl.netSales)} with Gross Margin at ${bundle.pnl.grossMarginPct}% and Net Margin at ${bundle.pnl.netMarginPct}%.`,
        `Current Net Profit: ${fmt(bundle.pnl.netProfit)} after ${fmt(bundle.pnl.totalExpenses)} operating, marketing, and logistics costs.`,
      ],
      calculatedMetrics: [
        `A +6% selective price adjustment on top-velocity SKUs (holding volume steady) adds ${fmt(upliftRev)} straight to gross & net profit.`,
        `Projected Net Profit under scenario: ${fmt(nextNet)} (${((nextNet / (bundle.pnl.netSales + upliftRev)) * 100).toFixed(1)}% net margin).`,
      ],
      forecasts: [
        `Even with a conservative 4% unit elasticity dip, net contribution remains +${fmt(Math.round(upliftRev * 0.62))} higher than baseline.`,
      ],
      recommendations: [
        "Apply price review first to high-demand flagship SKUs with >40% repeat rate rather than price-sensitive entry items.",
        "Pair any retail price update with value-added bundles or free express delivery thresholds to protect conversion.",
      ],
      missingData: [
        "Historical SKU-level price elasticity curve is not yet recorded in live transactions.",
      ],
      suggestedProposals: [
        {
          proposalType: "price_review",
          title: "Pilot +6% pricing tier on top 3 flagship SKUs",
          rationale: "Offsets freight & FX inflation while expanding net margin.",
          payload: { adjustmentPct: 6 },
        },
      ],
    };
  }

  return {
    question,
    externalAiConnected: false,
    provider: "Aurora Deterministic CFO",
    recordedFacts: [
      `Workspace (${bundle.industryLabel}): Net Sales ${fmt(bundle.pnl.netSales)}, Gross Profit ${fmt(bundle.pnl.grossProfit)} (${bundle.pnl.grossMarginPct}%), Net Profit ${fmt(bundle.pnl.netProfit)} (${bundle.pnl.netMarginPct}%).`,
      `Closing Treasury Cash Balance: ${fmt(bundle.cashFlow.closingCashBalance)} across ${bundle.accounts.length} accounts (Net Cash Movement +${fmt(bundle.cashFlow.netCashMovement)}).`,
      `Pending Expense Approvals: ${bundle.expenses.filter((e) => e.approval_status === "pending").length} item(s) awaiting finance sign-off.`,
    ],
    calculatedMetrics: [
      `Operating Runway at Current Burn: ~${runwayMonths} months of operating overhead covered by liquid cash.`,
      `Recommended Monthly Tax / VAT Reserve (${bundle.taxReservePct}%): ${fmt(taxReserve)} set aside from net surplus.`,
      `Outstanding Customer Receivables: ${fmt(bundle.kpis.outstandingPayments)} available for near-term collection.`,
    ],
    forecasts: [
      `30-Day Working Capital Requirement: ~${fmt(Math.round(bundle.pnl.totalExpenses + bundle.pnl.cogs * 0.45))} covering replenishment POs, payroll, ads, and freight.`,
      `Maintaining current net cash velocity puts 90-day projected treasury balance near ${fmt(bundle.cashFlow.closingCashBalance + bundle.cashFlow.netCashMovement * 3)}.`,
    ],
    recommendations: [
      "Ring-fence estimated tax reserve into a dedicated sub-account each month-end for audit-ready compliance.",
      "Collect outstanding wholesale receivables before releasing the next international replenishment wire.",
      "Review pending expense queue and convert recurring SaaS/lease bills into automated monthly budget caps.",
    ],
    missingData: [
      "Sign in and connect live Supabase records (and optional Gemini/OpenAI key in environment settings) for real-time organization-wide LLM analysis.",
    ],
    suggestedProposals: [
      {
        proposalType: "reorder_po",
        title: "Lock next 30-day inventory replenishment budget within cash surplus",
        rationale: "Preserves 4+ months operating runway while preventing high-margin stockouts.",
        payload: { reserveTax: taxReserve },
      },
    ],
  };
}
