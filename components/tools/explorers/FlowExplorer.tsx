import React, { useState } from "react";
import { CanonicalAnalysisResult, DataFlowStep, Evidence, EpistemicConfidence } from "../../../types/analyzer";
import { ShieldCheck, ShieldAlert, ShieldQuestion, ArrowRight, Activity, GitCommit } from "lucide-react";
import EvidenceExplorer from "./EvidenceExplorer";
import { Badge } from "@/components/ui/Badge";
import { HEADING, INSET, PANEL } from "../analyzerStyles";

interface FlowExplorerProps {
    result: CanonicalAnalysisResult;
}

export default function FlowExplorer({ result }: FlowExplorerProps) {
    const [selectedStep, setSelectedStep] = useState<DataFlowStep | null>(null);

    // Prefer deterministic intelligence flows, falling back to AI summary flows
    const intelFlows = result.intelligence?.flow || [];
    const aiFlows = (result.ai || result.architectureSummary)?.dataFlow || [];

    const displaySteps: DataFlowStep[] = [];

    if (intelFlows.length > 0) {
        let stepCounter = 1;
        intelFlows.forEach((f) => {
            f.steps.forEach((st) => {
                const entityId = st.entityId || (st as unknown as { EntityID?: string }).EntityID || "";
                const targetId = st.targetId || (st as unknown as { TargetID?: string }).TargetID || "";
                const action = st.action || (st as unknown as { Action?: string }).Action || "Executes";
                const srcName = entityId ? entityId.replace(/^[^:]+:/, "") : "Unknown Source";
                const tgtName = targetId ? targetId.replace(/^[^:]+:/, "") : "Unknown Target";

                displaySteps.push({
                    step: stepCounter++,
                    description: `${action}: ${srcName} → ${tgtName}`,
                    factIds: [entityId, targetId].filter(Boolean),
                });
            });
        });
    } else if (aiFlows.length > 0) {
        displaySteps.push(...aiFlows);
    }

    if (displaySteps.length === 0) {
        return (
            <div className={`${INSET} flex items-center justify-center p-8`}>
                <p className="text-[14px] text-[var(--muted)]">No execution flows available for this repository.</p>
            </div>
        );
    }

    const getEvidenceForStep = (step: DataFlowStep): Evidence[] => {
        if (!step.factIds || !result.evidence) return [];
        return result.evidence.filter(ev => step.factIds!.includes(ev.id));
    };

    const getStepConfidence = (step: DataFlowStep): EpistemicConfidence | null => {
        const evs = getEvidenceForStep(step);
        if (evs.length === 0) return null;
        if (evs.some(e => e.confidence === "WEAKLY_INFERRED")) return "WEAKLY_INFERRED";
        if (evs.some(e => e.confidence === "STRONGLY_INFERRED")) return "STRONGLY_INFERRED";
        return "CONFIRMED";
    };

    const renderConfidenceTag = (confidence: EpistemicConfidence | null) => {
        if (!confidence) return null;
        
        switch (confidence) {
            case "CONFIRMED":
                return <Badge variant="success" icon={<ShieldCheck size={14} aria-hidden />}>CONFIRMED</Badge>;
            case "STRONGLY_INFERRED":
                return <Badge variant="info" icon={<ShieldAlert size={14} aria-hidden />}>STRONGLY INFERRED</Badge>;
            case "WEAKLY_INFERRED":
                return <Badge variant="warning" icon={<ShieldQuestion size={14} aria-hidden />}>WEAKLY INFERRED</Badge>;
            default:
                return null;
        }
    };

    return (
        <div className="flex flex-col gap-6">
            <div className={`${PANEL} space-y-6`}>
                <div className="flex items-center gap-2 border-b border-[var(--outline)] pb-4">
                    <Activity size={20} className="text-[var(--muted)]" aria-hidden />
                    <h3 className={HEADING}>Execution Flow</h3>
                </div>

                <div className="relative space-y-0 before:absolute before:inset-y-0 before:left-[19px] before:w-0.5 before:bg-[var(--outline-strong)]">
                    {displaySteps.map((flow, index) => {
                        const isLast = index === displaySteps.length - 1;
                        return (
                            <div key={flow.step} className="relative flex items-start gap-3 pb-6 sm:gap-6">
                                {/* Timeline Node */}
                                <div className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-press)] border border-[var(--ink)] bg-[var(--surface)] font-mono text-[13px] font-medium tabular-nums text-[var(--foreground)]">
                                    {flow.step}
                                </div>
                                
                                {/* Step Content */}
                                <div 
                                    className={`${INSET} group min-w-0 flex-1 cursor-pointer p-4 transition-colors hover:border-[var(--ink)]`}
                                    onClick={() => setSelectedStep(flow)}
                                >
                                    <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:gap-4">
                                        <p className="min-w-0 [overflow-wrap:anywhere] text-[14px] font-medium leading-[20px] text-[var(--foreground)]">
                                            {flow.description}
                                        </p>
                                        <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                                            {renderConfidenceTag(getStepConfidence(flow))}
                                            {flow.factIds && flow.factIds.length > 0 && (
                                                <span className="inline-flex items-center gap-1 font-mono text-[11px] font-medium uppercase tracking-[0.8px] text-[var(--muted)]">
                                                    <GitCommit size={12} /> {flow.factIds.length} facts
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {selectedStep && (
                <EvidenceExplorer
                    isOpen={!!selectedStep}
                    onClose={() => setSelectedStep(null)}
                    title={`Step ${selectedStep.step} Evidence`}
                    evidenceList={getEvidenceForStep(selectedStep)}
                />
            )}
        </div>
    );
}
