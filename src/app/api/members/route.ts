import { NextResponse } from "next/server";
import { requireOrgPermission } from "@/lib/auth/session";
import { ROLE_PORTALS, type RoleKey } from "@/lib/auth/rbac";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import {
  memberProvisionSchema,
  memberRoleUpdateSchema,
} from "@/lib/validators/part2";
import { logActivity } from "@/lib/audit/logger";

function escapeHtml(str: string): string {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function sendStaffCredentialsEmail(params: {
  to: string;
  fullName: string;
  organizationName: string;
  roleLabel: string;
  portalName: string;
  portalScope: string;
  loginUrl: string;
  temporaryPassword: string | null;
  existingUser: boolean;
}): Promise<{ status: "sent_resend" | "manual_share_ready"; detail: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return {
      status: "manual_share_ready",
      detail:
        "Account provisioned & ready to sign in immediately. Add RESEND_API_KEY in Vercel for automated branded emails, or share credentials with 1 click below.",
    };
  }

  const from =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    "Aurora BusinessHub <onboarding@resend.dev>";

  const credentialBlock = params.existingUser
    ? `<p style="margin:12px 0;color:#334155;">Your existing Aurora BusinessHub account has been granted access to <strong>${escapeHtml(params.organizationName)}</strong>. Sign in using your existing password or Google account.</p>`
    : `<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:14px 16px;margin:16px 0;font-family:monospace;font-size:13px;color:#0f172a;">
        <div><strong>Login Email:</strong> ${escapeHtml(params.to)}</div>
        <div style="margin-top:6px;"><strong>Temporary Password:</strong> ${escapeHtml(params.temporaryPassword ?? "")}</div>
       </div>
       <p style="font-size:12px;color:#64748b;">For security, please change your password under Profile → Security after signing in.</p>`;

  const html = `<!DOCTYPE html>
<html>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#f1f5f9;padding:24px;margin:0;">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:18px;padding:28px;border:1px solid #e2e8f0;">
    <div style="font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#0284c7;">AURORA BUSINESS HUB</div>
    <h2 style="margin:8px 0 4px;color:#0f172a;font-size:20px;">Welcome to ${escapeHtml(params.organizationName)}</h2>
    <p style="margin:0 0 14px;color:#475569;font-size:14px;">Hi ${escapeHtml(params.fullName)}, you have been added as <strong>${escapeHtml(params.roleLabel)}</strong> (${escapeHtml(params.portalName)}).</p>
    <p style="margin:0 0 14px;color:#64748b;font-size:13px;">Portal Access: ${escapeHtml(params.portalScope)}</p>
    ${credentialBlock}
    <a href="${escapeHtml(params.loginUrl)}" style="display:inline-block;margin-top:8px;background:#0f172a;color:#ffffff;text-decoration:none;font-weight:600;font-size:13px;padding:11px 20px;border-radius:999px;">Sign In to Your Portal →</a>
  </div>
</body>
</html>`;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: `Your ${params.organizationName} Login Details — Aurora BusinessHub`,
        html,
      }),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      return {
        status: "manual_share_ready",
        detail: `Account is live & ready to sign in, but Resend returned ${res.status}. ${errBody.slice(0, 120)}`,
      };
    }

    return {
      status: "sent_resend",
      detail: `Login credentials emailed automatically to ${params.to}.`,
    };
  } catch {
    return {
      status: "manual_share_ready",
      detail: "Account is live & ready to sign in. Share credentials via 1-click Email or WhatsApp below.",
    };
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const organizationId = searchParams.get("organizationId") || "";
  if (!organizationId) {
    return NextResponse.json({ error: "organizationId is required." }, { status: 400 });
  }

  const auth = await requireOrgPermission(organizationId, "dashboard.read");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { data, error } = await auth.supabase
    .from("organization_members")
    .select(
      `
      id,
      user_id,
      role_key,
      status,
      created_at,
      profiles:user_id (email, full_name, phone, avatar_path)
    `
    )
    .eq("organization_id", organizationId)
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ members: data ?? [] });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = memberProvisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed.", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const v = parsed.data;
  const auth = await requireOrgPermission(v.organizationId, "members.manage");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const normalizedEmail = v.email.trim().toLowerCase();

  let admin;
  try {
    admin = createSupabaseAdminClient();
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "SUPABASE_SERVICE_ROLE_KEY is required on the server to provision team logins.",
      },
      { status: 500 }
    );
  }

  // 1. Resolve role definition + organization name
  const [{ data: roleRow }, { data: orgRow }] = await Promise.all([
    admin.from("roles").select("id, key").eq("key", v.roleKey).single(),
    admin.from("organizations").select("id, name").eq("id", v.organizationId).single(),
  ]);

  if (!roleRow || !orgRow) {
    return NextResponse.json(
      { error: "Role definition or organization not found." },
      { status: 400 }
    );
  }

  // 2. Check if user already exists in profiles/auth, otherwise create confirmed Auth login immediately
  let targetUserId: string | null = null;
  let existingUser = false;

  const { data: existingProfile } = await admin
    .from("profiles")
    .select("id, email, full_name")
    .ilike("email", normalizedEmail)
    .maybeSingle();

  if (existingProfile?.id) {
    targetUserId = existingProfile.id;
    existingUser = true;
  } else {
    const { data: createdAuth, error: createErr } =
      await admin.auth.admin.createUser({
        email: normalizedEmail,
        password: v.temporaryPassword,
        email_confirm: true,
        user_metadata: {
          full_name: v.fullName,
          assigned_role: v.roleKey,
          invited_to_org: v.organizationId,
        },
      });

    if (createErr) {
      // Fallback: user may exist in auth.users even if missing in profiles
      if (createErr.message.toLowerCase().includes("already")) {
        const { data: usersList } = await admin.auth.admin.listUsers({
          page: 1,
          perPage: 1000,
        });
        const found = usersList?.users?.find(
          (u) => u.email?.toLowerCase() === normalizedEmail
        );
        if (found) {
          targetUserId = found.id;
          existingUser = true;
        } else {
          return NextResponse.json({ error: createErr.message }, { status: 400 });
        }
      } else {
        return NextResponse.json({ error: createErr.message }, { status: 400 });
      }
    } else if (createdAuth?.user?.id) {
      targetUserId = createdAuth.user.id;
    }
  }

  if (!targetUserId) {
    return NextResponse.json(
      { error: "Could not provision user identity." },
      { status: 500 }
    );
  }

  // 3. Ensure profile row exists and has full_name
  await admin.from("profiles").upsert(
    {
      id: targetUserId,
      email: normalizedEmail,
      full_name: v.fullName,
    },
    { onConflict: "id" }
  );

  // 4. Upsert organization membership
  const { data: memberRow, error: memberErr } = await admin
    .from("organization_members")
    .upsert(
      {
        organization_id: v.organizationId,
        user_id: targetUserId,
        role_id: roleRow.id,
        role_key: v.roleKey,
        status: "active",
        invited_by: auth.context.user.id,
      },
      { onConflict: "organization_id,user_id" }
    )
    .select(
      `
      id,
      user_id,
      role_key,
      status,
      created_at,
      profiles:user_id (email, full_name, phone, avatar_path)
    `
    )
    .single();

  if (memberErr) {
    return NextResponse.json({ error: memberErr.message }, { status: 400 });
  }

  // 5. Log activity
  await logActivity(auth.supabase, {
    organizationId: v.organizationId,
    actorUserId: auth.context.user.id,
    eventType: "member.provisioned",
    entityType: "organization_member",
    entityId: memberRow.id,
    metadata: {
      email: normalizedEmail,
      role_key: v.roleKey,
      existing_user: existingUser,
    },
  });

  // 6. Dispatch login details email (Resend automatic OR 1-click ready)
  const origin = new URL(request.url).origin;
  const loginUrl = `${origin}/auth/login`;
  const portal = ROLE_PORTALS[v.roleKey as RoleKey];

  const emailResult = v.sendEmail
    ? await sendStaffCredentialsEmail({
        to: normalizedEmail,
        fullName: v.fullName,
        organizationName: orgRow.name,
        roleLabel: portal.label,
        portalName: portal.portalName,
        portalScope: portal.scope,
        loginUrl,
        temporaryPassword: existingUser ? null : v.temporaryPassword,
        existingUser,
      })
    : {
        status: "manual_share_ready" as const,
        detail: "Email sending skipped — share credentials manually below.",
      };

  return NextResponse.json(
    {
      member: memberRow,
      credentials: {
        fullName: v.fullName,
        email: normalizedEmail,
        temporaryPassword: existingUser ? null : v.temporaryPassword,
        existingUser,
        loginUrl,
        organizationName: orgRow.name,
        roleKey: v.roleKey,
        roleLabel: portal.label,
        portalName: portal.portalName,
        portalScope: portal.scope,
      },
      emailStatus: emailResult.status,
      emailMessage: emailResult.detail,
    },
    { status: 201 }
  );
}

