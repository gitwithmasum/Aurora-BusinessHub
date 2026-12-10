import * as XLSX from "xlsx";
import { ALL_NAV_ITEMS } from "@/config/navigation";
import { getFilteredExecutiveSnapshot } from "@/data/demo/executive-dashboard";
import { getFinanceGrowthSampleForIndustry, buildPreviewAiBrief } from "@/data/demo/finance-growth-sample";
import {
  getAnalyticsSampleForIndustry,
  getCategoriesBrandsSampleForIndustry,
  getInventorySampleForIndustry,
  getProductsSampleForIndustry,
} from "@/data/demo/industry-profiles";
import { getSalesCrmSampleForIndustry } from "@/data/demo/sales-crm-sample";
import { getSupplyLogisticsSampleForIndustry } from "@/data/demo/supply-logistics-sample";
import type { IndustryProfileKey } from "@/context/WorkspaceContext";

export interface FullBackupTables {
  organizations?: Record<string, unknown>[];
  workspaces?: Record<string, unknown>[];
  organization_members?: Record<string, unknown>[];
  business_settings?: Record<string, unknown>[];
  business_categories?: Record<string, unknown>[];
  custom_product_attributes?: Record<string, unknown>[];
  brands?: Record<string, unknown>[];
  products?: Record<string, unknown>[];
  warehouses?: Record<string, unknown>[];
  inventory?: Record<string, unknown>[];
  inventory_movements?: Record<string, unknown>[];
  suppliers?: Record<string, unknown>[];
  customers?: Record<string, unknown>[];
  sales?: Record<string, unknown>[];
  sale_items?: Record<string, unknown>[];
  sales_returns?: Record<string, unknown>[];
  invoices?: Record<string, unknown>[];
  invoice_items?: Record<string, unknown>[];
  purchase_orders?: Record<string, unknown>[];
  purchase_order_items?: Record<string, unknown>[];
  purchases?: Record<string, unknown>[];
  financial_accounts?: Record<string, unknown>[];
  financial_transactions?: Record<string, unknown>[];
  expenses?: Record<string, unknown>[];
  tax_configurations?: Record<string, unknown>[];
  import_scenarios?: Record<string, unknown>[];
  shipments?: Record<string, unknown>[];
  marketing_campaigns?: Record<string, unknown>[];
  marketing_metrics?: Record<string, unknown>[];
  stock_alert_settings?: Record<string, unknown>[];
  ai_action_proposals?: Record<string, unknown>[];
  activity_logs?: Record<string, unknown>[];
  [key: string]: Record<string, unknown>[] | undefined;
}

export interface FullBackupPayload {
  version: string;
  mode: "live" | "preview";
  exportedAt: string;
  organizationId: string;
  organizationName: string;
  exportedBy: string;
  moduleCount: number;
  tables: FullBackupTables;
  moduleSheets?: Record<string, Record<string, unknown>[]>;
}

export interface EncryptedBackupEnvelope {
  format: "AURORA_ENCRYPTED_BACKUP_V1";
  algorithm: "AES-256-GCM";
  createdAt: string;
  organizationId: string;
  organizationName: string;
  mode: "live" | "preview";
  moduleCount: number;
  recordCount: number;
  tableCounts: Record<string, number>;
  checksumSha256: string;
  iv: string;
  ciphertext: string;
}

export interface SidebarExcelSheetSpec {
  navId: string;
  sheetName: string;
  label: string;
  rows: Record<string, unknown>[];
}

export const SIDEBAR_EXCEL_MODULES: {
  navId: string;
  sheetName: string;
  label: string;
}[] = [
  { navId: "overview", sheetName: "01_Overview", label: "Overview" },
  { navId: "analytics", sheetName: "02_Analytics", label: "Analytics" },
  { navId: "inventory", sheetName: "03_Inventory", label: "Inventory" },
  { navId: "products", sheetName: "04_Products", label: "Products" },
  { navId: "categories-brands", sheetName: "05_Categories_Brands", label: "Categories & Brands" },
  { navId: "sales", sheetName: "06_Sales", label: "Sales" },
  { navId: "orders", sheetName: "07_Orders", label: "Orders" },
  { navId: "customers", sheetName: "08_Customers", label: "Customers" },
  { navId: "suppliers", sheetName: "09_Suppliers", label: "Suppliers" },
  { navId: "purchases", sheetName: "10_Purchases", label: "Purchases" },
  { navId: "import-management", sheetName: "11_Import_Management", label: "Import Management" },
  { navId: "shipping-logistics", sheetName: "12_Shipping_Logistics", label: "Shipping & Logistics" },
  { navId: "finance", sheetName: "13_Finance", label: "Finance" },
  { navId: "expenses", sheetName: "14_Expenses", label: "Expenses" },
  { navId: "marketing-ads", sheetName: "15_Marketing_Ads", label: "Marketing & Ads" },
  { navId: "reports", sheetName: "16_Reports", label: "Reports" },
  { navId: "ai-assistant", sheetName: "17_AI_Assistant", label: "AI Business Assistant" },
  { navId: "settings", sheetName: "18_Settings", label: "Settings" },
];

