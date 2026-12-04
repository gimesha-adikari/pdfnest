"use client";

import React from "react";
import {
    Sparkles,
    Layers,
    GitCommit,
    Workflow,
    AlertTriangle,
    ShieldCheck,
} from "lucide-react";
import type { ArchitectureSummary } from "@/types/analyzer";
import { Badge } from "@/components/ui/Badge";
import { EYEBROW, INSET, PANEL, WARNING_NOTE, HEADING } from "./analyzerStyles";

interface ArchitectureSummaryProps {
    summary?: ArchitectureSummary | null;
    aiRequested?: boolean;
}

export default function RepositoryAnalyzerArchitectureSummary({
    summary,
    aiRequested = false,
}: ArchitectureSummaryProps) {
    if (!summary || !summary.summary) {
        if (aiRequested) {
            return (
                <div className={`${WARNING_NOTE} p-5 text-[13px]`}>
                    <div className="flex items-center gap-2 font-semibold text-[var(--foreground)]">
                        <AlertTriangle size={15} className="text-[var(--warning)]" aria-hidden />
                        <span>AI Architecture Synthesis Unavailable</span>
                    </div>
                    <p className="mt-1 text-[var(--muted)]">
                        AI synthesis was requested, but could not be generated (provider unconfigured, rate-limited, or failed fact-grounding validation). All deterministic AST &amp; graph analysis results below remain 100% verified.
                    </p>
                </div>
            );
        }
        return null;
    }

    const keyComponents = summary.keyComponents ?? [];
    const dataFlow = summary.dataFlow ?? [];
    const risks = summary.risks ?? [];

    return (
        <section
            aria-labelledby="ai-architecture-summary-heading"
            className={`${PANEL} space-y-6 sm:p-8`}
        >
            {/* Header / Disclosure Badge */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--container)] text-[var(--foreground)]">
                        <Sparkles size={20} aria-hidden />
                    </div>
                    <div>
                        <h3
                            id="ai-architecture-summary-heading"
                            className={HEADING}
                        >
                            AI Architecture Summary
                        </h3>
                        <p className="text-[13px] text-[var(--muted)]">
                            AI-assisted interpretation synthesized from verified repository facts.
                        </p>
                    </div>
                </div>

                <Badge variant="info" icon={<ShieldCheck size={14} aria-hidden />} className="w-fit">
                    AI-Generated • Fact-Grounded
                </Badge>
            </div>

            {/* Main Executive Summary */}
            <div className={`${INSET} p-5 text-[15px] leading-[22px] text-[var(--foreground)]`}>
                <p>{summary.summary}</p>
            </div>

            {/* Architecture Pattern */}
            {summary.architecturePattern && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-[var(--muted)]">
                        Identified Architecture Pattern:
                    </span>
                    <Badge variant="neutral" className="normal-case tracking-normal text-[12px]">
                        <Layers size={13} aria-hidden />
                        {summary.architecturePattern}
                    </Badge>
                </div>
            )}

            {/* Key Components Grid */}
            {keyComponents.length > 0 && (
                <div>
                    <h4 className={`flex items-center gap-2 ${EYEBROW}`}>
                        <Layers size={14} aria-hidden />
                        Key Architectural Components
                    </h4>
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {keyComponents.map((comp, idx) => (
                            <div
                                key={`${comp.name}-${idx}`}
                                className={`${INSET} flex flex-col justify-between p-4`}
                            >
                                <div>
                                    <div className="font-semibold text-sm text-[var(--foreground)]">
                                        {comp.name}
                                    </div>
                                    <p className="mt-1 text-xs text-[var(--muted)] leading-normal">
                                        {comp.role}
                                    </p>
                                </div>
                                {comp.factIds && comp.factIds.length > 0 && (
                                    <div className="mt-3 flex flex-wrap gap-1 border-t border-[var(--outline)] pt-2">
                                        {comp.factIds.map((id) => (
                                            <Badge key={id} variant="code" className="normal-case tracking-normal">
                                                {id}
                                            </Badge>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Data Flow Workflow */}
            {dataFlow.length > 0 && (
                <div>
                    <h4 className={`flex items-center gap-2 ${EYEBROW}`}>
                        <Workflow size={14} aria-hidden />
                        Data &amp; Execution Flow
                    </h4>
                    <div className="mt-3 space-y-2">
                        {dataFlow.map((step, idx) => (
                            <div
                                key={idx}
                                className={`${INSET} flex items-start gap-3 p-3.5 text-[13px] text-[var(--foreground)]`}
                            >
                                <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-[var(--radius-press)] border border-[var(--outline-strong)] bg-[var(--surface)] font-mono text-[11px] font-medium tabular-nums text-[var(--foreground)]">
                                    {step.step || idx + 1}
                                </span>
                                <div className="flex-1">
                                    <p className="leading-relaxed">{step.description}</p>
                                    {step.factIds && step.factIds.length > 0 && (
                                        <div className="mt-1.5 flex flex-wrap gap-1">
                                            {step.factIds.map((id) => (
                                                <Badge key={id} variant="code" className="normal-case tracking-normal">
                                                    {id}
                                                </Badge>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Considerations & Risks */}
            {risks.length > 0 && (
                <div>
                    <h4 className={`flex items-center gap-2 ${EYEBROW}`}>
                        <AlertTriangle size={14} className="text-[var(--warning)]" aria-hidden />
                        Architectural Considerations
                    </h4>
                    <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {risks.map((risk, idx) => (
                            <div
                                key={idx}
                                className={`${WARNING_NOTE} p-3.5 text-[13px]`}
                            >
                                <div className="font-semibold text-[var(--foreground)]">
                                    {risk.category}
                                </div>
                                <p className="mt-1 text-[var(--muted)] leading-normal">
                                    {risk.description}
                                </p>
                                {risk.factIds && risk.factIds.length > 0 && (
                                    <div className="mt-2 flex flex-wrap gap-1">
                                        {risk.factIds.map((id) => (
                                            <Badge key={id} variant="code" className="normal-case tracking-normal">
                                                {id}
                                            </Badge>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Provider & Model Metadata Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--outline)] pt-4 text-[11px] text-[var(--muted)]">
                <div className="flex items-center gap-2">
                    <span className="font-medium text-[var(--foreground)]">Synthesis Engine:</span>
                    <span className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--container)] px-2 py-0.5 font-mono text-[11px]">
                        {summary.provider ? `${summary.provider} / ${summary.model || "default"}` : "Gemini"}
                    </span>
                </div>
                <div className="flex items-center gap-3">
                    {summary.durationMs ? (
                        <span>Synthesis Time: {summary.durationMs}ms</span>
                    ) : null}
                    {summary.outputTokens ? (
                        <span>Tokens: {summary.inputTokens || 0} in / {summary.outputTokens} out</span>
                    ) : null}
                </div>
            </div>
        </section>
    );
}
