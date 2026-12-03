"use client";

import React from "react";
import { Info } from "lucide-react";

interface RepositoryAnalyzerNotesProps {
    warnings?: string[] | null;
}

/** Collapsed-by-default list of analysis notes (skipped or capped work). Renders nothing when there are none. */
export default function RepositoryAnalyzerNotes({ warnings }: RepositoryAnalyzerNotesProps) {
    if (!warnings || warnings.length === 0) return null;

    return (
        <details className="group rounded-xl border border-[color:var(--border)] bg-[var(--card)] px-4 py-3 text-sm">
            <summary className="flex cursor-pointer list-none items-center gap-2 font-medium text-[color:var(--foreground)]">
                <Info size={14} className="text-[color:var(--muted-foreground)]" />
                Analysis notes ({warnings.length})
            </summary>
            <ul className="mt-3 list-disc space-y-1 pl-6 text-xs text-[color:var(--muted-foreground)]">
                {warnings.map((note, i) => (
                    <li key={`${i}-${note}`}>{note}</li>
                ))}
            </ul>
        </details>
    );
}
