import type {
  BreakdownPoint,
  CashFlowPoint,
  CategoryFilterKey,
  CustomerGrowthPoint,
  DashboardWidgetConfig,
  DateRangeKey,
  DemoPerfumeOrder,
  DemoStockAlert,
  DemoTopProduct,
  KpiMetric,
  RevenueTrendPoint,
} from "@/types/dashboard";
import type { IndustryProfileKey } from "@/context/WorkspaceContext";
import { formatCurrency } from "@/lib/utils/format";

export const DATE_RANGE_OPTIONS: { key: DateRangeKey; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "yesterday", label: "Yesterday" },
  { key: "last_7_days", label: "Last 7 Days" },
  { key: "last_30_days", label: "Last 30 Days" },
  { key: "this_month", label: "This Month" },
  { key: "previous_month", label: "Previous Month" },
  { key: "this_year", label: "This Year" },
  { key: "custom", label: "Custom Range" },
];

const INDUSTRY_CATEGORY_FILTER_OPTIONS: Record<
  IndustryProfileKey,
  { key: CategoryFilterKey; label: string }[]
> = {
  universal: [
    { key: "all", label: "All Categories" },
    { key: "arabian", label: "Audio & Tech" },
    { key: "designer", label: "Home & Living" },
    { key: "niche", label: "Apparel & Travel" },
    { key: "oud-attar", label: "Beauty & Care" },
    { key: "gift-sets", label: "Gift Bundles" },
  ],
  electronics: [
    { key: "all", label: "All Categories" },
    { key: "arabian", label: "Audio & Wearables" },
    { key: "designer", label: "Workstation & Input" },
    { key: "niche", label: "Displays & Docks" },
    { key: "oud-attar", label: "Power & Charging" },
    { key: "gift-sets", label: "Tech Accessories" },
  ],
  fashion: [
    { key: "all", label: "All Categories" },
    { key: "arabian", label: "Outerwear & Tailoring" },
    { key: "designer", label: "Knitwear & Essentials" },
    { key: "niche", label: "Bags & Leather" },
    { key: "oud-attar", label: "Footwear" },
    { key: "gift-sets", label: "Seasonal Sets" },
  ],
  perfume: [
    { key: "all", label: "All Categories" },
    { key: "arabian", label: "Arabian Fragrances" },
    { key: "designer", label: "Designer Fragrances" },
    { key: "niche", label: "Niche Fragrances" },
    { key: "oud-attar", label: "Oud & Attar" },
    { key: "gift-sets", label: "Perfume Gift Sets" },
  ],
};

export const CATEGORY_FILTER_OPTIONS = INDUSTRY_CATEGORY_FILTER_OPTIONS.universal;

export function getCategoryFilterOptions(
  industry: IndustryProfileKey = "universal"
): { key: CategoryFilterKey; label: string }[] {
  return INDUSTRY_CATEGORY_FILTER_OPTIONS[industry] ?? INDUSTRY_CATEGORY_FILTER_OPTIONS.universal;
}

export const DEFAULT_WIDGET_LAYOUT: DashboardWidgetConfig[] = [
  { id: "kpis", title: "12 Executive KPI Cards", visible: true },
  { id: "revenue_profit", title: "Revenue, Profit & Loss Trend", visible: true },
  { id: "cash_flow", title: "Monthly Cash Flow & Customer Growth", visible: true },
  { id: "expense_breakdown", title: "Expense Breakdown & Sales Mix", visible: true },
  { id: "sales_category_brand", title: "Sales by Category & Top Brands", visible: true },
  { id: "top_products", title: "Top-Selling Products (Demo)", visible: true },
  { id: "recent_orders", title: "Recent Demo Sales Orders", visible: true },
  { id: "stock_alerts", title: "Inventory Stock Alerts (Demo)", visible: true },
];

export interface DemoNotificationItem {
  id: string;
  title: string;
  detail: string;
  time: string;
}

const INDUSTRY_NOTIFICATIONS: Record<IndustryProfileKey, DemoNotificationItem[]> = {
  universal: [
    {
      id: "notif-1",
      title: "Low Stock Warning (Sample)",
      detail: "AeroPulse Pro ANC Wireless dropped to 6 units (min: 15).",
      time: "12m ago",
    },
    {
      id: "notif-2",
      title: "Pending Supply Shipment Review",
      detail: "Sample PO-2026-041 awaits customs & warehouse clearance check.",
      time: "1h ago",
    },
    {
      id: "notif-3",
      title: "Unpaid Wholesale Invoice",
      detail: "Sample invoice INV-1084 has ৳42,500 outstanding balance.",
      time: "3h ago",
    },
  ],
  electronics: [
    {
      id: "notif-e1",
      title: "Low Stock Warning (Sample)",
      detail: "Keycraft Mechanical 75% Pro dropped to 5 units (min: 12).",
      time: "10m ago",
    },
    {
      id: "notif-e2",
      title: "Inbound Hardware Consignment",
      detail: "Sample PO-TECH-108 arrived at Hub — ready for serial QA scan.",
      time: "48m ago",
    },
    {
      id: "notif-e3",
      title: "Corporate B2B Invoice Due",
      detail: "Sample invoice INV-2204 has $1,420 outstanding balance.",
      time: "2h ago",
    },
  ],
  fashion: [
    {
      id: "notif-f1",
      title: "Low Stock Warning (Sample)",
      detail: "Nomad Linen Overshirt (Size M) dropped to 4 units (min: 10).",
      time: "15m ago",
    },
    {
      id: "notif-f2",
      title: "Seasonal Capsule Restock Ready",
      detail: "Sample PO-FASH-089 cleared quality check for flagship showroom.",
      time: "1h ago",
    },
    {
      id: "notif-f3",
      title: "Boutique Wholesale Balance",
      detail: "Sample invoice INV-1942 has ৳38,000 pending settlement.",
      time: "3h ago",
    },
  ],
  perfume: [
    {
      id: "notif-p1",
      title: "Low Stock Warning (Sample)",
      detail: "Lattafa Khamrah 100ml EDP dropped to 6 units (min: 15).",
      time: "12m ago",
    },
    {
      id: "notif-p2",
      title: "Pending KSA Shipment Review",
      detail: "Sample PO-2026-041 awaits Dangerous Goods clearance check.",
      time: "1h ago",
    },
    {
      id: "notif-p3",
      title: "Unpaid Wholesale Invoice",
      detail: "Sample invoice INV-1084 has ৳42,500 outstanding balance.",
      time: "3h ago",
    },
  ],
};