export const RECOVERY_KEY_HEADER = "AURORA-RECOVERY-KEY-V1";

function toBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(bytes).toString("base64");
  }
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64(b64: string): Uint8Array {
  if (typeof Buffer !== "undefined") {
    return new Uint8Array(Buffer.from(b64, "base64"));
  }
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", data);
  return toHex(new Uint8Array(digest));
}

export function generateRecoveryKeyBase64(): string {
  const raw = new Uint8Array(32);
  globalThis.crypto.getRandomValues(raw);
  return toBase64(raw);
}

export function formatRecoveryKeyFile(keyBase64: string, organizationName: string): string {
  const fingerprint = keyBase64.slice(0, 12);
  return [
    RECOVERY_KEY_HEADER,
    `ORGANIZATION=${organizationName}`,
    `CREATED_AT=${new Date().toISOString()}`,
    `FINGERPRINT=${fingerprint}`,
    `KEY=${keyBase64}`,
    "",
  ].join("\n");
}

export function parseRecoveryKeyFile(fileText: string): string | null {
  const trimmed = fileText.trim();
  if (!trimmed) return null;
  const keyLine = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find((l) => l.startsWith("KEY="));
  const candidate = keyLine ? keyLine.slice(4).trim() : trimmed;
  try {
    const bytes = fromBase64(candidate);
    if (bytes.length !== 32) return null;
    return candidate;
  } catch {
    return null;
  }
}

export function getRecoveryKeyFingerprint(keyBase64: string): string {
  const clean = keyBase64.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  return `${clean.slice(0, 4)}-${clean.slice(4, 8)}-${clean.slice(8, 12)}`;
}

async function importAesKey(keyBase64: string): Promise<CryptoKey> {
  const raw = fromBase64(keyBase64);
  if (raw.length !== 32) {
    throw new Error("Invalid recovery key length (expected 256-bit key).");
  }
  const keyBytes = new Uint8Array(raw.byteLength);
  keyBytes.set(raw);
  return globalThis.crypto.subtle.importKey(
    "raw",
    keyBytes.buffer,
    { name: "AES-GCM" },
    false,
    ["encrypt", "decrypt"]
  );
}

export function countBackupRecords(tables: FullBackupTables): {
  total: number;
  tableCounts: Record<string, number>;
} {
  const tableCounts: Record<string, number> = {};
  let total = 0;
  for (const [k, v] of Object.entries(tables)) {
    const count = Array.isArray(v) ? v.length : 0;
    tableCounts[k] = count;
    total += count;
  }
  return { total, tableCounts };
}

export async function encryptBackupPayload(
  payload: FullBackupPayload,
  keyBase64: string
): Promise<EncryptedBackupEnvelope> {
  const plaintext = JSON.stringify(payload);
  const checksumSha256 = await sha256Hex(plaintext);
  const iv = new Uint8Array(12);
  globalThis.crypto.getRandomValues(iv);

  const key = await importAesKey(keyBase64);
  const encryptedBuf = await globalThis.crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(plaintext)
  );

  const { total, tableCounts } = countBackupRecords(payload.tables);

  return {
    format: "AURORA_ENCRYPTED_BACKUP_V1",
    algorithm: "AES-256-GCM",
    createdAt: payload.exportedAt,
    organizationId: payload.organizationId,
    organizationName: payload.organizationName,
    mode: payload.mode,
    moduleCount: SIDEBAR_EXCEL_MODULES.length,
    recordCount: total,
    tableCounts,
    checksumSha256,
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(encryptedBuf)),
  };
}

export async function decryptBackupEnvelope(
  envelope: EncryptedBackupEnvelope,
  keyBase64: string
): Promise<FullBackupPayload> {
  if (envelope.format !== "AURORA_ENCRYPTED_BACKUP_V1") {
    throw new Error("Unsupported encrypted backup format.");
  }
  const key = await importAesKey(keyBase64);
  const iv = fromBase64(envelope.iv);
  const ivBytes = new Uint8Array(iv.byteLength);
  ivBytes.set(iv);
  const cipher = fromBase64(envelope.ciphertext);
  const cipherBytes = new Uint8Array(cipher.byteLength);
  cipherBytes.set(cipher);

  let decryptedBuf: ArrayBuffer;
  try {
    decryptedBuf = await globalThis.crypto.subtle.decrypt(
      { name: "AES-GCM", iv: ivBytes },
      key,
      cipherBytes
    );
  } catch {
    throw new Error(
      "Decryption failed — please provide the matching Backup Recovery Key (.key) file."
    );
  }

  const plaintext = new TextDecoder().decode(decryptedBuf);
  const actualChecksum = await sha256Hex(plaintext);
  if (envelope.checksumSha256 && actualChecksum !== envelope.checksumSha256) {
    throw new Error("Backup integrity check failed (SHA-256 checksum mismatch).");
  }

  return JSON.parse(plaintext) as FullBackupPayload;
}

