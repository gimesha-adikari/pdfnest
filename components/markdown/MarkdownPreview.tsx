"use client";

import React, { useState } from "react";
import MarkdownView from "./MarkdownView";

/**
 * A Markdown preview with a Rendered / Raw toggle (Rendered by default). The raw view shows the
 * exact original text, which is also what any Copy or Download action must use.
 */
export default function MarkdownPreview({
    source,
    label,
    className = "",
    maxHeightClass = "max-h-[32rem]",
}: {
    source?: string | null;
    label: string;
    className?: string;
    maxHeightClass?: string;
}) {
    const [mode, setMode] = useState<"rendered" | "raw">("rendered");
    if (!source) return null;
    const tab = (m: "rendered" | "raw", text: string) => (
        <button
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={`rounded-[var(--radius-press)] px-2.5 py-1 text-xs font-semibold transition ${
                mode === m
                    ? "bg-[var(--primary)] text-[color:var(--primary-foreground)]"
                    : "text-[var(--muted)] hover:bg-[var(--accent-subtle)] hover:text-[var(--foreground)]"
            }`}
        >
            {text}
        </button>
    );
    return (
        <div className={`min-w-0 space-y-2 ${className}`}>
            <div role="tablist" aria-label={`${label} view`} className="inline-flex gap-1 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] p-0.5">
                {tab("rendered", "Rendered")}
                {tab("raw", "Raw")}
            </div>
            {mode === "rendered" ? (
                <div
                    className={`${maxHeightClass} max-w-full overflow-auto rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-4 sm:p-6`}
                    tabIndex={0}
                    aria-label={`${label} (rendered)`}
                    data-testid="md-rendered"
                >
                    <MarkdownView source={source} />
                </div>
            ) : (
                <pre
                    className={`${maxHeightClass} max-w-full overflow-auto whitespace-pre-wrap break-words rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--accent-subtle)] p-4 font-mono text-[11px] leading-relaxed text-[var(--foreground)]`}
                    tabIndex={0}
                    aria-label={`${label} (raw)`}
                    data-testid="md-raw"
                >
                    {source}
                </pre>
            )}
        </div>
    );
}
