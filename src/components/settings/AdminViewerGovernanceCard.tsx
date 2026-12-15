"use client";

import * as React from "react";
import {
  CheckCircle2,
  Eye,
  KeyRound,
  Lock,
  MessageSquare,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { resolveIndustryKey, useWorkspace } from "@/context/WorkspaceContext";
import {
  getDefaultViewerGovernanceState,
  readViewerGovernance,
  VIEWER_GOVERNANCE_EVENT,
  writeViewerGovernance,
  type ViewerGovernancePolicy,
  type ViewerGovernanceState,
} from "@/lib/viewer/state";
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
  GlassSwitch,
  useToast,
} from "@/components/ui";

export function AdminViewerGovernanceCard() {
  const { activeOrg, user } = useAuth();
  const { activeWorkspace } = useWorkspace();
  const { toast } = useToast();

  const industryKey = resolveIndustryKey(activeOrg?.slug, activeWorkspace.industryKey);
  const orgScopeId = activeOrg?.organizationId || `preview-${industryKey}`;

  const [gov, setGov] = React.useState<ViewerGovernanceState>(() =>
    getDefaultViewerGovernanceState()
  );

  React.useEffect(() => {
    setGov(readViewerGovernance(orgScopeId));
    const sync = () => setGov(readViewerGovernance(orgScopeId));
    window.addEventListener(VIEWER_GOVERNANCE_EVENT, sync);
    return () => window.removeEventListener(VIEWER_GOVERNANCE_EVENT, sync);
  }, [orgScopeId]);

  const updatePolicy = (patch: Partial<ViewerGovernancePolicy>) => {
    const next: ViewerGovernanceState = {
      ...gov,
      policy: { ...gov.policy, ...patch },
    };
    setGov(next);
    writeViewerGovernance(orgScopeId, next);
    toast({ title: "Viewer Portal Privacy Policy Updated", tone: "success" });
  };

  const resolveNote = (noteId: string) => {
    const next: ViewerGovernanceState = {
      ...gov,
      notes: gov.notes.map((n) =>
        n.id === noteId
          ? {
              ...n,
              status: "resolved",
              resolvedBy: user?.email || "Owner / Admin",
              resolvedAt: new Date().toISOString(),
            }
          : n
      ),
    };
    setGov(next);
    writeViewerGovernance(orgScopeId, next);
    toast({ title: "Viewer Executive Note Marked Resolved", tone: "success" });
  };

  const decideAccessRequest = (reqId: string, decision: "approved" | "declined") => {
    const next: ViewerGovernanceState = {
      ...gov,
      accessRequests: gov.accessRequests.map((r) =>
        r.id === reqId
          ? {
              ...r,
              status: decision,
              reviewedBy: user?.email || "Owner / Admin",
              reviewedAt: new Date().toISOString(),
            }
          : r
      ),
    };
    setGov(next);
    writeViewerGovernance(orgScopeId, next);
    toast({
      title:
        decision === "approved"
          ? "Access Request Noted — Upgrade Role in Team Panel Below"
          : "Access Request Declined",
      tone: decision === "approved" ? "success" : "info",
    });
  };

  const openNotes = gov.notes.filter((n) => n.status === "open");
  const pendingReqs = gov.accessRequests.filter((r) => r.status === "pending");

  return (
    <GlassCard variant="elevated" className="border-violet-400/25">
      <GlassCardHeader className="flex-wrap gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300 ring-1 ring-violet-400/30">
            <Eye className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <GlassCardTitle>Viewer Portal ↔ Admin Privacy &amp; Governance</GlassCardTitle>
              <GlassBadge tone="accent">
                <ShieldCheck className="mr-1 h-3 w-3" />
                Read-Only Shield
              </GlassBadge>
              {openNotes.length > 0 && (
                <GlassBadge tone="warning" dot>
                  {openNotes.length} Open Viewer Note{openNotes.length > 1 ? "s" : ""}
                </GlassBadge>
              )}
              {pendingReqs.length > 0 && (
                <GlassBadge tone="info" dot>
                  {pendingReqs.length} Access Request{pendingReqs.length > 1 ? "s" : ""}
                </GlassBadge>
              )}
            </div>
            <GlassCardDescription className="mt-1">
              Control what Investors / External Viewers can see &amp; export, review their Executive Notes,
              and handle elevated access requests.
            </GlassCardDescription>
          </div>
        </div>
      </GlassCardHeader>

      <GlassCardContent className="space-y-4 text-xs">
        {/* 4 Privacy & Export Switches */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="aurora-glass-subtle flex items-center justify-between gap-2 rounded-2xl p-3">
            <div>
              <div className="font-semibold text-[var(--aurora-text-strong)]">Mask Purchase Costs</div>
              <div className="text-[11px] text-[var(--aurora-text-muted)]">
                Hide supplier/landed cost
              </div>
            </div>
            <GlassSwitch
              checked={gov.policy.maskPurchaseCost}
              onCheckedChange={(v) => updatePolicy({ maskPurchaseCost: v })}
            />
          </div>

          <div className="aurora-glass-subtle flex items-center justify-between gap-2 rounded-2xl p-3">
            <div>
              <div className="font-semibold text-[var(--aurora-text-strong)]">Mask Profit &amp; Margins</div>
              <div className="text-[11px] text-[var(--aurora-text-muted)]">
                Show revenue &amp; volume only
              </div>
            </div>
            <GlassSwitch
              checked={gov.policy.maskProfitMargins}
              onCheckedChange={(v) => updatePolicy({ maskProfitMargins: v })}
            />
          </div>

          <div className="aurora-glass-subtle flex items-center justify-between gap-2 rounded-2xl p-3">
            <div>
              <div className="font-semibold text-[var(--aurora-text-strong)]">Allow Excel Pack</div>
              <div className="text-[11px] text-[var(--aurora-text-muted)]">
                6-sheet read-only .xlsx
              </div>
            </div>
            <GlassSwitch
              checked={gov.policy.allowExcelExport}
              onCheckedChange={(v) => updatePolicy({ allowExcelExport: v })}
            />
          </div>

          <div className="aurora-glass-subtle flex items-center justify-between gap-2 rounded-2xl p-3">
            <div>
              <div className="font-semibold text-[var(--aurora-text-strong)]">Allow Boardroom PDF</div>
              <div className="text-[11px] text-[var(--aurora-text-muted)]">
                Watermarked executive brief
              </div>
            </div>
            <GlassSwitch
              checked={gov.policy.allowPdfBrief}
              onCheckedChange={(v) => updatePolicy({ allowPdfBrief: v })}
            />
          </div>
        </div>

        <FormField label="Boardroom & Export Watermark">
          <GlassInput
            value={gov.policy.boardroomWatermark}
            onChange={(e) =>
              setGov((prev) => ({
                ...prev,
                policy: { ...prev.policy, boardroomWatermark: e.target.value },
              }))
            }
            onBlur={() => writeViewerGovernance(orgScopeId, gov)}
            placeholder="CONFIDENTIAL — EXECUTIVE VIEWER"
            className="h-9 max-w-md font-mono text-xs"
          />
        </FormField>

        {/* Viewer Executive Notes + Access Requests */}
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="aurora-glass-subtle space-y-2.5 rounded-2xl p-3.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-semibold text-[var(--aurora-text-strong)]">
                <MessageSquare className="h-3.5 w-3.5 text-sky-300" />
                Viewer Executive Notes ({gov.notes.length})
              </span>
              <GlassBadge tone={openNotes.length > 0 ? "warning" : "success"}>
                {openNotes.length} Open
              </GlassBadge>
            </div>

            {gov.notes.length === 0 ? (
              <div className="text-[11px] text-[var(--aurora-text-muted)]">
                No notes yet. Notes sent via Viewer Portal → &ldquo;Note to Admin&rdquo; appear here live.
              </div>
            ) : (
              <div className="max-h-44 space-y-2 overflow-y-auto pr-1">
                {gov.notes.slice(0, 6).map((note) => (
                  <div
                    key={note.id}
                    className="rounded-xl border border-[var(--aurora-glass-border)] bg-white/[0.02] p-2.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <GlassBadge tone={note.category === "flag" ? "danger" : "info"}>
                          {note.category}
                        </GlassBadge>
                        <span className="font-mono text-[10px] text-[var(--aurora-text-muted)]">
                          {note.route}
                        </span>
                      </div>
                      {note.status === "open" ? (
                        <GlassButton
                          size="sm"
                          variant="secondary"
                          onClick={() => resolveNote(note.id)}
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          Resolve
                        </GlassButton>
                      ) : (
                        <GlassBadge tone="success">Resolved</GlassBadge>
                      )}
                    </div>
                    <p className="text-[11px] text-[var(--aurora-text-strong)]">{note.message}</p>
                    <div className="text-[10px] text-[var(--aurora-text-muted)]">
                      From {note.authorEmail} · {new Date(note.createdAt).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="aurora-glass-subtle space-y-2.5 rounded-2xl p-3.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-semibold text-[var(--aurora-text-strong)]">
                <KeyRound className="h-3.5 w-3.5 text-amber-300" />
                Viewer Access Requests ({gov.accessRequests.length})
              </span>
              <GlassBadge tone={pendingReqs.length > 0 ? "info" : "neutral"}>
                {pendingReqs.length} Pending
              </GlassBadge>
            </div>

            {gov.accessRequests.length === 0 ? (
              <div className="text-[11px] text-[var(--aurora-text-muted)]">
                No access upgrade requests. When a Viewer clicks &ldquo;Request Access&rdquo; on a locked
                module, it appears here.
              </div>
            ) : (
              <div className="max-h-44 space-y-2 overflow-y-auto pr-1">
                {gov.accessRequests.slice(0, 6).map((req) => (
                  <div
                    key={req.id}
                    className="rounded-xl border border-[var(--aurora-glass-border)] bg-white/[0.02] p-2.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-white">
                        <Lock className="mr-1 inline h-3 w-3 text-amber-300" />
                        {req.requestedRoute}
                      </span>
                      {req.status === "pending" ? (
                        <div className="flex items-center gap-1">
                          <GlassButton
                            size="sm"
                            variant="primary"
                            onClick={() => decideAccessRequest(req.id, "approved")}
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            Approve
                          </GlassButton>
                          <GlassButton
                            size="sm"
                            variant="secondary"
                            onClick={() => decideAccessRequest(req.id, "declined")}
                          >
                            <XCircle className="h-3 w-3" />
                            Decline
                          </GlassButton>
                        </div>
                      ) : (
                        <GlassBadge tone={req.status === "approved" ? "success" : "neutral"}>
                          {req.status}
                        </GlassBadge>
                      )}
                    </div>
                    <div className="text-[11px] text-[var(--aurora-text-muted)]">
                      {req.requesterEmail} — {req.reason}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </GlassCardContent>
    </GlassCard>
  );
}