export const DEMO_NOTIFICATIONS: DemoNotificationItem[] = INDUSTRY_NOTIFICATIONS.universal;

export function getDemoNotifications(
  industry: IndustryProfileKey = "universal"
): DemoNotificationItem[] {
  return INDUSTRY_NOTIFICATIONS[industry] ?? INDUSTRY_NOTIFICATIONS.universal;
}

const RANGE_MULTIPLIER: Record<DateRangeKey, number> = {
  today: 0.05,
  yesterday: 0.045,
  last_7_days: 0.27,
  last_30_days: 1,
  this_month: 0.92,
  previous_month: 0.84,
  this_year: 9.8,
  custom: 0.65,
};

const CATEGORY_MULTIPLIER: Record<CategoryFilterKey, number> = {
  all: 1,
  arabian: 0.38,
  designer: 0.27,
  niche: 0.16,
  "oud-attar": 0.12,
  "gift-sets": 0.07,
};

const BASE_TREND: RevenueTrendPoint[] = [
  { period: "May", revenue: 1120000, grossProfit: 414000, netProfit: 218000, expenses: 196000 },
  { period: "Jun", revenue: 1245000, grossProfit: 468000, netProfit: 249000, expenses: 219000 },
  { period: "Jul", revenue: 1190000, grossProfit: 441000, netProfit: 226000, expenses: 215000 },
  { period: "Aug", revenue: 1385000, grossProfit: 526000, netProfit: 289000, expenses: 237000 },
  { period: "Sep", revenue: 1510000, grossProfit: 579000, netProfit: 324000, expenses: 255000 },
  { period: "Oct", revenue: 1640000, grossProfit: 639000, netProfit: 368000, expenses: 271000 },
  { period: "Nov", revenue: 1845000, grossProfit: 721000, netProfit: 422000, expenses: 299000 },
];

const BASE_CASH_FLOW: CashFlowPoint[] = [
  { month: "May", inflow: 1050000, outflow: 860000 },
  { month: "Jun", inflow: 1190000, outflow: 910000 },
  { month: "Jul", inflow: 1140000, outflow: 950000 },
  { month: "Aug", inflow: 1320000, outflow: 1015000 },
  { month: "Sep", inflow: 1460000, outflow: 1105000 },
  { month: "Oct", inflow: 1585000, outflow: 1190000 },
  { month: "Nov", inflow: 1760000, outflow: 1265000 },
];

const BASE_CUSTOMER_GROWTH: CustomerGrowthPoint[] = [
  { month: "May", totalCustomers: 640, repeatCustomers: 210 },
  { month: "Jun", totalCustomers: 735, repeatCustomers: 258 },
  { month: "Jul", totalCustomers: 812, repeatCustomers: 294 },
  { month: "Aug", totalCustomers: 928, repeatCustomers: 348 },
  { month: "Sep", totalCustomers: 1054, repeatCustomers: 412 },
  { month: "Oct", totalCustomers: 1185, repeatCustomers: 478 },
  { month: "Nov", totalCustomers: 1340, repeatCustomers: 562 },
];

interface IndustryDashboardDataset {
  topProducts: DemoTopProduct[];
  recentOrders: DemoPerfumeOrder[];
  stockAlerts: DemoStockAlert[];
  expenseLeadLabel: string;
  categoryLabels: [string, string, string, string, string];
  brands: { name: string; baseValue: number; share: number }[];
}

