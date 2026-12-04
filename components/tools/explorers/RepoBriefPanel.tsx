"use client";

import React, { useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import MarkdownPreview from "@/components/markdown/MarkdownPreview";
import { Button } from "@/components/ui/Button";
import { HEADING, PANEL, WARNING_NOTE } from "../analyzerStyles";
import { AlertTriangle } from "lucide-react";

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
        <div className={`${PANEL} space-y-4`}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className={HEADING}>Repo brief</h2>
                    <p className="text-[13px] leading-[19px] text-[var(--muted)]">
                        A compact summary to paste into an AI assistant. No secrets, no source code
                        {approxTokens ? ` · about ${approxTokens.toLocaleString()} tokens (approximate)` : ""}.
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" size="sm" onClick={onCopy} iconLeft={state === "copied" ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}>
                        {state === "copied" ? "Copied" : "Copy brief"}
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => downloadBrief(brief, repoName ?? "repo")} iconLeft={<Download size={14} aria-hidden />}>
                        Download brief (.md)
                    </Button>
                </div>
            </div>
            {state === "failed" ? (
                <p role="status" className={`${WARNING_NOTE} flex items-start gap-2 p-3 text-[13px]`}>
                    <AlertTriangle size={14} className="mt-0.5 shrink-0 text-[var(--warning)]" aria-hidden />
                    Copying was blocked by the browser. Select the text below and copy it manually.
                </p>
            ) : null}
            <MarkdownPreview source={brief} label="Repo brief" maxHeightClass="max-h-96" />
        </div>
    );
}
