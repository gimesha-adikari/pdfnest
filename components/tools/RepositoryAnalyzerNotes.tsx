"use client";

import React from "react";
import { Info } from "lucide-react";
import { PANEL } from "./analyzerStyles";

interface RepositoryAnalyzerNotesProps {
    warnings?: string[] | null;
}

/** Collapsed-by-default list of analysis notes (skipped or capped work). Renders nothing when there are none. */
export default function RepositoryAnalyzerNotes({ warnings }: RepositoryAnalyzerNotesProps) {
    if (!warnings || warnings.length === 0) return null;

    return (
        <details className={`${PANEL} group px-4 py-3 text-[14px]`}>
            <summary className="flex cursor-pointer list-none items-center gap-2 font-semibold text-[var(--foreground)]">
                <Info size={14} className="text-[var(--muted)]" aria-hidden />
                Analysis notes ({warnings.length})
            </summary>
            <ul className="mt-3 list-disc space-y-1 pl-6 text-[13px] leading-[19px] text-[var(--muted)]">
                {warnings.map((note, i) => (
                    <li key={`${i}-${note}`}>{note}</li>
                ))}
            </ul>
        </details>
    );
}
