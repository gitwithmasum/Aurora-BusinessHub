"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import {
  Download,
  Eye,
  FileSpreadsheet,
  Lock,
  MessageSquarePlus,
  Presentation,
  Send,
  ShieldAlert,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { resolveIndustryKey, useWorkspace } from "@/context/WorkspaceContext";
import { getFilteredExecutiveSnapshot } from "@/data/demo/executive-dashboard";
import {
  exportViewerBoardroomPdf,
  exportViewerExecutivePackExcel,
  readViewerGovernance,
  VIEWER_GOVERNANCE_EVENT,
  writeViewerGovernance,
  type ViewerExecutiveNote,
  type ViewerGovernanceState,
} from "@/lib/viewer/governance";
import {
  Drawer,
  FormField,
  GlassBadge,
  GlassButton,
  GlassSelect,
  GlassTextarea,
  useToast,
} from "@/components/ui";

const MUTATION_BUTTON_RE =
  /\b(add product|new product|create|new sale|checkout|complete sale|adjust stock|stock in|stock out|transfer|delete|remove|save changes|record expense|new po|approve|reject)\b/i;

export function ViewerPortalBar() {
  const pathname = usePathname();
  const { activeOrg, user } = useAuth();
  const { activeWorkspace } = useWorkspace();
  const { toast } = useToast();

  const industryKey = resolveIndustryKey(activeOrg?.slug, activeWorkspace.industryKey);
  const orgScopeId = activeOrg?.organizationId || `preview-${industryKey}`;
  const organizationName = activeOrg?.organizationName || activeWorkspace.name;

  const [gov, setGov] = React.useState<ViewerGovernanceState>(() =>
    readViewerGovernance(orgScopeId)
  );
  const [boardroomOpen, setBoardroomOpen] = React.useState(false);
  const [noteOpen, setNoteOpen] = React.useState(false);
  const [noteCategory, setNoteCategory] =
    React.useState<ViewerExecutiveNote["category"]>("question");
  const [noteMessage, setNoteMessage] = React.useState("");

  React.useEffect(() => {
    setGov(readViewerGovernance(orgScopeId));
    const sync = () => setGov(readViewerGovernance(orgScopeId));
    window.addEventListener(VIEWER_GOVERNANCE_EVENT, sync);
    return () => window.removeEventListener(VIEWER_GOVERNANCE_EVENT, sync);
  }, [orgScopeId]);

  const execSnapshot = React.useMemo(
    () => getFilteredExecutiveSnapshot("last_30_days", "all", undefined, industryKey),
    [industryKey]
  );

  const visibleBoardroomKpis = React.useMemo(
    () =>
      execSnapshot.kpis.filter((k) => {
        if (!gov.policy.maskProfitMargins) return true;
        const lower = k.label.toLowerCase();
        return !lower.includes("profit") && !lower.includes("margin");
      }),
    [execSnapshot.kpis, gov.policy.maskProfitMargins]
  );

  const handleExportExcel = () => {
    if (!gov.policy.allowExcelExport) {
      toast({
        title: "Excel Export Restricted by Admin",
        description: "Ask your Organization Owner/Admin to enable Viewer Excel Export in Settings.",
        tone: "warning",
      });
      return;
    }
    const fileName = exportViewerExecutivePackExcel({
      organizationName,
      industryKey,
      policy: gov.policy,
    });
    toast({
      title: "Executive Viewer Pack Exported (.xlsx)",
      description: `${fileName} (6 read-only sheets · Privacy policy enforced)`,
      tone: "success",
    });
  };

  const handleExportPdf = () => {
    if (!gov.policy.allowPdfBrief) {
      toast({
        title: "PDF Brief Restricted by Admin",
        description: "Ask your Organization Owner/Admin to enable Boardroom PDF Briefs in Settings.",
        tone: "warning",
      });
      return;
    }
    const fileName = exportViewerBoardroomPdf({
      organizationName,
      industryKey,
      policy: gov.policy,
    });
    toast({
      title: "Boardroom PDF Brief Downloaded",
      description: fileName,
      tone: "success",
    });
  };

  const handleSendNote = () => {
    if (noteMessage.trim().length < 4) {
      toast({ title: "Write a brief note or question first", tone: "warning" });
      return;
    }
    const newNote: ViewerExecutiveNote = {
      id: `vnote-${Date.now()}`,
      authorEmail: user?.email || "Executive Viewer",
      route: pathname || "/",
      category: noteCategory,
      message: noteMessage.trim(),
      createdAt: new Date().toISOString(),
      status: "open",
    };
    const next: ViewerGovernanceState = {
      ...gov,
      notes: [newNote, ...gov.notes].slice(0, 30),
    };
    setGov(next);
    writeViewerGovernance(orgScopeId, next);
    setNoteMessage("");
    setNoteOpen(false);
    toast({
      title: "Executive Note Sent to Owner & Admin Portal",
      description: "Your note is now visible in Admin Governance for review.",
      tone: "success",
    });
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-1.5">
        {(gov.policy.maskPurchaseCost || gov.policy.maskProfitMargins) && (
          <GlassBadge tone="warning">
            <Lock className="mr-1 h-3 w-3" />
            {gov.policy.maskPurchaseCost && gov.policy.maskProfitMargins
              ? "Costs & Margins Masked"
              : gov.policy.maskPurchaseCost
                ? "Costs Masked"
                : "Margins Masked"}
          </GlassBadge>
        )}

        <GlassButton
          size="sm"
          variant="secondary"
          data-viewer-safe="true"
          onClick={() => setBoardroomOpen(true)}
        >
          <Presentation className="h-3.5 w-3.5 text-sky-300" />
          Boardroom
        </GlassButton>

        <GlassButton
          size="sm"
          variant="secondary"
          data-viewer-safe="true"
          disabled={!gov.policy.allowExcelExport}
          onClick={handleExportExcel}
        >
          <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-300" />
          Export Pack
        </GlassButton>

        <GlassButton
          size="sm"
          variant="secondary"
          data-viewer-safe="true"
          disabled={!gov.policy.allowPdfBrief}
          onClick={handleExportPdf}
        >
          <Download className="h-3.5 w-3.5 text-violet-300" />
          PDF Brief
        </GlassButton>

        <GlassButton
          size="sm"
          variant="primary"
          data-viewer-safe="true"
          onClick={() => setNoteOpen(true)}
        >
          <MessageSquarePlus className="h-3.5 w-3.5" />
          Note to Admin
        </GlassButton>
      </div>

      {/* Distraction-Free Boardroom Presentation Overlay */}
      {boardroomOpen && (
        <div className="fixed inset-0 z-[80] flex flex-col overflow-y-auto bg-slate-950/95 p-4 backdrop-blur-2xl sm:p-8 aurora-fade-slide">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <GlassBadge tone="accent" dot>
                  <Eye className="mr-1 h-3 w-3" />
                  Executive Boardroom Mode
                </GlassBadge>
                <GlassBadge tone="warning">{gov.policy.boardroomWatermark}</GlassBadge>
              </div>
              <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                {organizationName} — Executive Performance Brief
              </h2>
            </div>

            <div className="flex items-center gap-2">
              {gov.policy.allowPdfBrief && (
                <GlassButton size="sm" variant="primary" onClick={handleExportPdf}>
                  <Download className="h-3.5 w-3.5" />
                  Download PDF
                </GlassButton>
              )}
              <GlassButton
                size="sm"
                variant="secondary"
                onClick={() => setBoardroomOpen(false)}
              >
                <X className="h-4 w-4" />
                Exit Boardroom
              </GlassButton>
            </div>
          </div>

          <div className="mx-auto mt-6 grid w-full max-w-6xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {visibleBoardroomKpis.slice(0, 8).map((kpi) => (
              <div
                key={kpi.id}
                className="aurora-glass-elevated rounded-[24px] p-5 space-y-2"
              >
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {kpi.label}
                </div>
                <div className="text-2xl font-bold tabular-nums text-white sm:text-3xl">
                  {kpi.value}
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span
                    className={
                      kpi.trend === "up"
                        ? "text-emerald-300 font-semibold"
                        : kpi.trend === "down"
                          ? "text-rose-300 font-semibold"
                          : "text-slate-400"
                    }
                  >
                    {kpi.delta}
                  </span>
                  <span className="truncate text-[11px] text-slate-400">{kpi.hint}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="mx-auto mt-6 w-full max-w-6xl rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-center text-xs text-slate-400">
            {gov.policy.boardroomWatermark} · Generated live in Read-Only Viewer Mode · Sensitive cost
            fields are governed by Organization Admin Policy.
          </div>
        </div>
      )}

      {/* Send Executive Note / Flag Drawer */}
      <Drawer
        open={noteOpen}
        onOpenChange={setNoteOpen}
        title="Send Executive Note to Owner & Admin"
        description={`Attached to current page (${pathname || "/"}) — visible immediately in Admin Governance.`}
      >
        <div className="space-y-4">
          <FormField label="Note Type">
            <GlassSelect
              value={noteCategory}
              onChange={(e) =>
                setNoteCategory(e.target.value as ViewerExecutiveNote["category"])
              }
              options={[
                { value: "question", label: "Executive Question" },
                { value: "flag", label: "Flag Anomaly / Risk" },
                { value: "observation", label: "Boardroom Observation" },
              ]}
            />
          </FormField>

          <FormField label="Message for Owner / Administrator">
            <GlassTextarea
              rows={4}
              value={noteMessage}
              onChange={(e) => setNoteMessage(e.target.value)}
              placeholder="e.g. Please confirm Q4 stock reorder plan for top-selling SKUs before Friday board call..."
            />
          </FormField>

          <div className="flex justify-end gap-2">
            <GlassButton size="sm" variant="secondary" onClick={() => setNoteOpen(false)}>
              Cancel
            </GlassButton>
            <GlassButton size="sm" variant="primary" onClick={handleSendNote}>
              <Send className="h-3.5 w-3.5" />
              Send to Admin Portal
            </GlassButton>
          </div>
        </div>
      </Drawer>
    </>
  );
}