const INDUSTRY_DATASETS: Record<IndustryProfileKey, IndustryDashboardDataset> = {
  universal: {
    expenseLeadLabel: "Supply Chain & Freight",
    categoryLabels: [
      "Audio & Tech",
      "Home & Living",
      "Apparel & Travel",
      "Beauty & Care",
      "Gift Bundles",
    ],
    brands: [
      { name: "AeroPulse", baseValue: 445000, share: 24 },
      { name: "Nomad Atelier", baseValue: 372000, share: 20 },
      { name: "Nordic Loom", baseValue: 315000, share: 17 },
      { name: "VoltCore", baseValue: 265000, share: 14 },
      { name: "Solstice Care", baseValue: 238000, share: 13 },
      { name: "Keycraft", baseValue: 210000, share: 12 },
    ],
    topProducts: [
      {
        id: "u-prod-1",
        sku: "AUD-AERO-PRO",
        name: "AeroPulse Pro ANC Wireless (Sample)",
        brand: "AeroPulse",
        category: "arabian",
        volumeMl: 0,
        specLabel: "Wireless ANC",
        unitsSold: 132,
        revenueBdt: 594000,
        grossMarginPct: 42.5,
        stockQty: 6,
      },
      {
        id: "u-prod-2",
        sku: "HOM-NORD-ESP",
        name: "Barista Smart Espresso Maker (Sample)",
        brand: "Nordic Loom",
        category: "designer",
        volumeMl: 0,
        specLabel: "15-Bar Steel",
        unitsSold: 46,
        revenueBdt: 529000,
        grossMarginPct: 37.8,
        stockQty: 18,
      },
      {
        id: "u-prod-3",
        sku: "TRV-NOM-28L",
        name: "Everyday Carry Leather Backpack (Sample)",
        brand: "Nomad Atelier",
        category: "niche",
        volumeMl: 0,
        specLabel: "28L Full-Grain",
        unitsSold: 74,
        revenueBdt: 473600,
        grossMarginPct: 44.1,
        stockQty: 9,
      },
      {
        id: "u-prod-4",
        sku: "PWR-VOLT-100",
        name: "GaN 100W Quad-Port Charger (Sample)",
        brand: "VoltCore",
        category: "arabian",
        volumeMl: 0,
        specLabel: "USB-C PD 3.1",
        unitsSold: 164,
        revenueBdt: 426400,
        grossMarginPct: 39.6,
        stockQty: 32,
      },
      {
        id: "u-prod-5",
        sku: "CAR-SOL-HYD",
        name: "Botanical Barrier Repair Serum (Sample)",
        brand: "Solstice Care",
        category: "oud-attar",
        volumeMl: 0,
        specLabel: "50ml Glass",
        unitsSold: 118,
        revenueBdt: 318600,
        grossMarginPct: 48.2,
        stockQty: 27,
      },
      {
        id: "u-prod-6",
        sku: "GFT-AUR-EXEC",
        name: "Executive Desk & Travel Gift Box (Sample)",
        brand: "Nomad Atelier",
        category: "gift-sets",
        volumeMl: 0,
        specLabel: "4-Piece Set",
        unitsSold: 58,
        revenueBdt: 278400,
        grossMarginPct: 45.0,
        stockQty: 14,
      },
    ],
    recentOrders: [
      {
        id: "u-ord-1",
        invoiceNo: "DEMO-INV-2041",
        customer: "Tanvir Rahman (Sample)",
        product: "AeroPulse Pro ANC Wireless",
        brand: "AeroPulse",
        category: "arabian",
        channel: "Website",
        paymentMethod: "bKash",
        status: "Completed",
        amountBdt: 9500,
        date: "2026-11-24",
      },
      {
        id: "u-ord-2",
        invoiceNo: "DEMO-INV-2040",
        customer: "Nusrat Jahan (Sample)",
        product: "Barista Smart Espresso Maker",
        brand: "Nordic Loom",
        category: "designer",
        channel: "Showroom",
        paymentMethod: "Card",
        status: "Completed",
        amountBdt: 18500,
        date: "2026-11-24",
      },
      {
        id: "u-ord-3",
        invoiceNo: "DEMO-INV-2039",
        customer: "Farhan Ahmed (Sample)",
        product: "Everyday Carry Leather Backpack",
        brand: "Nomad Atelier",
        category: "niche",
        channel: "WhatsApp",
        paymentMethod: "Bank Transfer",
        status: "Pending",
        amountBdt: 12800,
        date: "2026-11-23",
      },
      {
        id: "u-ord-4",
        invoiceNo: "DEMO-INV-2038",
        customer: "Sadia Islam (Sample)",
        product: "Botanical Barrier Repair Serum",
        brand: "Solstice Care",
        category: "oud-attar",
        channel: "Facebook Shop",
        paymentMethod: "bKash",
        status: "Completed",
        amountBdt: 5400,
        date: "2026-11-23",
      },
      {
        id: "u-ord-5",
        invoiceNo: "DEMO-INV-2037",
        customer: "Mehedi Hasan (Sample)",
        product: "Executive Desk & Travel Gift Box",
        brand: "Nomad Atelier",
        category: "gift-sets",
        channel: "Showroom",
        paymentMethod: "Cash",
        status: "Processing",
        amountBdt: 7200,
        date: "2026-11-22",
      },
      {
        id: "u-ord-6",
        invoiceNo: "DEMO-INV-2036",
        customer: "Rashedul Karim (Sample)",
        product: "GaN 100W Quad-Port Charger (x2)",
        brand: "VoltCore",
        category: "arabian",
        channel: "Website",
        paymentMethod: "Card",
        status: "Completed",
        amountBdt: 5200,
        date: "2026-11-22",
      },
    ],
    stockAlerts: [
      {
        id: "u-alt-1",
        sku: "AUD-AERO-PRO",
        productName: "AeroPulse Pro ANC Wireless (Sample)",
        brand: "AeroPulse",
        stockQty: 6,
        minStock: 15,
        severity: "Low Stock",
        suggestedReorder: 35,
      },
      {
        id: "u-alt-2",
        sku: "TRV-NOM-28L",
        productName: "Everyday Carry Leather Backpack (Sample)",
        brand: "Nomad Atelier",
        stockQty: 4,
        minStock: 10,
        severity: "Low Stock",
        suggestedReorder: 15,
      },
      {
        id: "u-alt-3",
        sku: "KEY-KCR-75P",
        productName: "Keycraft Mechanical 75% Pro (Sample)",
        brand: "Keycraft",
        stockQty: 0,
        minStock: 8,
        severity: "Out of Stock",
        suggestedReorder: 20,
      },
      {
        id: "u-alt-4",
        sku: "HOM-NORD-LMP",
        productName: "Nordic Halo Minimalist Desk Lamp (Sample)",
        brand: "Nordic Loom",
        stockQty: 11,
        minStock: 12,
        severity: "Reorder Soon",
        suggestedReorder: 24,
      },
    ],
  },
  electronics: {
    expenseLeadLabel: "Hardware Sourcing & Logistics",
    categoryLabels: [
      "Audio & Wearables",
      "Workstation & Input",
      "Displays & Docks",
      "Power & Charging",
      "Accessories",
    ],
    brands: [
      { name: "AeroPulse", baseValue: 480000, share: 26 },
      { name: "Keycraft", baseValue: 390000, share: 21 },
      { name: "VoltCore", baseValue: 335000, share: 18 },
      { name: "LumenView", baseValue: 295000, share: 16 },
      { name: "NexDock", baseValue: 205000, share: 11 },
      { name: "CoreShield", baseValue: 140000, share: 8 },
    ],
    topProducts: [
      {
        id: "e-prod-1",
        sku: "AUD-AERO-PRO",
        name: "AeroPulse Pro ANC Headphones (Sample)",
        brand: "AeroPulse",
        category: "arabian",
        volumeMl: 0,
        specLabel: "Bluetooth 5.4",
        unitsSold: 142,
        revenueBdt: 639000,
        grossMarginPct: 36.4,
        stockQty: 8,
      },
      {
        id: "e-prod-2",
        sku: "INP-KCR-75P",
        name: "Keycraft Mechanical 75% Pro (Sample)",
        brand: "Keycraft",
        category: "designer",
        volumeMl: 0,
        specLabel: "CNC Aluminum",
        unitsSold: 96,
        revenueBdt: 518400,
        grossMarginPct: 40.2,
        stockQty: 5,
      },
      {
        id: "e-prod-3",
        sku: "DSP-LUM-27U",
        name: "LumenView 27\" 4K Studio Display (Sample)",
        brand: "LumenView",
        category: "niche",
        volumeMl: 0,
        specLabel: "IPS 99% P3",
        unitsSold: 24,
        revenueBdt: 624000,
        grossMarginPct: 28.5,
        stockQty: 7,
      },
      {
        id: "e-prod-4",
        sku: "PWR-VOLT-140",
        name: "VoltCore 140W GaN Station (Sample)",
        brand: "VoltCore",
        category: "oud-attar",
        volumeMl: 0,
        specLabel: "PD 3.1 / 4-Port",
        unitsSold: 158,
        revenueBdt: 410800,
        grossMarginPct: 41.0,
        stockQty: 29,
      },
      {
        id: "e-prod-5",
        sku: "DCK-NEX-TB4",
        name: "NexDock Thunderbolt 4 Hub (Sample)",
        brand: "NexDock",
        category: "niche",
        volumeMl: 0,
        specLabel: "12-in-1 / 96W",
        unitsSold: 62,
        revenueBdt: 341000,
        grossMarginPct: 35.8,
        stockQty: 13,
      },
      {
        id: "e-prod-6",
        sku: "ACC-CSH-KIT",
        name: "Creator Cable & Sleeve Bundle (Sample)",
        brand: "CoreShield",
        category: "gift-sets",
        volumeMl: 0,
        specLabel: "MagSafe + Sleeve",
        unitsSold: 84,
        revenueBdt: 210000,
        grossMarginPct: 49.0,
        stockQty: 22,
      },
    ],
    recentOrders: [
      {
        id: "e-ord-1",
        invoiceNo: "TECH-INV-3018",
        customer: "Studio Nine Ltd (Sample)",
        product: "LumenView 27\" 4K Studio Display",
        brand: "LumenView",
        category: "niche",
        channel: "Website",
        paymentMethod: "Bank Transfer",
        status: "Completed",
        amountBdt: 52000,
        date: "2026-11-24",
      },
      {
        id: "e-ord-2",
        invoiceNo: "TECH-INV-3017",
        customer: "Arafat Kabir (Sample)",
        product: "Keycraft Mechanical 75% Pro",
        brand: "Keycraft",
        category: "designer",
        channel: "Showroom",
        paymentMethod: "Card",
        status: "Completed",
        amountBdt: 10800,
        date: "2026-11-24",
      },
      {
        id: "e-ord-3",
        invoiceNo: "TECH-INV-3016",
        customer: "Mehnaz Sultana (Sample)",
        product: "AeroPulse Pro ANC Headphones",
        brand: "AeroPulse",
        category: "arabian",
        channel: "Website",
        paymentMethod: "Card",
        status: "Processing",
        amountBdt: 9200,
        date: "2026-11-23",
      },
      {
        id: "e-ord-4",
        invoiceNo: "TECH-INV-3015",
        customer: "Nabil Chowdhury (Sample)",
        product: "VoltCore 140W GaN Station",
        brand: "VoltCore",
        category: "oud-attar",
        channel: "Facebook Shop",
        paymentMethod: "bKash",
        status: "Completed",
        amountBdt: 4800,
        date: "2026-11-22",
      },
    ],
    stockAlerts: [
      {
        id: "e-alt-1",
        sku: "INP-KCR-75P",
        productName: "Keycraft Mechanical 75% Pro (Sample)",
        brand: "Keycraft",
        stockQty: 5,
        minStock: 12,
        severity: "Low Stock",
        suggestedReorder: 30,
      },
      {
        id: "e-alt-2",
        sku: "DSP-LUM-27U",
        productName: "LumenView 27\" 4K Studio Display (Sample)",
        brand: "LumenView",
        stockQty: 3,
        minStock: 6,
        severity: "Low Stock",
        suggestedReorder: 10,
      },
      {
        id: "e-alt-3",
        sku: "DCK-NEX-TB4",
        productName: "NexDock Thunderbolt 4 Hub (Sample)",
        brand: "NexDock",
        stockQty: 0,
        minStock: 8,
        severity: "Out of Stock",
        suggestedReorder: 18,
      },
    ],
  },
  fashion: {
    expenseLeadLabel: "Atelier Production & Sourcing",
    categoryLabels: [
      "Outerwear & Tailoring",
      "Knitwear & Essentials",
      "Bags & Leather",
      "Footwear",
      "Seasonal Sets",
    ],
    brands: [
      { name: "Nomad Atelier", baseValue: 460000, share: 25 },
      { name: "Verge Studio", baseValue: 380000, share: 21 },
      { name: "Loom & Grain", baseValue: 315000, share: 17 },
      { name: "Kora Footwear", baseValue: 280000, share: 15 },
      { name: "Sable Thread", baseValue: 225000, share: 12 },
      { name: "Cura Editions", baseValue: 185000, share: 10 },
    ],
    topProducts: [
      {
        id: "f-prod-1",
        sku: "OUT-NOM-OVR",
        name: "Tailored Linen Overshirt (Sample)",
        brand: "Nomad Atelier",
        category: "arabian",
        volumeMl: 0,
        specLabel: "100% Belgian Linen",
        unitsSold: 138,
        revenueBdt: 483000,
        grossMarginPct: 54.0,
        stockQty: 4,
      },
      {
        id: "f-prod-2",
        sku: "KNT-VRG-MRN",
        name: "Merino Ribbed Crewneck (Sample)",
        brand: "Verge Studio",
        category: "designer",
        volumeMl: 0,
        specLabel: "Extra-Fine Wool",
        unitsSold: 98,
        revenueBdt: 421400,
        grossMarginPct: 51.2,
        stockQty: 19,
      },
      {
        id: "f-prod-3",
        sku: "BAG-LMG-TOT",
        name: "Structured Calfskin Work Tote (Sample)",
        brand: "Loom & Grain",
        category: "niche",
        volumeMl: 0,
        specLabel: "Full-Grain",
        unitsSold: 54,
        revenueBdt: 459000,
        grossMarginPct: 47.8,
        stockQty: 7,
      },
      {
        id: "f-prod-4",
        sku: "FTW-KOR-LFR",
        name: "Minimalist Suede Loafer (Sample)",
        brand: "Kora Footwear",
        category: "oud-attar",
        volumeMl: 0,
        specLabel: "Goodyear Welt",
        unitsSold: 68,
        revenueBdt: 408000,
        grossMarginPct: 46.5,
        stockQty: 16,
      },
      {
        id: "f-prod-5",
        sku: "SET-CUR-TRV",
        name: "Cashmere Travel Wrap Gift Set (Sample)",
        brand: "Cura Editions",
        category: "gift-sets",
        volumeMl: 0,
        specLabel: "Gift Boxed",
        unitsSold: 44,
        revenueBdt: 286000,
        grossMarginPct: 56.0,
        stockQty: 11,
      },
    ],
    recentOrders: [
      {
        id: "f-ord-1",
        invoiceNo: "FASH-INV-1844",
        customer: "Maliha Hossain (Sample)",
        product: "Structured Calfskin Work Tote",
        brand: "Loom & Grain",
        category: "niche",
        channel: "Showroom",
        paymentMethod: "Card",
        status: "Completed",
        amountBdt: 8500,
        date: "2026-11-24",
      },
      {
        id: "f-ord-2",
        invoiceNo: "FASH-INV-1843",
        customer: "Shafiqul Islam (Sample)",
        product: "Tailored Linen Overshirt (Sand, L)",
        brand: "Nomad Atelier",
        category: "arabian",
        channel: "Website",
        paymentMethod: "bKash",
        status: "Completed",
        amountBdt: 3900,
        date: "2026-11-24",
      },
      {
        id: "f-ord-3",
        invoiceNo: "FASH-INV-1842",
        customer: "Tasnia Karim (Sample)",
        product: "Cashmere Travel Wrap Gift Set",
        brand: "Cura Editions",
        category: "gift-sets",
        channel: "WhatsApp",
        paymentMethod: "Bank Transfer",
        status: "Pending",
        amountBdt: 6500,
        date: "2026-11-23",
      },
      {
        id: "f-ord-4",
        invoiceNo: "FASH-INV-1841",
        customer: "Rezaul Haque (Sample)",
        product: "Minimalist Suede Loafer (EU 42)",
        brand: "Kora Footwear",
        category: "oud-attar",
        channel: "Showroom",
        paymentMethod: "Card",
        status: "Processing",
        amountBdt: 6200,
        date: "2026-11-22",
      },
    ],
    stockAlerts: [
      {
        id: "f-alt-1",
        sku: "OUT-NOM-OVR",
        productName: "Tailored Linen Overshirt — Size M (Sample)",
        brand: "Nomad Atelier",
        stockQty: 4,
        minStock: 10,
        severity: "Low Stock",
        suggestedReorder: 25,
      },
      {
        id: "f-alt-2",
        sku: "BAG-LMG-TOT",
        productName: "Structured Calfskin Work Tote (Sample)",
        brand: "Loom & Grain",
        stockQty: 2,
        minStock: 6,
        severity: "Low Stock",
        suggestedReorder: 12,
      },
      {
        id: "f-alt-3",
        sku: "KNT-VRG-POL",
        productName: "Sable Ribbed Knit Polo — Obsidian (Sample)",
        brand: "Sable Thread",
        stockQty: 0,
        minStock: 8,
        severity: "Out of Stock",
        suggestedReorder: 20,
      },
    ],
  },
  perfume: {
    expenseLeadLabel: "KSA Freight & Customs",
    categoryLabels: ["Arabian", "Designer", "Niche", "Oud & Attar", "Gift Sets"],
    brands: [
      { name: "Lattafa", baseValue: 420000, share: 23 },
      { name: "Dior", baseValue: 365000, share: 20 },
      { name: "Afnan", baseValue: 310000, share: 17 },
      { name: "Rasasi", baseValue: 268000, share: 15 },
      { name: "MFK", baseValue: 240000, share: 13 },
      { name: "Armaf", baseValue: 215000, share: 12 },
    ],
    topProducts: [
      {
        id: "prod-1",
        sku: "ARB-LAT-100",
        name: "Khamrah EDP (Sample)",
        brand: "Lattafa",
        category: "arabian",
        volumeMl: 100,
        unitsSold: 148,
        revenueBdt: 473600,
        grossMarginPct: 41.2,
        stockQty: 6,
      },
      {
        id: "prod-2",
        sku: "ARB-AFN-100",
        name: "Supremacy Not Only Intense (Sample)",
        brand: "Afnan",
        category: "arabian",
        volumeMl: 100,
        unitsSold: 104,
        revenueBdt: 447200,
        grossMarginPct: 38.6,
        stockQty: 24,
      },
      {
        id: "prod-3",
        sku: "DES-DIO-100",
        name: "Sauvage Elixir (Sample)",
        brand: "Dior",
        category: "designer",
        volumeMl: 100,
        unitsSold: 38,
        revenueBdt: 684000,
        grossMarginPct: 31.5,
        stockQty: 9,
      },
      {
        id: "prod-4",
        sku: "NIC-MFK-070",
        name: "Baccarat Rouge 540 EDP (Sample)",
        brand: "Maison Francis Kurkdjian",
        category: "niche",
        volumeMl: 70,
        unitsSold: 16,
        revenueBdt: 544000,
        grossMarginPct: 29.8,
        stockQty: 4,
      },
      {
        id: "prod-5",
        sku: "OUD-RAS-090",
        name: "Hawas Ice for Him (Sample)",
        brand: "Rasasi",
        category: "oud-attar",
        volumeMl: 100,
        unitsSold: 92,
        revenueBdt: 386400,
        grossMarginPct: 39.4,
        stockQty: 31,
      },
      {
        id: "prod-6",
        sku: "GFT-ARM-105",
        name: "Club de Nuit Intense Gift Set (Sample)",
        brand: "Armaf",
        category: "gift-sets",
        volumeMl: 105,
        unitsSold: 54,
        revenueBdt: 259200,
        grossMarginPct: 42.0,
        stockQty: 14,
      },
    ],
    recentOrders: [
      {
        id: "ord-1",
        invoiceNo: "DEMO-INV-2041",
        customer: "Tanvir Rahman (Sample)",
        product: "Lattafa Khamrah 100ml",
        brand: "Lattafa",
        category: "arabian",
        channel: "Facebook Shop",
        paymentMethod: "bKash",
        status: "Completed",
        amountBdt: 6400,
        date: "2026-11-24",
      },
      {
        id: "ord-2",
        invoiceNo: "DEMO-INV-2040",
        customer: "Nusrat Jahan (Sample)",
        product: "Dior Sauvage Elixir 100ml",
        brand: "Dior",
        category: "designer",
        channel: "Showroom",
        paymentMethod: "Card",
        status: "Completed",
        amountBdt: 18500,
        date: "2026-11-24",
      },
      {
        id: "ord-3",
        invoiceNo: "DEMO-INV-2039",
        customer: "Farhan Ahmed (Sample)",
        product: "MFK Baccarat Rouge 540",
        brand: "Maison Francis Kurkdjian",
        category: "niche",
        channel: "WhatsApp",
        paymentMethod: "Bank Transfer",
        status: "Pending",
        amountBdt: 34000,
        date: "2026-11-23",
      },
      {
        id: "ord-4",
        invoiceNo: "DEMO-INV-2038",
        customer: "Sadia Islam (Sample)",
        product: "Rasasi Hawas Ice 100ml",
        brand: "Rasasi",
        category: "oud-attar",
        channel: "Website",
        paymentMethod: "bKash",
        status: "Completed",
        amountBdt: 4200,
        date: "2026-11-23",
      },
      {
        id: "ord-5",
        invoiceNo: "DEMO-INV-2037",
        customer: "Mehedi Hasan (Sample)",
        product: "Armaf CDNIM Gift Set",
        brand: "Armaf",
        category: "gift-sets",
        channel: "Showroom",
        paymentMethod: "Cash",
        status: "Processing",
        amountBdt: 4800,
        date: "2026-11-22",
      },
      {
        id: "ord-6",
        invoiceNo: "DEMO-INV-2036",
        customer: "Rashedul Karim (Sample)",
        product: "Afnan Supremacy NOI",
        brand: "Afnan",
        category: "arabian",
        channel: "Website",
        paymentMethod: "Card",
        status: "Completed",
        amountBdt: 4300,
        date: "2026-11-22",
      },
    ],
    stockAlerts: [
      {
        id: "alt-1",
        sku: "ARB-LAT-100",
        productName: "Lattafa Khamrah EDP 100ml (Sample)",
        brand: "Lattafa",
        stockQty: 6,
        minStock: 15,
        severity: "Low Stock",
        suggestedReorder: 40,
      },
      {
        id: "alt-2",
        sku: "NIC-MFK-070",
        productName: "MFK Baccarat Rouge 540 70ml (Sample)",
        brand: "Maison Francis Kurkdjian",
        stockQty: 4,
        minStock: 8,
        severity: "Low Stock",
        suggestedReorder: 10,
      },
      {
        id: "alt-3",
        sku: "OUD-AJM-050",
        productName: "Ajmal Dahn Al Oudh Moattaq (Sample)",
        brand: "Ajmal",
        stockQty: 0,
        minStock: 6,
        severity: "Out of Stock",
        suggestedReorder: 12,
      },
      {
        id: "alt-4",
        sku: "DES-VER-100",
        productName: "Versace Dylan Blue 100ml (Sample)",
        brand: "Versace",
        stockQty: 11,
        minStock: 12,
        severity: "Reorder Soon",
        suggestedReorder: 20,
      },
    ],
  },
};

