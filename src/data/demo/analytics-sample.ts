export interface AnalyticsPayload {
  analytics: {
    summary: {
      totalRevenue: number;
      totalCogs: number;
      grossProfit: number;
      totalExpenses: number;
      netProfit: number;
      salesGrowthPct: number;
      stockValuation: number;
      inventoryTurnover: number;
      totalOrders: number;
      totalCustomers: number;
      adSpend: number;
      adRevenue: number;
      adContribution: number;
    };
    trends: {
      month: string;
      revenue: number;
      grossProfit: number;
      netProfit: number;
      expenses: number;
      purchases: number;
      cashInflow: number;
      cashOutflow: number;
    }[];
    expenseAnalysis: { name: string; value: number }[];
    supplierPerformance: {
      id: string;
      name: string;
      leadTimeDays: number;
      rating: number;
      verificationStatus: string;
      purchaseReceipts: number;
      totalSpend: number;
    }[];
    customerGrowth: { month: string; newCustomers: number }[];
    channelBreakdown?: {
      channel: string;
      orders: number;
      revenue: number;
      cogs: number;
      grossProfit: number;
      aov: number;
      sharePct: number;
    }[];
    customerCohort?: {
      totalCustomers: number;
      repeatCustomers: number;
      newCustomers: number;
      repeatRatePct: number;
      avgLtv: number;
      avgOrderFrequency: number;
    };
    cashFlowForecast?: {
      netMonthlyVelocity: number;
      day30Projection: number;
      day60Projection: number;
      day90Projection: number;
      status: "surplus" | "balanced" | "burn_alert";
      burnRate: number;
    };
  };
  monthly: {
    current: {
      month: string;
      revenue: number;
      expenses: number;
      grossProfit: number;
      netProfit: number;
      orders: number;
      customers: number;
      inventoryPurchases: number;
      marketingSpend: number;
      cashInflow: number;
      cashOutflow: number;
      bestSellingBrand: string;
      bestSellingProduct: string;
    };
    momDeltas: {
      revenuePct: number;
      expensesPct: number;
      grossProfitPct: number;
      netProfitPct: number;
      ordersPct: number;
    };
  };
  stockAlerts: {
    productId: string;
    sku: string;
    name: string;
    onHand: number;
    minStock: number;
    unitsSoldWindow: number;
    avgDailyDemand: number;
    suggestedReorderQty: number;
    conditions: string[];
    earliestExpiry: string | null;
  }[];
  alertConfig: {
    overstockMultiplier: number;
    fastMovingWindowDays: number;
    fastMovingMinUnits: number;
    slowMovingWindowDays: number;
    expiryWarningDays: number;
    defaultLeadTimeDays: number;
    safetyStockDays: number;
  };
  perfume: {
    bestSellingPerfumes: {
      productId: string;
      sku: string;
      name: string;
      brand: string;
      volumeMl: string;
      unitsSold: number;
      revenue: number;
      profit: number;
    }[];
    mostProfitablePerfumes: { name: string; brand: string; profit: number; unitsSold: number }[];
    highestRevenueProducts: { name: string; brand: string; revenue: number }[];
    repeatPurchaseProducts: { name: string; orderCount: number; repeatCustomerCount: number }[];
    bestSellingBrands: { name: string; units: number; revenue: number }[];
    bestSellingVolumes: { name: string; units: number; revenue: number }[];
    fragranceFamilies: { name: string; units: number; revenue: number }[];
    customerPreferences: {
      topConcentrations: { name: string; units: number }[];
      topChannels: { channel: string; units: number }[];
    };
    slowMovingPerfumes: { sku: string; name: string; brand: string }[];
    seasonalTrends: { month: string; units: number; revenue: number }[];
  };
  dimensions: {
    categories: { id: string; name: string }[];
    brands: { id: string; name: string }[];
    products: { id: string; name: string; sku: string }[];
    suppliers: { id: string; name: string }[];
  };
}