export async function parseAndVerifyBackupFile(
  fileText: string,
  recoveryKeyBase64?: string | null
): Promise<{
  encrypted: boolean;
  verified: boolean;
  checksumSha256: string;
  payload: FullBackupPayload;
  recordCount: number;
  tableCount: number;
}> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(fileText);
  } catch {
    throw new Error("Invalid backup file. Expected an encrypted .aurora.enc or .json backup.");
  }

  const obj = parsed as Record<string, unknown>;
  if (obj?.format === "AURORA_ENCRYPTED_BACKUP_V1") {
    if (!recoveryKeyBase64) {
      throw new Error("This backup is AES-256 encrypted. Provide the Recovery Key (.key) file.");
    }
    const env = obj as unknown as EncryptedBackupEnvelope;
    const payload = await decryptBackupEnvelope(env, recoveryKeyBase64);
    const { total, tableCounts } = countBackupRecords(payload.tables ?? {});
    return {
      encrypted: true,
      verified: true,
      checksumSha256: env.checksumSha256,
      payload,
      recordCount: total,
      tableCount: Object.keys(tableCounts).filter((k) => tableCounts[k] > 0).length,
    };
  }

  const rawPayload = (obj?.backup ?? obj) as FullBackupPayload;
  if (!rawPayload || typeof rawPayload !== "object" || !rawPayload.tables) {
    throw new Error("Backup file does not contain valid Aurora BusinessHub tables.");
  }

  const checksumSha256 = await sha256Hex(JSON.stringify(rawPayload));
  const { total, tableCounts } = countBackupRecords(rawPayload.tables);
  return {
    encrypted: false,
    verified: true,
    checksumSha256,
    payload: rawPayload,
    recordCount: total,
    tableCount: Object.keys(tableCounts).filter((k) => tableCounts[k] > 0).length,
  };
}

function cleanImportedRow(row: Record<string, unknown>): Record<string, unknown> {
  const cleaned: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(row)) {
    if (key === "record_type" || key === "section") continue;
    if (val === "") continue;
    if (typeof val === "string") {
      const trimmed = val.trim();
      if (
        (trimmed.startsWith("{") && trimmed.endsWith("}")) ||
        (trimmed.startsWith("[") && trimmed.endsWith("]"))
      ) {
        try {
          cleaned[key] = JSON.parse(trimmed);
          continue;
        } catch {
          // keep as string
        }
      }
      cleaned[key] = trimmed;
    } else {
      cleaned[key] = val;
    }
  }
  return cleaned;
}

