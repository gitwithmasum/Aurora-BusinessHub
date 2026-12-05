"use client";

import * as React from "react";
import {
  AlertCircle,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  Compass,
  FileCheck2,
  LineChart,
  Send,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { resolveIndustryKey, useWorkspace } from "@/context/WorkspaceContext";
import {
  buildPreviewAiBrief,
  getFinanceGrowthSampleForIndustry,
  type SampleProposalRow,
} from "@/data/demo/finance-growth-sample";
import type { GroundedAiResponse } from "@/lib/analytics/engine";
import { BackendConnectionGuard } from "@/components/operations/BackendConnectionGuard";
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

interface ProposalRow {
  id: string;
  proposal_type: string;
  title: string;
  rationale: string;
  status: "pending_approval" | "approved" | "rejected";
  created_at: string;
}

function formatUtcDate(dateStr: string): string {
  if (!dateStr) return "—";
  const dt = new Date(`${dateStr.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(dt.getTime())) return dateStr;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(dt);
}

function AiAssistantWorkspace() {
  const { activeOrg } = useAuth();
  const { activeWorkspace } = useWorkspace();
  const { toast } = useToast();

  const industryKey = resolveIndustryKey(
    activeOrg?.categorySlug,
    activeWorkspace.industryKey
  );
  const industrySample = React.useMemo(
    () => getFinanceGrowthSampleForIndustry(industryKey),
    [industryKey]
  );

  const activeCurrency = (
    activeOrg?.currency === "BDT" ||
    activeOrg?.currency === "SAR" ||
    activeOrg?.currency === "USD"
      ? activeOrg.currency
      : activeWorkspace.currency
  ) as "BDT" | "SAR" | "USD";

  const currencySymbol =
    activeCurrency === "BDT" ? "৳" : activeCurrency === "USD" ? "$" : "SAR";

  const [sampleMode, setSampleMode] = React.useState(!activeOrg);
  const [aiStatus, setAiStatus] = React.useState<{
    configured: boolean;
    provider: string | null;
  }>({ configured: false, provider: null });
  const [proposals, setProposals] = React.useState<ProposalRow[]>(
    industrySample.proposals as SampleProposalRow[]
  );
  const [question, setQuestion] = React.useState("");
  const [brief, setBrief] = React.useState<GroundedAiResponse | null>(() =>
    buildPreviewAiBrief(
      industrySample.quickPrompts[5],
      industrySample,
      currencySymbol
    )
  );
  const [asking, setAsking] = React.useState(false);

  const canApprove = activeOrg
    ? ["owner", "admin", "manager"].includes(activeOrg.roleKey)
    : true;

  const applySampleData = React.useCallback(() => {
    setProposals(industrySample.proposals as SampleProposalRow[]);
    setBrief(
      buildPreviewAiBrief(
        industrySample.quickPrompts[5],
        industrySample,
        currencySymbol
      )
    );
  }, [industrySample, currencySymbol]);

  const loadState = React.useCallback(async () => {
    if (!activeOrg) {
      applySampleData();
      setSampleMode(true);
      return;
    }
    const res = await fetch(
      `/api/ai-assistant?organizationId=${activeOrg.organizationId}`
    );
    const json = await res.json();
    if (res.ok) {
      setAiStatus(json.aiStatus ?? { configured: false, provider: null });
      const dbProps: ProposalRow[] = json.proposals ?? [];
      if (dbProps.length === 0 && sampleMode) {
        applySampleData();
      } else {
        setProposals(dbProps);
      }
    }
  }, [activeOrg, sampleMode, applySampleData]);

  React.useEffect(() => {
    void loadState();
  }, [loadState]);

  const isPreviewInteractive = !activeOrg || sampleMode;

  const askAssistant = async (qText?: string, saveProposals = false) => {
    const targetQ = (qText ?? question).trim();
    if (!targetQ) return;
    setQuestion(targetQ);
    setAsking(true);
    try {
      if (isPreviewInteractive) {
        const nextBrief = buildPreviewAiBrief(
          targetQ,
          industrySample,
          currencySymbol
        );
        setBrief(nextBrief);
        if (saveProposals && nextBrief.suggestedProposals.length > 0) {
          const sp = nextBrief.suggestedProposals[0];
          const created: ProposalRow = {
            id: `prop-preview-${Date.now()}`,
            proposal_type: sp.proposalType,
            title: sp.title,
            rationale: sp.rationale,
            status: "pending_approval",
            created_at: new Date().toISOString().slice(0, 10),
          };
          setProposals((prev) => [created, ...prev]);
          toast({
            title: "Proposal added to governance queue",
            description: "Review and approve before execution.",
            tone: "success",
          });
        }
        return;
      }

      const res = await fetch("/api/ai-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId: activeOrg!.organizationId,
          question: targetQ,
          saveProposals,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: json.error || "Analysis failed", tone: "error" });
        return;
      }
      setBrief(json.brief);
      if (saveProposals) {
        toast({ title: "Action proposal saved for review", tone: "success" });
        await loadState();
      }
    } finally {
      setAsking(false);
    }
  };

  const reviewProposal = async (
    proposalId: string,
    decision: "approved" | "rejected"
  ) => {
    if (isPreviewInteractive) {
      setProposals((prev) =>
        prev.map((p) => (p.id === proposalId ? { ...p, status: decision } : p))
      );
      toast({
        title: `Proposal ${decision} (Preview Mode)`,
        tone: decision === "approved" ? "success" : "info",
      });
      return;
    }

    const res = await fetch("/api/ai-assistant", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        organizationId: activeOrg!.organizationId,
        proposalId,
        decision,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast({ title: json.error || "Review failed", tone: "error" });
      return;
    }
    toast({ title: `Proposal ${decision}`, tone: "success" });
    await loadState();
  };

  const pendingProposals = proposals.filter(
    (p) => p.status === "pending_approval"
  ).length;

  return (
    <div className="space-y-5">
      {/* Ultra-Minimalist Header */}
      <div className="aurora-glass flex flex-col gap-4 rounded-[26px] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
              AI CFO &amp; Executive Co-Pilot
            </h1>
            <GlassBadge
              tone={aiStatus.configured ? "success" : "info"}
              dot
            >
              {aiStatus.configured
                ? `Live LLM: ${aiStatus.provider?.toUpperCase()}`
                : "Grounded Deterministic Engine"}
            </GlassBadge>
          </div>
          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
            Zero-hallucination executive intelligence separating verified facts, forecasts, and human-approved actions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeOrg && (
            <button
              type="button"
              onClick={() => setSampleMode((v) => !v)}
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/[0.08]"
            >
              {sampleMode ? "Switch to Live DB" : "Preview Sample"}
            </button>
          )}
          <GlassBadge tone="warning">
            {pendingProposals} Pending Governance
          </GlassBadge>
        </div>
      </div>

      {/* 3 Proactive Daily Executive Signals */}
      <div className="grid gap-3.5 md:grid-cols-3">
        {industrySample.signals.map((sig) => (
          <button
            key={sig.id}
            type="button"
            onClick={() => void askAssistant(sig.prompt, false)}
            className="aurora-glass group rounded-[22px] p-4 text-left transition-all hover:border-sky-400/40 hover:bg-white/[0.06]"
          >
            <div className="flex items-center justify-between">
              <GlassBadge tone={sig.tone}>{sig.tag}</GlassBadge>
              <ArrowUpRight className="h-4 w-4 text-slate-500 transition group-hover:text-sky-300" />
            </div>
            <h3 className="mt-2.5 text-sm font-semibold text-white">
              {sig.title}
            </h3>
            <p className="mt-1 text-xs text-slate-400">{sig.metric}</p>
          </button>
        ))}
      </div>

      {/* Minimalist Spotlight Command Bar */}
      <GlassCard>
        <div className="space-y-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void askAssistant(question, false);
            }}
            className="flex flex-col gap-2.5 sm:flex-row"
          >
            <div className="relative flex-1">
              <Bot className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-sky-400" />
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask your AI CFO about cash runway, pricing what-ifs, ad ROAS, or inventory reorders..."
                className="h-11 w-full rounded-full border border-white/10 bg-white/[0.04] pl-10 pr-4 text-xs text-white placeholder:text-slate-500 focus:border-sky-400/50 focus:outline-none sm:text-sm"
              />
            </div>
            <div className="flex items-center gap-2">
              <GlassButton
                type="submit"
                size="sm"
                variant="primary"
                loading={asking}
                className="h-11 rounded-full px-5"
              >
                <Send className="h-3.5 w-3.5" />
                Analyze
              </GlassButton>
              <GlassButton
                type="button"
                size="sm"
                variant="secondary"
                loading={asking}
                onClick={() =>
                  void askAssistant(
                    question || industrySample.quickPrompts[0],
                    true
                  )
                }
                className="h-11 rounded-full px-4"
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                Draft Proposal
              </GlassButton>
            </div>
          </form>

          {/* 1-Tap Strategic & What-If Prompt Pills */}
          <div className="flex flex-wrap gap-1.5">
            {industrySample.quickPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => void askAssistant(prompt, false)}
                className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-[11px] text-slate-300 transition hover:border-sky-400/35 hover:bg-white/[0.07] hover:text-white"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      </GlassCard>

      {/* Main Split: Grounded Executive Brief + Human-in-the-Loop Governance */}
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Left 2 Columns: Grounded CFO Brief */}
        <GlassCard className="lg:col-span-2">
          <GlassCardHeader>
            <div>
              <GlassCardTitle>Grounded Executive Brief</GlassCardTitle>
              <GlassCardDescription>
                {brief?.question || "Select a signal or ask a financial question above"}
              </GlassCardDescription>
            </div>
            <GlassBadge tone="info">
              {brief?.provider || "Aurora CFO"}
            </GlassBadge>
          </GlassCardHeader>
          <GlassCardContent className="space-y-4 text-xs">
            {brief ? (
              <>
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="aurora-glass-subtle space-y-2 rounded-2xl p-4">
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-sky-300">
                      <FileCheck2 className="h-3.5 w-3.5" />
                      Verified Recorded Facts
                    </div>
                    <ul className="space-y-1.5 text-slate-300 leading-relaxed">
                      {brief.recordedFacts.map((item, i) => (
                        <li key={i}>• {item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="aurora-glass-subtle space-y-2 rounded-2xl p-4">
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                      <LineChart className="h-3.5 w-3.5" />
                      Calculated Metrics
                    </div>
                    <ul className="space-y-1.5 text-slate-300 leading-relaxed">
                      {brief.calculatedMetrics.map((item, i) => (
                        <li key={i}>• {item}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  <div className="aurora-glass-subtle space-y-2 rounded-2xl p-4">
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
                      <Compass className="h-3.5 w-3.5" />
                      Forward Forecasts
                    </div>
                    <ul className="space-y-1.5 text-slate-300 leading-relaxed">
                      {brief.forecasts.map((item, i) => (
                        <li key={i}>• {item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="aurora-glass-subtle space-y-2 rounded-2xl p-4">
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                      <Sparkles className="h-3.5 w-3.5" />
                      Recommended Actions
                    </div>
                    <ul className="space-y-1.5 text-slate-300 leading-relaxed">
                      {brief.recommendations.map((item, i) => (
                        <li key={i}>• {item}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {brief.missingData.length > 0 && (
                  <div className="flex items-start gap-2 rounded-2xl border border-white/10 bg-white/[0.02] p-3 text-[11px] text-slate-400">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
                    <div>
                      <span className="font-semibold text-slate-300">
                        Transparency / Missing Data:{" "}
                      </span>
                      {brief.missingData.join(" ")}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="py-10 text-center text-slate-400">
                Ask any operational or financial question to generate a grounded brief.
              </div>
            )}
          </GlassCardContent>
        </GlassCard>

        {/* Right Column: Human-in-the-Loop Action Governance */}
        <GlassCard variant="elevated">
          <GlassCardHeader>
            <div>
              <GlassCardTitle>Action Governance</GlassCardTitle>
              <GlassCardDescription>
                AI drafts proposals; humans approve execution
              </GlassCardDescription>
            </div>
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
          </GlassCardHeader>
          <GlassCardContent className="space-y-3 text-xs">
            {proposals.length === 0 ? (
              <div className="aurora-glass-subtle rounded-2xl p-4 text-center text-slate-400">
                No proposals queued. Click &ldquo;Draft Proposal&rdquo; above to create one.
              </div>
            ) : (
              proposals.map((p) => (
                <div
                  key={p.id}
                  className="aurora-glass-subtle space-y-2 rounded-2xl p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] uppercase text-sky-200">
                      {p.proposal_type.replace("_", " ")}
                    </span>
                    <GlassBadge
                      tone={
                        p.status === "approved"
                          ? "success"
                          : p.status === "rejected"
                            ? "danger"
                            : "warning"
                      }
                      dot
                    >
                      {p.status.replace("_", " ")}
                    </GlassBadge>
                  </div>
                  <div className="font-semibold text-white">{p.title}</div>
                  <p className="text-[11px] leading-relaxed text-slate-400">
                    {p.rationale}
                  </p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[10px] text-slate-500">
                      {formatUtcDate(p.created_at)}
                    </span>
                    {p.status === "pending_approval" && canApprove && (
                      <div className="flex items-center gap-1.5">
                        <GlassButton
                          size="sm"
                          variant="secondary"
                          onClick={() => void reviewProposal(p.id, "approved")}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                          Approve
                        </GlassButton>
                        <GlassButton
                          size="icon"
                          variant="ghost"
                          aria-label="Reject proposal"
                          onClick={() => void reviewProposal(p.id, "rejected")}
                        >
                          <XCircle className="h-3.5 w-3.5 text-rose-400" />
                        </GlassButton>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </GlassCardContent>
        </GlassCard>
      </div>
    </div>
  );
}

export default function AiAssistantPage() {
  return (
    <BackendConnectionGuard moduleTitle="AI CFO Assistant">
      <AiAssistantWorkspace />
    </BackendConnectionGuard>
  );
}
