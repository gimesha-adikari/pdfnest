"use client";

import React, { useState } from "react";
import { Check, Copy, Download, Minus, Plus, Maximize2 } from "lucide-react";
import type { AnalyzerDiagram } from "@/types/analyzer";
import { downloadBlob, safeFileStem, svgDataUri } from "@/lib/analyzer/exports";
import { copyText } from "./RepoBriefPanel";

const ZOOMS = [1, 1.5, 2, 3, 4];

const btn =
    "inline-flex items-center gap-1.5 rounded-lg border border-[color:var(--border)] px-3 py-1.5 text-xs font-semibold text-[color:var(--foreground)] hover:bg-[var(--accent-subtle)]";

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
        <section className="space-y-3 rounded-2xl border border-[color:var(--border)] bg-[var(--background)] p-4" data-testid={`diagram-${diagram.id}`}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h3 className="text-sm font-bold text-[color:var(--foreground)]">{diagram.title}</h3>
                {diagram.svg ? (
                    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Zoom">
                        <button type="button" className={btn} aria-label="Zoom out" disabled={zoom === 0} onClick={() => setZoom((z) => Math.max(0, z - 1))}>
                            <Minus size={14} />
                        </button>
                        <button type="button" className={btn} aria-label="Fit to width" onClick={() => setZoom(0)}>
                            <Maximize2 size={14} />
                            Fit
                        </button>
                        <button type="button" className={btn} aria-label="Zoom in" disabled={zoom === ZOOMS.length - 1} onClick={() => setZoom((z) => Math.min(ZOOMS.length - 1, z + 1))}>
                            <Plus size={14} />
                        </button>
                        <span className="text-xs text-[color:var(--muted-foreground)]">{Math.round(ZOOMS[zoom] * 100)}%</span>
                    </div>
                ) : null}
            </div>

            {diagram.truncatedNote ? (
                <p role="note" className="text-xs text-[color:var(--muted-foreground)]">
                    {diagram.truncatedNote}
                </p>
            ) : null}

            {diagram.svg ? (
                <div className="max-h-[70vh] max-w-full overflow-auto rounded-xl border border-[color:var(--border)] bg-white" tabIndex={0} aria-label={`${diagram.title} (scrollable)`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src={svgDataUri(diagram.svg)}
                        alt={diagram.title}
                        className="block h-auto max-w-none"
                        style={{ width: `${ZOOMS[zoom] * 100}%` }}
                    />
                </div>
            ) : (
                <p className="text-xs text-[color:var(--muted-foreground)]">The image was left out to keep the result small; the Mermaid text below has the same diagram.</p>
            )}

            <div className="flex flex-wrap gap-2">
                {diagram.mermaid ? (
                    <>
                        <button type="button" className={btn} onClick={onCopy}>
                            {copied === "copied" ? <Check size={14} /> : <Copy size={14} />}
                            {copied === "copied" ? "Copied" : "Copy Mermaid"}
                        </button>
                        <button type="button" className={btn} onClick={() => downloadBlob(`${stem}.mmd`, diagram.mermaid, "text/plain;charset=utf-8")}>
                            <Download size={14} />
                            Download .mmd
                        </button>
                    </>
                ) : null}
                {diagram.svg ? (
                    <button type="button" className={btn} onClick={() => downloadBlob(`${stem}.svg`, diagram.svg ?? "", "image/svg+xml;charset=utf-8")}>
                        <Download size={14} />
                        Download .svg
                    </button>
                ) : null}
            </div>
            {copied === "failed" ? (
                <p role="status" className="text-xs text-amber-800 dark:text-amber-300">
                    Copying was blocked by the browser. Select the text below and copy it manually.
                </p>
            ) : null}

            {diagram.mermaid ? (
                <pre
                    className="max-h-72 max-w-full overflow-auto rounded-2xl border border-[color:var(--border)] bg-[var(--accent-subtle)] p-4 font-mono text-[11px] leading-relaxed text-[color:var(--foreground)]"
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
            <p className="text-xs text-[color:var(--muted-foreground)]">
                Built from the detected imports and routes, no AI. Open the Mermaid text in any Mermaid viewer or download the SVG.
            </p>
            {diagrams.map((d) => (
                <DiagramCard key={d.id} diagram={d} repoName={repoName} />
            ))}
        </div>
    );
}
