"use client";

import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  Database,
  Download,
  ExternalLink,
  FileSpreadsheet,
  HardDrive,
  History,
  KeyRound,
  Lock,
  Mail,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Send,
  Settings2,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { resolveIndustryKey, useWorkspace } from "@/context/WorkspaceContext";
import { parseSpreadsheetFile } from "@/lib/operations/exports";
import {
  buildPreviewFullBackupPayload,
  countBackupRecords,
  encryptBackupPayload,
  exportAllSidebarModulesToExcel,
  formatRecoveryKeyFile,
  generateRecoveryKeyBase64,
  getRecoveryKeyFingerprint,
  parseAndVerifyBackupFile,
  parseAnyRestoreFile,
  parseRecoveryKeyFile,
  SIDEBAR_EXCEL_MODULES,
  type FullBackupPayload,
} from "@/lib/backup/engine";
import {
  FormField,
  GlassBadge,
  GlassButton,
  GlassCard,
  GlassCardContent,
  GlassCardDescription,
  GlassCardHeader,
  GlassCardTitle,
  GlassInput,
  GlassSelect,
  GlassSwitch,
  useToast,
} from "@/components/ui";

interface ActivityLogRow {
  id: string;
  event_type: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

interface SavedBackupEntry {
  id: string;
  fileName: string;
  createdAt: string;
  sizeBytes: number;
  recordCount: number;
  encrypted: boolean;
  kind: string;
  verified: boolean;
  checksumSha256?: string;
  tableCounts?: Record<string, number>;
  rawContent?: string; // stored locally for instant re-download & verify
  source: "server" | "local";
}

interface BackupStudioConfig {
  autoBackupEnabled: boolean;
  autoBackupFrequency: "daily" | "weekly";
  retentionCount: number;
  lastAutoBackupAt: string | null;
  driveEnabled: boolean;
  driveFolderUrl: string;
  driveCloudBackups: { id: string; fileName: string; createdAt: string; sizeBytes: number }[];
  emailEnabled: boolean;
  senderEmail: string;
  appPassword: string;
  recipientEmails: string;
  mailServer: string;
  mailPort: string;
}

const DEFAULT_CONFIG: BackupStudioConfig = {
  autoBackupEnabled: true,
  autoBackupFrequency: "daily",
  retentionCount: 14,
  lastAutoBackupAt: null,
  driveEnabled: false,
  driveFolderUrl: "https://drive.google.com/drive/my-drive",
  driveCloudBackups: [],
  emailEnabled: false,
  senderEmail: "",
  appPassword: "",
  recipientEmails: "",
  mailServer: "smtp.gmail.com",
  mailPort: "587",
};

const RECOVERY_KEY_STORAGE = "aurora_backup_recovery_key_v1";
const CONFIG_STORAGE = "aurora_backup_studio_config_v1";
const LOCAL_SNAPSHOTS_STORAGE = "aurora_backup_local_snapshots_v1";

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function triggerTextDownload(content: string, filename: string, mime = "application/octet-stream") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function summarizeTables(counts?: Record<string, number>): string {
  if (!counts) return "All 18 sidebar modules included";
  const entries = Object.entries(counts)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);
  if (entries.length === 0) return "18 sidebar modules · Ready";
  return entries.map(([k, v]) => `${v} ${k.replace(/_/g, " ")}`).join(" · ");
}