function detectTableForSheetRow(
  sheetName: string,
  row: Record<string, unknown>
): keyof FullBackupTables | null {
  const s = sheetName.toLowerCase().replace(/[^a-z0-9]/g, "");
  const recType = String(row.record_type ?? row.section ?? "").toLowerCase();

  // 1. Exact Aurora 18-module sheet routing
  if (s.includes("summaryindex")) return null;
  if (s.includes("categoriesbrands") || s.includes("category")) {
    if (recType.includes("brand")) return "brands";
    if (recType.includes("attribute")) return "custom_product_attributes";
    return "business_categories";
  }
  if (s.includes("inventory")) {
    if (recType.includes("warehouse")) return "warehouses";
    if (recType.includes("movement")) return "inventory_movements";
    return "inventory";
  }
  if (s.includes("product")) return "products";
  if (s.includes("customer")) return "customers";
  if (s.includes("supplier")) return "suppliers";
  if (s.includes("expense")) return "expenses";
  if (s.includes("brand")) return "brands";
  if (s.includes("warehouse")) return "warehouses";
  if (s.includes("sales")) {
    if (recType.includes("return")) return "sales_returns";
    if (recType.includes("item")) return "sale_items";
    return "sales";
  }
  if (s.includes("order") || s.includes("invoice")) {
    if (recType.includes("item")) return "invoice_items";
    return "invoices";
  }
  if (s.includes("purchase")) {
    if (recType.includes("item")) return "purchase_order_items";
    if (recType.includes("received")) return "purchases";
    return "purchase_orders";
  }
  if (s.includes("import")) {
    if (recType.includes("tax") || recType.includes("customs") || recType.includes("vat")) {
      return "tax_configurations";
    }
    return "import_scenarios";
  }
  if (s.includes("shipping") || s.includes("logistics")) return "shipments";
  if (s.includes("finance")) {
    if (recType.includes("transaction") || recType.includes("ledger")) {
      return "financial_transactions";
    }
    return "financial_accounts";
  }
  if (s.includes("marketing") || s.includes("ads")) {
    if (recType.includes("metric")) return "marketing_metrics";
    return "marketing_campaigns";
  }
  if (s.includes("aiassistant") || s.includes("proposal")) return "ai_action_proposals";
  if (s.includes("setting")) {
    if (recType.includes("business")) return "business_settings";
    if (recType.includes("workspace")) return "workspaces";
    return null;
  }

  // 2. Generic spreadsheet auto-detection by column headers
  const keys = new Set(Object.keys(row).map((k) => k.toLowerCase()));
  if (keys.has("sku") || keys.has("selling_price") || keys.has("purchase_cost")) return "products";
  if (keys.has("customer_code") || (keys.has("full_name") && (keys.has("phone") || keys.has("email")))) {
    return "customers";
  }
  if (keys.has("supplier_code") || keys.has("lead_time_days")) return "suppliers";
  if (keys.has("hs_code") || keys.has("customs_duty_pct")) return "tax_configurations";
  if (keys.has("expense_date") || (keys.has("amount") && keys.has("category"))) return "expenses";
  if (keys.has("account_type") && keys.has("balance")) return "financial_accounts";
  if (keys.has("po_number")) return "purchase_orders";
  if (keys.has("invoice_number")) return "invoices";
  if (keys.has("sale_number")) return "sales";
  if (keys.has("warehouse_id") && keys.has("quantity_on_hand")) return "inventory";
  if (keys.has("name") && keys.has("slug")) return "business_categories";

  return "products";
}

export async function parseWorkbookToBackupPayload(
  buffer: ArrayBuffer,
  fileName: string
): Promise<{
  format: "excel" | "csv";
  encrypted: false;
  verified: true;
  checksumSha256: string;
  payload: FullBackupPayload;
  recordCount: number;
  tableCount: number;
  sheetCount: number;
  detectedTables: string[];
}> {
  const wb = XLSX.read(buffer, { type: "array" });
  if (!wb.SheetNames || wb.SheetNames.length === 0) {
    throw new Error("The uploaded spreadsheet contains no readable worksheets.");
  }

  const tables: FullBackupTables = {};
  let orgName = "Imported Spreadsheet";

  for (const sheetName of wb.SheetNames) {
    const ws = wb.Sheets[sheetName];
    if (!ws) continue;
    const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: "" });
    if (rawRows.length === 0) continue;

    if (sheetName.toLowerCase().includes("summary_index")) {
      const firstOrg = String(rawRows[0]?.organization ?? "").trim();
      if (firstOrg) orgName = firstOrg;
      continue;
    }

    for (const row of rawRows) {
      if (String(row.status ?? "").toLowerCase() === "no records yet") continue;
      const targetTable = detectTableForSheetRow(sheetName, row);
      if (!targetTable) continue;
      const cleaned = cleanImportedRow(row);
      if (Object.keys(cleaned).length === 0) continue;
      if (!tables[targetTable]) tables[targetTable] = [];
      tables[targetTable]!.push(cleaned);
    }
  }

  const { total, tableCounts } = countBackupRecords(tables);
  const detectedTables = Object.keys(tableCounts).filter((k) => tableCounts[k] > 0);
  if (total === 0) {
    throw new Error(
      "No restorable records were found in the uploaded spreadsheet. Make sure at least one worksheet has data rows."
    );
  }

  const payload: FullBackupPayload = {
    version: "2.0",
    mode: "live",
    exportedAt: new Date().toISOString(),
    organizationId: "",
    organizationName: orgName,
    exportedBy: fileName,
    moduleCount: Math.max(detectedTables.length, wb.SheetNames.length),
    tables,
  };

  const checksumSha256 = await sha256Hex(JSON.stringify(payload));
  const ext = fileName.toLowerCase();
  const format: "excel" | "csv" = ext.endsWith(".csv") || ext.endsWith(".tsv") ? "csv" : "excel";

  return {
    format,
    encrypted: false,
    verified: true,
    checksumSha256,
    payload,
    recordCount: total,
    tableCount: detectedTables.length,
    sheetCount: wb.SheetNames.length,
    detectedTables,
  };
}

