import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import { ALL_NAV_ITEMS } from "@/config/navigation";
import {
  buildMasterSidebarWorkbook,
  buildPreviewFullBackupPayload,
  decryptBackupEnvelope,
  encryptBackupPayload,
  formatRecoveryKeyFile,
  generateRecoveryKeyBase64,
  parseAndVerifyBackupFile,
  parseAnyRestoreFile,
  parseRecoveryKeyFile,
  SIDEBAR_EXCEL_MODULES,
} from "@/lib/backup/engine";

describe("Backup & Restore Studio + 18-Module Master Excel Engine", () => {
  it("maps every single sidebar navigation module into the Master Excel workbook", () => {
    const navIds = ALL_NAV_ITEMS.map((i) => i.id);
    const excelNavIds = SIDEBAR_EXCEL_MODULES.map((m) => m.navId);
    expect(excelNavIds).toEqual(navIds);
    expect(SIDEBAR_EXCEL_MODULES).toHaveLength(18);

    const payload = buildPreviewFullBackupPayload({
      industryKey: "universal",
      workspaceName: "Aurora Commerce (Demo)",
    });

    const { workbook, sheetSummaries, totalRows } = buildMasterSidebarWorkbook(payload);
    // 1 Summary Index sheet + 18 Sidebar Module sheets = 19 sheets total
    expect(workbook.SheetNames).toHaveLength(19);
    expect(workbook.SheetNames[0]).toBe("00_Summary_Index");
    expect(sheetSummaries).toHaveLength(18);
    expect(totalRows).toBeGreaterThan(20);

    for (const mod of SIDEBAR_EXCEL_MODULES) {
      expect(workbook.SheetNames).toContain(mod.sheetName);
    }
  });

  it("encrypts, verifies, and decrypts full backups with AES-256-GCM and Recovery Key file", async () => {
    const key = generateRecoveryKeyBase64();
    const keyFile = formatRecoveryKeyFile(key, "Aurora Scents Studio");
    expect(parseRecoveryKeyFile(keyFile)).toBe(key);

    const payload = buildPreviewFullBackupPayload({
      industryKey: "perfume",
      workspaceName: "Aurora Scents Studio",
    });

    const envelope = await encryptBackupPayload(payload, key);
    expect(envelope.format).toBe("AURORA_ENCRYPTED_BACKUP_V1");
    expect(envelope.algorithm).toBe("AES-256-GCM");
    expect(envelope.moduleCount).toBe(18);
    expect(envelope.checksumSha256).toHaveLength(64);

    const decrypted = await decryptBackupEnvelope(envelope, key);
    expect(decrypted.organizationName).toBe("Aurora Scents Studio");
    expect(decrypted.moduleCount).toBe(18);

    const verified = await parseAndVerifyBackupFile(JSON.stringify(envelope), key);
    expect(verified.encrypted).toBe(true);
    expect(verified.verified).toBe(true);
    expect(verified.recordCount).toBeGreaterThan(0);

    // Wrong recovery key must fail cleanly
    const wrongKey = generateRecoveryKeyBase64();
    await expect(
      parseAndVerifyBackupFile(JSON.stringify(envelope), wrongKey)
    ).rejects.toThrow(/Decryption failed/i);
  });

  it("restores from 18-module Master Excel (.xlsx) and generic CSV spreadsheets", async () => {
    const payload = buildPreviewFullBackupPayload({
      industryKey: "universal",
      workspaceName: "Aurora Commerce (Demo)",
    });

    const { workbook } = buildMasterSidebarWorkbook(payload);
    const xlsxBytes = XLSX.write(workbook, { type: "array", bookType: "xlsx" }) as ArrayBuffer;

    const restoredExcel = await parseAnyRestoreFile({
      name: "aurora_all_18_modules.xlsx",
      arrayBuffer: xlsxBytes,
    });

    expect(restoredExcel.format).toBe("excel");
    expect(restoredExcel.verified).toBe(true);
    expect(restoredExcel.sheetCount).toBe(19);
    expect(restoredExcel.recordCount).toBeGreaterThan(15);
    expect(restoredExcel.detectedTables).toContain("products");
    expect(restoredExcel.detectedTables).toContain("customers");
    expect(restoredExcel.detectedTables).toContain("suppliers");

    // Also verify generic CSV file auto-detection
    const csvText = "sku,name,purchase_cost,selling_price\nAUR-900,Midnight Oud 100ml,4200,8900\n";
    const csvBuf = new TextEncoder().encode(csvText).buffer;
    const restoredCsv = await parseAnyRestoreFile({
      name: "products-backup.csv",
      arrayBuffer: csvBuf,
    });
    expect(restoredCsv.format).toBe("csv");
    expect(restoredCsv.detectedTables).toContain("products");
    expect(restoredCsv.payload.tables.products?.[0]?.sku).toBe("AUR-900");
  });
});