/**
 * Wraps module content when the signed-in user has the Read-Only Viewer role,
 * gracefully intercepting write/mutation button clicks with a helpful notice
 * instead of letting the user hit a raw 403 API error.
 */
export function ViewerReadOnlyShield({
  enabled,
  children,
}: {
  enabled: boolean;
  children: React.ReactNode;
}) {
  const { toast } = useToast();

  const handleCaptureClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!enabled) return;
    const btn = (e.target as HTMLElement | null)?.closest("button");
    if (!btn) return;
    if (btn.getAttribute("data-viewer-safe") === "true") return;
    const label = `${btn.textContent || ""} ${btn.getAttribute("aria-label") || ""}`.trim();
    if (MUTATION_BUTTON_RE.test(label)) {
      e.preventDefault();
      e.stopPropagation();
      toast({
        title: "Read-Only Viewer Portal",
        description:
          "Editing and creating records is disabled for Viewer accounts. Use 'Note to Admin' to request updates.",
        tone: "info",
      });
    }
  };

  return (
    <div
      data-aurora-readonly={enabled ? "true" : undefined}
      onClickCapture={handleCaptureClick}
    >
      {enabled && (
        <div className="mb-3 flex items-center gap-2 rounded-xl border border-sky-400/20 bg-sky-500/[0.06] px-3 py-1.5 text-[11px] text-sky-200">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-sky-300" />
          <span>
            <strong>Read-Only Shield Active:</strong> You can inspect dashboards, search, filter,
            and export permitted reports. Mutations are protected.
          </span>
        </div>
      )}
      {children}
    </div>
  );
}
