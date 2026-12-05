import React from "react";
import { Evidence, EpistemicConfidence } from "../../../types/analyzer";
import { ShieldCheck, ShieldAlert, ShieldQuestion, FileCode, CheckCircle2, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DIALOG_BACKDROP, DIALOG_SURFACE } from "@/components/ui/surfaces";
import { EYEBROW, HEADING, INSET, ROW_ICON_BUTTON, EMPTY_BED } from "../analyzerStyles";

interface EvidenceExplorerProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    evidenceList: Evidence[];
    negativeAssertions?: string[];
}

export default function EvidenceExplorer({
    isOpen,
    onClose,
    title,
    evidenceList,
    negativeAssertions = [],
}: EvidenceExplorerProps) {
    if (!isOpen) return null;

    // Confidence is an epistemic label, not an error: CONFIRMED = success, STRONGLY = info, WEAKLY = warning.
    // Each badge keeps its own icon and the text label, so colour is never the only cue.
    const renderConfidence = (confidence: EpistemicConfidence) => {
        switch (confidence) {
            case "CONFIRMED":
                return <Badge variant="success" icon={<ShieldCheck size={14} aria-hidden />}>{confidence.replace("_", " ")}</Badge>;
            case "STRONGLY_INFERRED":
                return <Badge variant="info" icon={<ShieldAlert size={14} aria-hidden />}>{confidence.replace("_", " ")}</Badge>;
            case "WEAKLY_INFERRED":
                return <Badge variant="warning" icon={<ShieldQuestion size={14} aria-hidden />}>{confidence.replace("_", " ")}</Badge>;
            default:
                return <Badge variant="neutral" icon={<ShieldQuestion size={14} aria-hidden />}>{String(confidence).replace("_", " ")}</Badge>;
        }
    };

    return (
        <div className={`${DIALOG_BACKDROP} z-50 flex items-center justify-center p-4`}>
            <div className={`${DIALOG_SURFACE} flex max-h-[85vh] w-full max-w-2xl flex-col`}>
                {/* Header */}
                <div className="flex items-center justify-between border-b border-[var(--outline)] p-6">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--container)] text-[var(--foreground)]">
                            <FileCode size={20} aria-hidden />
                        </div>
                        <div>
                            <h3 className={HEADING}>
                                Evidence Explorer
                            </h3>
                            <p className="text-[13px] text-[var(--muted)]">
                                Inspecting: <span className="font-semibold text-[var(--foreground)]">{title}</span>
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className={`${ROW_ICON_BUTTON} h-9 w-9`}
                    >
                        <X size={20} aria-hidden />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 space-y-6 overflow-y-auto p-6">
                    {/* Negative Assertions */}
                    {negativeAssertions && negativeAssertions.length > 0 && (
                        <div className="space-y-3">
                            <h4 className={`flex items-center gap-2 ${EYEBROW}`}>
                                <CheckCircle2 size={14} className="text-[var(--success)]" aria-hidden />
                                Passed Negative Assertions
                            </h4>
                            <div className="flex flex-wrap gap-2">
                                {negativeAssertions.map((assertion, idx) => (
                                    <Badge key={idx} variant="success" icon={null} className="normal-case tracking-normal text-[12px]">
                                        {assertion}
                                    </Badge>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Evidence List */}
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <h4 className={EYEBROW}>
                                Collected Evidence ({evidenceList.length})
                            </h4>
                        </div>

                        {evidenceList.length === 0 ? (
                            <p className={`${EMPTY_BED} p-4 text-[13px] italic text-[var(--muted)]`}>
                                No specific evidence trails provided.
                            </p>
                        ) : (
                            <div className="space-y-3">
                                {evidenceList.map((ev) => (
                                    <div
                                        key={ev.id}
                                        className={`${INSET} flex flex-col p-4`}
                                    >
                                        <div className="mb-3 flex items-start justify-between gap-4">
                                            <div className="flex-1">
                                                <div className="mb-1 flex flex-wrap items-center gap-2">
                                                    {renderConfidence(ev.confidence)}
                                                    <Badge variant="code">{ev.detector}</Badge>
                                                </div>
                                                <p className="text-[14px] font-medium leading-[20px] text-[var(--foreground)]">
                                                    {ev.description}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="mt-2 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-3">
                                            <div className="mb-2 flex items-center gap-2 font-mono text-[12px] text-[var(--muted)]">
                                                <FileCode size={12} aria-hidden />
                                                <span className="truncate">{ev.filePath}</span>
                                                {ev.lineStart && (
                                                    <span className="shrink-0">
                                                        :{ev.lineStart}{ev.lineEnd && ev.lineEnd !== ev.lineStart ? `-${ev.lineEnd}` : ""}
                                                    </span>
                                                )}
                                            </div>
                                            {/* Note: snippet is not natively on the Evidence type in analyzer.ts (only in EvidenceItem which is older), but if it exists we show it, else we just show the fact */}
                                            {ev.symbol && (
                                                <div className="rounded-[var(--radius-press)] bg-[var(--container)] p-2 font-mono text-[12px] text-[var(--foreground)]">
                                                    Symbol: {ev.symbol}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