export async function parseAnyRestoreFile(
  input: { name: string; arrayBuffer: ArrayBuffer },
  recoveryKeyBase64?: string | null
): Promise<{
  format: "encrypted" | "json" | "excel" | "csv";
  encrypted: boolean;
  verified: boolean;
  checksumSha256: string;
  payload: FullBackupPayload;
  recordCount: number;
  tableCount: number;
  sheetCount?: number;
  detectedTables: string[];
}> {
  const lower = input.name.toLowerCase();
  const bytes = new Uint8Array(input.arrayBuffer);
  const isZipExcel = bytes.length >= 2 && bytes[0] === 0x50 && bytes[1] === 0x4b; // PK (.xlsx/.ods)
  const isOleExcel = bytes.length >= 4 && bytes[0] === 0xd0 && bytes[1] === 0xcf; // OLE2 (.xls)

  if (
    isZipExcel ||
    isOleExcel ||
    lower.endsWith(".xlsx") ||
    lower.endsWith(".xls") ||
    lower.endsWith(".xlsm") ||
    lower.endsWith(".xlsb") ||
    lower.endsWith(".ods") ||
    lower.endsWith(".csv") ||
    lower.endsWith(".tsv")
  ) {
    return parseWorkbookToBackupPayload(input.arrayBuffer, input.name);
  }

  // Try JSON / Encrypted text first
  const text = new TextDecoder().decode(bytes);
  try {
    const parsed = await parseAndVerifyBackupFile(text, recoveryKeyBase64);
    const { tableCounts } = countBackupRecords(parsed.payload.tables ?? {});
    const detectedTables = Object.keys(tableCounts).filter((k) => tableCounts[k] > 0);
    return {
      format: parsed.encrypted ? "encrypted" : "json",
      ...parsed,
      detectedTables,
    };
  } catch (jsonErr) {
    // If it was an encrypted backup with wrong/missing key, surface that exact error
    if (
      jsonErr instanceof Error &&
      (jsonErr.message.includes("AES-256") ||
        jsonErr.message.includes("Decryption failed") ||
        jsonErr.message.includes("checksum"))
    ) {
      throw jsonErr;
    }

    // Fallback: try parsing any other tabular file via SheetJS (e.g. .txt, .dat, custom extension)
    try {
      return await parseWorkbookToBackupPayload(input.arrayBuffer, input.name);
    } catch {
      throw new Error(
        "Could not parse this file. Upload an Excel (.xlsx / .xls), CSV (.csv), Encrypted Backup (.aurora.enc), or JSON (.json) file."
      );
    }
  }
}

function flattenValue(value: unknown): string | number | boolean {
  if (value === null || value === undefined) return "";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return value;
  }
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function normalizeRows(
  rows: Record<string, unknown>[] | undefined,
  moduleLabel: string,
  exportedAt: string
): Record<string, string | number | boolean>[] {
  if (!rows || rows.length === 0) {
    return [
      {
        module: moduleLabel,
        status: "No records yet",
        exported_at: exportedAt,
      },
    ];
  }
  return rows.map((row) => {
    const flat: Record<string, string | number | boolean> = {};
    for (const [k, v] of Object.entries(row)) {
      flat[k] = flattenValue(v);
    }
    return flat;
  });
}

