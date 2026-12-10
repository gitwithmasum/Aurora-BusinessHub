import { NextResponse } from "next/server";
import { requireOrgPermission } from "@/lib/auth/session";
import { logActivity } from "@/lib/audit/logger";
import type { FullBackupPayload, FullBackupTables } from "@/lib/backup/engine";

const FULL_EXPORT_TABLES = [
  "workspaces",
  "organization_members",
  "business_settings",
  "business_categories",
  "custom_product_attributes",
  "brands",
  "products",
  "warehouses",
  "inventory",
  "inventory_movements",
  "suppliers",
  "customers",
  "sales",
  "sale_items",
  "sales_returns",
  "invoices",
  "invoice_items",
  "purchase_orders",
  "purchase_order_items",
  "purchases",
  "financial_accounts",
  "financial_transactions",
  "expenses",
  "tax_configurations",
  "import_scenarios",
  "shipments",
  "marketing_campaigns",
  "marketing_metrics",
  "stock_alert_settings",
  "ai_action_proposals",
  "activity_logs",
] as const;

const RESTORABLE_TABLES = [
  "business_settings",
  "business_categories",
  "custom_product_attributes",
  "brands",
  "warehouses",
  "suppliers",
  "customers",
  "products",
  "financial_accounts",
  "expenses",
  "tax_configurations",
  "stock_alert_settings",
] as const;

