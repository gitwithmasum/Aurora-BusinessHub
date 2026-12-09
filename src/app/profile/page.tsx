"use client";

import * as React from "react";
import Link from "next/link";
import {
  Activity,
  Bell,
  Briefcase,
  Building2,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  Palette,
  Plus,
  RefreshCw,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Trash2,
  UserCheck,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { profileUpdateSchema } from "@/lib/validators/part2";
import { ROLE_LABELS } from "@/lib/auth/rbac";
import { THEME_LIST } from "@/lib/theme/themes";
import { formatCategoryLabel } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import {
  ConfirmDialog,
  FormField,
  GlassBadge,
  GlassButton,
  GlassCard,
  GlassCardContent,
  GlassCardDescription,
  GlassCardHeader,
  GlassCardTitle,
  GlassInput,
  GlassSwitch,
  PageHeader,
  useToast,
} from "@/components/ui";

type ProfileTab = "identity" | "security" | "preferences" | "activity";

interface ActivityLogRow {
  id: string;
  event_type: string;
  entity_type: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

interface AlertPrefs {
  lowStock: boolean;
  dueInvoices: boolean;
  aiCfoBriefings: boolean;
}

const DEFAULT_ALERT_PREFS: AlertPrefs = {
  lowStock: true,
  dueInvoices: true,
  aiCfoBriefings: true,
};

const ALERT_PREFS_STORAGE_KEY = "aurora_os_personal_alert_prefs";

function formatUtcDate(iso: string | null | undefined, includeTime = false): string {
  if (!iso) return "—";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    ...(includeTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: "UTC",
  }).format(dt);
}

function formatEventTitle(eventType: string): string {
  const map: Record<string, string> = {
    "user.login": "Signed in to Aurora OS",
    "user.profile_updated": "Updated personal profile",
    "user.avatar_updated": "Updated profile photo",
    "user.password_changed": "Changed account password",
    "user.preferences_updated": "Updated notification preferences",
  };
  if (map[eventType]) return map[eventType];
  return eventType
    .replace(/[._]/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

/** Resizes an uploaded image into a compact 160x160 center-cropped WebP/JPEG data URL */
function compressAvatarImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file."));
      img.onload = () => {
        const size = 160;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas not supported."));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const webp = canvas.toDataURL("image/webp", 0.84);
        resolve(webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function ProfilePage() {
  const {
    supabaseConfigured,
    user,
    profile,
    memberships,
    activeOrg,
    setActiveOrgId,
    refreshAuth,
    signOut,
    signOutAllDevices,
  } = useAuth();
  const { themeId, setThemeId, language, setLanguage } = useTheme();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = React.useState<ProfileTab>("identity");

  // Identity Form State
  const [fullName, setFullName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [jobTitle, setJobTitle] = React.useState("");
  const [savingProfile, setSavingProfile] = React.useState(false);
  const [uploadingAvatar, setUploadingAvatar] = React.useState(false);
  const avatarInputRef = React.useRef<HTMLInputElement>(null);

  // Security / Password State
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [showNewPw, setShowNewPw] = React.useState(false);
  const [showConfirmPw, setShowConfirmPw] = React.useState(false);
  const [savingPassword, setSavingPassword] = React.useState(false);
  const [globalSignOutOpen, setGlobalSignOutOpen] = React.useState(false);

  // Personal Alert Preferences State
  const [alertPrefs, setAlertPrefs] = React.useState<AlertPrefs>(DEFAULT_ALERT_PREFS);
  const [savingPrefs, setSavingPrefs] = React.useState(false);

  // Recent Activity Logs State
  const [activityLogs, setActivityLogs] = React.useState<ActivityLogRow[]>([]);
  const [loadingLogs, setLoadingLogs] = React.useState(false);

  React.useEffect(() => {
    if (profile) {
      setFullName(profile.fullName);
      setPhone(profile.phone);
      setJobTitle(profile.jobTitle);
    }
  }, [profile]);

  React.useEffect(() => {
    const metaPrefs = (user?.user_metadata?.alert_prefs ?? null) as Partial<AlertPrefs> | null;
    if (metaPrefs && typeof metaPrefs === "object") {
      setAlertPrefs({
        lowStock: metaPrefs.lowStock ?? true,
        dueInvoices: metaPrefs.dueInvoices ?? true,
        aiCfoBriefings: metaPrefs.aiCfoBriefings ?? true,
      });
      return;
    }
    try {
      const saved = localStorage.getItem(ALERT_PREFS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<AlertPrefs>;
        setAlertPrefs({
          lowStock: parsed.lowStock ?? true,
          dueInvoices: parsed.dueInvoices ?? true,
          aiCfoBriefings: parsed.aiCfoBriefings ?? true,
        });
      }
    } catch {
      // Ignore storage error
    }
  }, [user]);

  const loadActivityLogs = React.useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) {
      setActivityLogs([]);
      return;
    }
    setLoadingLogs(true);
    try {
      const { data } = await supabase
        .from("activity_logs")
        .select("id, event_type, entity_type, metadata, created_at")
        .eq("actor_user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(15);
      setActivityLogs((data as ActivityLogRow[] | null) ?? []);
    } finally {
      setLoadingLogs(false);
    }
  }, [user]);

  React.useEffect(() => {
    if (user) {
      void loadActivityLogs();
    }
  }, [user, loadActivityLogs]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = profileUpdateSchema.safeParse({ fullName, phone });
    if (!parsed.success) {
      toast({
        title: parsed.error.issues[0]?.message || "Invalid input",
        tone: "error",
      });
      return;
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) {
      toast({
        title: "Authentication required",
        description: "Connect Supabase and sign in to save profile changes.",
        tone: "warning",
      });
      return;
    }

    setSavingProfile(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: parsed.data.fullName,
          phone: parsed.data.phone,
        })
        .eq("id", user.id);

      if (error) {
        toast({ title: error.message, tone: "error" });
        return;
      }

      await supabase.auth.updateUser({
        data: {
          full_name: parsed.data.fullName,
          job_title: jobTitle.trim(),
        },
      });

      await supabase.from("activity_logs").insert({
        actor_user_id: user.id,
        event_type: "user.profile_updated",
        entity_type: "profile",
        entity_id: user.id,
        metadata: {
          full_name: parsed.data.fullName,
          job_title: jobTitle.trim() || undefined,
        },
      });

      await refreshAuth();
      void loadActivityLogs();
      toast({
        title: "Profile saved",
        description: "Identity synced across Aurora OS and PostgreSQL.",
        tone: "success",
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast({ title: "Please select a PNG, JPG, or WebP image.", tone: "warning" });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: "Image must be under 5 MB.", tone: "warning" });
      return;
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) {
      toast({ title: "Sign in to upload a profile photo.", tone: "warning" });
      return;
    }

    setUploadingAvatar(true);
    try {
      const dataUrl = await compressAvatarImage(file);
      const { error } = await supabase
        .from("profiles")
        .update({ avatar_path: dataUrl })
        .eq("id", user.id);

      if (error) {
        toast({ title: error.message, tone: "error" });
        return;
      }

      await supabase.from("activity_logs").insert({
        actor_user_id: user.id,
        event_type: "user.avatar_updated",
        entity_type: "profile",
        entity_id: user.id,
        metadata: { source: "upload" },
      });

      await refreshAuth();
      void loadActivityLogs();
      toast({
        title: "Profile photo updated",
        description: "Synced across Navbar, Sidebar & Profile Hub.",
        tone: "success",
      });
    } catch (err) {
      toast({
        title: err instanceof Error ? err.message : "Could not process photo.",
        tone: "error",
      });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) return;
    setUploadingAvatar(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ avatar_path: null })
        .eq("id", user.id);
      if (error) {
        toast({ title: error.message, tone: "error" });
        return;
      }
      await refreshAuth();
      toast({
        title: "Custom photo removed",
        description: "Reverted to provider photo or initials.",
        tone: "info",
      });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast({ title: "Password must be at least 8 characters.", tone: "warning" });
      return;
    }
    if (!/[A-Z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      toast({
        title: "Include at least 1 uppercase letter and 1 number.",
        tone: "warning",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({ title: "Passwords do not match.", tone: "warning" });
      return;
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) return;

    setSavingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (error) {
        toast({ title: error.message, tone: "error" });
        return;
      }
      await supabase.from("activity_logs").insert({
        actor_user_id: user.id,
        event_type: "user.password_changed",
        entity_type: "session",
        entity_id: user.id,
        metadata: { source: "profile_hub" },
      });
      setNewPassword("");
      setConfirmPassword("");
      void loadActivityLogs();
      toast({
        title: "Password updated",
        description: "Your account password is now active for email sign-in.",
        tone: "success",
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleToggleAlertPref = async (key: keyof AlertPrefs, value: boolean) => {
    const next: AlertPrefs = { ...alertPrefs, [key]: value };
    setAlertPrefs(next);
    try {
      localStorage.setItem(ALERT_PREFS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage error
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) {
      toast({ title: "Preference updated locally", tone: "info" });
      return;
    }
    setSavingPrefs(true);
    try {
      await supabase.auth.updateUser({ data: { alert_prefs: next } });
      toast({ title: "Alert preference synced", tone: "success" });
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleExportAccountData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      account: {
        uid: user?.id ?? null,
        email: user?.email ?? null,
        emailVerified: Boolean(user?.email_confirmed_at),
        createdAt: user?.created_at ?? null,
        lastSignInAt: user?.last_sign_in_at ?? null,
        providers: (user?.identities ?? []).map((id) => id.provider),
      },
      profile: {
        fullName: profile?.fullName ?? fullName,
        phone: profile?.phone ?? phone,
        jobTitle: profile?.jobTitle ?? jobTitle,
        hasAvatar: Boolean(profile?.avatarUrl),
      },
      organizations: memberships.map((m) => ({
        organizationId: m.organizationId,
        name: m.organizationName,
        slug: m.slug,
        role: m.roleKey,
        currency: m.currency,
        category: m.categorySlug,
        active: m.organizationId === activeOrg?.organizationId,
      })),
      preferences: {
        theme: themeId,
        language,
        alerts: alertPrefs,
      },
      recentActivityCount: activityLogs.length,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `aurora-account-${(user?.id ?? "preview").slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast({
      title: "Account snapshot exported",
      description: "JSON downloaded with profile, memberships & preferences.",
      tone: "success",
    });
  };

  const copyAuthUid = () => {
    if (!user?.id) return;
    void navigator.clipboard?.writeText(user.id);
    toast({ title: "Auth UID copied to clipboard", tone: "info" });
  };

  const connectedProviders = React.useMemo(() => {
    const set = new Set<string>();
    for (const id of user?.identities ?? []) {
      if (id.provider) set.add(id.provider);
    }
    const appProvider = user?.app_metadata?.provider;
    if (typeof appProvider === "string") set.add(appProvider);
    return set;
  }, [user]);

  const displayName = user
    ? profile?.fullName || user.email || "Aurora Executive"
    : "Guest Preview";
  const initials = displayName
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const hasCustomUploadedAvatar = Boolean(
    profile?.avatarUrl && profile.avatarUrl.startsWith("data:image/")
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Executive Identity & Session Hub"
        subtitle="Manage your profile photo, multi-business workspaces, security credentials, preferences, and audit trail."
        badges={
          <GlassBadge tone={user ? "success" : "warning"} dot>
            {user
              ? "Authenticated Session"
              : supabaseConfigured
                ? "Signed Out"
                : "Supabase Not Configured"}
          </GlassBadge>
        }
        actions={
          user ? (
            <div className="flex flex-wrap items-center gap-2">
              <GlassButton
                variant="secondary"
                size="sm"
                onClick={handleExportAccountData}
              >
                <Download className="h-3.5 w-3.5" />
                Export JSON
              </GlassButton>
              <GlassButton variant="danger" size="sm" onClick={() => void signOut()}>
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </GlassButton>
            </div>
          ) : (
            <Link href="/auth/login">
              <GlassButton variant="primary" size="sm">
                Sign In
              </GlassButton>
            </Link>
          )
        }
      />

      {/* 1. Executive Identity Hero Card */}
      <GlassCard variant="elevated">
        <GlassCardContent className="p-5 sm:p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              {/* Interactive Avatar with Upload Trigger */}
              <div className="relative shrink-0">
                <div className="flex h-18 w-18 items-center justify-center overflow-hidden rounded-full border-2 border-[var(--aurora-glass-border-strong)] bg-[var(--aurora-surface-2)] text-xl font-bold text-[var(--aurora-text-strong)] shadow-sm">
                  {user && profile?.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={profile.avatarUrl}
                      alt={displayName}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    initials
                  )}
                </div>
                {user && (
                  <>
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleAvatarUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingAvatar}
                      onClick={() => avatarInputRef.current?.click()}
                      title="Upload profile photo"
                      aria-label="Upload profile photo"
                      className="absolute -bottom-1 -right-1 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[var(--aurora-glass-border-strong)] bg-[var(--aurora-accent)] text-[var(--aurora-accent-contrast)] shadow-md transition-transform hover:scale-105 disabled:opacity-60"
                    >
                      <Camera className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
              </div>

              {/* Identity Metadata */}
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-lg font-bold tracking-tight text-[var(--aurora-text-strong)]">
                    {displayName}
                  </h2>
                  {user?.email_confirmed_at && (
                    <GlassBadge tone="success" dot>
                      Verified
                    </GlassBadge>
                  )}
                  {activeOrg && (
                    <GlassBadge tone="accent">
                      {ROLE_LABELS[activeOrg.roleKey]}
                    </GlassBadge>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--aurora-text-muted)]">
                  <span className="inline-flex items-center gap-1">
                    <Mail className="h-3.5 w-3.5 text-[var(--aurora-accent)]" />
                    {user?.email ?? "Not signed in"}
                  </span>
                  {jobTitle && (
                    <span className="inline-flex items-center gap-1">
                      <Briefcase className="h-3.5 w-3.5 text-[var(--aurora-accent)]" />
                      {jobTitle}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-[11px] text-[var(--aurora-text-muted)]">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    Member since {formatUtcDate(user?.created_at)}
                  </span>
                  {user?.last_sign_in_at && (
                    <span>
                      · Last sign-in {formatUtcDate(user.last_sign_in_at, true)} UTC
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Right quick actions: Avatar actions + Copy UID */}
            {user && (
              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                <button
                  type="button"
                  onClick={copyAuthUid}
                  className="aurora-glass-subtle inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 font-mono text-[11px] text-[var(--aurora-text-muted)] transition-colors hover:text-[var(--aurora-text-strong)]"
                  title="Copy full Supabase Auth UID"
                >
                  <span>UID: {user.id.slice(0, 8)}…</span>
                  <Copy className="h-3 w-3 text-[var(--aurora-accent)]" />
                </button>
                <GlassButton
                  type="button"
                  size="sm"
                  variant="secondary"
                  loading={uploadingAvatar}
                  onClick={() => avatarInputRef.current?.click()}
                >
                  <Camera className="h-3.5 w-3.5" />
                  {profile?.avatarUrl ? "Change Photo" : "Upload Photo"}
                </GlassButton>
                {hasCustomUploadedAvatar && (
                  <GlassButton
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={uploadingAvatar}
                    onClick={() => void handleRemoveAvatar()}
                    title="Remove custom uploaded photo"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                  </GlassButton>
                )}
              </div>
            )}
          </div>
        </GlassCardContent>
      </GlassCard>

      {/* Minimalist iOS Segmented Tab Bar */}
      <div className="overflow-x-auto pb-0.5">
        <div className="aurora-glass-subtle inline-flex flex-nowrap items-center gap-1 rounded-full p-1">
          {(
            [
              { key: "identity", label: "Identity & Workspaces", icon: UserCheck },
              { key: "security", label: "Security & Access", icon: ShieldCheck },
              { key: "preferences", label: "OS Preferences", icon: Sliders },
              { key: "activity", label: "Activity Audit", icon: Activity },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  "inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all",
                  active
                    ? "bg-white text-slate-950 shadow-sm"
                    : "text-[var(--aurora-text-muted)] hover:text-[var(--aurora-text-strong)]"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
                {tab.key === "activity" && activityLogs.length > 0 && (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 font-mono text-[10px]",
                      active ? "bg-slate-900/10 text-slate-700" : "bg-white/10"
                    )}
                  >
                    {activityLogs.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: Identity & Multi-Business Workspaces */}
      {activeTab === "identity" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <GlassCard>
            <GlassCardHeader>
              <div>
                <GlassCardTitle>Personal Details</GlassCardTitle>
                <GlassCardDescription>
                  Synced with <code>public.profiles</code> and Supabase Auth metadata.
                </GlassCardDescription>
              </div>
              <UserCheck className="h-4 w-4 text-[var(--aurora-accent)]" />
            </GlassCardHeader>
            <GlassCardContent>
              <form onSubmit={handleSaveProfile} className="space-y-3.5">
                <FormField label="Email Address">
                  <GlassInput value={user?.email ?? "Not signed in"} disabled />
                </FormField>
                <FormField label="Full Name" required>
                  <GlassInput
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    disabled={!user}
                    placeholder="Masum Billah"
                  />
                </FormField>
                <FormField
                  label="Role / Designation"
                  hint="Displayed on your executive profile card"
                >
                  <GlassInput
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    disabled={!user}
                    placeholder="Founder & Managing Director"
                  />
                </FormField>
                <FormField label="Phone / WhatsApp">
                  <GlassInput
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    disabled={!user}
                    placeholder="+880 1XXX-XXXXXX"
                  />
                </FormField>
                <div className="pt-1">
                  <GlassButton
                    type="submit"
                    variant="primary"
                    size="sm"
                    loading={savingProfile}
                    disabled={!user}
                  >
                    <Check className="h-3.5 w-3.5" />
                    Save Profile
                  </GlassButton>
                </div>
              </form>
            </GlassCardContent>
          </GlassCard>

          <GlassCard>
            <GlassCardHeader>
              <div>
                <GlassCardTitle>Organization Workspaces</GlassCardTitle>
                <GlassCardDescription>
                  Switch active tenant or launch a new business workspace.
                </GlassCardDescription>
              </div>
              <Building2 className="h-4 w-4 text-[var(--aurora-accent)]" />
            </GlassCardHeader>
            <GlassCardContent className="space-y-3">
              {memberships.length === 0 ? (
                <div className="aurora-glass-subtle rounded-2xl p-4 text-xs text-[var(--aurora-text-muted)]">
                  No active organizations yet. Create your first workspace to unlock
                  live multi-tenant PostgreSQL storage.
                </div>
              ) : (
                memberships.map((m) => {
                  const isActive = m.organizationId === activeOrg?.organizationId;
                  return (
                    <div
                      key={m.organizationId}
                      className={cn(
                        "aurora-glass-subtle flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3.5 transition-all",
                        isActive &&
                          "border-[color-mix(in_srgb,var(--aurora-accent)_45%,transparent)]"
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-sm font-semibold text-[var(--aurora-text-strong)]">
                            {m.organizationName}
                          </span>
                          {isActive && (
                            <GlassBadge tone="success" dot>
                              Active
                            </GlassBadge>
                          )}
                          <GlassBadge tone="accent">
                            {ROLE_LABELS[m.roleKey]}
                          </GlassBadge>
                        </div>
                        <div className="mt-1 text-xs text-[var(--aurora-text-muted)]">
                          {formatCategoryLabel(m.categorySlug)} · {m.currency}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {!isActive && (
                          <GlassButton
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              setActiveOrgId(m.organizationId);
                              toast({
                                title: `Switched to ${m.organizationName}`,
                                tone: "success",
                              });
                            }}
                          >
                            Switch
                          </GlassButton>
                        )}
                        <Link href="/settings">
                          <GlassButton
                            type="button"
                            size="sm"
                            variant="ghost"
                            title="Organization Settings"
                          >
                            <Settings className="h-3.5 w-3.5" />
                            Settings
                          </GlassButton>
                        </Link>
                      </div>
                    </div>
                  );
                })
              )}

              <div className="pt-2">
                <Link href="/onboarding" className="block">
                  <GlassButton variant="secondary" size="sm" className="w-full">
                    <Plus className="h-3.5 w-3.5" />
                    Create New Business Organization
                  </GlassButton>
                </Link>
              </div>
            </GlassCardContent>
          </GlassCard>
        </div>
      )}

      {/* TAB 2: Security, Connected Providers & Session Controls */}
      {activeTab === "security" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <GlassCard>
            <GlassCardHeader>
              <div>
                <GlassCardTitle>Change / Set Account Password</GlassCardTitle>
                <GlassCardDescription>
                  Update your password or add a backup password for Google-created accounts.
                </GlassCardDescription>
              </div>
              <KeyRound className="h-4 w-4 text-[var(--aurora-accent)]" />
            </GlassCardHeader>
            <GlassCardContent>
              <form onSubmit={handleChangePassword} className="space-y-3.5">
                <FormField
                  label="New Password"
                  hint="Min 8 chars, at least 1 uppercase letter & 1 number"
                  required
                >
                  <GlassInput
                    type={showNewPw ? "text" : "password"}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    disabled={!user}
                    placeholder="••••••••"
                    leftIcon={<Lock className="h-4 w-4" />}
                    rightElement={
                      <button
                        type="button"
                        onClick={() => setShowNewPw((v) => !v)}
                        className="cursor-pointer text-[var(--aurora-text-muted)] hover:text-[var(--aurora-text-strong)]"
                        aria-label={showNewPw ? "Hide password" : "Show password"}
                      >
                        {showNewPw ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    }
                  />
                </FormField>

                <FormField label="Confirm New Password" required>
                  <GlassInput
                    type={showConfirmPw ? "text" : "password"}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={!user}
                    placeholder="••••••••"
                    leftIcon={<Lock className="h-4 w-4" />}
                    rightElement={
                      <button
                        type="button"
                        onClick={() => setShowConfirmPw((v) => !v)}
                        className="cursor-pointer text-[var(--aurora-text-muted)] hover:text-[var(--aurora-text-strong)]"
                        aria-label={showConfirmPw ? "Hide confirm password" : "Show confirm password"}
                      >
                        {showConfirmPw ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    }
                  />
                </FormField>

                <GlassButton
                  type="submit"
                  variant="primary"
                  size="sm"
                  loading={savingPassword}
                  disabled={!user || !newPassword || !confirmPassword}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Update Password
                </GlassButton>
              </form>
            </GlassCardContent>
          </GlassCard>

          <div className="space-y-5">
            <GlassCard>
              <GlassCardHeader>
                <div>
                  <GlassCardTitle>Connected Sign-In Methods</GlassCardTitle>
                  <GlassCardDescription>
                    Identity providers linked to your Aurora BusinessHub account.
                  </GlassCardDescription>
                </div>
                <Shield className="h-4 w-4 text-[var(--aurora-accent)]" />
              </GlassCardHeader>
              <GlassCardContent className="space-y-2.5">
                <div className="aurora-glass-subtle flex items-center justify-between rounded-2xl p-3">
                  <div>
                    <div className="text-xs font-semibold text-[var(--aurora-text-strong)]">
                      Google OAuth
                    </div>
                    <div className="text-[11px] text-[var(--aurora-text-muted)]">
                      1-click verified identity &amp; avatar sync
                    </div>
                  </div>
                  <GlassBadge
                    tone={connectedProviders.has("google") ? "success" : "neutral"}
                    dot={connectedProviders.has("google")}
                  >
                    {connectedProviders.has("google") ? "Connected" : "Not Linked"}
                  </GlassBadge>
                </div>

                <div className="aurora-glass-subtle flex items-center justify-between rounded-2xl p-3">
                  <div>
                    <div className="text-xs font-semibold text-[var(--aurora-text-strong)]">
                      Email &amp; Password
                    </div>
                    <div className="text-[11px] text-[var(--aurora-text-muted)]">
                      {user?.email ?? "Direct credentials sign-in"}
                    </div>
                  </div>
                  <GlassBadge
                    tone={connectedProviders.has("email") ? "success" : "info"}
                    dot={connectedProviders.has("email")}
                  >
                    {connectedProviders.has("email") ? "Active" : "Available"}
                  </GlassBadge>
                </div>
              </GlassCardContent>
            </GlassCard>

            <GlassCard>
              <GlassCardHeader>
                <div>
                  <GlassCardTitle>Session &amp; Device Safety</GlassCardTitle>
                  <GlassCardDescription>
                    Revoke active sessions or export your personal account snapshot.
                  </GlassCardDescription>
                </div>
                <ShieldAlert className="h-4 w-4 text-rose-400" />
              </GlassCardHeader>
              <GlassCardContent className="flex flex-wrap items-center gap-2.5">
                <GlassButton
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={handleExportAccountData}
                >
                  <Download className="h-3.5 w-3.5" />
                  Export Account Data
                </GlassButton>
                {user && (
                  <GlassButton
                    type="button"
                    size="sm"
                    variant="danger"
                    onClick={() => setGlobalSignOutOpen(true)}
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out All Devices
                  </GlassButton>
                )}
              </GlassCardContent>
            </GlassCard>
          </div>
        </div>
      )}

      {/* TAB 3: Personal OS Preferences */}
      {activeTab === "preferences" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <GlassCard>
            <GlassCardHeader>
              <div>
                <GlassCardTitle>Appearance &amp; Language</GlassCardTitle>
                <GlassCardDescription>
                  Choose your personal glass theme and OS shell language.
                </GlassCardDescription>
              </div>
              <Palette className="h-4 w-4 text-[var(--aurora-accent)]" />
            </GlassCardHeader>
            <GlassCardContent className="space-y-4">
              <div className="space-y-2">
                {THEME_LIST.map((t) => {
                  const active = t.id === themeId;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setThemeId(t.id);
                        toast({
                          title: `Theme: ${t.name}`,
                          description: t.subtitle,
                          tone: "success",
                        });
                      }}
                      className={cn(
                        "aurora-glass-subtle flex w-full cursor-pointer items-center justify-between rounded-2xl px-3.5 py-2.5 text-left transition-all",
                        active &&
                          "border-[color-mix(in_srgb,var(--aurora-accent)_50%,transparent)]"
                      )}
                    >
                      <div>
                        <div className="text-xs font-semibold text-[var(--aurora-text-strong)]">
                          {t.name}
                        </div>
                        <div className="text-[11px] text-[var(--aurora-text-muted)]">
                          {t.subtitle}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {t.swatches.map((hex) => (
                          <span
                            key={hex}
                            className="h-3.5 w-3.5 rounded-full border border-white/25"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                        {active && (
                          <CheckCircle2 className="ml-1 h-4 w-4 text-[var(--aurora-accent)]" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="aurora-glass-subtle flex items-center justify-between rounded-2xl p-3.5">
                <div className="flex items-center gap-2.5">
                  <Globe className="h-4 w-4 text-[var(--aurora-accent)]" />
                  <div>
                    <div className="text-xs font-semibold text-[var(--aurora-text-strong)]">
                      Interface Language
                    </div>
                    <div className="text-[11px] text-[var(--aurora-text-muted)]">
                      Instant shell localization toggle
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {(["en", "bn"] as const).map((lang) => (
                    <GlassButton
                      key={lang}
                      type="button"
                      size="sm"
                      variant={language === lang ? "primary" : "ghost"}
                      onClick={() => {
                        setLanguage(lang);
                        toast({
                          title: lang === "bn" ? "Language: বাংলা" : "Language: English",
                          tone: "info",
                        });
                      }}
                    >
                      {lang === "en" ? "EN" : "বাংলা"}
                    </GlassButton>
                  ))}
                </div>
              </div>
            </GlassCardContent>
          </GlassCard>

          <GlassCard>
            <GlassCardHeader>
              <div>
                <GlassCardTitle>Notification Preferences</GlassCardTitle>
                <GlassCardDescription>
                  Choose which live alerts surface in your Notification Center.
                </GlassCardDescription>
              </div>
              <Bell className="h-4 w-4 text-[var(--aurora-accent)]" />
            </GlassCardHeader>
            <GlassCardContent className="space-y-3">
              {[
                {
                  key: "lowStock" as const,
                  title: "Low Stock & Restock Radar",
                  desc: "Alert when warehouse SKUs fall below safety threshold",
                },
                {
                  key: "dueInvoices" as const,
                  title: "Unpaid Invoices & Receivables",
                  desc: "Surface overdue customer and wholesale balances",
                },
                {
                  key: "aiCfoBriefings" as const,
                  title: "AI CFO Proactive Briefings",
                  desc: "Receive executive anomaly alerts and approval proposals",
                },
              ].map((item) => (
                <div
                  key={item.key}
                  className="aurora-glass-subtle flex items-center justify-between gap-3 rounded-2xl p-3.5"
                >
                  <div>
                    <div className="text-xs font-semibold text-[var(--aurora-text-strong)]">
                      {item.title}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[var(--aurora-text-muted)]">
                      {item.desc}
                    </div>
                  </div>
                  <GlassSwitch
                    checked={alertPrefs[item.key]}
                    disabled={savingPrefs}
                    onCheckedChange={(val) =>
                      void handleToggleAlertPref(item.key, val)
                    }
                  />
                </div>
              ))}
            </GlassCardContent>
          </GlassCard>
        </div>
      )}

      {/* TAB 4: Live Account Activity Audit */}
      {activeTab === "activity" && (
        <GlassCard>
          <GlassCardHeader>
            <div>
              <GlassCardTitle>Recent Account Security &amp; Activity</GlassCardTitle>
              <GlassCardDescription>
                Live audit trail from PostgreSQL <code>activity_logs</code> scoped to your
                account.
              </GlassCardDescription>
            </div>
            <GlassButton
              type="button"
              size="sm"
              variant="secondary"
              loading={loadingLogs}
              disabled={!user}
              onClick={() => void loadActivityLogs()}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </GlassButton>
          </GlassCardHeader>
          <GlassCardContent>
            {!user ? (
              <div className="aurora-glass-subtle rounded-2xl p-6 text-center text-xs text-[var(--aurora-text-muted)]">
                Sign in to inspect your personal security &amp; activity log.
              </div>
            ) : loadingLogs && activityLogs.length === 0 ? (
              <div className="aurora-glass-subtle rounded-2xl p-6 text-center text-xs text-[var(--aurora-text-muted)]">
                Loading recent account activity...
              </div>
            ) : activityLogs.length === 0 ? (
              <div className="aurora-glass-subtle rounded-2xl p-6 text-center text-xs text-[var(--aurora-text-muted)]">
                No activity events recorded yet. Sign-ins, profile updates, and
                password changes will appear here automatically.
              </div>
            ) : (
              <div className="space-y-2">
                {activityLogs.map((log) => (
                  <div
                    key={log.id}
                    className="aurora-glass-subtle flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--aurora-glass-border)] bg-[var(--aurora-glass-bg)] text-[var(--aurora-accent)]">
                        <Activity className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-[var(--aurora-text-strong)]">
                          {formatEventTitle(log.event_type)}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--aurora-text-muted)]">
                          <span className="font-mono">{log.event_type}</span>
                          {log.entity_type && <span>· {log.entity_type}</span>}
                          {typeof log.metadata?.method === "string" && (
                            <span>· via {log.metadata.method}</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] text-[var(--aurora-text-muted)]">
                      {formatUtcDate(log.created_at, true)} UTC
                    </span>
                  </div>
                ))}
              </div>
            )}
          </GlassCardContent>
        </GlassCard>
      )}

      {/* Confirm Global Sign Out Dialog */}
      <ConfirmDialog
        open={globalSignOutOpen}
        onOpenChange={setGlobalSignOutOpen}
        title="Sign out from all devices?"
        description="This immediately revokes your active Supabase Auth sessions across all phones, tablets, and desktop browsers."
        confirmLabel="Sign Out Everywhere"
        tone="danger"
        onConfirm={async () => {
          setGlobalSignOutOpen(false);
          await signOutAllDevices();
        }}
      />
    </div>
  );
}