export function buildPreviewFullBackupPayload(params: {
  industryKey: IndustryProfileKey;
  workspaceName: string;
  exportedBy?: string;
}): FullBackupPayload {
  const exportedAt = new Date().toISOString();
  const exec = getFilteredExecutiveSnapshot(
    "last_30_days",
    "all",
    undefined,
    params.industryKey
  );
  const analytics = getAnalyticsSampleForIndustry(params.industryKey);
  const inventory = getInventorySampleForIndustry(params.industryKey);
  const products = getProductsSampleForIndustry(params.industryKey);
  const catBrands = getCategoriesBrandsSampleForIndustry(params.industryKey);
  const salesCrm = getSalesCrmSampleForIndustry(params.industryKey);
  const supply = getSupplyLogisticsSampleForIndustry(params.industryKey);
  const finance = getFinanceGrowthSampleForIndustry(params.industryKey);
  const aiBrief = buildPreviewAiBrief("Executive business summary", finance, "BDT");

  const tables: FullBackupTables = {
    organizations: [
      {
        id: `preview-${params.industryKey}`,
        name: params.workspaceName,
        industry: params.industryKey,
        mode: "Preview Workspace",
        exported_at: exportedAt,
      },
    ],
    business_settings: [
      {
        organization_name: params.workspaceName,
        industry_profile: params.industryKey,
        currency: "BDT",
        timezone: "Asia/Dhaka",
        inventory_model: "weighted_average",
        vat_registered: true,
        default_sales_tax_pct: 15,
      },
    ],
    business_categories: catBrands.categories.map((c) => ({ ...c })),
    custom_product_attributes: catBrands.attributes.map((a) => ({ ...a })),
    brands: catBrands.brands.map((b) => ({ ...b })),
    products: products.products.map((p) => ({ ...p })),
    warehouses: inventory.warehouses.map((w) => ({ ...w })),
    inventory: inventory.inventory.map((i) => ({ ...i })),
    inventory_movements: inventory.movements.map((m) => ({ ...m })),
    suppliers: supply.suppliers.map((s) => ({ ...s })),
    customers: salesCrm.customers.map((c) => ({ ...c })),
    sales: salesCrm.sales.map((s) => ({ ...s })),
    invoices: salesCrm.invoices.map((i) => ({ ...i })),
    purchase_orders: supply.purchaseOrders.map((p) => ({ ...p })),
    shipments: supply.savedShipments.map((s) => ({ ...s })),
    import_scenarios: supply.savedScenarios.map((s) => ({ ...s })),
    financial_accounts: finance.accounts.map((a) => ({ ...a })),
    financial_transactions: finance.transactions.map((t) => ({ ...t })),
    expenses: finance.expenses.map((e) => ({ ...e })),
    marketing_campaigns: finance.campaigns.map((c) => ({ ...c })),
    ai_action_proposals: finance.proposals.map((p) => ({ ...p })),
  };

  const moduleSheets: Record<string, Record<string, unknown>[]> = {
    overview: exec.kpis.map((k) => ({
      kpi_id: k.id,
      label: k.label,
      value: k.value,
      delta: k.delta,
      trend: k.trend,
      hint: k.hint,
    })),
    analytics: [
      ...analytics.analytics.trends.map((m) => ({
        section: "Monthly Performance",
        month: m.month,
        revenue: m.revenue,
        expenses: m.expenses,
        gross_profit: m.grossProfit,
        net_profit: m.netProfit,
      })),
      ...(analytics.analytics.channelBreakdown ?? []).map((c) => ({
        section: "Channel Breakdown",
        channel: c.channel,
        orders: c.orders,
        revenue: c.revenue,
        gross_profit: c.grossProfit,
        share_pct: c.sharePct,
      })),
    ],
    inventory: [
      ...inventory.inventory.map((i) => ({ record_type: "Stock Balance", ...i })),
      ...inventory.movements.map((m) => ({ record_type: "Movement", ...m })),
    ],
    products: products.products.map((p) => ({ ...p })),
    "categories-brands": [
      ...catBrands.categories.map((c) => ({ record_type: "Category", ...c })),
      ...catBrands.brands.map((b) => ({ record_type: "Brand", ...b })),
      ...catBrands.attributes.map((a) => ({ record_type: "Custom Attribute", ...a })),
    ],
    sales: salesCrm.sales.map((s) => ({ ...s })),
    orders: salesCrm.invoices.map((i) => ({ ...i })),
    customers: salesCrm.customers.map((c) => ({ ...c })),
    suppliers: supply.suppliers.map((s) => ({ ...s })),
    purchases: supply.purchaseOrders.map((p) => ({ ...p })),
    "import-management": [
      ...supply.savedScenarios.map((s) => ({ record_type: "Import Scenario", ...s })),
      ...supply.taxConfigurations.map((tc) => ({ record_type: "Customs & VAT Config", ...tc })),
    ],
    "shipping-logistics": supply.savedShipments.map((s) => ({ ...s })),
    finance: [
      ...finance.accounts.map((a) => ({ record_type: "Account", ...a })),
      ...finance.transactions.map((t) => ({ record_type: "Transaction", ...t })),
    ],
    expenses: finance.expenses.map((e) => ({ ...e })),
    "marketing-ads": finance.campaigns.map((c) => ({ ...c })),
    reports: [
      {
        report: "Executive P&L Snapshot",
        net_sales: finance.pnl.netSales,
        cogs: finance.pnl.cogs,
        gross_profit: finance.pnl.grossProfit,
        operating_expenses: finance.pnl.operatingExpenses,
        net_profit: finance.pnl.netProfit,
        net_margin_pct: finance.pnl.netMarginPct,
      },
      {
        report: "Cash Flow Snapshot",
        total_inflows: finance.cashFlow.totalInflows,
        total_outflows: finance.cashFlow.totalOutflows,
        net_cash_movement: finance.cashFlow.netCashMovement,
        closing_cash_balance: finance.cashFlow.closingCashBalance,
      },
    ],
    "ai-assistant": [
      ...aiBrief.recordedFacts.map((f) => ({ section: "Recorded Fact", text: f })),
      ...aiBrief.recommendations.map((r) => ({ section: "Recommendation", text: r })),
      ...finance.proposals.map((p) => ({ section: "Action Proposal", ...p })),
    ],
    settings: [
      ...(tables.business_settings ?? []).map((s) => ({ section: "Business Settings", ...s })),
      ...ALL_NAV_ITEMS.map((n) => ({
        section: "Sidebar Module Registry",
        module_id: n.id,
        label: n.label,
        route: n.href,
        status: n.phase,
      })),
    ],
  };

  return {
    version: "2.0",
    mode: "preview",
    exportedAt,
    organizationId: `preview-${params.industryKey}`,
    organizationName: params.workspaceName,
    exportedBy: params.exportedBy || "Preview User",
    moduleCount: SIDEBAR_EXCEL_MODULES.length,
    tables,
    moduleSheets,
  };
}

