"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  Database,
  Globe,
  KeyRound,
  LayoutGrid,
  Lock,
  Palette,
  RotateCcw,
  ShieldCheck,
  Sliders,
} from "lucide-react";
import { THEME_LIST } from "@/lib/theme/themes";
import { useTheme } from "@/context/ThemeContext";
import { useAuth } from "@/context/AuthContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import { cn } from "@/lib/utils/cn";
import { OrganizationSettingsPanel } from "@/components/settings/OrganizationSettingsPanel";
import { BackupAndAuditPanel } from "@/components/settings/BackupAndAuditPanel";
import { TeamManagementPanel } from "@/components/settings/TeamManagementPanel";
import { AdminFinanceGovernanceCard } from "@/components/settings/AdminFinanceGovernanceCard";
import { AdminViewerGovernanceCard } from "@/components/settings/AdminViewerGovernanceCard";
import {
  GlassBadge,
  GlassButton,
  GlassCard,
  GlassCardContent,
  GlassCardDescription,
  GlassCardHeader,
  GlassCardTitle,
  useToast,
} from "@/components/ui";

type SettingsTab = "appearance" | "organization" | "security" | "data";

const RBAC_MATRIX = [
  {
    role: "Owner",
    scope: "Full Organization Control",
    finance: true,
    inventory: true,
    sales: true,
    approvals: true,
    settings: true,
  },
  {
    role: "Admin",
    scope: "Operations & Team Governance",
    finance: true,
    inventory: true,
    sales: true,
    approvals: true,
    settings: true,
  },
  {
    role: "Manager",
    scope: "Daily Operations & Approvals",
    finance: true,
    inventory: true,
    sales: true,
    approvals: true,
    settings: false,
  },
  {
    role: "Accountant",
    scope: "P&L, Expenses, Tax & Audits",
    finance: true,
    inventory: false,
    sales: true,
    approvals: true,
    settings: false,
  },
  {
    role: "Inventory Manager",
    scope: "Multi-Vault Stock, POs & Freight",
    finance: false,
    inventory: true,
    sales: false,
    approvals: true,
    settings: false,
  },
  {
    role: "Sales Staff",
    scope: "POS, Orders & Customer CRM",
    finance: false,
    inventory: false,
    sales: true,
    approvals: false,
    settings: false,
  },
  {
    role: "Viewer",
    scope: "Read-Only Executive Reports",
    finance: false,
    inventory: false,
    sales: false,
    approvals: false,
    settings: false,
  },
];

const PREVIEW_AUDIT_LOGS = [
  {
    id: "aud-1",
    event: "po.approved",
    detail: "PO-2026-9014 approved for Shenzhen AeroPulse Technologies Ltd.",
    actor: "Owner",
    time: "Dec 4, 2026 · 14:22 UTC",
  },
  {
    id: "aud-2",
    event: "expense.approved",
    detail: "Approved Meta Platforms Ireland Ltd. monthly acquisition invoice.",
    actor: "Accountant",
    time: "Dec 3, 2026 · 11:05 UTC",
  },
  {
    id: "aud-3",
    event: "ai.proposal_approved",
    detail: "Human-in-the-loop sign-off on landed-cost FX buffer review (+3.5%).",
    actor: "Owner",
    time: "Dec 2, 2026 · 09:40 UTC",
  },
];

