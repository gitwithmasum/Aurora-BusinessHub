import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import {
  buildViewerExecutiveWorkbook,
  DEFAULT_VIEWER_POLICY,
  sanitizeRowsForViewer,
} from "@/lib/viewer/governance";

describe("Viewer Portal Governance, Privacy Masking & Executive Pack", () => {
  it("enforces Admin privacy masking for purchase costs and profit margins", () => {
    const sample = [
      {
        sku: "AUR-101",
        name: "Royal Oud 100ml",
        selling_price: 9500,
        purchase_cost: 4200,
        net_profit: 5300,
        margin_pct: 55.8,
      },
    ];

    const maskedBoth = sanitizeRowsForViewer(sample, {
      ...DEFAULT_VIEWER_POLICY,
      maskPurchaseCost: true,
      maskProfitMargins: true,
    });
    expect(maskedBoth[0]).toHaveProperty("selling_price", 9500);
    expect(maskedBoth[0]).not.toHaveProperty("purchase_cost");
    expect(maskedBoth[0]).not.toHaveProperty("net_profit");
    expect(maskedBoth[0]).not.toHaveProperty("margin_pct");

    const unmasked = sanitizeRowsForViewer(sample, {
      ...DEFAULT_VIEWER_POLICY,
      maskPurchaseCost: false,
      maskProfitMargins: false,
    });
    expect(unmasked[0]).toHaveProperty("purchase_cost", 4200);
    expect(unmasked[0]).toHaveProperty("net_profit", 5300);
  });

  it("builds a 6-sheet Executive Read-Only Workbook respecting privacy policy", () => {
    const { workbook, sheetNames } = buildViewerExecutiveWorkbook({
      organizationName: "Aurora Commerce",
      industryKey: "universal",
      policy: {
        ...DEFAULT_VIEWER_POLICY,
        maskPurchaseCost: true,
        maskProfitMargins: true,
      },
    });

    expect(sheetNames).toEqual([
      "01_Executive_KPIs",
      "02_Analytics_Trend",
      "03_Products_Catalog",
      "04_Inventory_Stock",
      "05_Sales_Summary",
      "06_Governance_Policy",
    ]);

    const productSheet = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      workbook.Sheets["03_Products_Catalog"]
    );
    expect(productSheet.length).toBeGreaterThan(0);
    expect(productSheet[0]).toHaveProperty("selling_price");
    expect(productSheet[0]).not.toHaveProperty("purchase_cost");
  });
});