export function buildSidebarExcelSheets(payload: FullBackupPayload): SidebarExcelSheetSpec[] {
  const t = payload.tables ?? {};
  const prebuilt = payload.moduleSheets ?? {};

  const revenue = (t.sales ?? []).reduce((s, r) => s + Number(r.total_amount ?? r.total ?? 0), 0);
  const expenseTotal = (t.expenses ?? []).reduce((s, r) => s + Number(r.amount ?? 0), 0);
  const poTotal = (t.purchase_orders ?? []).reduce((s, r) => s + Number(r.total_amount ?? 0), 0);

  const liveMap: Record<string, Record<string, unknown>[]> = {
    overview: [
      {
        organization: payload.organizationName,
        organization_id: payload.organizationId,
        exported_at: payload.exportedAt,
        exported_by: payload.exportedBy,
        total_products: (t.products ?? []).length,
        total_customers: (t.customers ?? []).length,
        total_suppliers: (t.suppliers ?? []).length,
        total_sales_orders: (t.sales ?? []).length,
        total_revenue: revenue,
        total_expenses: expenseTotal,
        total_purchase_orders_value: poTotal,
      },
    ],
    analytics: [
      ...(t.stock_alert_settings ?? []).map((r) => ({ section: "Stock Alert Rules", ...r })),
      ...(t.sales ?? []).slice(0, 200).map((r) => ({
        section: "Sales Trend Row",
        date: r.sale_date ?? r.created_at ?? "",
        channel: r.channel ?? "pos",
        total_amount: r.total_amount ?? 0,
        status: r.status ?? "completed",
      })),
    ],
    inventory: [
      ...(t.warehouses ?? []).map((w) => ({ record_type: "Warehouse", ...w })),
      ...(t.inventory ?? []).map((i) => ({ record_type: "Inventory Balance", ...i })),
      ...(t.inventory_movements ?? []).map((m) => ({ record_type: "Stock Movement", ...m })),
    ],
    products: t.products ?? [],
    "categories-brands": [
      ...(t.business_categories ?? []).map((c) => ({ record_type: "Category", ...c })),
      ...(t.brands ?? []).map((b) => ({ record_type: "Brand", ...b })),
      ...(t.custom_product_attributes ?? []).map((a) => ({ record_type: "Custom Attribute", ...a })),
    ],
    sales: [
      ...(t.sales ?? []).map((s) => ({ record_type: "Sale", ...s })),
      ...(t.sale_items ?? []).map((si) => ({ record_type: "Sale Line Item", ...si })),
      ...(t.sales_returns ?? []).map((sr) => ({ record_type: "Sales Return", ...sr })),
    ],
    orders: [
      ...(t.invoices ?? []).map((i) => ({ record_type: "Invoice", ...i })),
      ...(t.invoice_items ?? []).map((ii) => ({ record_type: "Invoice Line Item", ...ii })),
    ],
    customers: t.customers ?? [],
    suppliers: t.suppliers ?? [],
    purchases: [
      ...(t.purchase_orders ?? []).map((p) => ({ record_type: "Purchase Order", ...p })),
      ...(t.purchase_order_items ?? []).map((pi) => ({ record_type: "PO Item", ...pi })),
      ...(t.purchases ?? []).map((pu) => ({ record_type: "Received Purchase", ...pu })),
    ],
    "import-management": [
      ...(t.import_scenarios ?? []).map((s) => ({ record_type: "Import Scenario", ...s })),
      ...(t.tax_configurations ?? []).map((tc) => ({ record_type: "Customs & Tax Config", ...tc })),
    ],
    "shipping-logistics": t.shipments ?? [],
    finance: [
      ...(t.financial_accounts ?? []).map((a) => ({ record_type: "Financial Account", ...a })),
      ...(t.financial_transactions ?? []).map((tx) => ({ record_type: "Ledger Transaction", ...tx })),
    ],
    expenses: t.expenses ?? [],
    "marketing-ads": [
      ...(t.marketing_campaigns ?? []).map((c) => ({ record_type: "Campaign", ...c })),
      ...(t.marketing_metrics ?? []).map((m) => ({ record_type: "Daily Metric", ...m })),
    ],
    reports: [
      {
        report: "Consolidated Organization Summary",
        organization: payload.organizationName,
        total_revenue: revenue,
        total_expenses: expenseTotal,
        net_operating_delta: revenue - expenseTotal,
        inventory_rows: (t.inventory ?? []).length,
        active_campaigns: (t.marketing_campaigns ?? []).length,
        exported_at: payload.exportedAt,
      },
    ],
    "ai-assistant": t.ai_action_proposals ?? [],
    settings: [
      ...(t.business_settings ?? []).map((s) => ({ section: "Business Settings", ...s })),
      ...(t.workspaces ?? []).map((w) => ({ section: "Workspace", ...w })),
      ...(t.organization_members ?? []).map((m) => ({ section: "Team Member", ...m })),
      ...(t.activity_logs ?? []).slice(0, 200).map((l) => ({ section: "Activity Log", ...l })),
    ],
  };

  return SIDEBAR_EXCEL_MODULES.map((mod) => {
    const rows =
      prebuilt[mod.navId] && prebuilt[mod.navId].length > 0
        ? prebuilt[mod.navId]
        : liveMap[mod.navId] ?? [];
    return {
      navId: mod.navId,
      sheetName: mod.sheetName,
      label: mod.label,
      rows,
    };
  });
}

