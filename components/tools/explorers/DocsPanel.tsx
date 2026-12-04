"use client";

import React, { useState } from "react";
import { Check, Copy, Download, FileText } from "lucide-react";
import type { AnalyzerDocFile } from "@/types/analyzer";
import { buildDocsZipBytes, downloadBlob, safeFileStem } from "@/lib/analyzer/exports";
import { copyText } from "./RepoBriefPanel";
import MarkdownPreview from "@/components/markdown/MarkdownPreview";
import { Button } from "@/components/ui/Button";
import { CODE_BLOCK, SUBHEADING, WARNING_NOTE, optionClass } from "../analyzerStyles";
import { AlertTriangle } from "lucide-react";

const isMarkdown = (path: string) => /\.(md|markdown)$/i.test(path);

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
                <p className="text-[13px] leading-[19px] text-[var(--muted)]">
                    Generated from static analysis, no AI. Review before publishing. No secrets and no source code.
                </p>
                <Button variant="secondary" size="sm" onClick={onZip} iconLeft={<Download size={14} aria-hidden />}>
                    Download all (.zip)
                </Button>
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
                                    className={`${optionClass(active)} flex w-full items-center gap-2 px-3 py-2 text-[13px] font-semibold whitespace-nowrap`}
                                >
                                    <FileText size={14} className="shrink-0 text-[var(--muted)]" aria-hidden />
                                    {d.path}
                                </button>
                            </li>
                        );
                    })}
                </ul>

                <div className="min-w-0 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className={SUBHEADING}>{doc.title}</h3>
                        <div className="flex flex-wrap gap-2">
                            <Button variant="secondary" size="sm" onClick={onCopy} iconLeft={copied === "copied" ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}>
                                {copied === "copied" ? "Copied" : "Copy"}
                            </Button>
                            <Button variant="secondary" size="sm" onClick={() => downloadBlob(fileName(doc.path), doc.content, "text/plain;charset=utf-8")} iconLeft={<Download size={14} aria-hidden />}>
                                Download
                            </Button>
                        </div>
                    </div>
                    {copied === "failed" ? (
                        <p role="status" className={`${WARNING_NOTE} flex items-start gap-2 p-3 text-[13px]`}>
                            <AlertTriangle size={14} className="mt-0.5 shrink-0 text-[var(--warning)]" aria-hidden />
                            Copying was blocked by the browser. Select the text below and copy it manually.
                        </p>
                    ) : null}
                    {isMarkdown(doc.path) ? (
                        <MarkdownPreview key={doc.path} source={doc.content} label={`Preview of ${doc.path}`} />
                    ) : (
                        <pre
                            className={`${CODE_BLOCK} max-h-[32rem] whitespace-pre-wrap break-words`}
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
