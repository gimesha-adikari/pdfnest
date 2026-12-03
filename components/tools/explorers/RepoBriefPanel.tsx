"use client";

import React, { useState } from "react";
import { Check, Copy, Download } from "lucide-react";

/** Copies text with the Clipboard API and falls back to a hidden textarea when it is blocked. */
export async function copyText(text: string): Promise<boolean> {
    try {
        if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(text);
            return true;
        }
    } catch {
        // fall through to the legacy path
    }
    try {
        const area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        const ok = document.execCommand("copy");
        document.body.removeChild(area);
        return ok;
    } catch {
        return false;
    }
}

function downloadBrief(text: string, repoName: string) {
    const safe = repoName.replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || "repo";
    const blob = new Blob([text], { type: "text/markdown;charset=utf-8" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${safe}-brief.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
}

/**
 * Shows the server-generated repo brief as preformatted Markdown with copy and download actions.
 * Results without a brief (older stored results) render nothing.
 */
export default function RepoBriefPanel({
    brief,
    approxTokens,
    repoName,
}: {
    brief?: string;
    approxTokens?: number;
    repoName?: string;
}) {
    const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
    if (!brief) return null;

    const onCopy = async () => {
        const ok = await copyText(brief);
        setState(ok ? "copied" : "failed");
        window.setTimeout(() => setState("idle"), 2500);
    };

    return (
        <div className="rounded-3xl border border-[color:var(--border)] bg-[var(--card)] p-6 shadow-sm space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-base font-bold text-[color:var(--foreground)]">Repo brief</h2>
                    <p className="text-xs text-[color:var(--muted-foreground)]">
                        A compact summary to paste into an AI assistant. No secrets, no source code
                        {approxTokens ? ` · about ${approxTokens.toLocaleString()} tokens (approximate)` : ""}.
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={onCopy}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[color:var(--border)] px-3 py-1.5 text-xs font-semibold text-[color:var(--foreground)] hover:bg-[var(--accent-subtle)]"
                    >
                        {state === "copied" ? <Check size={14} /> : <Copy size={14} />}
                        {state === "copied" ? "Copied" : "Copy brief"}
                    </button>
                    <button
                        type="button"
                        onClick={() => downloadBrief(brief, repoName ?? "repo")}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[color:var(--border)] px-3 py-1.5 text-xs font-semibold text-[color:var(--foreground)] hover:bg-[var(--accent-subtle)]"
                    >
                        <Download size={14} />
                        Download brief (.md)
                    </button>
                </div>
            </div>
            {state === "failed" ? (
                <p role="status" className="text-xs text-amber-800 dark:text-amber-300">
                    Copying was blocked by the browser. Select the text below and copy it manually.
                </p>
            ) : null}
            <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-2xl border border-[color:var(--border)] bg-[var(--accent-subtle)] p-4 font-mono text-[11px] leading-relaxed text-[color:var(--foreground)]">
                {brief}
            </pre>
        </div>
    );
}