export async function PATCH(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = memberRoleUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed.", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const v = parsed.data;
  const auth = await requireOrgPermission(v.organizationId, "members.manage");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  if (v.roleKey === "owner" && auth.context.roleKey !== "owner") {
    return NextResponse.json(
      { error: "Only an existing Owner can assign the Owner role." },
      { status: 403 }
    );
  }

  const { data: roleRow } = await auth.supabase
    .from("roles")
    .select("id")
    .eq("key", v.roleKey)
    .single();

  if (!roleRow) {
    return NextResponse.json({ error: "Role definition not found." }, { status: 400 });
  }

  const updatePayload: Record<string, unknown> = {
    role_id: roleRow.id,
    role_key: v.roleKey,
  };
  if (v.status) {
    updatePayload.status = v.status;
  }

  const { data, error } = await auth.supabase
    .from("organization_members")
    .update(updatePayload)
    .eq("id", v.memberId)
    .eq("organization_id", v.organizationId)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await logActivity(auth.supabase, {
    organizationId: v.organizationId,
    actorUserId: auth.context.user.id,
    eventType: "member.permission_changed",
    entityType: "organization_member",
    entityId: v.memberId,
    metadata: { new_role: v.roleKey, status: v.status },
  });

  return NextResponse.json({ member: data });
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const organizationId = searchParams.get("organizationId") || "";
  const memberId = searchParams.get("memberId") || "";
  if (!organizationId || !memberId) {
    return NextResponse.json(
      { error: "organizationId and memberId are required." },
      { status: 400 }
    );
  }

  const auth = await requireOrgPermission(organizationId, "members.manage");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { data: target } = await auth.supabase
    .from("organization_members")
    .select("id, user_id, role_key")
    .eq("id", memberId)
    .eq("organization_id", organizationId)
    .maybeSingle();

  if (!target) {
    return NextResponse.json({ error: "Member not found." }, { status: 404 });
  }
  if (target.role_key === "owner") {
    return NextResponse.json(
      { error: "Organization Owner cannot be removed." },
      { status: 403 }
    );
  }
  if (target.user_id === auth.context.user.id) {
    return NextResponse.json(
      { error: "You cannot remove your own active membership." },
      { status: 400 }
    );
  }

  const { error } = await auth.supabase
    .from("organization_members")
    .delete()
    .eq("id", memberId)
    .eq("organization_id", organizationId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await logActivity(auth.supabase, {
    organizationId,
    actorUserId: auth.context.user.id,
    eventType: "member.removed",
    entityType: "organization_member",
    entityId: memberId,
    metadata: { removed_role: target.role_key },
  });

  return NextResponse.json({ removed: true });
}