function autoFitWorksheet(ws: XLSX.WorkSheet, rows: Record<string, string | number | boolean>[]) {
  if (rows.length === 0) return;
  const keys = Object.keys(rows[0]);
  ws["!cols"] = keys.map((key) => {
    let maxLen = key.length;
    for (let i = 0; i < Math.min(rows.length, 100); i += 1) {
      const val = String(rows[i][key] ?? "");
      if (val.length > maxLen) maxLen = val.length;
    }
    return { wch: Math.min(Math.max(maxLen + 3, 12), 46) };
  });
}

export function buildMasterSidebarWorkbook(payload: FullBackupPayload): {
  workbook: XLSX.WorkBook;
  sheetSummaries: { sheetName: string; module: string; rowCount: number }[];
  totalRows: number;
} {
  const wb = XLSX.utils.book_new();
  const sheets = buildSidebarExcelSheets(payload);

  const sheetSummaries = sheets.map((s) => ({
    sheetName: s.sheetName,
    module: s.label,
    rowCount: s.rows.length,
  }));
  const totalRows = sheetSummaries.reduce((sum, s) => sum + s.rowCount, 0);

  const indexRows: Record<string, string | number | boolean>[] = [
    {
      index: "00",
      sheet_name: "00_Summary_Index",
      sidebar_module: "Aurora BusinessHub — Complete 18-Module Master Workbook",
      record_count: totalRows,
      organization: payload.organizationName,
      mode: payload.mode.toUpperCase(),
      exported_at: payload.exportedAt,
    },
    ...sheetSummaries.map((s, idx) => ({
      index: String(idx + 1).padStart(2, "0"),
      sheet_name: s.sheetName,
      sidebar_module: s.module,
      record_count: s.rowCount,
      organization: payload.organizationName,
      mode: payload.mode.toUpperCase(),
      exported_at: payload.exportedAt,
    })),
  ];

  const indexWs = XLSX.utils.json_to_sheet(indexRows);
  autoFitWorksheet(indexWs, indexRows);
  XLSX.utils.book_append_sheet(wb, indexWs, "00_Summary_Index");

  for (const sheet of sheets) {
    const normalized = normalizeRows(sheet.rows, sheet.label, payload.exportedAt);
    const ws = XLSX.utils.json_to_sheet(normalized);
    autoFitWorksheet(ws, normalized);
    XLSX.utils.book_append_sheet(wb, ws, sheet.sheetName.slice(0, 31));
  }

  return { workbook: wb, sheetSummaries, totalRows };
}

export function exportAllSidebarModulesToExcel(
  payload: FullBackupPayload,
  filename?: string
): { fileName: string; sheetCount: number; totalRows: number } {
  const { workbook, totalRows } = buildMasterSidebarWorkbook(payload);
  const safeSlug = (payload.organizationName || "aurora-business")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  const finalName = filename || `aurora_all_18_modules_${safeSlug}_${stamp}.xlsx`;
  XLSX.writeFile(workbook, finalName.endsWith(".xlsx") ? finalName : `${finalName}.xlsx`);
  return {
    fileName: finalName,
    sheetCount: workbook.SheetNames.length,
    totalRows,
  };
}