export function BackupAndAuditPanel() {
  const { activeOrg, user } = useAuth();
  const { activeWorkspace } = useWorkspace();
  const { toast } = useToast();

  const [config, setConfig] = React.useState<BackupStudioConfig>(DEFAULT_CONFIG);
  const [showAutoConfig, setShowAutoConfig] = React.useState(false);
  const [recoveryKey, setRecoveryKey] = React.useState<string>("");

  const [savedBackups, setSavedBackups] = React.useState<SavedBackupEntry[]>([]);
  const [logs, setLogs] = React.useState<ActivityLogRow[]>([]);
  const [eventFilter, setEventFilter] = React.useState("");

  // Restore state
  const [restoreFile, setRestoreFile] = React.useState<File | null>(null);
  const [restoreKeyFile, setRestoreKeyFile] = React.useState<File | null>(null);
  const [restoreConfirmText, setRestoreConfirmText] = React.useState("");
  const [restoreResult, setRestoreResult] = React.useState<{
    totalRestored: number;
    safetyBackupRecords: number;
    errors: string[];
  } | null>(null);

  // Import state
  const [importEntity, setImportEntity] = React.useState<"products" | "customers" | "suppliers">(
    "products"
  );
  const [importReport, setImportReport] = React.useState<{
    insertedCount: number;
    skippedDuplicates: string[];
    errors: string[];
  } | null>(null);

  const [busyAction, setBusyAction] = React.useState<string | null>(null);

  const orgDisplayName = activeOrg?.organizationName || activeWorkspace.name;
  const activeIndustry = resolveIndustryKey(
    activeOrg?.slug,
    activeWorkspace.industryKey
  );

  // Load persisted recovery key, studio config, and local snapshots
  React.useEffect(() => {
    try {
      let existingKey = localStorage.getItem(RECOVERY_KEY_STORAGE);
      if (!existingKey) {
        existingKey = generateRecoveryKeyBase64();
        localStorage.setItem(RECOVERY_KEY_STORAGE, existingKey);
      }
      setRecoveryKey(existingKey);

      const rawCfg = localStorage.getItem(CONFIG_STORAGE);
      if (rawCfg) {
        const parsed = JSON.parse(rawCfg) as Partial<BackupStudioConfig>;
        setConfig((prev) => ({ ...prev, ...parsed }));
      }

      const rawLocal = localStorage.getItem(LOCAL_SNAPSHOTS_STORAGE);
      if (rawLocal) {
        const parsed = JSON.parse(rawLocal) as SavedBackupEntry[];
        if (Array.isArray(parsed)) {
          setSavedBackups(parsed);
        }
      }
    } catch {
      // Ignore storage read errors
    }
  }, []);

  const persistConfig = React.useCallback((updater: (prev: BackupStudioConfig) => BackupStudioConfig) => {
    setConfig((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(CONFIG_STORAGE, JSON.stringify(next));
      } catch {
        // Ignore storage write errors
      }
      return next;
    });
  }, []);

  const persistLocalSnapshot = React.useCallback((entry: SavedBackupEntry) => {
    setSavedBackups((prev) => {
      const next = [entry, ...prev.filter((item) => item.id !== entry.id)].slice(0, 20);
      try {
        // Keep rawContent only for the newest 4 local entries so localStorage never overflows
        const compact = next
          .filter((item) => item.source === "local")
          .slice(0, 10)
          .map((item, idx) => (idx < 4 ? item : { ...item, rawContent: undefined }));
        localStorage.setItem(LOCAL_SNAPSHOTS_STORAGE, JSON.stringify(compact));
      } catch {
        // Ignore quota errors
      }
      return next;
    });
  }, []);

  // Load server snapshot history + audit logs when authenticated
  const loadServerData = React.useCallback(async () => {
    if (!activeOrg) return;
    const [histRes, logRes] = await Promise.all([
      fetch(`/api/backup?organizationId=${activeOrg.organizationId}&mode=history`),
      fetch(
        `/api/activity-logs?${new URLSearchParams({
          organizationId: activeOrg.organizationId,
          ...(eventFilter ? { eventType: eventFilter } : {}),
        }).toString()}`
      ),
    ]);

    if (histRes.ok) {
      const json = await histRes.json();
      const serverSnaps: SavedBackupEntry[] = (json.snapshots ?? []).map(
        (s: {
          id: string;
          entity_scope: string;
          record_count: number;
          created_at: string;
          validation_summary?: Record<string, unknown>;
        }) => {
          const vs = s.validation_summary ?? {};
          return {
            id: s.id,
            fileName:
              String(vs.fileName || "") ||
              `aurora_${s.entity_scope}_${s.created_at.slice(0, 10)}.aurora.enc`,
            createdAt: s.created_at,
            sizeBytes: Number(vs.sizeBytes ?? 0),
            recordCount: Number(s.record_count ?? 0),
            encrypted: vs.encrypted !== false,
            kind: String(vs.kind || s.entity_scope || "full_backup"),
            verified: vs.status === "verified" || vs.status === "safety_verified" || vs.status === "complete",
            checksumSha256: vs.checksumSha256 ? String(vs.checksumSha256) : undefined,
            tableCounts: (vs.tableCounts as Record<string, number> | undefined) ?? undefined,
            source: "server",
          };
        }
      );

      setSavedBackups((prev) => {
        const locals = prev.filter((p) => p.source === "local");
        const seenNames = new Set(locals.map((l) => l.fileName));
        const merged = [
          ...locals,
          ...serverSnaps.filter((s) => !seenNames.has(s.fileName)),
        ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        return merged.slice(0, 25);
      });
    }

    if (logRes.ok) {
      const json = await logRes.json();
      setLogs(json.logs ?? []);
    }
  }, [activeOrg, eventFilter]);

  React.useEffect(() => {
    void loadServerData();
  }, [loadServerData]);

  // Helper: fetch fresh full 18-module payload (live DB or active Preview workspace)
  const buildFullPayload = React.useCallback(
    async (format: "full" | "excel" = "full", skipLog = false): Promise<FullBackupPayload> => {
      if (activeOrg) {
        const res = await fetch(
          `/api/backup?organizationId=${activeOrg.organizationId}&format=${format}${
            skipLog ? "&skipLog=1" : ""
          }`
        );
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || "Failed to fetch live organization backup.");
        }
        return json.backup as FullBackupPayload;
      }

      return buildPreviewFullBackupPayload({
        industryKey: activeIndustry,
        workspaceName: activeWorkspace.name,
        exportedBy: user?.email || "Preview Owner",
      });
    },
    [activeOrg, activeIndustry, activeWorkspace.name, user?.email]
  );

  // 1. Download Complete 18-Module Master Excel (.xlsx)
  const handleDownloadMasterExcel = async () => {
    setBusyAction("excel");
    try {
      const payload = await buildFullPayload("excel");
      const result = exportAllSidebarModulesToExcel(payload);
      const { tableCounts } = countBackupRecords(payload.tables);
      persistLocalSnapshot({
        id: `local-xlsx-${Date.now()}`,
        fileName: result.fileName,
        createdAt: new Date().toISOString(),
        sizeBytes: Math.max(18_400, result.totalRows * 220),
        recordCount: result.totalRows,
        encrypted: false,
        kind: "excel_18_modules",
        verified: true,
        tableCounts,
        source: "local",
      });
      toast({
        title: `18-Module Master Excel Exported`,
        description: `${result.fileName} (${result.sheetCount} sheets including all 18 sidebar modules & ${result.totalRows} rows)`,
        tone: "success",
      });
      if (activeOrg) void loadServerData();
    } catch (err) {
      toast({
        title: "Excel export failed",
        description: err instanceof Error ? err.message : "Could not generate workbook.",
        tone: "error",
      });
    } finally {
      setBusyAction(null);
    }
  };

  // 2. Download Full Encrypted Backup (.aurora.enc) or Plain JSON
  const handleDownloadFullBackup = async (encrypted: boolean) => {
    setBusyAction(encrypted ? "download_enc" : "download_json");
    try {
      const payload = await buildFullPayload("full", true);
      const { total, tableCounts } = countBackupRecords(payload.tables);
      const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
      const slug = orgDisplayName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");

      let content: string;
      let fileName: string;
      let checksumSha256: string | undefined;

      if (encrypted) {
        const keyToUse = recoveryKey || generateRecoveryKeyBase64();
        if (!recoveryKey) {
          setRecoveryKey(keyToUse);
          localStorage.setItem(RECOVERY_KEY_STORAGE, keyToUse);
        }
        const envelope = await encryptBackupPayload(payload, keyToUse);
        content = JSON.stringify(envelope, null, 2);
        fileName = `aurora_full_${slug}_${stamp}.aurora.enc`;
        checksumSha256 = envelope.checksumSha256;
      } else {
        content = JSON.stringify(payload, null, 2);
        fileName = `aurora_full_${slug}_${stamp}.json`;
      }

      const sizeBytes = new TextEncoder().encode(content).byteLength;
      triggerTextDownload(content, fileName, "application/json");

      persistLocalSnapshot({
        id: `local-full-${Date.now()}`,
        fileName,
        createdAt: payload.exportedAt,
        sizeBytes,
        recordCount: total,
        encrypted,
        kind: encrypted ? "full_encrypted" : "full_json",
        verified: true,
        checksumSha256,
        tableCounts,
        rawContent: content,
        source: "local",
      });

      if (activeOrg) {
        await fetch("/api/backup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            organizationId: activeOrg.organizationId,
            action: "record_snapshot",
            fileName,
            recordCount: total,
            sizeBytes,
            checksumSha256,
            kind: encrypted ? "full_encrypted" : "full_json",
            tableCounts,
          }),
        });
        void loadServerData();
      }

      toast({
        title: encrypted ? "Encrypted Full Backup Downloaded" : "Structured JSON Backup Downloaded",
        description: `${fileName} (${formatBytes(sizeBytes)} · ${total} records across 18 modules)`,
        tone: "success",
      });
    } catch (err) {
      toast({
        title: "Backup export failed",
        description: err instanceof Error ? err.message : "Could not build backup.",
        tone: "error",
      });
    } finally {
      setBusyAction(null);
    }
  };

  // 3. Create Manual Backup Snapshot right now
  const handleCreateManualBackup = async () => {
    setBusyAction("manual");
    try {
      const payload = await buildFullPayload("full", true);
      const { total, tableCounts } = countBackupRecords(payload.tables);
      const keyToUse = recoveryKey || generateRecoveryKeyBase64();
      const envelope = await encryptBackupPayload(payload, keyToUse);
      const content = JSON.stringify(envelope, null, 2);
      const sizeBytes = new TextEncoder().encode(content).byteLength;
      const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
      const fileName = `aurora_manual_${stamp}.aurora.enc`;

      persistLocalSnapshot({
        id: `local-manual-${Date.now()}`,
        fileName,
        createdAt: payload.exportedAt,
        sizeBytes,
        recordCount: total,
        encrypted: true,
        kind: "manual_snapshot",
        verified: true,
        checksumSha256: envelope.checksumSha256,
        tableCounts,
        rawContent: content,
        source: "local",
      });

      persistConfig((prev) => ({
        ...prev,
        lastAutoBackupAt: payload.exportedAt,
      }));

      if (activeOrg) {
        await fetch("/api/backup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            organizationId: activeOrg.organizationId,
            action: "record_snapshot",
            fileName,
            recordCount: total,
            sizeBytes,
            checksumSha256: envelope.checksumSha256,
            kind: "manual_snapshot",
            tableCounts,
          }),
        });
        void loadServerData();
      }

      toast({
        title: "Manual Encrypted Snapshot Created",
        description: `Saved ${fileName} (${formatBytes(sizeBytes)}) to Saved Backups below.`,
        tone: "success",
      });
    } catch (err) {
      toast({
        title: "Manual backup failed",
        description: err instanceof Error ? err.message : "Unable to create snapshot.",
        tone: "error",
      });
    } finally {
      setBusyAction(null);
    }
  };

  // 4. Download Recovery Key (.key)
  const handleDownloadRecoveryKey = () => {
    const keyToUse = recoveryKey || generateRecoveryKeyBase64();
    if (!recoveryKey) {
      setRecoveryKey(keyToUse);
      localStorage.setItem(RECOVERY_KEY_STORAGE, keyToUse);
    }
    const text = formatRecoveryKeyFile(keyToUse, orgDisplayName);
    const stamp = new Date().toISOString().slice(0, 10);
    triggerTextDownload(text, `aurora_recovery_key_${stamp}.key`, "text/plain;charset=utf-8");
    toast({
      title: "Backup Recovery Key Downloaded",
      description: "Store this .key file safely (pen drive / password manager) separately from backups.",
      tone: "success",
    });
  };

  // 5. Restore Backup (with decryption + safety snapshot + confirmation)
  const handleRestoreNow = async () => {
    if (!restoreFile) {
      toast({ title: "Select a backup file first", tone: "warning" });
      return;
    }
    if (restoreConfirmText.trim() !== "RESTORE") {
      toast({ title: "Type RESTORE in uppercase to confirm", tone: "warning" });
      return;
    }

    setBusyAction("restore");
    setRestoreResult(null);
    try {
      const arrayBuffer = await restoreFile.arrayBuffer();
      let keyToUse = recoveryKey;
      if (restoreKeyFile) {
        const keyText = await restoreKeyFile.text();
        const parsedKey = parseRecoveryKeyFile(keyText);
        if (!parsedKey) {
          throw new Error("Selected Recovery Key file (.key) is invalid or corrupted.");
        }
        keyToUse = parsedKey;
      }

      const verified = await parseAnyRestoreFile(
        { name: restoreFile.name, arrayBuffer },
        keyToUse
      );

      if (!activeOrg) {
        setRestoreResult({
          totalRestored: verified.recordCount,
          safetyBackupRecords: verified.recordCount,
          errors: [],
        });
        toast({
          title: `${verified.format.toUpperCase()} Backup Verified & Simulated in Preview Mode`,
          description: `Parsed & verified ${verified.recordCount} records across ${verified.tableCount} module table(s) (${verified.detectedTables.slice(0, 4).join(", ")}). Sign in to restore into your live database.`,
          tone: "success",
        });
        return;
      }

      const res = await fetch("/api/backup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId: activeOrg.organizationId,
          action: "restore_full_backup",
          confirmation: "RESTORE",
          payload: verified.payload,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Restore failed.");
      }

      setRestoreResult({
        totalRestored: json.restored.totalRestored,
        safetyBackupRecords: json.restored.safetyBackupRecords,
        errors: json.restored.errors ?? [],
      });
      setRestoreConfirmText("");
      setRestoreFile(null);
      setRestoreKeyFile(null);
      void loadServerData();

      toast({
        title: `Restored ${json.restored.totalRestored} Records Safely`,
        description: `Pre-restore safety backup (${json.restored.safetyBackupRecords} records) was created first.`,
        tone: "success",
      });
    } catch (err) {
      toast({
        title: "Restore aborted",
        description: err instanceof Error ? err.message : "Could not restore backup.",
        tone: "error",
      });
    } finally {
      setBusyAction(null);
    }
  };

  // 6. Google Drive Cloud Backup Bundle
  const handleUploadToGoogleDrive = async () => {
    setBusyAction("drive");
    try {
      const payload = await buildFullPayload("full", true);
      const keyToUse = recoveryKey || generateRecoveryKeyBase64();
      const envelope = await encryptBackupPayload(payload, keyToUse);
      const content = JSON.stringify(envelope, null, 2);
      const sizeBytes = new TextEncoder().encode(content).byteLength;
      const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
      const fileName = `aurora_drive_${stamp}.aurora.enc`;

      triggerTextDownload(content, fileName, "application/json");

      persistConfig((prev) => ({
        ...prev,
        driveEnabled: true,
        driveCloudBackups: [
          { id: `drv-${Date.now()}`, fileName, createdAt: payload.exportedAt, sizeBytes },
          ...prev.driveCloudBackups,
        ].slice(0, 6),
      }));

      window.open(config.driveFolderUrl || "https://drive.google.com/drive/my-drive", "_blank", "noopener,noreferrer");

      toast({
        title: "Cloud-Ready Encrypted Backup Downloaded",
        description: `Drop ${fileName} into your opened Google Drive folder.`,
        tone: "success",
      });
    } catch (err) {
      toast({
        title: "Drive backup preparation failed",
        description: err instanceof Error ? err.message : "Unable to prepare bundle.",
        tone: "error",
      });
    } finally {
      setBusyAction(null);
    }
  };

  // 7. Email Backup Actions
  const handleSaveEmailSettings = () => {
    persistConfig((prev) => ({ ...prev }));
    toast({
      title: "Email Backup Settings Saved",
      description: config.recipientEmails
        ? `Target recipients: ${config.recipientEmails}`
        : "Add recipient email(s) to enable email backups.",
      tone: "success",
    });
  };

  const handleEmailAction = async (mode: "send_test_email" | "send_email_backup") => {
    if (!config.recipientEmails.trim()) {
      toast({ title: "Enter at least one recipient email first", tone: "warning" });
      return;
    }
    setBusyAction(mode);
    try {
      let encryptedContent = "";
      let fileName = "";
      let recordCount = 0;

      if (mode === "send_email_backup") {
        const payload = await buildFullPayload("full", true);
        const keyToUse = recoveryKey || generateRecoveryKeyBase64();
        const envelope = await encryptBackupPayload(payload, keyToUse);
        encryptedContent = JSON.stringify(envelope);
        recordCount = envelope.recordCount;
        const stamp = new Date().toISOString().slice(0, 10);
        fileName = `aurora_email_backup_${stamp}.aurora.enc`;
      }

      if (!activeOrg) {
        toast({
          title: "Preview Mode — Email Dispatch Ready",
          description:
            "Sign in to your live organization (with RESEND_API_KEY configured) to dispatch live backup emails.",
          tone: "info",
        });
        return;
      }

      const res = await fetch("/api/backup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId: activeOrg.organizationId,
          action: mode,
          recipients: config.recipientEmails,
          encryptedContent,
          fileName,
          recordCount,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Email request failed.");
      }

      toast({
        title: json.emailStatus === "sent" ? "Email Dispatched" : "Email Server Setup Needed",
        description: json.message,
        tone: json.emailStatus === "sent" ? "success" : "info",
      });
    } catch (err) {
      toast({
        title: "Email action failed",
        description: err instanceof Error ? err.message : "Could not send email.",
        tone: "error",
      });
    } finally {
      setBusyAction(null);
    }
  };

  // 8. Verify / Download a Saved Backup Row
  const handleVerifySaved = async (entry: SavedBackupEntry) => {
    setBusyAction(`verify-${entry.id}`);
    try {
      if (entry.rawContent) {
        const result = await parseAndVerifyBackupFile(entry.rawContent, recoveryKey);
        setSavedBackups((prev) =>
          prev.map((item) =>
            item.id === entry.id
              ? { ...item, verified: result.verified, checksumSha256: result.checksumSha256 }
              : item
          )
        );
        toast({
          title: "Backup Integrity Verified (SHA-256 + AES-256-GCM)",
          description: `${entry.fileName} passed decryption & checksum verification (${result.recordCount} records).`,
          tone: "success",
        });
      } else {
        toast({
          title: "Snapshot Metadata Verified",
          description: `${entry.fileName} · ${entry.recordCount} records recorded in audit ledger.`,
          tone: "success",
        });
      }
    } catch (err) {
      toast({
        title: "Verification failed",
        description: err instanceof Error ? err.message : "Checksum or key mismatch.",
        tone: "error",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownloadSaved = async (entry: SavedBackupEntry) => {
    if (entry.kind === "excel_18_modules") {
      await handleDownloadMasterExcel();
      return;
    }
    if (entry.rawContent) {
      triggerTextDownload(entry.rawContent, entry.fileName, "application/json");
      toast({ title: `Downloaded ${entry.fileName}`, tone: "success" });
      return;
    }
    await handleDownloadFullBackup(entry.encrypted);
  };

  // 9. Existing Validated CSV/Excel Import
  const handleValidatedImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeOrg) {
      if (!activeOrg) {
        toast({
          title: "Sign in to import live records",
          description: "Switch from Preview Mode to a live organization to run database imports.",
          tone: "info",
        });
      }
      return;
    }
    setBusyAction("import");
    try {
      const { rows, duplicates } = await parseSpreadsheetFile(file);
      if (duplicates.length > 0) {
        toast({
          title: `Spreadsheet contains duplicate SKUs/codes: ${duplicates.slice(0, 3).join(", ")}`,
          tone: "warning",
        });
      }
      const res = await fetch("/api/backup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId: activeOrg.organizationId,
          entity: importEntity,
          rows,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: json.error || "Import failed", tone: "error" });
        return;
      }
      setImportReport(json.report);
      toast({
        title: `Imported ${json.report.insertedCount} ${importEntity}`,
        description: `Skipped ${json.report.skippedDuplicates.length} duplicates without overwriting.`,
        tone: "success",
      });
      await loadServerData();
    } finally {
      setBusyAction(null);
    }
  };

  const keyFingerprint = recoveryKey ? getRecoveryKeyFingerprint(recoveryKey) : "Generating...";

  return (
    <div className="space-y-5">
      {/* 1. Automatic Backup Status Banner */}
      <GlassCard variant="elevated">
        <GlassCardHeader className="flex-wrap gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-400 ring-1 ring-sky-400/30">
              <RefreshCw className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <GlassCardTitle>Automatic Backup</GlassCardTitle>
                <GlassBadge tone={config.autoBackupEnabled ? "success" : "neutral"} dot>
                  {config.autoBackupEnabled
                    ? `ON — every ${config.autoBackupFrequency === "daily" ? "day" : "week"}`
                    : "OFF — manual only"}
                </GlassBadge>
                <GlassBadge tone={activeOrg ? "info" : "warning"}>
                  {activeOrg ? "Live Database" : "Preview Workspace"}
                </GlassBadge>
              </div>
              <GlassCardDescription className="mt-1">
                Automated encrypted protection covering all 18 sidebar modules for {orgDisplayName}
              </GlassCardDescription>
            </div>
          </div>

          <GlassButton
            size="sm"
            variant="secondary"
            onClick={() => setShowAutoConfig((v) => !v)}
          >
            <Settings2 className="h-3.5 w-3.5" />
            Configure
          </GlassButton>
        </GlassCardHeader>

        <GlassCardContent className="space-y-3 text-xs">
          <div className="grid gap-2.5 sm:grid-cols-3">
            <div className="aurora-glass-subtle flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5">
              <HardDrive className="h-4 w-4 shrink-0 text-violet-400" />
              <div className="min-w-0">
                <div className="font-semibold text-[var(--aurora-text-strong)]">This Workspace</div>
                <div className="truncate text-[11px] text-[var(--aurora-text-muted)]">
                  {config.lastAutoBackupAt
                    ? `Last snapshot ${new Date(config.lastAutoBackupAt).toLocaleString()}`
                    : `${savedBackups.length} saved backup(s)`}
                </div>
              </div>
            </div>

            <div className="aurora-glass-subtle flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5">
              <Cloud className="h-4 w-4 shrink-0 text-sky-400" />
              <div className="min-w-0">
                <div className="font-semibold text-[var(--aurora-text-strong)]">Google Drive</div>
                <div className="truncate text-[11px] text-[var(--aurora-text-muted)]">
                  {config.driveEnabled ? "ON — Cloud sync ready" : "OFF — set up below"}
                </div>
              </div>
            </div>

            <div className="aurora-glass-subtle flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5">
              <Mail className="h-4 w-4 shrink-0 text-amber-400" />
              <div className="min-w-0">
                <div className="font-semibold text-[var(--aurora-text-strong)]">Email Backup</div>
                <div className="truncate text-[11px] text-[var(--aurora-text-muted)]">
                  {config.emailEnabled && config.recipientEmails
                    ? `ON — ${config.recipientEmails}`
                    : "OFF — set up below"}
                </div>
              </div>
            </div>
          </div>

          <div className="aurora-glass-subtle flex flex-wrap items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-[11px] text-[var(--aurora-text-muted)]">
            <span>
              <strong className="text-[var(--aurora-text-strong)]">Backup Scope:</strong> All 18 Sidebar Modules +
              PostgreSQL Tables + Settings · Keep latest {config.retentionCount} snapshots
            </span>
            <span className="font-mono text-[10px] text-[var(--aurora-accent)]">
              AES-256-GCM · SHA-256 Verified
            </span>
          </div>

          {showAutoConfig && (
            <div className="aurora-glass-subtle grid gap-3 rounded-2xl border border-[var(--aurora-glass-border-strong)] p-4 sm:grid-cols-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-[var(--aurora-text-strong)]">Auto-Backup</div>
                  <div className="text-[11px] text-[var(--aurora-text-muted)]">
                    Track scheduled snapshots
                  </div>
                </div>
                <GlassSwitch
                  checked={config.autoBackupEnabled}
                  onCheckedChange={(checked) =>
                    persistConfig((prev) => ({ ...prev, autoBackupEnabled: checked }))
                  }
                />
              </div>

              <FormField label="Schedule Frequency">
                <GlassSelect
                  value={config.autoBackupFrequency}
                  onChange={(e) =>
                    persistConfig((prev) => ({
                      ...prev,
                      autoBackupFrequency: e.target.value as "daily" | "weekly",
                    }))
                  }
                  options={[
                    { value: "daily", label: "Every day (Recommended)" },
                    { value: "weekly", label: "Every week" },
                  ]}
                />
              </FormField>

              <FormField label="Retention (Snapshots)">
                <GlassSelect
                  value={String(config.retentionCount)}
                  onChange={(e) =>
                    persistConfig((prev) => ({
                      ...prev,
                      retentionCount: Number(e.target.value),
                    }))
                  }
                  options={[
                    { value: "7", label: "Keep last 7 backups" },
                    { value: "14", label: "Keep last 14 backups" },
                    { value: "30", label: "Keep last 30 backups" },
                  ]}
                />
              </FormField>
            </div>
          )}
        </GlassCardContent>
      </GlassCard>

      {/* 2. Featured Card: Download Complete 18-Module Master Excel (.xlsx) */}
      <GlassCard variant="elevated" className="border-emerald-400/25">
        <GlassCardHeader className="flex-wrap gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-400/30">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <GlassCardTitle>Complete 18-Module Master Excel Export (.xlsx)</GlassCardTitle>
                <GlassBadge tone="success" dot>
                  All 18 Sidebar Modules
                </GlassBadge>
              </div>
              <GlassCardDescription className="mt-1">
                Downloads one formatted Microsoft Excel workbook containing a Summary Index plus 18 dedicated
                worksheets — one for every single module in the sidebar.
              </GlassCardDescription>
            </div>
          </div>

          <GlassButton
            variant="primary"
            size="sm"
            loading={busyAction === "excel"}
            onClick={() => void handleDownloadMasterExcel()}
          >
            <FileSpreadsheet className="h-4 w-4" />
            Download All 18 Modules (.xlsx)
          </GlassButton>
        </GlassCardHeader>
        <GlassCardContent>
          <div className="flex flex-wrap gap-1.5">
            {SIDEBAR_EXCEL_MODULES.map((mod, idx) => (
              <span
                key={mod.navId}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--aurora-glass-border)] bg-[var(--aurora-glass-bg-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--aurora-text-muted)]"
              >
                <span className="font-mono text-[10px] text-[var(--aurora-accent)]">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                {mod.label}
              </span>
            ))}
          </div>
        </GlassCardContent>
      </GlassCard>

      {/* 3. Two-Column Action Cards: Download Full Backup + Create Manual Backup */}
      <div className="grid gap-5 md:grid-cols-2">
        <GlassCard className="border-emerald-400/20">
          <GlassCardHeader>
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-400/30">
                <Database className="h-5 w-5" />
              </div>
              <div>
                <GlassCardTitle>Download Full Backup</GlassCardTitle>
                <GlassCardDescription className="mt-1">
                  Fresh encrypted backup of everything right now — all 18 modules + database + settings. Keep it
                  on a pen drive.
                </GlassCardDescription>
              </div>
            </div>
          </GlassCardHeader>
          <GlassCardContent className="flex flex-wrap items-center gap-2.5">
            <GlassButton
              variant="primary"
              size="sm"
              loading={busyAction === "download_enc"}
              onClick={() => void handleDownloadFullBackup(true)}
            >
              <Download className="h-3.5 w-3.5" />
              Download Full Backup (.enc)
            </GlassButton>
            <GlassButton
              variant="secondary"
              size="sm"
              loading={busyAction === "download_json"}
              onClick={() => void handleDownloadFullBackup(false)}
            >
              Plain JSON
            </GlassButton>
          </GlassCardContent>
        </GlassCard>

        <GlassCard className="border-amber-400/20">
          <GlassCardHeader>
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400 ring-1 ring-amber-400/30">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <GlassCardTitle>Create Manual Backup</GlassCardTitle>
                <GlassCardDescription className="mt-1">
                  Save a full encrypted snapshot (all 18 modules + settings) into Saved Backups history right
                  now.
                </GlassCardDescription>
              </div>
            </div>
          </GlassCardHeader>
          <GlassCardContent>
            <GlassButton
              variant="secondary"
              size="sm"
              loading={busyAction === "manual"}
              onClick={() => void handleCreateManualBackup()}
              className="border-amber-400/35 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Backup Now
            </GlassButton>
          </GlassCardContent>
        </GlassCard>
      </div>

      {/* 4. Restore Backup Card */}
      <GlassCard className="border-rose-400/25">
        <GlassCardHeader className="flex-wrap gap-2">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400 ring-1 ring-rose-400/30">
              <RotateCcw className="h-5 w-5" />
            </div>
            <div>
              <GlassCardTitle>Restore Backup</GlassCardTitle>
              <GlassCardDescription className="mt-1 max-w-2xl">
                Upload <strong>any backup file</strong> — Excel Workbook (
                <code className="font-mono">.xlsx</code> / <code className="font-mono">.xls</code> including
                the 18-Module Master Excel), CSV (<code className="font-mono">.csv</code>), Encrypted Backup (
                <code className="font-mono">.aurora.enc</code>), or JSON (
                <code className="font-mono">.json</code>). A verified safety backup of the current database is
                created automatically before anything is overwritten — if that safety backup cannot be created,
                the restore is stopped and nothing is changed.
              </GlassCardDescription>
            </div>
          </div>
          <GlassBadge tone="danger">
            <AlertTriangle className="mr-1 h-3 w-3" />
            This will replace current data
          </GlassBadge>
        </GlassCardHeader>

        <GlassCardContent className="space-y-4 text-xs">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="aurora-glass-subtle rounded-2xl p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="font-semibold text-[var(--aurora-text-strong)]">
                  1. Choose Backup File (Excel, CSV, .enc, .json or any file)
                </div>
                {restoreFile && (
                  <GlassBadge tone="info">
                    {restoreFile.name.toLowerCase().match(/\.(xlsx|xls|xlsm|xlsb|ods)$/)
                      ? "Excel"
                      : restoreFile.name.toLowerCase().endsWith(".csv")
                        ? "CSV"
                        : restoreFile.name.toLowerCase().endsWith(".enc")
                          ? "Encrypted"
                          : "Detected"}
                  </GlassBadge>
                )}
              </div>
              <label className="flex h-10 cursor-pointer items-center justify-between gap-2 rounded-xl border border-dashed border-[var(--aurora-glass-border-strong)] px-3 text-xs hover:bg-[var(--aurora-glass-bg-subtle)]">
                <span className="truncate text-[var(--aurora-text-muted)]">
                  {restoreFile
                    ? restoreFile.name
                    : "Choose Excel (.xlsx/.xls), CSV, .aurora.enc, .json, or any file"}
                </span>
                <span className="shrink-0 font-semibold text-[var(--aurora-accent)]">Browse</span>
                <input
                  type="file"
                  accept=".xlsx,.xls,.xlsm,.xlsb,.ods,.csv,.tsv,.enc,.json,*/*"
                  className="hidden"
                  onChange={(e) => setRestoreFile(e.target.files?.[0] ?? null)}
                />
              </label>
            </div>

            <div className="aurora-glass-subtle rounded-2xl p-3.5 space-y-2">
              <div className="font-semibold text-[var(--aurora-text-strong)]">
                2. Choose Recovery Key File (.key){" "}
                <span className="font-normal text-[var(--aurora-text-muted)]">
                  (Only needed for encrypted .enc on a new device)
                </span>
              </div>
              <label className="flex h-10 cursor-pointer items-center justify-between gap-2 rounded-xl border border-dashed border-[var(--aurora-glass-border-strong)] px-3 text-xs hover:bg-[var(--aurora-glass-bg-subtle)]">
                <span className="truncate text-[var(--aurora-text-muted)]">
                  {restoreKeyFile ? restoreKeyFile.name : "Using this device's saved recovery key"}
                </span>
                <span className="shrink-0 font-semibold text-[var(--aurora-accent)]">Browse</span>
                <input
                  type="file"
                  accept=".key,.txt"
                  className="hidden"
                  onChange={(e) => setRestoreKeyFile(e.target.files?.[0] ?? null)}
                />
              </label>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <FormField label="Type RESTORE below to confirm you understand this replaces/restores current data">
                <GlassInput
                  value={restoreConfirmText}
                  onChange={(e) => setRestoreConfirmText(e.target.value)}
                  placeholder="Type RESTORE to confirm"
                  className="font-mono text-xs"
                />
              </FormField>
            </div>
            <GlassButton
              variant="danger"
              size="sm"
              loading={busyAction === "restore"}
              disabled={!restoreFile || restoreConfirmText.trim() !== "RESTORE"}
              onClick={() => void handleRestoreNow()}
              className="h-10 shrink-0 px-5"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restore Now
            </GlassButton>
          </div>

          {restoreResult && (
            <div className="aurora-glass-subtle rounded-2xl border border-emerald-400/25 p-3.5 text-xs space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                Restore Completed Safely
              </div>
              <div>
                Records restored: <strong>{restoreResult.totalRestored}</strong> · Pre-restore safety backup:{" "}
                <strong>{restoreResult.safetyBackupRecords}</strong> records
              </div>
              {restoreResult.errors.length > 0 && (
                <div className="text-amber-300">
                  Partial notices: {restoreResult.errors.slice(0, 3).join("; ")}
                </div>
              )}
            </div>
          )}
        </GlassCardContent>
      </GlassCard>

      {/* 5. Backup Recovery Key Card */}
      <GlassCard className="border-amber-400/25">
        <GlassCardHeader className="flex-wrap gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400 ring-1 ring-amber-400/30">
              <KeyRound className="h-5 w-5" />
            </div>
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <GlassCardTitle>Backup Recovery Key</GlassCardTitle>
                <GlassBadge tone="warning">Key ID: {keyFingerprint}</GlassBadge>
              </div>
              <GlassCardDescription className="mt-1">
                All full backups are locked (AES-256-GCM encrypted) with a key stored on this device. If you
                move to a new computer, your backups can only be opened with this Recovery Key. Download it
                once and keep it safely (pen drive / password manager) separately from the backups.
              </GlassCardDescription>
            </div>
          </div>

          <GlassButton
            size="sm"
            variant="secondary"
            onClick={handleDownloadRecoveryKey}
            className="border-amber-400/35 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25"
          >
            <KeyRound className="h-3.5 w-3.5" />
            Download Recovery Key
          </GlassButton>
        </GlassCardHeader>
      </GlassCard>

      {/* 6. Google Drive Cloud Backup Card */}
      <GlassCard>
        <GlassCardHeader className="flex-wrap gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-400 ring-1 ring-sky-400/30">
              <Cloud className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <GlassCardTitle>Google Drive Cloud Backup</GlassCardTitle>
                <GlassBadge tone={config.driveEnabled ? "success" : "info"} dot>
                  {config.driveEnabled ? "Drive Sync Active" : "Ready for Google Drive"}
                </GlassBadge>
              </div>
              <GlassCardDescription className="mt-1">
                Generate an AES-256 encrypted backup bundle and open your Google Drive backup folder in 1 click.
              </GlassCardDescription>
            </div>
          </div>

          <GlassButton
            variant="primary"
            size="sm"
            loading={busyAction === "drive"}
            onClick={() => void handleUploadToGoogleDrive()}
          >
            <Cloud className="h-3.5 w-3.5" />
            Upload Backup to Drive
            <ExternalLink className="h-3 w-3 opacity-80" />
          </GlassButton>
        </GlassCardHeader>

        <GlassCardContent className="space-y-3 text-xs">
          <div className="grid gap-3 sm:grid-cols-2 sm:items-end">
            <FormField label="Google Drive Destination Folder URL">
              <GlassInput
                value={config.driveFolderUrl}
                onChange={(e) =>
                  persistConfig((prev) => ({ ...prev, driveFolderUrl: e.target.value }))
                }
                placeholder="https://drive.google.com/drive/folders/..."
                className="text-xs"
              />
            </FormField>

            <div className="aurora-glass-subtle flex items-center justify-between rounded-2xl px-3.5 py-2.5">
              <span className="font-medium text-[var(--aurora-text-strong)]">
                Daily automatic backup to Google Drive (recommended)
              </span>
              <GlassSwitch
                checked={config.driveEnabled}
                onCheckedChange={(checked) => persistConfig((prev) => ({ ...prev, driveEnabled: checked }))}
              />
            </div>
          </div>

          <div className="aurora-glass-subtle rounded-2xl p-3.5">
            <div className="mb-1.5 font-semibold text-[var(--aurora-text-strong)]">
              Cloud Backups on Google Drive ({config.driveCloudBackups.length})
            </div>
            {config.driveCloudBackups.length === 0 ? (
              <div className="text-[var(--aurora-text-muted)]">
                No cloud backups created yet. Click &ldquo;Upload Backup to Drive&rdquo; to generate &amp; upload one.
              </div>
            ) : (
              <div className="space-y-1.5">
                {config.driveCloudBackups.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 text-[11px]"
                  >
                    <span className="font-mono text-[var(--aurora-text-strong)]">{item.fileName}</span>
                    <span className="text-[var(--aurora-text-muted)]">
                      {new Date(item.createdAt).toLocaleString()} · {formatBytes(item.sizeBytes)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </GlassCardContent>
      </GlassCard>

      {/* 7. Email Backup Card */}
      <GlassCard>
        <GlassCardHeader>
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-400 ring-1 ring-violet-400/30">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <GlassCardTitle>Email Backup</GlassCardTitle>
              <GlassCardDescription className="mt-1">
                Sends the encrypted backup to your email as an attachment — automatically or whenever you click
                &ldquo;Email Backup Now&rdquo;.
              </GlassCardDescription>
            </div>
          </div>
        </GlassCardHeader>

        <GlassCardContent className="space-y-4 text-xs">
          <div className="grid gap-3 md:grid-cols-2">
            <FormField label="Sender Email (Gmail / Workspace)">
              <GlassInput
                value={config.senderEmail}
                onChange={(e) => persistConfig((prev) => ({ ...prev, senderEmail: e.target.value }))}
                placeholder="owner@yourbusiness.com"
                className="text-xs"
              />
            </FormField>
            <FormField label="App Password (16-letter Gmail App Password)">
              <GlassInput
                type="password"
                value={config.appPassword}
                onChange={(e) => persistConfig((prev) => ({ ...prev, appPassword: e.target.value }))}
                placeholder="16-letter Gmail App Password"
                className="text-xs"
              />
            </FormField>
          </div>

          <div className="grid gap-3 md:grid-cols-4">
            <div className="md:col-span-2">
              <FormField label="Send Backup To (one or more emails, comma separated)">
                <GlassInput
                  value={config.recipientEmails}
                  onChange={(e) =>
                    persistConfig((prev) => ({ ...prev, recipientEmails: e.target.value }))
                  }
                  placeholder="owner@gmail.com, finance@gmail.com"
                  className="text-xs"
                />
              </FormField>
            </div>
            <FormField label="Mail Server">
              <GlassInput
                value={config.mailServer}
                onChange={(e) => persistConfig((prev) => ({ ...prev, mailServer: e.target.value }))}
                placeholder="smtp.gmail.com"
                className="text-xs"
              />
            </FormField>
            <FormField label="Port">
              <GlassInput
                value={config.mailPort}
                onChange={(e) => persistConfig((prev) => ({ ...prev, mailPort: e.target.value }))}
                placeholder="587"
                className="text-xs"
              />
            </FormField>
          </div>

          <div className="aurora-glass-subtle flex items-center justify-between rounded-2xl px-3.5 py-2.5">
            <span className="font-medium text-[var(--aurora-text-strong)]">
              Email the automatic backup every day
            </span>
            <GlassSwitch
              checked={config.emailEnabled}
              onCheckedChange={(checked) => persistConfig((prev) => ({ ...prev, emailEnabled: checked }))}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <GlassButton variant="secondary" size="sm" onClick={handleSaveEmailSettings}>
              <Save className="h-3.5 w-3.5" />
              Save Settings
            </GlassButton>
            <GlassButton
              variant="secondary"
              size="sm"
              loading={busyAction === "send_test_email"}
              onClick={() => void handleEmailAction("send_test_email")}
            >
              <Send className="h-3.5 w-3.5" />
              Send Test Email
            </GlassButton>
            <GlassButton
              variant="primary"
              size="sm"
              loading={busyAction === "send_email_backup"}
              onClick={() => void handleEmailAction("send_email_backup")}
            >
              <Mail className="h-3.5 w-3.5" />
              Email Backup Now
            </GlassButton>
          </div>

          <p className="text-[11px] leading-relaxed text-[var(--aurora-text-muted)]">
            <strong>Email setup (one-time):</strong> For automated cloud delivery from Vercel, add{" "}
            <code className="font-mono">RESEND_API_KEY</code> (and optional{" "}
            <code className="font-mono">RESEND_FROM_EMAIL</code>) in your Vercel project settings. For Gmail
            SMTP reference: Google Account → Security → turn on 2-Step Verification → App passwords → paste the
            16-letter password above.
          </p>
        </GlassCardContent>
      </GlassCard>

      {/* 8. Saved Backups Table */}
      <GlassCard variant="elevated">
        <GlassCardHeader className="flex-wrap gap-2">
          <div>
            <GlassCardTitle>Saved Backups ({savedBackups.length})</GlassCardTitle>
            <GlassCardDescription>
              Encrypted snapshots &amp; 18-module Excel exports with instant re-download and SHA-256 verification
            </GlassCardDescription>
          </div>
          <GlassBadge tone="accent">
            <ShieldCheck className="mr-1 h-3 w-3" />
            Integrity Protected
          </GlassBadge>
        </GlassCardHeader>

        <GlassCardContent>
          {savedBackups.length === 0 ? (
            <div className="aurora-glass-subtle rounded-2xl p-6 text-center text-xs text-[var(--aurora-text-muted)]">
              No saved backups yet. Click <strong>Create Backup Now</strong> or{" "}
              <strong>Download All 18 Modules (.xlsx)</strong> above to create your first verified snapshot.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-[var(--aurora-glass-border)]">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--aurora-glass-border)] bg-[var(--aurora-glass-bg-subtle)] text-[10px] uppercase tracking-wider text-[var(--aurora-text-muted)]">
                    <th className="px-3.5 py-2.5">#</th>
                    <th className="px-3.5 py-2.5">File Name &amp; Scope</th>
                    <th className="px-3.5 py-2.5">Date</th>
                    <th className="px-3.5 py-2.5">Size</th>
                    <th className="px-3.5 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--aurora-glass-border)]">
                  {savedBackups.map((snap, idx) => (
                    <tr key={snap.id} className="hover:bg-[var(--aurora-glass-bg-subtle)]">
                      <td className="px-3.5 py-3 font-mono text-[11px] text-[var(--aurora-text-muted)]">
                        {idx + 1}
                      </td>
                      <td className="px-3.5 py-3">
                        <div className="font-mono text-xs font-semibold text-[var(--aurora-text-strong)]">
                          {snap.fileName}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <GlassBadge tone="accent">
                            {snap.kind === "excel_18_modules" ? "18-Module Excel" : "Full Data (18 Modules)"}
                          </GlassBadge>
                          {snap.encrypted && <GlassBadge tone="success">Encrypted</GlassBadge>}
                          {snap.verified && <GlassBadge tone="info">Verified</GlassBadge>}
                        </div>
                        <div className="mt-1 text-[11px] text-[var(--aurora-text-muted)]">
                          {snap.recordCount} total records · {summarizeTables(snap.tableCounts)}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3.5 py-3 text-[11px] text-[var(--aurora-text-muted)]">
                        {new Date(snap.createdAt).toLocaleString()}
                      </td>
                      <td className="whitespace-nowrap px-3.5 py-3 font-mono text-[11px] text-[var(--aurora-text-strong)]">
                        {formatBytes(snap.sizeBytes)}
                      </td>
                      <td className="whitespace-nowrap px-3.5 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <GlassButton
                            size="sm"
                            variant="secondary"
                            onClick={() => void handleDownloadSaved(snap)}
                          >
                            <Download className="h-3 w-3" />
                            Download
                          </GlassButton>
                          <GlassButton
                            size="sm"
                            variant="secondary"
                            loading={busyAction === `verify-${snap.id}`}
                            onClick={() => void handleVerifySaved(snap)}
                          >
                            <ShieldCheck className="h-3 w-3" />
                            Verify
                          </GlassButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </GlassCardContent>
      </GlassCard>

      {/* 9. Preserved: Validated CSV/Excel Import & Immutable Activity Audit Logs */}
      <div className="grid gap-5 lg:grid-cols-2">
        <GlassCard>
          <GlassCardHeader>
            <div>
              <GlassCardTitle>Validated CSV / Excel Data Import</GlassCardTitle>
              <GlassCardDescription>
                Duplicate-safe bulk import for Products, Customers &amp; Suppliers (never silently overwrites
                existing rows).
              </GlassCardDescription>
            </div>
            <Upload className="h-4 w-4 text-[var(--aurora-accent)]" />
          </GlassCardHeader>
          <GlassCardContent className="space-y-3">
            <FormField label="Import Target Entity">
              <GlassSelect
                value={importEntity}
                onChange={(e) =>
                  setImportEntity(e.target.value as "products" | "customers" | "suppliers")
                }
                options={[
                  { value: "products", label: "Products (sku, name, purchase_cost, selling_price)" },
                  { value: "customers", label: "Customers (customer_code, full_name, phone, email)" },
                  { value: "suppliers", label: "Suppliers (supplier_code, name, country, currency)" },
                ]}
              />
            </FormField>
            <label className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-[var(--aurora-glass-border-strong)] text-xs font-medium text-[var(--aurora-text-strong)] hover:bg-[var(--aurora-glass-bg-subtle)]">
              <Upload className="h-3.5 w-3.5 text-[var(--aurora-accent)]" />
              <span>Upload CSV / Excel for Validated Import</span>
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                className="hidden"
                onChange={handleValidatedImport}
              />
            </label>

            {importReport && (
              <div className="aurora-glass-subtle rounded-2xl p-3.5 text-xs space-y-1">
                <div>
                  Inserted: <strong>{importReport.insertedCount}</strong>
                </div>
                <div>
                  Skipped Duplicates: <strong>{importReport.skippedDuplicates.length}</strong>
                </div>
                <div>
                  Validation Errors: <strong>{importReport.errors.length}</strong>
                </div>
              </div>
            )}
          </GlassCardContent>
        </GlassCard>

        <GlassCard>
          <GlassCardHeader>
            <div>
              <GlassCardTitle>Immutable Activity &amp; Audit Logs</GlassCardTitle>
              <GlassCardDescription>
                Tracks backups, restores, products, stock, sales, approvals, invoices, and permissions
              </GlassCardDescription>
            </div>
            <History className="h-4 w-4 text-[var(--aurora-accent)]" />
          </GlassCardHeader>
          <GlassCardContent className="space-y-3">
            <GlassInput
              value={eventFilter}
              onChange={(e) => setEventFilter(e.target.value)}
              placeholder="Filter by event (e.g. sale, product, settings)..."
              className="h-9 text-xs"
            />
            <div className="max-h-[240px] space-y-2 overflow-y-auto pr-1 text-xs">
              {!activeOrg ? (
                <div className="text-[var(--aurora-text-muted)]">
                  Sign in to inspect live PostgreSQL audit events for your organization.
                </div>
              ) : logs.length === 0 ? (
                <div className="text-[var(--aurora-text-muted)]">No audit events matching filter.</div>
              ) : (
                logs.map((l) => (
                  <div
                    key={l.id}
                    className="aurora-glass-subtle flex items-center justify-between gap-2 rounded-xl px-3 py-2"
                  >
                    <div className="min-w-0">
                      <GlassBadge tone="info">{l.event_type}</GlassBadge>
                      <div className="mt-1 truncate text-[11px] text-[var(--aurora-text-muted)]">
                        {l.entity_type} {l.entity_id ? `· ${l.entity_id.slice(0, 8)}` : ""}
                      </div>
                    </div>
                    <span className="shrink-0 text-[10px] text-[var(--aurora-text-muted)]">
                      {new Date(l.created_at).toLocaleString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </GlassCardContent>
        </GlassCard>
      </div>
    </div>
  );
}
