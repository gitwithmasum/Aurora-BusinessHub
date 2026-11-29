import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";

export function exportRowsToCsv<T extends object>(
  filename: string,
  rows: T[]
) {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const csv = XLSX.utils.sheet_to_csv(worksheet);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  triggerDownload(blob, filename.endsWith(".csv") ? filename : `${filename}.csv`);
}

export function exportRowsToExcel<T extends object>(
  filename: string,
  sheetName: string,
  rows: T[]
) {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 30));
  XLSX.writeFile(wb, filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`);
}

export async function parseSpreadsheetFile(file: File): Promise<{
  rows: Record<string, unknown>[];
  duplicates: string[];
}> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: "array" });
  const firstSheet = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, {
    defval: "",
  });

  const seen = new Set<string>();
  const duplicates: string[] = [];
  for (const row of rows) {
    const sku = String(row.sku ?? row.SKU ?? "").trim();
    if (!sku) continue;
    if (seen.has(sku.toUpperCase())) {
      duplicates.push(sku);
    } else {
      seen.add(sku.toUpperCase());
    }
  }
  return { rows, duplicates };
}

export function exportDocumentPdf(params: {
  title: string;
  subtitle?: string;
  businessName: string;
  businessAddress?: string;
  businessContact?: string;
  meta: { label: string; value: string }[];
  columns: string[];
  rows: (string | number)[][];
  totals?: { label: string; value: string }[];
  footerNote?: string;
  filename: string;
}) {
  const doc = new jsPDF();

  doc.setFontSize(16);
  doc.text(params.businessName || "Aurora BusinessHub", 14, 18);
  doc.setFontSize(9);
  doc.setTextColor(100);
  if (params.businessAddress) doc.text(params.businessAddress, 14, 24);
  if (params.businessContact) doc.text(params.businessContact, 14, 29);

  doc.setFontSize(14);
  doc.setTextColor(20);
  doc.text(params.title, 196, 18, { align: "right" });
  if (params.subtitle) {
    doc.setFontSize(9);
    doc.setTextColor(100);
    doc.text(params.subtitle, 196, 24, { align: "right" });
  }

  let y = 38;
  doc.setFontSize(9);
  doc.setTextColor(30);
  for (const item of params.meta) {
    doc.text(`${item.label}: ${item.value}`, 14, y);
    y += 5;
  }

  autoTable(doc, {
    startY: y + 3,
    head: [params.columns],
    body: params.rows,
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    headStyles: { fillColor: [17, 33, 45] },
  });

  const finalY =
    ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable
      ?.finalY ?? y + 30) + 8;

  let ty = finalY;
  if (params.totals) {
    doc.setFontSize(10);
    for (const t of params.totals) {
      doc.text(`${t.label}: ${t.value}`, 196, ty, { align: "right" });
      ty += 6;
    }
  }

  if (params.footerNote) {
    doc.setFontSize(8);
    doc.setTextColor(110);
    doc.text(params.footerNote, 14, ty + 6);
  }

  doc.save(
    params.filename.endsWith(".pdf") ? params.filename : `${params.filename}.pdf`
  );
}

export interface ExecutivePdfData {
  businessName?: string;
  organizationName?: string;
  generatedAt?: string;
  dateRangeText?: string;
  summary: {
    totalRevenue: number;
    totalCogs: number;
    grossProfit: number;
    grossMarginPct: number;
    totalExpenses: number;
    netProfit: number;
    stockValuation: number;
    inventoryTurnover: number;
    totalOrders: number;
    totalCustomers: number;
  };
  channels?: {
    channel: string;
    orders: number;
    revenue: number;
    grossProfit: number;
    aov: number;
    sharePct: number;
  }[];
  cohort?: {
    totalCustomers: number;
    repeatCustomers: number;
    repeatRatePct: number;
    avgLtv: number;
    avgOrderFrequency: number;
  };
  expenses?: { name: string; value: number }[];
  stockAlerts?: {
    sku: string;
    name: string;
    onHand: number;
    conditions: string[];
    suggestedReorderQty: number;
  }[];
  forecast?: {
    day30Projection: number;
    day60Projection: number;
    day90Projection: number;
    status: string;
  };
}

export function exportExecutiveAnalyticsPdf(
  data: ExecutivePdfData,
  filename = "Aurora_Executive_Analytics_Report.pdf"
) {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();

  // Premium Header Banner
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 28, "F");

  // Gold accent strip
  doc.setFillColor(245, 186, 75); // amber gold
  doc.rect(0, 27, pageWidth, 1.5, "F");

  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(245, 186, 75);
  doc.text(data.businessName || "AURORA BUSINESS HUB", 14, 12);

  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(226, 232, 240);
  doc.text("EXECUTIVE BUSINESS INTELLIGENCE & ANALYTICS REPORT", 14, 18);

  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  const metaText = `Org: ${data.organizationName || "Aurora Luxury Fragrance"}  |  Generated: ${
    data.generatedAt || new Date().toLocaleString()
  }  |  Period: ${data.dateRangeText || "All Time"}`;
  doc.text(metaText, 14, 24);

  let curY = 36;

  // 1. Executive Summary Table
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text("1. Executive Financial & Inventory Performance", 14, curY);

  autoTable(doc, {
    startY: curY + 2,
    head: [["Metric", "Value", "Metric", "Value"]],
    body: [
      [
        "Total Revenue",
        `BDT ${Number(data.summary.totalRevenue || 0).toLocaleString()}`,
        "Stock Valuation",
        `BDT ${Number(data.summary.stockValuation || 0).toLocaleString()}`,
      ],
      [
        "Gross Profit",
        `BDT ${Number(data.summary.grossProfit || 0).toLocaleString()} (${data.summary.grossMarginPct}%)`,
        "Inventory Turnover",
        `${data.summary.inventoryTurnover}x`,
      ],
      [
        "Total Expenses",
        `BDT ${Number(data.summary.totalExpenses || 0).toLocaleString()}`,
        "Completed Orders",
        `${data.summary.totalOrders}`,
      ],
      [
        "Net Operating Profit",
        `BDT ${Number(data.summary.netProfit || 0).toLocaleString()}`,
        "Total CRM Customers",
        `${data.summary.totalCustomers}`,
      ],
    ],
    styles: { fontSize: 8.5, cellPadding: 2.2 },
    headStyles: { fillColor: [15, 23, 42], textColor: [245, 186, 75] },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });

  curY = ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? curY + 30) + 7;

  // 2. Omnichannel Matrix
  if (data.channels && data.channels.length > 0) {
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text("2. Omnichannel Profitability Matrix", 14, curY);

    autoTable(doc, {
      startY: curY + 2,
      head: [["Sales Channel", "Orders", "Revenue (BDT)", "Gross Margin", "AOV (BDT)", "Share"]],
      body: data.channels.map((ch) => [
        ch.channel,
        String(ch.orders),
        Number(ch.revenue).toLocaleString(),
        Number(ch.grossProfit).toLocaleString(),
        Number(ch.aov).toLocaleString(),
        `${ch.sharePct}%`,
      ]),
      styles: { fontSize: 8.5, cellPadding: 2.2 },
      headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255] },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });

    curY = ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? curY + 30) + 7;
  }

  // 3. Customer Retention & 30/60/90 Runway (Two Columns or Stacked)
  if (data.cohort) {
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text("3. Customer Cohort & Repeat Retention Rate", 14, curY);

    autoTable(doc, {
      startY: curY + 2,
      head: [["Total CRM", "Repeat Buyers", "Retention Rate", "Avg Orders/Repeat", "Estimated LTV"]],
      body: [
        [
          String(data.cohort.totalCustomers),
          String(data.cohort.repeatCustomers),
          `${data.cohort.repeatRatePct}%`,
          `${data.cohort.avgOrderFrequency}x`,
          `BDT ${Number(data.cohort.avgLtv).toLocaleString()}`,
        ],
      ],
      styles: { fontSize: 8.5, cellPadding: 2.2 },
      headStyles: { fillColor: [16, 185, 129], textColor: [255, 255, 255] },
    });

    curY = ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? curY + 20) + 7;
  }

  // 4. Predictive Cash Runway Forecast
  if (data.forecast) {
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text("4. 30 / 60 / 90 Days Predictive Cash Flow & Runway Forecast", 14, curY);

    autoTable(doc, {
      startY: curY + 2,
      head: [["Projection Horizon", "Estimated Net Position (BDT)", "Runway Assessment"]],
      body: [
        ["30 Days Forward", Number(data.forecast.day30Projection).toLocaleString(), data.forecast.status.toUpperCase()],
        ["60 Days Forward", Number(data.forecast.day60Projection).toLocaleString(), data.forecast.status.toUpperCase()],
        ["90 Days Forward", Number(data.forecast.day90Projection).toLocaleString(), data.forecast.status.toUpperCase()],
      ],
      styles: { fontSize: 8.5, cellPadding: 2.2 },
      headStyles: { fillColor: [56, 189, 248], textColor: [15, 23, 42] },
    });

    curY = ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? curY + 20) + 7;
  }

  // 5. Stock Alert & Liquidation Radar (if space permits or page break)
  if (data.stockAlerts && data.stockAlerts.length > 0) {
    if (curY > 230) {
      doc.addPage();
      curY = 20;
    }

    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text("5. Stock Alerts & Reorder Radar", 14, curY);

    autoTable(doc, {
      startY: curY + 2,
      head: [["SKU", "Product Name", "On Hand", "Triggered Conditions", "Suggested Reorder"]],
      body: data.stockAlerts.slice(0, 8).map((a) => [
        a.sku,
        a.name,
        String(a.onHand),
        a.conditions.join(", "),
        a.suggestedReorderQty > 0 ? `+${a.suggestedReorderQty}` : "None",
      ]),
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [245, 158, 11], textColor: [15, 23, 42] },
    });

    curY = ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? curY + 30) + 7;
  }

  // Footer note
  const pageHeight = doc.internal.pageSize.getHeight();
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    "CONFIDENTIAL & PROPRIETARY — Generated automatically by Aurora BusinessHub Executive Engine.",
    14,
    pageHeight - 8
  );

  doc.save(filename.endsWith(".pdf") ? filename : `${filename}.pdf`);
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
