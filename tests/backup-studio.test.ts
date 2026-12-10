import { describe, expect, it } from "vitest";
import { ALL_NAV_ITEMS } from "@/config/navigation";
import {
  buildMasterSidebarWorkbook,
  buildPreviewFullBackupPayload,
  decryptBackupEnvelope,
  encryptBackupPayload,
  formatRecoveryKeyFile,
  generateRecoveryKeyBase64,
  parseAndVerifyBackupFile,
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
});
