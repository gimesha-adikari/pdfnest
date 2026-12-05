"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import { CODE_BLOCK, TAB_STRIP, tabClass } from "@/components/tools/analyzerStyles";

// Client-only on purpose. The sanitizer behind MarkdownView loads jsdom, and this module is part of the
// static server graph of the shared tool workspace routes. A Markdown source only exists after a
// client-side result, so the server never needs to render the rendered view.
const MarkdownView = dynamic(() => import("./MarkdownView"), { ssr: false });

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
            className={tabClass(mode === m)}
        >
            {text}
        </button>
    );
    return (
        <div className={`min-w-0 space-y-2 ${className}`}>
            <div role="tablist" aria-label={`${label} view`} className={TAB_STRIP}>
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
                    className={`${CODE_BLOCK} ${maxHeightClass} whitespace-pre-wrap break-words`}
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
