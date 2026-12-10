"use client";

import * as React from "react";
import {
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  MessageCircle,
  RefreshCw,
  Shield,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  ASSIGNABLE_ROLES,
  hasPermission,
  ROLE_LABELS,
  ROLE_PORTALS,
  type RoleKey,
} from "@/lib/auth/rbac";
import {
  ConfirmDialog,
  Drawer,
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

interface MemberRow {
  id: string;
  user_id: string;
  role_key: RoleKey;
  status: string;
  created_at: string;
  profiles?:
    | {
        email?: string | null;
        full_name?: string | null;
        phone?: string | null;
        avatar_path?: string | null;
      }
    | {
        email?: string | null;
        full_name?: string | null;
        phone?: string | null;
        avatar_path?: string | null;
      }[]
    | null;
}

interface ProvisionedCredentials {
  fullName: string;
  email: string;
  temporaryPassword: string | null;
  existingUser: boolean;
  loginUrl: string;
  organizationName: string;
  roleKey: RoleKey;
  roleLabel: string;
  portalName: string;
  portalScope: string;
  emailStatus: "sent_resend" | "manual_share_ready" | "preview";
  emailMessage: string;
}

const PREVIEW_MEMBERS: MemberRow[] = [
  {
    id: "preview-owner",
    user_id: "u-owner",
    role_key: "owner",
    status: "active",
    created_at: "2026-11-25T09:00:00Z",
    profiles: { full_name: "Masum Billah", email: "owner@aurora.business" },
  },
  {
    id: "preview-accountant",
    user_id: "u-acc",
    role_key: "accountant",
    status: "active",
    created_at: "2026-11-28T11:30:00Z",
    profiles: { full_name: "Nadia Rahman", email: "finance@aurora.business" },
  },
  {
    id: "preview-sales",
    user_id: "u-sales",
    role_key: "salesperson",
    status: "active",
    created_at: "2026-12-01T14:15:00Z",
    profiles: { full_name: "Tanvir Ahmed", email: "pos@aurora.business" },
  },
];

function generateSecureTempPassword(): string {
  const words = ["Aurora", "Nexus", "Summit", "Prime", "Atlas", "Pulse"];
  const w = words[Math.floor(Math.random() * words.length)];
  const num = Math.floor(1000 + Math.random() * 8999);
  return `${w}@${num}`;
}

function getProfileFromMember(m: MemberRow) {
  const raw = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles;
  return {
    fullName: raw?.full_name || raw?.email || "Team Member",
    email: raw?.email || "—",
    avatarPath: raw?.avatar_path || null,
  };
}

function formatRouteChip(route: string): string {
  if (route === "/") return "Overview";
  return route
    .replace(/^\//, "")
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function TeamManagementPanel() {
  const { user, activeOrg } = useAuth();
  const { toast } = useToast();

  const isLive = Boolean(user && activeOrg);
  const canManageTeam = activeOrg
    ? hasPermission(activeOrg.roleKey, "members.manage", activeOrg.customPermissions)
    : true;

  const [members, setMembers] = React.useState<MemberRow[]>(PREVIEW_MEMBERS);
  const [loading, setLoading] = React.useState(false);

  // Add Member Drawer State
  const [addOpen, setAddOpen] = React.useState(false);
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [roleKey, setRoleKey] = React.useState<RoleKey>("salesperson");
  const [tempPassword, setTempPassword] = React.useState("Aurora@2026");
  const [showPassword, setShowPassword] = React.useState(true);
  const [sendEmail, setSendEmail] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);
  const [provisioned, setProvisioned] =
    React.useState<ProvisionedCredentials | null>(null);

  // Inline update & delete state
  const [updatingId, setUpdatingId] = React.useState<string | null>(null);
  const [removeTarget, setRemoveTarget] = React.useState<MemberRow | null>(null);

  const loadMembers = React.useCallback(async () => {
    if (!activeOrg) {
      setMembers(PREVIEW_MEMBERS);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(
        `/api/members?organizationId=${activeOrg.organizationId}`
      );
      const json = await res.json();
      if (res.ok && Array.isArray(json.members)) {
        setMembers(json.members);
      }
    } finally {
      setLoading(false);
    }
  }, [activeOrg]);

  React.useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  const openAddMember = () => {
    setFullName("");
    setEmail("");
    setRoleKey("salesperson");
    setTempPassword(generateSecureTempPassword());
    setSendEmail(true);
    setProvisioned(null);
    setAddOpen(true);
  };

  const handleCreateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) {
      toast({ title: "Enter member name and email", tone: "warning" });
      return;
    }

    setSubmitting(true);
    try {
      if (!isLive || !activeOrg) {
        const portal = ROLE_PORTALS[roleKey];
        const previewMember: MemberRow = {
          id: `preview-${Date.now()}`,
          user_id: `u-${Date.now()}`,
          role_key: roleKey,
          status: "active",
          created_at: new Date().toISOString(),
          profiles: { full_name: fullName.trim(), email: email.trim().toLowerCase() },
        };
        setMembers((prev) => [...prev, previewMember]);
        setProvisioned({
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          temporaryPassword: tempPassword,
          existingUser: false,
          loginUrl:
            typeof window !== "undefined"
              ? `${window.location.origin}/auth/login`
              : "https://aurora-business-hub.vercel.app/auth/login",
          organizationName: "Aurora Commerce (Preview)",
          roleKey,
          roleLabel: portal.label,
          portalName: portal.portalName,
          portalScope: portal.scope,
          emailStatus: "preview",
          emailMessage: "Preview mode — sign in to provision real Supabase accounts.",
        });
        toast({ title: "Preview staff member added", tone: "success" });
        return;
      }

      const res = await fetch("/api/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId: activeOrg.organizationId,
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          roleKey,
          temporaryPassword: tempPassword,
          sendEmail,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({
          title: json.error || "Could not add team member",
          description: json.issues
            ? Object.values(json.issues).flat().join(" ")
            : undefined,
          tone: "error",
        });
        return;
      }

      setProvisioned({
        ...json.credentials,
        emailStatus: json.emailStatus,
        emailMessage: json.emailMessage,
      });
      toast({
        title: `${fullName.trim()} added as ${ROLE_PORTALS[roleKey].label}`,
        description:
          json.emailStatus === "sent_resend"
            ? "Login details emailed automatically."
            : "Account is active & ready to sign in immediately.",
        tone: "success",
      });
      await loadMembers();
    } finally {
      setSubmitting(false);
    }
  };

  const handleRoleChange = async (member: MemberRow, nextRole: RoleKey) => {
    if (member.role_key === nextRole) return;
    setUpdatingId(member.id);
    try {
      if (!isLive || !activeOrg) {
        setMembers((prev) =>
          prev.map((m) => (m.id === member.id ? { ...m, role_key: nextRole } : m))
        );
        toast({
          title: `Portal updated to ${ROLE_LABELS[nextRole]} (Preview)`,
          tone: "success",
        });
        return;
      }
      const res = await fetch("/api/members", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId: activeOrg.organizationId,
          memberId: member.id,
          roleKey: nextRole,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: json.error || "Role update failed", tone: "error" });
        return;
      }
      setMembers((prev) =>
        prev.map((m) => (m.id === member.id ? { ...m, role_key: nextRole } : m))
      );
      toast({
        title: `Role updated to ${ROLE_LABELS[nextRole]}`,
        description: "Their portal access updates immediately on next load.",
        tone: "success",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleRemoveMember = async () => {
    if (!removeTarget) return;
    if (!isLive || !activeOrg) {
      setMembers((prev) => prev.filter((m) => m.id !== removeTarget.id));
      toast({ title: "Member removed (Preview)", tone: "info" });
      setRemoveTarget(null);
      return;
    }

    const res = await fetch(
      `/api/members?organizationId=${activeOrg.organizationId}&memberId=${removeTarget.id}`,
      { method: "DELETE" }
    );
    const json = await res.json();
    if (!res.ok) {
      toast({ title: json.error || "Could not remove member", tone: "error" });
      return;
    }
    setMembers((prev) => prev.filter((m) => m.id !== removeTarget.id));
    toast({ title: "Team member removed", tone: "success" });
    setRemoveTarget(null);
  };

  const buildShareMessage = (cred: ProvisionedCredentials) => {
    const lines = [
      `Hello ${cred.fullName},`,
      `You have been added to ${cred.organizationName} on Aurora BusinessHub!`,
      ``,
      `Role: ${cred.roleLabel} (${cred.portalName})`,
      `Login URL: ${cred.loginUrl}`,
      `Email: ${cred.email}`,
      cred.existingUser
        ? `Password: Use your existing Aurora password or Google Sign-In.`
        : `Temporary Password: ${cred.temporaryPassword}`,
      ``,
      `Tip: After signing in, you can change your password anytime under Profile → Security.`,
    ];
    return lines.join("\n");
  };

  const selectedPortal = ROLE_PORTALS[roleKey];

  return (
    <>
      <GlassCard variant="elevated">
        <GlassCardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3 w-full">
            <div>
              <div className="flex items-center gap-2">
                <GlassCardTitle>Team Members &amp; Role Portals</GlassCardTitle>
                <GlassBadge tone={isLive ? "success" : "warning"} dot>
                  {isLive ? `${members.length} Active` : "Preview Roster"}
                </GlassBadge>
              </div>
              <GlassCardDescription>
                Add staff with instant login credentials — each role gets a tailored OS
                portal while Owner &amp; Admin keep full control.
              </GlassCardDescription>
            </div>
            <div className="flex items-center gap-2">
              {isLive && (
                <GlassButton
                  type="button"
                  size="sm"
                  variant="ghost"
                  loading={loading}
                  onClick={() => void loadMembers()}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </GlassButton>
              )}
              {canManageTeam && (
                <GlassButton
                  type="button"
                  size="sm"
                  variant="primary"
                  onClick={openAddMember}
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Add Team Member
                </GlassButton>
              )}
            </div>
          </div>
        </GlassCardHeader>
        <GlassCardContent className="space-y-2.5">
          {members.map((m) => {
            const prof = getProfileFromMember(m);
            const portal = ROLE_PORTALS[m.role_key] ?? ROLE_PORTALS.viewer;
            const isOwnerRow = m.role_key === "owner";
            const isSelf = user?.id === m.user_id;

            return (
              <div
                key={m.id}
                className="aurora-glass-subtle flex flex-col gap-3 rounded-2xl p-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--aurora-surface-2)] text-xs font-bold text-[var(--aurora-text-strong)]">
                    {prof.avatarPath ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={prof.avatarPath}
                        alt={prof.fullName}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      prof.fullName.slice(0, 2).toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="truncate text-xs font-semibold text-[var(--aurora-text-strong)]">
                        {prof.fullName}
                      </span>
                      {isSelf && <GlassBadge tone="info">You</GlassBadge>}
                      <GlassBadge
                        tone={portal.isFullControl ? "accent" : "neutral"}
                      >
                        {portal.portalName}
                      </GlassBadge>
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-[var(--aurora-text-muted)]">
                      {prof.email} · {portal.routes.length} modules accessible
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 sm:shrink-0">
                  {canManageTeam && !isOwnerRow && !isSelf ? (
                    <>
                      <div className="w-44">
                        <GlassSelect
                          value={m.role_key}
                          disabled={updatingId === m.id}
                          onChange={(e) =>
                            void handleRoleChange(m, e.target.value as RoleKey)
                          }
                          options={ASSIGNABLE_ROLES.map((rk) => ({
                            value: rk,
                            label: ROLE_PORTALS[rk].label,
                          }))}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setRemoveTarget(m)}
                        aria-label="Remove team member"
                        title="Remove team member"
                        className="cursor-pointer rounded-full border border-white/10 bg-white/[0.04] p-2 text-rose-400 transition-colors hover:bg-rose-500/15"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  ) : (
                    <GlassBadge tone={isOwnerRow ? "success" : "accent"} dot={isOwnerRow}>
                      {ROLE_LABELS[m.role_key]}
                    </GlassBadge>
                  )}
                </div>
              </div>
            );
          })}

          {members.length === 0 && (
            <div className="aurora-glass-subtle rounded-2xl p-5 text-center text-xs text-[var(--aurora-text-muted)]">
              <Users className="mx-auto mb-2 h-5 w-5 text-[var(--aurora-accent)]" />
              No team members yet. Click &ldquo;Add Team Member&rdquo; to invite your first staff login.
            </div>
          )}
        </GlassCardContent>
      </GlassCard>

      {/* Add Team Member & Credential Dispatch Drawer */}
      <Drawer
        open={addOpen}
        onOpenChange={setAddOpen}
        title={provisioned ? "Staff Login Ready" : "Add Team Member"}
        description={
          provisioned
            ? "Account provisioned with role-scoped portal access."
            : "Create an instant role-scoped login and send credentials to your team member."
        }
      >
        {provisioned ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                {provisioned.fullName} can sign in immediately!
              </div>
              <p className="mt-1 text-xs text-[var(--aurora-text-muted)]">
                {provisioned.emailMessage}
              </p>
            </div>

            <div className="aurora-glass-subtle space-y-2.5 rounded-2xl p-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[var(--aurora-text-muted)]">Assigned Portal</span>
                <GlassBadge tone="accent">{provisioned.portalName}</GlassBadge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--aurora-text-muted)]">Login URL</span>
                <span className="font-mono text-[11px] text-[var(--aurora-text-strong)]">
                  {provisioned.loginUrl}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--aurora-text-muted)]">Email</span>
                <span className="font-mono font-semibold text-[var(--aurora-text-strong)]">
                  {provisioned.email}
                </span>
              </div>
              {!provisioned.existingUser && provisioned.temporaryPassword && (
                <div className="flex items-center justify-between">
                  <span className="text-[var(--aurora-text-muted)]">
                    Temporary Password
                  </span>
                  <span className="rounded-lg bg-white/10 px-2 py-0.5 font-mono font-bold text-amber-300">
                    {provisioned.temporaryPassword}
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <GlassButton
                type="button"
                size="sm"
                variant="primary"
                onClick={() => {
                  void navigator.clipboard?.writeText(buildShareMessage(provisioned));
                  toast({ title: "Login credentials copied", tone: "success" });
                }}
              >
                <Copy className="h-3.5 w-3.5" />
                Copy Details
              </GlassButton>
              <a
                href={`mailto:${encodeURIComponent(provisioned.email)}?subject=${encodeURIComponent(
                  `Your ${provisioned.organizationName} Login Details — Aurora BusinessHub`
                )}&body=${encodeURIComponent(buildShareMessage(provisioned))}`}
                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-full border border-[var(--aurora-glass-border-strong)] bg-[var(--aurora-glass-bg)] px-3 text-xs font-semibold text-[var(--aurora-text-strong)] transition-colors hover:bg-[var(--aurora-glass-bg-subtle)]"
              >
                <Mail className="h-3.5 w-3.5 text-[var(--aurora-accent)]" />
                Send Email
              </a>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  buildShareMessage(provisioned)
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/25"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </a>
            </div>

            <div className="flex items-center justify-between pt-2">
              <GlassButton
                type="button"
                size="sm"
                variant="secondary"
                onClick={openAddMember}
              >
                <UserPlus className="h-3.5 w-3.5" />
                Add Another
              </GlassButton>
              <GlassButton
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setAddOpen(false)}
              >
                Done
              </GlassButton>
            </div>
          </div>
        ) : (
          <form onSubmit={handleCreateMember} className="space-y-4">
            <FormField label="Full Name" required>
              <GlassInput
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Nadia Rahman"
                required
              />
            </FormField>

            <FormField label="Staff Email Address" required>
              <GlassInput
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="staff@company.com"
                required
              />
            </FormField>

            <FormField label="Assign Role & Portal" required>
              <GlassSelect
                value={roleKey}
                onChange={(e) => setRoleKey(e.target.value as RoleKey)}
                options={ASSIGNABLE_ROLES.map((rk) => ({
                  value: rk,
                  label: `${ROLE_PORTALS[rk].label} — ${ROLE_PORTALS[rk].portalName}`,
                }))}
              />
            </FormField>

            {/* Live Role Portal Access Preview */}
            <div className="aurora-glass-subtle space-y-2 rounded-2xl p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-semibold text-[var(--aurora-text-strong)]">
                  <Shield className="h-3.5 w-3.5 text-[var(--aurora-accent)]" />
                  {selectedPortal.portalName}
                </span>
                <GlassBadge
                  tone={
                    selectedPortal.isFullControl
                      ? "success"
                      : selectedPortal.isReadOnly
                        ? "warning"
                        : "info"
                  }
                >
                  {selectedPortal.isFullControl
                    ? "Full Control"
                    : selectedPortal.isReadOnly
                      ? "Read-Only"
                      : `${selectedPortal.routes.length} Modules`}
                </GlassBadge>
              </div>
              <p className="text-[11px] text-[var(--aurora-text-muted)]">
                {selectedPortal.scope}
              </p>
              <div className="flex flex-wrap gap-1 pt-1">
                {selectedPortal.routes.map((rt) => (
                  <span
                    key={rt}
                    className="rounded-full border border-[var(--aurora-glass-border)] bg-[var(--aurora-glass-bg)] px-2 py-0.5 text-[10px] font-medium text-[var(--aurora-text)]"
                  >
                    {formatRouteChip(rt)}
                  </span>
                ))}
              </div>
            </div>

            <FormField
              label="Temporary Login Password"
              hint="Min 8 chars, 1 uppercase & 1 number — staff can sign in immediately"
              required
            >
              <div className="flex items-center gap-2">
                <div className="flex-1">
                  <GlassInput
                    type={showPassword ? "text" : "password"}
                    value={tempPassword}
                    onChange={(e) => setTempPassword(e.target.value)}
                    leftIcon={<KeyRound className="h-3.5 w-3.5" />}
                    rightElement={
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="cursor-pointer text-[var(--aurora-text-muted)]"
                        aria-label="Toggle password visibility"
                      >
                        {showPassword ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                      </button>
                    }
                    required
                  />
                </div>
                <GlassButton
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => setTempPassword(generateSecureTempPassword())}
                  title="Generate strong password"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Generate
                </GlassButton>
              </div>
            </FormField>

            <div className="aurora-glass-subtle flex items-center justify-between rounded-2xl p-3">
              <div>
                <div className="text-xs font-semibold text-[var(--aurora-text-strong)]">
                  Email Login Details Automatically
                </div>
                <div className="text-[11px] text-[var(--aurora-text-muted)]">
                  Sends login URL, email &amp; password (plus 1-click Email/WhatsApp card)
                </div>
              </div>
              <GlassSwitch checked={sendEmail} onCheckedChange={setSendEmail} />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <GlassButton
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setAddOpen(false)}
              >
                Cancel
              </GlassButton>
              <GlassButton
                type="submit"
                variant="primary"
                size="sm"
                loading={submitting}
              >
                <UserPlus className="h-3.5 w-3.5" />
                Create Staff Login
              </GlassButton>
            </div>
          </form>
        )}
      </Drawer>

      <ConfirmDialog
        open={Boolean(removeTarget)}
        onOpenChange={(o) => !o && setRemoveTarget(null)}
        title="Remove team member?"
        description={
          removeTarget
            ? `Revoke ${getProfileFromMember(removeTarget).fullName}'s access to this organization immediately?`
            : ""
        }
        confirmLabel="Remove Member"
        tone="danger"
        onConfirm={() => void handleRemoveMember()}
      />
    </>
  );
}