export const DEMO_TOP_PRODUCTS: DemoTopProduct[] = INDUSTRY_DATASETS.universal.topProducts;
export const DEMO_RECENT_ORDERS: DemoPerfumeOrder[] = INDUSTRY_DATASETS.universal.recentOrders;
export const DEMO_STOCK_ALERTS: DemoStockAlert[] = INDUSTRY_DATASETS.universal.stockAlerts;

export function getFilteredExecutiveSnapshot(
  dateRange: DateRangeKey,
  category: CategoryFilterKey,
  customDays = 14,
  industryKey: IndustryProfileKey = "universal",
  currency: "BDT" | "SAR" | "USD" = "BDT"
) {
  const dataset = INDUSTRY_DATASETS[industryKey] ?? INDUSTRY_DATASETS.universal;
  const rangeFactor =
    dateRange === "custom"
      ? Math.max(0.04, Math.min(3, customDays / 30))
      : RANGE_MULTIPLIER[dateRange];
  const catFactor = CATEGORY_MULTIPLIER[category];
  const factor = rangeFactor * catFactor;

  const revenue = Math.round(1845000 * factor);
  const cogs = Math.round(revenue * 0.61);
  const operatingExpenses = Math.round(299000 * factor);
  const grossProfit = revenue - cogs;
  const netProfit = Math.max(0, grossProfit - operatingExpenses);
  const totalOrders = Math.max(1, Math.round(418 * factor));
  const totalCustomers = Math.max(12, Math.round(1340 * catFactor));
  const totalProducts = Math.max(18, Math.round(186 * catFactor));
  const inventoryValue = Math.round(4260000 * catFactor);
  const lowStockCount = category === "all" ? dataset.stockAlerts.length + 7 : 3;
  const pendingOrders = Math.max(1, Math.round(14 * Math.min(1.5, factor)));
  const outstandingPayments = Math.round(186500 * Math.min(2, factor));
  const monthlyGrowth =
    category === "arabian" ? 18.4 : category === "niche" ? 14.9 : 12.6;

  const kpis: KpiMetric[] = [
    {
      id: "total-revenue",
      label: "Total Revenue",
      value: formatCurrency(revenue, currency),
      delta: "+12.6%",
      trend: "up",
      hint: "Earned sales net of returns (demo)",
    },
    {
      id: "total-expenses",
      label: "Total Expenses",
      value: formatCurrency(operatingExpenses, currency),
      delta: "+4.2%",
      trend: "neutral",
      hint: "Operating, ads, freight & logistics",
    },
    {
      id: "net-profit",
      label: "Net Profit",
      value: formatCurrency(netProfit, currency),
      delta: "+16.4%",
      trend: "up",
      hint: `${((netProfit / Math.max(1, revenue)) * 100).toFixed(1)}% net margin`,
    },
    {
      id: "gross-profit",
      label: "Gross Profit",
      value: formatCurrency(grossProfit, currency),
      delta: "+14.1%",
      trend: "up",
      hint: `${((grossProfit / Math.max(1, revenue)) * 100).toFixed(1)}% gross margin`,
    },
    {
      id: "total-orders",
      label: "Total Orders",
      value: totalOrders.toLocaleString(),
      delta: "+9.8%",
      trend: "up",
      hint: `AOV ${formatCurrency(Math.round(revenue / totalOrders), currency)}`,
    },
    {
      id: "total-customers",
      label: "Total Customers",
      value: totalCustomers.toLocaleString(),
      delta: "+13.1%",
      trend: "up",
      hint: "41.9% repeat buyers (demo)",
    },
    {
      id: "total-products",
      label: "Total Products",
      value: totalProducts.toLocaleString(),
      delta: "+6 SKUs",
      trend: "up",
      hint: "Active catalog SKUs",
    },
    {
      id: "inventory-value",
      label: "Total Inventory Value",
      value: formatCurrency(inventoryValue, currency),
      delta: "+5.4%",
      trend: "up",
      hint: "Weighted landed cost basis",
    },
    {
      id: "low-stock",
      label: "Low Stock Products",
      value: String(lowStockCount),
      delta: "Needs review",
      trend: "down",
      hint: "Below custom min threshold",
    },
    {
      id: "pending-orders",
      label: "Pending Orders",
      value: String(pendingOrders),
      delta: "Dispatch queue",
      trend: "neutral",
      hint: "Awaiting confirmation/packing",
    },
    {
      id: "outstanding-payments",
      label: "Outstanding Payments",
      value: formatCurrency(outstandingPayments, currency),
      delta: "-8.2%",
      trend: "up",
      hint: "Receivables across B2B/COD",
    },
    {
      id: "monthly-growth",
      label: "Monthly Growth",
      value: `+${monthlyGrowth.toFixed(1)}%`,
      delta: "MoM pace",
      trend: "up",
      hint: "Vs prior comparative period",
    },
  ];

  const revenueTrend = BASE_TREND.map((pt) => ({
    ...pt,
    revenue: Math.round(pt.revenue * catFactor),
    grossProfit: Math.round(pt.grossProfit * catFactor),
    netProfit: Math.round(pt.netProfit * catFactor),
    expenses: Math.round(pt.expenses * catFactor),
  }));

  const cashFlow = BASE_CASH_FLOW.map((pt) => ({
    ...pt,
    inflow: Math.round(pt.inflow * catFactor),
    outflow: Math.round(pt.outflow * catFactor),
  }));

  const expenseBreakdown: BreakdownPoint[] = [
    { name: dataset.expenseLeadLabel, value: Math.round(118000 * factor), share: 39 },
    { name: "Meta & Social Ads", value: Math.round(78000 * factor), share: 26 },
    { name: "Storefront & Staff", value: Math.round(64000 * factor), share: 22 },
    { name: "Packaging & Delivery", value: Math.round(39000 * factor), share: 13 },
  ];

  const [cat1, cat2, cat3, cat4, cat5] = dataset.categoryLabels;
  const salesByCategory: BreakdownPoint[] = [
    { name: cat1, value: Math.round(701100 * rangeFactor), share: 38 },
    { name: cat2, value: Math.round(498150 * rangeFactor), share: 27 },
    { name: cat3, value: Math.round(295200 * rangeFactor), share: 16 },
    { name: cat4, value: Math.round(221400 * rangeFactor), share: 12 },
    { name: cat5, value: Math.round(129150 * rangeFactor), share: 7 },
  ];

  const salesByBrand: BreakdownPoint[] = dataset.brands.map((b) => ({
    name: b.name,
    value: Math.round(b.baseValue * rangeFactor),
    share: b.share,
  }));

  const salesPerformance = [
    { channel: "Website", sales: Math.round(685000 * factor), orders: Math.max(1, Math.round(162 * factor)) },
    { channel: "Showroom", sales: Math.round(542000 * factor), orders: Math.max(1, Math.round(108 * factor)) },
    { channel: "Facebook Shop", sales: Math.round(398000 * factor), orders: Math.max(1, Math.round(96 * factor)) },
    { channel: "WhatsApp", sales: Math.round(220000 * factor), orders: Math.max(1, Math.round(52 * factor)) },
  ];

  const topProducts =
    category === "all"
      ? dataset.topProducts
      : dataset.topProducts.filter((p) => p.category === category);

  const recentOrders =
    category === "all"
      ? dataset.recentOrders
      : dataset.recentOrders.filter((o) => o.category === category);

  return {
    kpis,
    revenueTrend,
    cashFlow,
    customerGrowth: BASE_CUSTOMER_GROWTH,
    expenseBreakdown,
    salesByCategory,
    salesByBrand,
    salesPerformance,
    topProducts,
    recentOrders,
    stockAlerts: dataset.stockAlerts,
  };
}