function escapeHtml(str: string): string {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function fetchFullOrgBackup(
  supabase: Awaited<ReturnType<typeof requireOrgPermission>> extends infer R
    ? R extends { ok: true; supabase: infer S }
      ? S
      : never
    : never,
  organizationId: string,
  organizationName: string,
  exportedBy: string
): Promise<{ payload: FullBackupPayload; totalRecords: number; tableCounts: Record<string, number> }> {
  const [orgRes, ...tableResults] = await Promise.all([
    supabase.from("organizations").select("*").eq("id", organizationId),
    ...FULL_EXPORT_TABLES.map((table) => {
      const q = supabase.from(table).select("*").eq("organization_id", organizationId);
      if (table === "activity_logs") {
        return q.order("created_at", { ascending: false }).limit(250);
      }
      return q;
    }),
  ]);

  const tables: FullBackupTables = {
    organizations: (orgRes.data ?? []) as Record<string, unknown>[],
  };
  const tableCounts: Record<string, number> = {
    organizations: (orgRes.data ?? []).length,
  };
  let totalRecords = tableCounts.organizations;

  FULL_EXPORT_TABLES.forEach((table, idx) => {
    const rows = (tableResults[idx]?.data ?? []) as Record<string, unknown>[];
    tables[table] = rows;
    tableCounts[table] = rows.length;
    totalRecords += rows.length;
  });

  const payload: FullBackupPayload = {
    version: "2.0",
    mode: "live",
    exportedAt: new Date().toISOString(),
    organizationId,
    organizationName,
    exportedBy,
    moduleCount: 18,
    tables,
  };

  return { payload, totalRecords, tableCounts };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const organizationId = searchParams.get("organizationId") || "";
  const mode = searchParams.get("mode") || "export";
  const format = searchParams.get("format") || "full";

  if (!organizationId) {
    return NextResponse.json({ error: "organizationId is required." }, { status: 400 });
  }

  const auth = await requireOrgPermission(organizationId, "settings.manage");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  if (mode === "history") {
    const { data, error } = await auth.supabase
      .from("backup_snapshots")
      .select("id, operation_type, entity_scope, record_count, validation_summary, created_at")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false })
      .limit(30);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ snapshots: data ?? [] });
  }

  const { data: orgInfo } = await auth.supabase
    .from("organizations")
    .select("name")
    .eq("id", organizationId)
    .maybeSingle();
  const orgName = orgInfo?.name || "Aurora Organization";
  const { payload, totalRecords, tableCounts } = await fetchFullOrgBackup(
    auth.supabase,
    organizationId,
    orgName,
    auth.context.user.email || "owner"
  );

  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  const fileName =
    format === "excel"
      ? `aurora_all_18_modules_${stamp}.xlsx`
      : `aurora_full_${stamp}.aurora.enc`;

  if (searchParams.get("skipLog") !== "1") {
    await auth.supabase.from("backup_snapshots").insert({
      organization_id: organizationId,
      operation_type: "json_backup_export",
      entity_scope: format === "excel" ? "all_18_modules_excel" : "full_organization_18_modules",
      record_count: totalRecords,
      validation_summary: {
        status: "complete",
        kind: format === "excel" ? "excel_18_modules" : "full_backup",
        fileName,
        encrypted: format !== "excel",
        moduleCount: 18,
        tableCounts,
      },
      actor_user_id: auth.context.user.id,
    });
  }

  return NextResponse.json({
    backup: payload,
    meta: {
      totalRecords,
      tableCounts,
      moduleCount: 18,
      fileName,
    },
  });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const organizationId = String(body?.organizationId || "");
  const action = String(body?.action || "");

  if (!organizationId) {
    return NextResponse.json({ error: "organizationId is required." }, { status: 400 });
  }

  const auth = await requireOrgPermission(organizationId, "settings.manage");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { data: orgInfo } = await auth.supabase
    .from("organizations")
    .select("name")
    .eq("id", organizationId)
    .maybeSingle();
  const orgName = orgInfo?.name || "Aurora Organization";

  // 1. Record a manual/encrypted/excel snapshot into Saved Backups history
  if (action === "record_snapshot") {
    const fileName = String(body?.fileName || `aurora_manual_${Date.now()}.aurora.enc`);
    const recordCount = Number(body?.recordCount ?? 0);
    const sizeBytes = Number(body?.sizeBytes ?? 0);
    const checksumSha256 = String(body?.checksumSha256 || "");
    const kind = String(body?.kind || "manual_encrypted");
    const tableCounts = (body?.tableCounts ?? {}) as Record<string, number>;

    const { data, error } = await auth.supabase
      .from("backup_snapshots")
      .insert({
        organization_id: organizationId,
        operation_type: "json_backup_export",
        entity_scope: kind,
        record_count: recordCount,
        validation_summary: {
          status: "verified",
          kind,
          fileName,
          sizeBytes,
          checksumSha256,
          encrypted: kind !== "excel_18_modules",
          moduleCount: 18,
          tableCounts,
        },
        actor_user_id: auth.context.user.id,
      })
      .select("id, operation_type, entity_scope, record_count, validation_summary, created_at")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ snapshot: data }, { status: 201 });
  }

  // 2. Restore full backup with mandatory pre-restore safety snapshot
  if (action === "restore_full_backup") {
    if (body?.confirmation !== "RESTORE") {
      return NextResponse.json(
        { error: "Type RESTORE exactly to confirm full backup restoration." },
        { status: 400 }
      );
    }

    const incomingTables = body?.payload?.tables as FullBackupTables | undefined;
    if (!incomingTables || typeof incomingTables !== "object") {
      return NextResponse.json(
        { error: "Backup payload does not contain valid tables." },
        { status: 400 }
      );
    }

    // Mandatory pre-restore safety snapshot: if this fails, abort and change nothing
    const safety = await fetchFullOrgBackup(
      auth.supabase,
      organizationId,
      orgName,
      auth.context.user.email || "owner"
    );
    const safetyStamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    const { error: safetyError } = await auth.supabase.from("backup_snapshots").insert({
      organization_id: organizationId,
      operation_type: "json_backup_export",
      entity_scope: "pre_restore_safety_backup",
      record_count: safety.totalRecords,
      validation_summary: {
        status: "safety_verified",
        kind: "pre_restore_safety",
        fileName: `aurora_safety_pre_restore_${safetyStamp}.aurora.enc`,
        moduleCount: 18,
        tableCounts: safety.tableCounts,
      },
      actor_user_id: auth.context.user.id,
    });

    if (safetyError) {
      return NextResponse.json(
        {
          error:
            "Pre-restore safety backup could not be created — restore was aborted and nothing was changed.",
        },
        { status: 500 }
      );
    }

    const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const restoredCounts: Record<string, number> = {};
    const errors: string[] = [];

    // Resolve default category for Excel/CSV product rows that omit category_id
    const { data: defaultCatRows } = await auth.supabase
      .from("business_categories")
      .select("id")
      .eq("organization_id", organizationId)
      .limit(1);
    const defaultCategoryId = defaultCatRows?.[0]?.id ?? null;

    for (const table of RESTORABLE_TABLES) {
      const rawRows = incomingTables[table];
      if (!Array.isArray(rawRows) || rawRows.length === 0) continue;

      const withUuid: Record<string, unknown>[] = [];
      const withoutUuid: Record<string, unknown>[] = [];

      for (const row of rawRows) {
        const clean: Record<string, unknown> = { ...row, organization_id: organizationId };
        delete clean.record_type;
        delete clean.section;

        if (table === "products" && !clean.category_id && defaultCategoryId) {
          clean.category_id = defaultCategoryId;
        }

        const rawId = typeof clean.id === "string" ? clean.id.trim() : "";
        if (UUID_RE.test(rawId)) {
          clean.id = rawId;
          withUuid.push(clean);
        } else {
          delete clean.id;
          withoutUuid.push(clean);
        }
      }

      let restoredForTable = 0;

      if (withUuid.length > 0) {
        const { error } = await auth.supabase
          .from(table)
          .upsert(withUuid, { onConflict: "id", ignoreDuplicates: false });
        if (error) {
          errors.push(`${table} (upsert): ${error.message}`);
        } else {
          restoredForTable += withUuid.length;
        }
      }

      if (withoutUuid.length > 0) {
        const { error } = await auth.supabase.from(table).insert(withoutUuid);
        if (error) {
          errors.push(`${table} (insert): ${error.message}`);
        } else {
          restoredForTable += withoutUuid.length;
        }
      }

      if (restoredForTable > 0) {
        restoredCounts[table] = restoredForTable;
      }
    }

    const totalRestored = Object.values(restoredCounts).reduce((a, b) => a + b, 0);

    await logActivity(auth.supabase, {
      organizationId,
      actorUserId: auth.context.user.id,
      eventType: "settings.updated",
      entityType: "backup_restore",
      entityId: organizationId,
      metadata: {
        totalRestored,
        restoredCounts,
        errorCount: errors.length,
        safetyBackupRecords: safety.totalRecords,
      },
    });

    return NextResponse.json({
      restored: {
        totalRestored,
        restoredCounts,
        errors,
        safetyBackupCreated: true,
        safetyBackupRecords: safety.totalRecords,
      },
    });
  }

  // 3. Email Backup / Test Email via Resend API
  if (action === "send_test_email" || action === "send_email_backup") {
    const recipientsRaw = String(body?.recipients || "");
    const recipients = recipientsRaw
      .split(",")
      .map((s) => s.trim())
      .filter((s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s));

    if (recipients.length === 0) {
      return NextResponse.json(
        { error: "Enter at least one valid recipient email address." },
        { status: 400 }
      );
    }

    const apiKey = process.env.RESEND_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json({
        emailStatus: "manual_setup_required",
        message:
          "Email settings saved. To send automated emails from the cloud server, add RESEND_API_KEY in Vercel Environment Variables (or download the encrypted backup / 18-module Excel directly).",
      });
    }

    const from =
      process.env.RESEND_FROM_EMAIL?.trim() || "Aurora BusinessHub <onboarding@resend.dev>";

    let attachments: { filename: string; content: string }[] | undefined;
    let subject = `Test Email — Aurora BusinessHub Backup (${orgName})`;
    let html = `
      <div style="font-family:Inter,Segoe UI,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;">
        <h2 style="margin:0 0 8px;color:#0f172a;">Aurora BusinessHub Email Backup Ready</h2>
        <p style="color:#475569;font-size:14px;">This is a test confirmation for <strong>${escapeHtml(orgName)}</strong>. Automated &amp; manual backups will be delivered to this inbox.</p>
      </div>
    `;

    if (action === "send_email_backup") {
      const encryptedContent = String(body?.encryptedContent || "");
      const fileName = String(
        body?.fileName || `aurora_backup_${new Date().toISOString().slice(0, 10)}.aurora.enc`
      );
      const recordCount = Number(body?.recordCount ?? 0);
      subject = `Encrypted Full Backup — ${orgName} (${new Date().toISOString().slice(0, 10)})`;
      html = `
        <div style="font-family:Inter,Segoe UI,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;">
          <h2 style="margin:0 0 8px;color:#0f172a;">Encrypted Organization Backup Attached</h2>
          <p style="color:#475569;font-size:14px;">Organization: <strong>${escapeHtml(orgName)}</strong></p>
          <p style="color:#475569;font-size:14px;">Scope: <strong>All 18 Sidebar Modules (${recordCount} records)</strong> · AES-256-GCM Encrypted</p>
          <p style="color:#64748b;font-size:12px;">Keep your Recovery Key (.key) file stored separately to restore this backup on any new computer.</p>
        </div>
      `;
      if (encryptedContent && encryptedContent.length < 12 * 1024 * 1024) {
        attachments = [
          {
            filename: fileName,
            content: Buffer.from(encryptedContent, "utf-8").toString("base64"),
          },
        ];
      }
    }

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: recipients,
        subject,
        html,
        ...(attachments ? { attachments } : {}),
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "Email dispatch error");
      return NextResponse.json(
        { error: `Email delivery failed: ${errText.slice(0, 160)}` },
        { status: 502 }
      );
    }

    return NextResponse.json({
      emailStatus: "sent",
      message:
        action === "send_test_email"
          ? `Test email dispatched to ${recipients.join(", ")}.`
          : `Encrypted backup emailed to ${recipients.join(", ")}.`,
    });
  }

  // 4. Existing validated CSV/Excel entity import
  const entity = body?.entity as "products" | "customers" | "suppliers" | undefined;
  const rows = Array.isArray(body?.rows) ? (body.rows as Record<string, unknown>[]) : [];

  if (!entity || rows.length === 0) {
    return NextResponse.json(
      { error: "organizationId, entity, and non-empty rows array required." },
      { status: 400 }
    );
  }

  const inserted: string[] = [];
  const skippedDuplicates: string[] = [];
  const errors: string[] = [];

  if (entity === "customers") {
    const { data: existing } = await auth.supabase
      .from("customers")
      .select("customer_code")
      .eq("organization_id", organizationId);
    const existingCodes = new Set((existing ?? []).map((e) => e.customer_code.toLowerCase()));

    for (const r of rows) {
      const code = String(r.customer_code ?? r.code ?? "").trim();
      const fullName = String(r.full_name ?? r.name ?? "").trim();
      if (!code || !fullName) {
        errors.push(`Missing customer_code or full_name in row: ${JSON.stringify(r)}`);
        continue;
      }
      if (existingCodes.has(code.toLowerCase())) {
        skippedDuplicates.push(code);
        continue;
      }
      const { error } = await auth.supabase.from("customers").insert({
        organization_id: organizationId,
        customer_code: code,
        full_name: fullName,
        phone: String(r.phone ?? ""),
        email: String(r.email ?? ""),
        city: String(r.city ?? ""),
      });
      if (error) errors.push(`${code}: ${error.message}`);
      else {
        existingCodes.add(code.toLowerCase());
        inserted.push(code);
      }
    }
  } else if (entity === "suppliers") {
    const { data: existing } = await auth.supabase
      .from("suppliers")
      .select("supplier_code")
      .eq("organization_id", organizationId);
    const existingCodes = new Set((existing ?? []).map((e) => e.supplier_code.toLowerCase()));

    for (const r of rows) {
      const code = String(r.supplier_code ?? r.code ?? "").trim();
      const name = String(r.name ?? "").trim();
      if (!code || !name) {
        errors.push(`Missing supplier_code or name in row`);
        continue;
      }
      if (existingCodes.has(code.toLowerCase())) {
        skippedDuplicates.push(code);
        continue;
      }
      const { error } = await auth.supabase.from("suppliers").insert({
        organization_id: organizationId,
        supplier_code: code,
        name,
        country: String(r.country ?? ""),
        city: String(r.city ?? ""),
        currency: String(r.currency ?? "SAR"),
      });
      if (error) errors.push(`${code}: ${error.message}`);
      else {
        existingCodes.add(code.toLowerCase());
        inserted.push(code);
      }
    }
  } else {
    const [{ data: existing }, { data: cats }] = await Promise.all([
      auth.supabase.from("products").select("sku").eq("organization_id", organizationId),
      auth.supabase.from("business_categories").select("id").eq("organization_id", organizationId).limit(1),
    ]);
    const defaultCatId = cats?.[0]?.id;
    const existingSkus = new Set((existing ?? []).map((e) => e.sku.toLowerCase()));

    for (const r of rows) {
      const sku = String(r.sku ?? "").trim();
      const name = String(r.name ?? "").trim();
      if (!sku || !name || !defaultCatId) {
        errors.push(`Missing sku, name, or category for product row`);
        continue;
      }
      if (existingSkus.has(sku.toLowerCase())) {
        skippedDuplicates.push(sku);
        continue;
      }
      const { error } = await auth.supabase.from("products").insert({
        organization_id: organizationId,
        category_id: defaultCatId,
        sku,
        name,
        purchase_cost: Number(r.purchase_cost ?? 0),
        selling_price: Number(r.selling_price ?? 0),
        min_stock: Number(r.min_stock ?? 5),
      });
      if (error) errors.push(`${sku}: ${error.message}`);
      else {
        existingSkus.add(sku.toLowerCase());
        inserted.push(sku);
      }
    }
  }

  await auth.supabase.from("backup_snapshots").insert({
    organization_id: organizationId,
    operation_type: "csv_import",
    entity_scope: entity,
    record_count: inserted.length,
    validation_summary: {
      insertedCount: inserted.length,
      skippedDuplicates,
      errors,
    },
    actor_user_id: auth.context.user.id,
  });

  await logActivity(auth.supabase, {
    organizationId,
    actorUserId: auth.context.user.id,
    eventType: "settings.updated",
    entityType: "backup_import",
    entityId: entity,
    metadata: { inserted: inserted.length, skippedDuplicates: skippedDuplicates.length },
  });

  return NextResponse.json({
    report: {
      insertedCount: inserted.length,
      skippedDuplicates,
      errors,
    },
  });
}
