import React from "react";
import { CanonicalAnalysisResult, RiskItem } from "../../../types/analyzer";
import { AlertTriangle, Flame, ShieldAlert, Award } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { EYEBROW, HEADING, INSET, PANEL } from "../analyzerStyles";

// Derived status mapping (stage 5b): grade A success, B info, C warning, D and below error (icon + label always shown).
type Status = "success" | "info" | "warning" | "error" | "neutral";
const gradeStatus = (grade: string): Status => (grade === "A" ? "success" : grade === "B" ? "info" : grade === "C" ? "warning" : "error");
const priorityStatus = (priority: string): Status => (priority === "high" ? "warning" : priority === "medium" ? "info" : "neutral");
const severityStatus = (severity: string): Status => {
    const s = String(severity).toUpperCase();
    return s === "CRITICAL" || s === "HIGH" ? "error" : s === "MEDIUM" ? "warning" : "info";
};

interface HotspotExplorerProps {
    result: CanonicalAnalysisResult;
}

export default function HotspotExplorer({ result }: HotspotExplorerProps) {
    const scorecard = result.intelligence?.scorecard;
    const hotspots = result.intelligence?.hotspots || [];
    const security = result.intelligence?.security || [];
    const aiRisks = (result.ai || result.architectureSummary)?.risks || [];

    const hasData = scorecard || hotspots.length > 0 || security.length > 0 || aiRisks.length > 0;

    if (!hasData) {
        return (
            <div className={`${INSET} flex items-center justify-center p-8`}>
                <p className="text-[14px] text-[var(--muted)]">No architectural hotspots or security findings identified for this repository.</p>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-6">
            {/* 1. Scorecard Summary */}
            {scorecard && (
                <div className={`${PANEL} space-y-6`}>
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--outline)] pb-4">
                        <div className="flex items-center gap-2">
                            <Award size={20} className="text-[var(--muted)]" aria-hidden />
                            <h3 className={HEADING}>Architecture Quality Scorecard</h3>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                            <span className="text-[13px] text-[var(--muted)]">Overall Score:</span>
                            <span className="font-display text-[24px] font-medium leading-[30px] tabular-nums text-[var(--foreground)]">{scorecard.overallScore.toFixed(0)}/100</span>
                            <Badge variant={gradeStatus(scorecard.overallGrade) as "success" | "info" | "warning" | "error"}>
                                Grade {scorecard.overallGrade}
                            </Badge>
                        </div>
                    </div>

                    {/* Component Scores */}
                    {scorecard.components && scorecard.components.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                            {scorecard.components.map((comp, idx) => (
                                <div key={idx} className={`${INSET} flex flex-col gap-1 p-3`}>
                                    <div className="flex items-center justify-between text-[13px] font-semibold text-[var(--foreground)]">
                                        <span>{comp.component}</span>
                                        <span className="font-mono text-[11px] font-medium uppercase tracking-[0.8px]">{comp.grade}</span>
                                    </div>
                                    <div className="font-display text-[22px] font-medium leading-7 tabular-nums text-[var(--foreground)]">{comp.score.toFixed(0)}%</div>
                                    <p className="line-clamp-2 text-[12px] leading-[17px] text-[var(--muted)]">{comp.rationale}</p>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Actionable Recommendations */}
                    {scorecard.recommendations && scorecard.recommendations.length > 0 && (
                        <div className="space-y-3 pt-2">
                            <h4 className={EYEBROW}>Prioritized Recommendations</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {scorecard.recommendations.map((rec, idx) => (
                                    <div key={idx} className={`${INSET} flex flex-col gap-1 p-3`}>
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-[13px] font-semibold text-[var(--foreground)]">{rec.title}</span>
                                            <Badge variant={priorityStatus(rec.priority) === "neutral" ? "neutral" : (priorityStatus(rec.priority) as "info" | "warning")}>{rec.priority}</Badge>
                                        </div>
                                        <p className="text-[12px] leading-[17px] text-[var(--muted)]">{rec.description}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* 2. Security Findings */}
            {security.length > 0 && (
                <div className={`${PANEL} space-y-4`}>
                    <div className="flex items-center gap-2 border-b border-[var(--outline)] pb-4">
                        <ShieldAlert size={20} className="text-[var(--muted)]" aria-hidden />
                        <h3 className={HEADING}>Security Intelligence Findings ({security.length})</h3>
                    </div>
                    <div className="space-y-3">
                        {security.map((sec, idx) => {
                            const title = sec.title || (sec as unknown as { Title?: string }).Title || "Security Finding";
                            const ruleId = sec.ruleId || (sec as unknown as { RuleID?: string }).RuleID || "SEC";
                            const severity = sec.severity || (sec as unknown as { Severity?: string }).Severity || "MEDIUM";
                            const description = sec.description || (sec as unknown as { Description?: string }).Description || "";
                            const remediation = sec.remediation || (sec as unknown as { Remediation?: string }).Remediation || "";

                            return (
                                <div key={idx} className={`${INSET} flex flex-col gap-2 p-4`}>
                                    <div className="flex items-center justify-between gap-2">
                                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                                            <span className="text-[13px] font-semibold text-[var(--foreground)]">{title}</span>
                                            <span className="font-mono text-[12px] text-[var(--muted)]">[{ruleId}]</span>
                                        </div>
                                        <Badge variant={severityStatus(String(severity)) as "error" | "warning" | "info"}>
                                            {severity}
                                        </Badge>
                                    </div>
                                    <p className="text-[13px] leading-[19px] text-[var(--muted)]">{description}</p>
                                    {remediation && (
                                        <p className="text-[12px] font-medium leading-[17px] text-[var(--foreground)]">💡 Remediation: {remediation}</p>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* 3. Ranked Engineering Hotspots */}
            {hotspots.length > 0 && (
                <div className={`${PANEL} space-y-4`}>
                    <div className="flex items-center gap-2 border-b border-[var(--outline)] pb-4">
                        <Flame size={20} className="text-[var(--muted)]" aria-hidden />
                        <h3 className={HEADING}>Ranked Engineering Hotspots ({hotspots.length})</h3>
                    </div>
                    <div className="space-y-3">
                        {hotspots.map((hs, idx) => {
                            const rawEntityId = hs.entityId || (hs as unknown as { EntityID?: string }).EntityID || "";
                            const entityDisplayName = rawEntityId ? rawEntityId.replace(/^[^:]+:/, "") : `Hotspot #${idx + 1}`;
                            const fanIn = hs.fanIn ?? (hs as unknown as { FanIn?: number }).FanIn ?? 0;
                            const fanOut = hs.fanOut ?? (hs as unknown as { FanOut?: number }).FanOut ?? 0;
                            const centrality = hs.centrality ?? (hs as unknown as { Centrality?: number }).Centrality ?? 0;
                            const isTested = hs.isTested ?? (hs as unknown as { IsTested?: boolean }).IsTested ?? false;
                            const hotspotMetric = hs.hotspotMetric ?? (hs as unknown as { HotspotMetric?: number }).HotspotMetric ?? 0;

                            return (
                                <div key={idx} className={`${INSET} flex flex-col items-start justify-between gap-4 p-4 sm:flex-row sm:items-center`}>
                                    <div className="flex min-w-0 flex-col gap-1">
                                        <span className="break-all font-mono text-[13px] font-semibold text-[var(--foreground)]">
                                            {entityDisplayName}
                                        </span>
                                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[var(--muted)]">
                                            <span>Fan-In: <strong>{fanIn}</strong></span>
                                            <span>Fan-Out: <strong>{fanOut}</strong></span>
                                            <span>Centrality: <strong>{typeof centrality === "number" ? centrality.toFixed(2) : centrality}</strong></span>
                                            <span className="inline-flex items-center gap-1.5">Tested: <Badge variant={isTested ? "success" : "warning"}>{isTested ? "YES" : "NO"}</Badge></span>
                                        </div>
                                    </div>
                                    <div className="shrink-0 flex items-center gap-2">
                                        <span className="text-[12px] text-[var(--muted)]">Hotspot Metric</span>
                                        <span className="rounded-[var(--radius-press)] border border-[var(--outline-strong)] bg-[var(--surface)] px-2.5 py-1 font-mono text-[14px] font-medium tabular-nums text-[var(--foreground)]">
                                            {typeof hotspotMetric === "number" ? hotspotMetric.toFixed(1) : hotspotMetric}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* 4. AI Identified Risks (if available) */}
            {aiRisks.length > 0 && hotspots.length === 0 && (
                <div className={`${PANEL} space-y-4`}>
                    <div className="flex items-center gap-2 border-b border-[var(--outline)] pb-4">
                        <Flame size={20} className="text-[var(--muted)]" aria-hidden />
                        <h3 className={HEADING}>Architectural Considerations & Risks</h3>
                    </div>
                    <div className="space-y-3">
                        {aiRisks.map((risk, index) => (
                            <div key={index} className={`${INSET} flex flex-col gap-4 p-4 sm:flex-row`}>
                                <div className="flex items-start gap-3 flex-1">
                                    <div className="mt-0.5">
                                        <AlertTriangle size={18} className="text-[var(--warning)]" aria-hidden />
                                    </div>
                                    <div>
                                        <h4 className="text-[14px] font-semibold capitalize text-[var(--foreground)]">{risk.category}</h4>
                                        <p className="mt-1 text-[13px] leading-[19px] text-[var(--muted)]">{risk.description}</p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