export default function SettingsPage() {
  const { themeId, setThemeId, language, setLanguage } = useTheme();
  const { activeOrg, user } = useAuth();
  const {
    workspaces,
    activeWorkspace,
    setActiveWorkspaceId,
    sidebarPrefs,
    setSidebarLayoutMode,
    resetSidebarPreferences,
  } = useWorkspace();
  const { toast } = useToast();

  const [tab, setTab] = React.useState<SettingsTab>("appearance");

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const qp = new URLSearchParams(window.location.search).get("tab");
    if (qp === "appearance" || qp === "organization" || qp === "security" || qp === "data") {
      setTab(qp);
    }
  }, []);

  return (
    <div className="space-y-5">
      {/* Ultra-Minimalist iOS Header */}
      <div className="aurora-glass flex flex-col gap-4 rounded-[26px] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sky-400/15 text-sky-300 ring-1 ring-sky-400/30">
            <Sliders className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
                OS Control Center &amp; Settings
              </h1>
              <GlassBadge tone={activeOrg ? "success" : "info"} dot>
                {activeOrg ? activeOrg.organizationName : activeWorkspace.name}
              </GlassBadge>
            </div>
            <p className="mt-0.5 text-xs text-slate-400 sm:text-sm">
              Appearance, multi-industry workspace defaults, organization finance rules, RBAC, and audit backups.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <GlassBadge tone="accent">
            <ShieldCheck className="mr-1 h-3 w-3" />
            RBAC + RLS Protected
          </GlassBadge>
          <Link href="/">
            <GlassButton variant="secondary" size="sm">
              <ArrowLeft className="h-3.5 w-3.5" />
              Overview
            </GlassButton>
          </Link>
        </div>
      </div>

      {/* Unclipped Single-Line Segmented Tabs */}
      <GlassCard padding="sm">
        <div className="max-w-full overflow-x-auto">
          <div className="inline-flex flex-nowrap items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1">
            {[
              { key: "appearance", label: "Appearance & OS", icon: Palette },
              { key: "organization", label: "Organization", icon: Building2 },
              { key: "security", label: "Team & RBAC", icon: ShieldCheck },
              { key: "data", label: "Backup & Restore", icon: Database },
            ].map((t) => {
              const Icon = t.icon;
              const active = tab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key as SettingsTab)}
                  className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? "bg-white text-slate-950 shadow-sm"
                      : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>
      </GlassCard>

      {tab === "appearance" && (
        <div className="grid gap-5 lg:grid-cols-2">
          {/* Glassmorphism Theme System */}
          <GlassCard>
            <GlassCardHeader>
              <div>
                <GlassCardTitle>Visual Theme System</GlassCardTitle>
                <GlassCardDescription>
                  Switch glass surfaces and accent tokens instantly across the OS
                </GlassCardDescription>
              </div>
              <Palette className="h-4 w-4 text-sky-400" />
            </GlassCardHeader>
            <GlassCardContent className="space-y-2.5">
              {THEME_LIST.map((t) => {
                const active = t.id === themeId;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setThemeId(t.id);
                      toast({
                        title: `Applied ${t.name} theme`,
                        tone: "success",
                      });
                    }}
                    className={cn(
                      "aurora-glass-subtle flex w-full cursor-pointer items-center justify-between rounded-2xl p-3.5 text-left transition-all",
                      active &&
                        "border border-sky-400/50 bg-sky-500/10"
                    )}
                  >
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {t.name}
                      </div>
                      <div className="text-xs text-slate-400">
                        {t.subtitle} · {t.colors.background}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {t.swatches.map((hex) => (
                        <span
                          key={hex}
                          className="h-4 w-4 rounded-full border border-white/25"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                      {active && (
                        <Check className="ml-1 h-4 w-4 text-sky-300" />
                      )}
                    </div>
                  </button>
                );
              })}
            </GlassCardContent>
          </GlassCard>

          {/* Language, Sidebar & Multi-Industry Preview */}
          <div className="space-y-5">
            <GlassCard>
              <GlassCardHeader>
                <div>
                  <GlassCardTitle>Interface &amp; Localization</GlassCardTitle>
                  <GlassCardDescription>
                    Customize language, navigation layout, and command preferences
                  </GlassCardDescription>
                </div>
                <Globe className="h-4 w-4 text-sky-400" />
              </GlassCardHeader>
              <GlassCardContent className="space-y-4 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="font-semibold text-white">Display Language</div>
                    <div className="text-slate-400">Switch shell labels between English &amp; Bengali</div>
                  </div>
                  <div className="inline-flex rounded-full border border-white/10 bg-white/[0.04] p-0.5">
                    {(["en", "bn"] as const).map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => {
                          setLanguage(lang);
                          toast({
                            title: lang === "bn" ? "Language: বাংলা" : "Language: English",
                            tone: "info",
                          });
                        }}
                        className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                          language === lang
                            ? "bg-white text-slate-950"
                            : "text-slate-300 hover:text-white"
                        }`}
                      >
                        {lang === "en" ? "EN" : "বাংলা"}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-3">
                  <div>
                    <div className="font-semibold text-white">Sidebar Navigation Mode</div>
                    <div className="text-slate-400">Choose structured Pods or compact Grid view</div>
                  </div>
                  <div className="inline-flex rounded-full border border-white/10 bg-white/[0.04] p-0.5">
                    {(["pods", "bento"] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setSidebarLayoutMode(mode)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold capitalize transition ${
                          sidebarPrefs.layoutMode === mode
                            ? "bg-white text-slate-950"
                            : "text-slate-300 hover:text-white"
                        }`}
                      >
                        {mode === "pods" ? "Pods" : "Grid"}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-3">
                  <div>
                    <div className="font-semibold text-white">Reset Navigation Layout</div>
                    <div className="text-slate-400">Restore default module visibility and order</div>
                  </div>
                  <GlassButton
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      resetSidebarPreferences();
                      toast({ title: "Sidebar preferences restored", tone: "info" });
                    }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset
                  </GlassButton>
                </div>
              </GlassCardContent>
            </GlassCard>

            {/* Multi-Industry Workspace Switcher Card */}
            <GlassCard>
              <GlassCardHeader>
                <div>
                  <GlassCardTitle>Multi-Industry Demo Profiles</GlassCardTitle>
                  <GlassCardDescription>
                    Preview how Aurora BusinessHub adapts across any business sector
                  </GlassCardDescription>
                </div>
                <LayoutGrid className="h-4 w-4 text-amber-300" />
              </GlassCardHeader>
              <GlassCardContent className="grid gap-2 sm:grid-cols-2">
                {workspaces.map((ws) => {
                  const active = ws.id === activeWorkspace.id;
                  return (
                    <button
                      key={ws.id}
                      type="button"
                      onClick={() => {
                        setActiveWorkspaceId(ws.id);
                        toast({
                          title: `Switched to ${ws.name}`,
                          description: ws.category,
                          tone: "success",
                        });
                      }}
                      className={`rounded-2xl border p-3 text-left transition ${
                        active
                          ? "border-sky-400/50 bg-sky-500/15"
                          : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-semibold text-white">
                          {ws.name.replace(" (Demo)", "")}
                        </span>
                        {active && (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-sky-300" />
                        )}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        {ws.category}
                      </div>
                    </button>
                  );
                })}
              </GlassCardContent>
            </GlassCard>
          </div>
        </div>
      )}

      {tab === "organization" && (
        <div className="space-y-5">
          <OrganizationSettingsPanel />
        </div>
      )}

      {tab === "security" && (
        <div className="space-y-5">
          <AdminFinanceGovernanceCard />
          <AdminViewerGovernanceCard />
          <TeamManagementPanel />

          <div className="grid gap-5 lg:grid-cols-3">
            <GlassCard className="lg:col-span-2">
              <GlassCardHeader>
                <div>
                  <GlassCardTitle>Enterprise 7-Role RBAC Portal Matrix</GlassCardTitle>
                  <GlassCardDescription>
                    Owner &amp; Admin have full OS control; every other role logs into a dedicated portal scoped by PostgreSQL RLS
                  </GlassCardDescription>
                </div>
                <GlassBadge tone="success" dot>
                  7 Roles Active
                </GlassBadge>
              </GlassCardHeader>
            <GlassCardContent>
              <div className="overflow-x-auto rounded-2xl border border-white/10">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 bg-white/[0.04] text-[11px] uppercase tracking-wider text-slate-400">
                      <th className="px-4 py-3">Role</th>
                      <th className="px-3 py-3 text-center">Sales &amp; CRM</th>
                      <th className="px-3 py-3 text-center">Inventory</th>
                      <th className="px-3 py-3 text-center">Finance</th>
                      <th className="px-3 py-3 text-center">Approvals</th>
                      <th className="px-3 py-3 text-center">OS Settings</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {RBAC_MATRIX.map((r) => (
                      <tr key={r.role} className="hover:bg-white/[0.03]">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-white">{r.role}</div>
                          <div className="text-[11px] text-slate-400">{r.scope}</div>
                        </td>
                        {[r.sales, r.inventory, r.finance, r.approvals, r.settings].map(
                          (allowed, idx) => (
                            <td key={idx} className="px-3 py-3 text-center">
                              {allowed ? (
                                <CheckCircle2 className="mx-auto h-4 w-4 text-emerald-400" />
                              ) : (
                                <span className="text-slate-600">—</span>
                              )}
                            </td>
                          )
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </GlassCardContent>
          </GlassCard>

          <GlassCard variant="elevated">
            <GlassCardHeader>
              <div>
                <GlassCardTitle>Security &amp; AI Posture</GlassCardTitle>
                <GlassCardDescription>
                  Multi-tenant isolation &amp; authentication guardrails
                </GlassCardDescription>
              </div>
              <Lock className="h-4 w-4 text-emerald-400" />
            </GlassCardHeader>
            <GlassCardContent className="space-y-3 text-xs">
              {[
                {
                  title: "Multi-Tenant PostgreSQL RLS",
                  desc: "Every organization's products, invoices, and vaults are strictly isolated by organization_id.",
                  status: "Enforced",
                },
                {
                  title: "Google OAuth + Email/OTP Auth",
                  desc: "HTTP-only session cookies with secure server-side verification.",
                  status: user ? "Signed In" : "Ready",
                },
                {
                  title: "AI Human-in-the-Loop Governance",
                  desc: "AI CFO drafts proposals only — mutations require Owner/Manager approval.",
                  status: "Active",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="aurora-glass-subtle space-y-1 rounded-2xl p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-white">{item.title}</span>
                    <GlassBadge tone="success">{item.status}</GlassBadge>
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-400">
                    {item.desc}
                  </p>
                </div>
              ))}

              {!user && (
                <Link href="/auth/login" className="block pt-1">
                  <GlassButton variant="primary" size="sm" className="w-full">
                    <KeyRound className="h-3.5 w-3.5" />
                    Sign In to Manage Live Team
                  </GlassButton>
                </Link>
              )}
            </GlassCardContent>
          </GlassCard>
          </div>
        </div>
      )}

      {tab === "data" && (
        <div className="space-y-5">
          <BackupAndAuditPanel />

          {!activeOrg && (
            <GlassCard>
              <GlassCardHeader>
                <div>
                  <GlassCardTitle>Sample Immutable Audit Trail</GlassCardTitle>
                  <GlassCardDescription>
                    Every PO approval, expense sign-off, and AI proposal decision is automatically recorded
                  </GlassCardDescription>
                </div>
                <GlassBadge tone="warning">Preview Feed</GlassBadge>
              </GlassCardHeader>
              <GlassCardContent className="space-y-2.5 text-xs">
                {PREVIEW_AUDIT_LOGS.map((log) => (
                  <div
                    key={log.id}
                    className="aurora-glass-subtle flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-3"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold text-sky-300">
                          {log.event}
                        </span>
                        <GlassBadge tone="info">{log.actor}</GlassBadge>
                      </div>
                      <p className="text-slate-300">{log.detail}</p>
                    </div>
                    <span className="text-[11px] text-slate-500">{log.time}</span>
                  </div>
                ))}
              </GlassCardContent>
            </GlassCard>
          )}
        </div>
      )}
    </div>
  );
}
