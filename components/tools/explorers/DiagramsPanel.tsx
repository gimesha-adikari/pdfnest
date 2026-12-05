"use client";

import React, { useState } from "react";
import { AlertTriangle, Check, Copy, Download, Minus, Plus, Maximize2 } from "lucide-react";
import type { AnalyzerDiagram } from "@/types/analyzer";
import { downloadBlob, safeFileStem, svgDataUri } from "@/lib/analyzer/exports";
import { copyText } from "./RepoBriefPanel";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { CODE_BLOCK, INSET, SUBHEADING, WARNING_NOTE } from "../analyzerStyles";

const ZOOMS = [1, 1.5, 2, 3, 4];

// The generated SVG has fixed colours and arrives as an <img> data URI (CSS variables cannot reach it), so it always sits on a
// light --page-paper sheet, in both themes (derived, stage 5b). The ink frame keeps the sheet's edge visible on the dark page.
function DiagramCard({ diagram, repoName }: { diagram: AnalyzerDiagram; repoName?: string }) {
    const [zoom, setZoom] = useState(0); // index into ZOOMS; 0 = fit to width
    const [copied, setCopied] = useState<"idle" | "copied" | "failed">("idle");
    const stem = `${safeFileStem(repoName)}-${safeFileStem(diagram.id, "diagram")}`;

    const onCopy = async () => {
        const ok = await copyText(diagram.mermaid);
        setCopied(ok ? "copied" : "failed");
        window.setTimeout(() => setCopied("idle"), 2500);
    };

    return (
        <section className={`${INSET} min-w-0 space-y-3 p-4`} data-testid={`diagram-${diagram.id}`}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h3 className={SUBHEADING}>{diagram.title}</h3>
                {diagram.svg ? (
                    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Zoom">
                        <IconButton variant="secondary" size="sm" aria-label="Zoom out" disabled={zoom === 0} onClick={() => setZoom((z) => Math.max(0, z - 1))} icon={<Minus size={14} aria-hidden />} />
                        <Button variant="secondary" size="sm" aria-label="Fit to width" onClick={() => setZoom(0)} iconLeft={<Maximize2 size={14} aria-hidden />}>
                            Fit
                        </Button>
                        <IconButton variant="secondary" size="sm" aria-label="Zoom in" disabled={zoom === ZOOMS.length - 1} onClick={() => setZoom((z) => Math.min(ZOOMS.length - 1, z + 1))} icon={<Plus size={14} aria-hidden />} />
                        <span className="font-mono text-[12px] tabular-nums text-[var(--muted)]">{Math.round(ZOOMS[zoom] * 100)}%</span>
                    </div>
                ) : null}
            </div>

            {diagram.truncatedNote ? (
                <p role="note" className="text-[13px] leading-[19px] text-[var(--muted)]">
                    {diagram.truncatedNote}
                </p>
            ) : null}

            {diagram.svg ? (
                <div className="max-h-[70vh] max-w-full overflow-auto rounded-[var(--radius-press)] border border-[var(--ink)] bg-[var(--page-paper)]" tabIndex={0} aria-label={`${diagram.title} (scrollable)`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src={svgDataUri(diagram.svg)}
                        alt={diagram.title}
                        className="block h-auto max-w-none"
                        style={{ width: `${ZOOMS[zoom] * 100}%` }}
                    />
                </div>
            ) : (
                <p className="text-[13px] leading-[19px] text-[var(--muted)]">The image was left out to keep the result small; the Mermaid text below has the same diagram.</p>
            )}

            <div className="flex flex-wrap gap-2">
                {diagram.mermaid ? (
                    <>
                        <Button variant="secondary" size="sm" onClick={onCopy} iconLeft={copied === "copied" ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}>
                            {copied === "copied" ? "Copied" : "Copy Mermaid"}
                        </Button>
                        <Button variant="secondary" size="sm" onClick={() => downloadBlob(`${stem}.mmd`, diagram.mermaid, "text/plain;charset=utf-8")} iconLeft={<Download size={14} aria-hidden />}>
                            Download .mmd
                        </Button>
                    </>
                ) : null}
                {diagram.svg ? (
                    <Button variant="secondary" size="sm" onClick={() => downloadBlob(`${stem}.svg`, diagram.svg ?? "", "image/svg+xml;charset=utf-8")} iconLeft={<Download size={14} aria-hidden />}>
                        Download .svg
                    </Button>
                ) : null}
            </div>
            {copied === "failed" ? (
                <p role="status" className={`${WARNING_NOTE} flex items-start gap-2 p-3 text-[13px]`}>
                    <AlertTriangle size={14} className="mt-0.5 shrink-0 text-[var(--warning)]" aria-hidden />
                    Copying was blocked by the browser. Select the text below and copy it manually.
                </p>
            ) : null}

            {diagram.mermaid ? (
                <pre
                    className={`${CODE_BLOCK} max-h-72`}
                    tabIndex={0}
                    aria-label="Mermaid text"
                >
                    {diagram.mermaid}
                </pre>
            ) : null}
        </section>
    );
}

/** Diagrams tab: each SVG is an <img> data URI (never injected as markup). Renders nothing when empty. */
export default function DiagramsPanel({ diagrams, repoName }: { diagrams?: AnalyzerDiagram[]; repoName?: string }) {
    if (!diagrams || diagrams.length === 0) return null;
    return (
        <div className="space-y-4">
            <p className="text-[13px] leading-[19px] text-[var(--muted)]">
                Built from the detected imports and routes, no AI. Open the Mermaid text in any Mermaid viewer or download the SVG.
            </p>
            {diagrams.map((d) => (
                <DiagramCard key={d.id} diagram={d} repoName={repoName} />
            ))}
        </div>
    );
}