export const SAMPLE_ANALYTICS_PAYLOAD: AnalyticsPayload = {
  analytics: {
    summary: {
      totalRevenue: 2845000,
      totalCogs: 1420000,
      grossProfit: 1425000,
      totalExpenses: 465000,
      netProfit: 960000,
      salesGrowthPct: 18.4,
      stockValuation: 4850000,
      inventoryTurnover: 4.8,
      totalOrders: 642,
      totalCustomers: 418,
      adSpend: 125000,
      adRevenue: 680000,
      adContribution: 5.4,
    },
    trends: [
      {
        month: "Jun 26",
        revenue: 1850000,
        grossProfit: 910000,
        netProfit: 610000,
        expenses: 300000,
        purchases: 1200000,
        cashInflow: 1650000,
        cashOutflow: 1450000,
      },
      {
        month: "Jul 26",
        revenue: 2050000,
        grossProfit: 1020000,
        netProfit: 680000,
        expenses: 340000,
        purchases: 1150000,
        cashInflow: 1920000,
        cashOutflow: 1380000,
      },
      {
        month: "Aug 26",
        revenue: 2240000,
        grossProfit: 1120000,
        netProfit: 740000,
        expenses: 380000,
        purchases: 1400000,
        cashInflow: 2100000,
        cashOutflow: 1650000,
      },
      {
        month: "Sep 26",
        revenue: 2420000,
        grossProfit: 1210000,
        netProfit: 810000,
        expenses: 400000,
        purchases: 950000,
        cashInflow: 2300000,
        cashOutflow: 1250000,
      },
      {
        month: "Oct 26",
        revenue: 2680000,
        grossProfit: 1340000,
        netProfit: 895000,
        expenses: 445000,
        purchases: 1300000,
        cashInflow: 2520000,
        cashOutflow: 1620000,
      },
      {
        month: "Nov 26",
        revenue: 2845000,
        grossProfit: 1425000,
        netProfit: 960000,
        expenses: 465000,
        purchases: 780000,
        cashInflow: 2750000,
        cashOutflow: 1380000,
      },
    ],
    expenseAnalysis: [
      { name: "Air Freight & Customs", value: 165000 },
      { name: "Digital Marketing & Ads", value: 125000 },
      { name: "Showroom Boutique Rent", value: 85000 },
      { name: "Staff Payroll & Incentives", value: 55000 },
      { name: "Luxury Packaging & Courier", value: 35000 },
    ],
    supplierPerformance: [
      {
        id: "sup-1",
        name: "Gulf Fragrance Hub Dubai",
        leadTimeDays: 7,
        rating: 4.9,
        verificationStatus: "verified",
        purchaseReceipts: 34,
        totalSpend: 2450000,
      },
      {
        id: "sup-2",
        name: "Lattafa Perfumes Ind. LLC Sharjah",
        leadTimeDays: 9,
        rating: 4.8,
        verificationStatus: "verified",
        purchaseReceipts: 28,
        totalSpend: 1980000,
      },
      {
        id: "sup-3",
        name: "Al Rasasi Parfums Riyadh KSA",
        leadTimeDays: 8,
        rating: 4.9,
        verificationStatus: "verified",
        purchaseReceipts: 19,
        totalSpend: 1420000,
      },
      {
        id: "sup-4",
        name: "Grasse Essences Lab France",
        leadTimeDays: 14,
        rating: 4.7,
        verificationStatus: "verified",
        purchaseReceipts: 12,
        totalSpend: 1150000,
      },
    ],
    customerGrowth: [
      { month: "Jun 26", newCustomers: 45 },
      { month: "Jul 26", newCustomers: 58 },
      { month: "Aug 26", newCustomers: 72 },
      { month: "Sep 26", newCustomers: 86 },
      { month: "Oct 26", newCustomers: 104 },
      { month: "Nov 26", newCustomers: 137 },
    ],
    channelBreakdown: [
      {
        channel: "Showroom",
        orders: 230,
        revenue: 1180000,
        cogs: 590000,
        grossProfit: 590000,
        aov: 5130,
        sharePct: 41.5,
      },
      {
        channel: "Website",
        orders: 185,
        revenue: 860000,
        cogs: 430000,
        grossProfit: 430000,
        aov: 4648,
        sharePct: 30.2,
      },
      {
        channel: "Facebook Shop",
        orders: 142,
        revenue: 545000,
        cogs: 272500,
        grossProfit: 272500,
        aov: 3838,
        sharePct: 19.2,
      },
      {
        channel: "WhatsApp",
        orders: 85,
        revenue: 260000,
        cogs: 127500,
        grossProfit: 132500,
        aov: 3058,
        sharePct: 9.1,
      },
    ],
    customerCohort: {
      totalCustomers: 418,
      repeatCustomers: 281,
      newCustomers: 137,
      repeatRatePct: 67.3,
      avgLtv: 12450,
      avgOrderFrequency: 2.8,
    },
    cashFlowForecast: {
      netMonthlyVelocity: 315000,
      day30Projection: 1275000,
      day60Projection: 1590000,
      day90Projection: 1905000,
      status: "surplus",
      burnRate: 155000,
    },
  },
  monthly: {
    current: {
      month: "2026-11",
      revenue: 2845000,
      expenses: 465000,
      grossProfit: 1425000,
      netProfit: 960000,
      orders: 642,
      customers: 418,
      inventoryPurchases: 780000,
      marketingSpend: 125000,
      cashInflow: 2750000,
      cashOutflow: 1380000,
      bestSellingBrand: "Lattafa Perfumes",
      bestSellingProduct: "Khamrah EDP 100ml",
    },
    momDeltas: {
      revenuePct: 18.4,
      expensesPct: 4.2,
      grossProfitPct: 21.6,
      netProfitPct: 28.5,
      ordersPct: 14.8,
    },
  },
  stockAlerts: [
    {
      productId: "prod-1",
      sku: "AUR-KHM-100",
      name: "Khamrah EDP 100ml (Gourmand Cinnamon Date Vanilla)",
      onHand: 8,
      minStock: 25,
      unitsSoldWindow: 64,
      avgDailyDemand: 2.1,
      suggestedReorderQty: 45,
      conditions: ["fast_moving", "reorder_required", "low_stock"],
      earliestExpiry: "2028-11-30",
    },
    {
      productId: "prod-2",
      sku: "AUR-CDNIM-105",
      name: "Club de Nuit Intense Man EDT 105ml (Birch Pineapple)",
      onHand: 12,
      minStock: 30,
      unitsSoldWindow: 58,
      avgDailyDemand: 1.9,
      suggestedReorderQty: 40,
      conditions: ["fast_moving", "reorder_required"],
      earliestExpiry: "2029-03-31",
    },
    {
      productId: "prod-3",
      sku: "AUR-HAW-100",
      name: "Hawas for Men EDP 100ml (Aquatic Plum Cinnamon)",
      onHand: 5,
      minStock: 20,
      unitsSoldWindow: 42,
      avgDailyDemand: 1.4,
      suggestedReorderQty: 35,
      conditions: ["fast_moving", "low_stock", "reorder_required"],
      earliestExpiry: "2028-09-30",
    },
    {
      productId: "prod-4",
      sku: "AUR-AOG-60",
      name: "Amber Oud Gold Edition Extrait 60ml (Melon Amber Musk)",
      onHand: 9,
      minStock: 22,
      unitsSoldWindow: 39,
      avgDailyDemand: 1.3,
      suggestedReorderQty: 30,
      conditions: ["fast_moving", "reorder_required"],
      earliestExpiry: "2028-12-31",
    },
    {
      productId: "prod-5",
      sku: "AUR-RO-50",
      name: "Vintage Royal Oud Cologne 50ml (Limited Traditional Release)",
      onHand: 18,
      minStock: 4,
      unitsSoldWindow: 1,
      avgDailyDemand: 0.03,
      suggestedReorderQty: 0,
      conditions: ["slow_moving", "overstocked"],
      earliestExpiry: "2027-04-15",
    },
    {
      productId: "prod-6",
      sku: "AUR-DR-100",
      name: "Desert Rose Traditional Mist 100ml (Light Spring Cologne)",
      onHand: 24,
      minStock: 5,
      unitsSoldWindow: 2,
      avgDailyDemand: 0.06,
      suggestedReorderQty: 0,
      conditions: ["slow_moving"],
      earliestExpiry: "2027-06-30",
    },
  ],
  alertConfig: {
    overstockMultiplier: 2.5,
    fastMovingWindowDays: 30,
    fastMovingMinUnits: 20,
    slowMovingWindowDays: 90,
    expiryWarningDays: 180,
    defaultLeadTimeDays: 14,
    safetyStockDays: 7,
  },
  perfume: {
    bestSellingPerfumes: [
      {
        productId: "prod-1",
        sku: "AUR-KHM-100",
        name: "Khamrah EDP 100ml",
        brand: "Lattafa Perfumes",
        volumeMl: "100ml",
        unitsSold: 64,
        revenue: 288000,
        profit: 147200,
      },
      {
        productId: "prod-2",
        sku: "AUR-CDNIM-105",
        name: "Club de Nuit Intense Man 105ml",
        brand: "Armaf Parfums",
        volumeMl: "105ml",
        unitsSold: 58,
        revenue: 278400,
        profit: 139200,
      },
      {
        productId: "prod-3",
        sku: "AUR-HAW-100",
        name: "Hawas for Men 100ml",
        brand: "Rasasi",
        volumeMl: "100ml",
        unitsSold: 42,
        revenue: 252000,
        profit: 126000,
      },
      {
        productId: "prod-4",
        sku: "AUR-AOG-60",
        name: "Amber Oud Gold Edition 60ml",
        brand: "Al Haramain",
        volumeMl: "60ml",
        unitsSold: 39,
        revenue: 241800,
        profit: 124800,
      },
      {
        productId: "prod-7",
        sku: "AUR-BAO-100",
        name: "Bade'e Al Oud (Oud for Glory) 100ml",
        brand: "Lattafa Perfumes",
        volumeMl: "100ml",
        unitsSold: 35,
        revenue: 147000,
        profit: 73500,
      },
    ],
    mostProfitablePerfumes: [
      { name: "Khamrah EDP 100ml", brand: "Lattafa Perfumes", profit: 147200, unitsSold: 64 },
      { name: "Club de Nuit Intense Man", brand: "Armaf Parfums", profit: 139200, unitsSold: 58 },
      { name: "Hawas for Men 100ml", brand: "Rasasi", profit: 126000, unitsSold: 42 },
      { name: "Amber Oud Gold 60ml", brand: "Al Haramain", profit: 124800, unitsSold: 39 },
      { name: "Baccarat Rouge 540 Extrait", brand: "Maison Francis Kurkdjian", profit: 98000, unitsSold: 7 },
    ],
    highestRevenueProducts: [
      { name: "Khamrah EDP 100ml", brand: "Lattafa Perfumes", revenue: 288000 },
      { name: "Club de Nuit Intense Man", brand: "Armaf Parfums", revenue: 278400 },
      { name: "Hawas for Men 100ml", brand: "Rasasi", revenue: 252000 },
      { name: "Amber Oud Gold 60ml", brand: "Al Haramain", revenue: 241800 },
    ],
    repeatPurchaseProducts: [
      { name: "Khamrah EDP 100ml", orderCount: 64, repeatCustomerCount: 44 },
      { name: "Club de Nuit Intense Man", orderCount: 58, repeatCustomerCount: 38 },
      { name: "Amber Oud Gold 60ml", orderCount: 39, repeatCustomerCount: 29 },
    ],
    bestSellingBrands: [
      { name: "Lattafa Perfumes", units: 142, revenue: 640000 },
      { name: "Armaf Parfums", units: 98, revenue: 470400 },
      { name: "Rasasi UAE", units: 76, revenue: 448000 },
      { name: "Al Haramain KSA", units: 65, revenue: 396500 },
      { name: "Maison Francis Kurkdjian", units: 14, revenue: 434000 },
    ],
    bestSellingVolumes: [
      { name: "100ml EDP", units: 285, revenue: 1420000 },
      { name: "105ml EDT", units: 98, revenue: 470400 },
      { name: "60ml Extrait", units: 65, revenue: 396500 },
      { name: "12ml Pure Attar Oil", units: 82, revenue: 164000 },
    ],
    fragranceFamilies: [
      { name: "Warm Spicy Gourmand", units: 165, revenue: 742500 },
      { name: "Fresh Smoky Woody", units: 138, revenue: 662400 },
      { name: "Aquatic Fruity Citrus", units: 94, revenue: 564000 },
      { name: "Rich Oriental Oud", units: 85, revenue: 510000 },
    ],
    customerPreferences: {
      topConcentrations: [
        { name: "Eau de Parfum (EDP)", units: 312 },
        { name: "Extrait de Parfum", units: 115 },
        { name: "Eau de Toilette (EDT)", units: 98 },
        { name: "Pure Attar / Dehn Al Oud", units: 82 },
      ],
      topChannels: [
        { channel: "Showroom (Banani)", units: 230 },
        { channel: "Website E-Commerce", units: 185 },
        { channel: "Facebook Direct Live", units: 142 },
        { channel: "WhatsApp VIP Line", units: 85 },
      ],
    },
    slowMovingPerfumes: [
      { sku: "AUR-RO-50", name: "Vintage Royal Oud Cologne 50ml", brand: "Aurora Heritage" },
      { sku: "AUR-DR-100", name: "Desert Rose Traditional Mist 100ml", brand: "Arabian Oasis" },
    ],
    seasonalTrends: [
      { month: "Jun 26", units: 380, revenue: 1850000 },
      { month: "Jul 26", units: 420, revenue: 2050000 },
      { month: "Aug 26", units: 465, revenue: 2240000 },
      { month: "Sep 26", units: 510, revenue: 2420000 },
      { month: "Oct 26", units: 575, revenue: 2680000 },
      { month: "Nov 26", units: 642, revenue: 2845000 },
    ],
  },
  dimensions: {
    categories: [
      { id: "cat-1", name: "Eau de Parfum (EDP)" },
      { id: "cat-2", name: "Extrait de Parfum" },
      { id: "cat-3", name: "Concentrated Attar Oil" },
      { id: "cat-4", name: "Bakhoor & Incense" },
    ],
    brands: [
      { id: "br-1", name: "Lattafa Perfumes" },
      { id: "br-2", name: "Armaf Parfums" },
      { id: "br-3", name: "Rasasi" },
      { id: "br-4", name: "Al Haramain" },
      { id: "br-5", name: "Maison Francis Kurkdjian" },
    ],
    products: [
      { id: "prod-1", sku: "AUR-KHM-100", name: "Khamrah EDP 100ml" },
      { id: "prod-2", sku: "AUR-CDNIM-105", name: "Club de Nuit Intense Man 105ml" },
      { id: "prod-3", sku: "AUR-HAW-100", name: "Hawas for Men 100ml" },
      { id: "prod-4", sku: "AUR-AOG-60", name: "Amber Oud Gold Edition 60ml" },
    ],
    suppliers: [
      { id: "sup-1", name: "Gulf Fragrance Hub Dubai" },
      { id: "sup-2", name: "Lattafa Perfumes Ind. LLC Sharjah" },
      { id: "sup-3", name: "Al Rasasi Parfums Riyadh KSA" },
      { id: "sup-4", name: "Grasse Essences Lab France" },
    ],
  },
};
