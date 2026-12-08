import { formatCurrency } from "@/lib/utils/format";

export interface ThermalReceiptItem {
  name: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  lineTotal: number;
}

export interface ThermalReceiptPayload {
  businessName: string;
  invoiceNumber: string;
  saleDate: string;
  customerName: string;
  channel: string;
  paymentMethod: string;
  paymentStatus: string;
  currency: "BDT" | "SAR" | "USD";
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  grandTotal: number;
  paidAmount: number;
  items: ThermalReceiptItem[];
  footerNote?: string;
}

function escapeHtml(input: string): string {
  return String(input ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Deterministic SVG barcode bars from an SKU/code string for visual & thermal tags */
function buildBarcodeSvg(code: string): string {
  const safe = (code || "AURORA").toUpperCase();
  const bars: string[] = [];
  let x = 4;
  for (let i = 0; i < safe.length; i++) {
    const ch = safe.charCodeAt(i);
    const w1 = (ch % 2) + 1;
    const g1 = ((ch >> 1) % 2) + 1;
    const w2 = ((ch >> 2) % 3) + 1;
    const g2 = ((ch >> 3) % 2) + 1;
    bars.push(`<rect x="${x}" y="0" width="${w1}" height="28" fill="#000"/>`);
    x += w1 + g1;
    bars.push(`<rect x="${x}" y="0" width="${w2}" height="28" fill="#000"/>`);
    x += w2 + g2;
  }
  const totalW = Math.max(80, x + 4);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW} 28" width="100%" height="28" preserveAspectRatio="none">${bars.join("")}</svg>`;
}

/** Opens a crisp 80mm monochrome POS thermal receipt ready for Epson/Xprinter thermal printers */
export function printThermalReceipt80mm(payload: ThermalReceiptPayload): boolean {
  if (typeof window === "undefined") return false;
  const win = window.open("", "_blank", "width=380,height=640");
  if (!win) return false;

  const due = Math.max(0, payload.grandTotal - payload.paidAmount);
  const fmt = (n: number) => formatCurrency(n, payload.currency);

  const itemsHtml = payload.items
    .map(
      (it) => `
      <div class="row item-name">${escapeHtml(it.name)}</div>
      <div class="row sub">
        <span>${escapeHtml(it.sku)} · ${it.quantity} × ${escapeHtml(fmt(it.unitPrice))}</span>
        <span>${escapeHtml(fmt(it.lineTotal))}</span>
      </div>`
    )
    .join("");

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Receipt ${escapeHtml(payload.invoiceNumber)}</title>
  <style>
    @page { size: 80mm auto; margin: 3mm; }
    * { box-sizing: border-box; }
    body {
      font-family: 'Courier New', Courier, monospace;
      width: 74mm;
      margin: 0 auto;
      padding: 6px 4px;
      color: #000;
      background: #fff;
      font-size: 11px;
      line-height: 1.38;
    }
    .center { text-align: center; }
    .bold { font-weight: 700; }
    .title { font-size: 14px; font-weight: 700; letter-spacing: 0.04em; }
    .hr { border-top: 1px dashed #000; margin: 7px 0; }
    .row { display: flex; justify-content: space-between; gap: 6px; }
    .item-name { font-weight: 700; margin-top: 4px; }
    .sub { font-size: 10px; color: #222; }
    .grand { font-size: 13px; font-weight: 700; margin-top: 4px; }
    .barcode { margin: 8px auto 2px; max-width: 56mm; }
    .no-print { margin-top: 12px; text-align: center; }
    .no-print button {
      padding: 6px 14px; font-size: 12px; font-weight: 700;
      background: #0f172a; color: #fff; border: 0; border-radius: 6px; cursor: pointer;
    }
    @media print { .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="center">
    <div class="title">${escapeHtml(payload.businessName.toUpperCase())}</div>
    <div class="sub">OFFICIAL POS RECEIPT (80MM)</div>
  </div>
  <div class="hr"></div>
  <div class="row"><span>Receipt #:</span><span class="bold">${escapeHtml(payload.invoiceNumber)}</span></div>
  <div class="row"><span>Date:</span><span>${escapeHtml(payload.saleDate)}</span></div>
  <div class="row"><span>Customer:</span><span>${escapeHtml(payload.customerName)}</span></div>
  <div class="row"><span>Channel:</span><span>${escapeHtml(payload.channel)} · ${escapeHtml(payload.paymentMethod)}</span></div>
  <div class="hr"></div>
  ${itemsHtml || '<div class="sub">Standard POS Checkout</div>'}
  <div class="hr"></div>
  <div class="row"><span>Subtotal</span><span>${escapeHtml(fmt(payload.subtotal))}</span></div>
  ${payload.discountTotal > 0 ? `<div class="row"><span>Discount</span><span>-${escapeHtml(fmt(payload.discountTotal))}</span></div>` : ""}
  ${payload.taxTotal > 0 ? `<div class="row"><span>Tax / VAT</span><span>${escapeHtml(fmt(payload.taxTotal))}</span></div>` : ""}
  <div class="row grand"><span>TOTAL</span><span>${escapeHtml(fmt(payload.grandTotal))}</span></div>
  <div class="row"><span>Paid (${escapeHtml(payload.paymentStatus.toUpperCase())})</span><span>${escapeHtml(fmt(payload.paidAmount))}</span></div>
  ${due > 0 ? `<div class="row bold"><span>BALANCE DUE</span><span>${escapeHtml(fmt(due))}</span></div>` : ""}
  <div class="hr"></div>
  <div class="center">
    <div class="barcode">${buildBarcodeSvg(payload.invoiceNumber)}</div>
    <div class="sub">${escapeHtml(payload.invoiceNumber)}</div>
    <div class="sub" style="margin-top:4px;">${escapeHtml(payload.footerNote || "Thank you for your business!")}</div>
  </div>
  <div class="no-print">
    <button onclick="window.print()">Print 80mm Receipt</button>
  </div>
  <script>window.addEventListener('load', () => setTimeout(() => window.print(), 250));</script>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
  return true;
}

export interface PriceTagItem {
  sku: string;
  barcode?: string | null;
  name: string;
  brand?: string;
  price: number;
  currency: "BDT" | "SAR" | "USD";
}

/** Opens a printable A4 / sticker grid of product barcode & retail price tags */
export function printBulkPriceTagSheet(
  businessName: string,
  tags: PriceTagItem[]
): boolean {
  if (typeof window === "undefined" || tags.length === 0) return false;
  const win = window.open("", "_blank", "width=840,height=720");
  if (!win) return false;

  const cardsHtml = tags
    .map((t) => {
      const code = t.barcode || t.sku;
      return `
      <div class="tag">
        <div class="biz">${escapeHtml(businessName)}</div>
        <div class="name">${escapeHtml(t.name)}</div>
        ${t.brand ? `<div class="brand">${escapeHtml(t.brand)}</div>` : ""}
        <div class="barcode">${buildBarcodeSvg(code)}</div>
        <div class="foot">
          <span class="sku">${escapeHtml(code)}</span>
          <span class="price">${escapeHtml(formatCurrency(t.price, t.currency))}</span>
        </div>
      </div>`;
    })
    .join("");

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Price Tags — ${escapeHtml(businessName)}</title>
  <style>
    @page { size: A4 portrait; margin: 10mm; }
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; margin: 0; padding: 14px; background: #fff; color: #0f172a; }
    .toolbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; padding-bottom: 10px; border-bottom: 1px solid #e2e8f0; }
    .toolbar button { padding: 8px 16px; border-radius: 999px; border: 0; background: #0f172a; color: #fff; font-weight: 600; font-size: 12px; cursor: pointer; }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
    .tag { border: 1px dashed #94a3b8; border-radius: 10px; padding: 10px 12px; break-inside: avoid; }
    .biz { font-size: 9px; text-transform: uppercase; letter-spacing: 0.1em; color: #64748b; font-weight: 700; }
    .name { font-size: 12px; font-weight: 700; margin-top: 3px; line-height: 1.25; height: 30px; overflow: hidden; }
    .brand { font-size: 10px; color: #475569; margin-top: 2px; }
    .barcode { margin: 8px 0 4px; }
    .foot { display: flex; justify-content: space-between; align-items: baseline; border-top: 1px solid #e2e8f0; padding-top: 5px; }
    .sku { font-family: monospace; font-size: 10px; color: #334155; }
    .price { font-size: 14px; font-weight: 800; color: #0f172a; }
    @media print { .toolbar { display: none; } body { padding: 0; } }
  </style>
</head>
<body>
  <div class="toolbar">
    <div><strong>${escapeHtml(businessName)}</strong> · ${tags.length} Printable Barcode &amp; Price Tags</div>
    <button onclick="window.print()">Print Sticker Sheet</button>
  </div>
  <div class="grid">${cardsHtml}</div>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
  return true;
}

/** Builds a clean WhatsApp click-to-chat URL for invoices & payment reminders */
export function buildWhatsAppInvoiceUrl(params: {
  phone?: string;
  businessName: string;
  customerName: string;
  invoiceNumber: string;
  totalAmount: number;
  paidAmount?: number;
  currency: "BDT" | "SAR" | "USD";
  dueDate?: string | null;
}): string {
  const fmt = (n: number) => formatCurrency(n, params.currency);
  const due =
    params.paidAmount !== undefined
      ? Math.max(0, params.totalAmount - params.paidAmount)
      : 0;

  const lines = [
    `Hello ${params.customerName},`,
    `Here is your invoice summary from *${params.businessName}*:`,
    `• Invoice: *${params.invoiceNumber}*`,
    `• Total: *${fmt(params.totalAmount)}*`,
  ];
  if (due > 0) {
    lines.push(`• Balance Due: *${fmt(due)}*`);
    if (params.dueDate) lines.push(`• Due Date: ${params.dueDate}`);
    lines.push(`Please reply once payment is settled. Thank you!`);
  } else {
    lines.push(`• Status: *PAID*`);
    lines.push(`Thank you for shopping with ${params.businessName}!`);
  }

  const digits = (params.phone || "").replace(/[^0-9]/g, "");
  const encoded = encodeURIComponent(lines.join("\n"));
  return digits
    ? `https://wa.me/${digits}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}
