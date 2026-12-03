"use client";

import React, { useState } from "react";
import { Check, Copy, Download, FileText } from "lucide-react";
import type { AnalyzerDocFile } from "@/types/analyzer";
import { buildDocsZipBytes, downloadBlob, safeFileStem } from "@/lib/analyzer/exports";
import { copyText } from "./RepoBriefPanel";
import MarkdownPreview from "@/components/markdown/MarkdownPreview";

const isMarkdown = (path: string) => /\.(md|markdown)$/i.test(path);

const btn =
    "inline-flex items-center gap-1.5 rounded-lg border border-[color:var(--border)] px-3 py-1.5 text-xs font-semibold text-[color:var(--foreground)] hover:bg-[var(--accent-subtle)]";

function fileName(path: string) {
    return path.split("/").filter(Boolean).pop() || "file.txt";
}

/** Docs tab: generated files with preformatted preview, per-file copy/download and a client-side ZIP. */
export default function DocsPanel({ docs, repoName }: { docs?: AnalyzerDocFile[]; repoName?: string }) {
    const [selected, setSelected] = useState(0);
    const [copied, setCopied] = useState<"idle" | "copied" | "failed">("idle");
    if (!docs || docs.length === 0) return null;
    const doc = docs[Math.min(selected, docs.length - 1)];

    const onCopy = async () => {
        const ok = await copyText(doc.content);
        setCopied(ok ? "copied" : "failed");
        window.setTimeout(() => setCopied("idle"), 2500);
    };
    const onZip = () => {
        const bytes = buildDocsZipBytes(docs);
        downloadBlob(`${safeFileStem(repoName)}-docs.zip`, bytes as unknown as BlobPart, "application/zip");
    };

    return (
        <div className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-[color:var(--muted-foreground)]">
                    Generated from static analysis, no AI. Review before publishing. No secrets and no source code.
                </p>
                <button type="button" className={btn} onClick={onZip}>
                    <Download size={14} />
                    Download all (.zip)
                </button>
            </div>

            <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-[14rem_minmax(0,1fr)]">
                <ul className="flex min-w-0 gap-2 overflow-x-auto md:flex-col md:overflow-visible" aria-label="Generated files">
                    {docs.map((d, i) => {
                        const active = i === selected;
                        return (
                            <li key={d.path} className="shrink-0 md:shrink">
                                <button
                                    type="button"
                                    onClick={() => setSelected(i)}
                                    aria-current={active ? "true" : undefined}
                                    className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold whitespace-nowrap transition ${
                                        active
                                            ? "bg-[var(--primary)] text-[color:var(--primary-foreground)] shadow-xs"
                                            : "text-[color:var(--muted)] hover:bg-[var(--accent-subtle)] hover:text-[color:var(--foreground)]"
                                    }`}
                                >
                                    <FileText size={14} />
                                    {d.path}
                                </button>
                            </li>
                        );
                    })}
                </ul>

                <div className="min-w-0 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-[color:var(--foreground)]">{doc.title}</h3>
                        <div className="flex flex-wrap gap-2">
                            <button type="button" className={btn} onClick={onCopy}>
                                {copied === "copied" ? <Check size={14} /> : <Copy size={14} />}
                                {copied === "copied" ? "Copied" : "Copy"}
                            </button>
                            <button type="button" className={btn} onClick={() => downloadBlob(fileName(doc.path), doc.content, "text/plain;charset=utf-8")}>
                                <Download size={14} />
                                Download
                            </button>
                        </div>
                    </div>
                    {copied === "failed" ? (
                        <p role="status" className="text-xs text-amber-800 dark:text-amber-300">
                            Copying was blocked by the browser. Select the text below and copy it manually.
                        </p>
                    ) : null}
                    {isMarkdown(doc.path) ? (
                        <MarkdownPreview key={doc.path} source={doc.content} label={`Preview of ${doc.path}`} />
                    ) : (
                        <pre
                            className="max-h-[32rem] max-w-full overflow-auto whitespace-pre-wrap break-words rounded-2xl border border-[color:var(--border)] bg-[var(--accent-subtle)] p-4 font-mono text-[11px] leading-relaxed text-[color:var(--foreground)]"
                            tabIndex={0}
                            aria-label={`Preview of ${doc.path}`}
                            data-testid="doc-preview"
                        >
                            {doc.content}
                        </pre>
                    )}
                </div>
            </div>
        </div>
    );
}
