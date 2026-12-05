"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { GitCompare, Loader2, X, AlertCircle } from "lucide-react";
import { handleClientError } from "@/lib/errorHandler";
import { useAuth } from "@/context/AuthContext";
import { useSharedTool } from "@/app/(site)/[toolId]/ClientToolLayout";
import PdfFileInfo from "@/components/pdf/PdfFileInfo";
import PdfActionButton from "@/components/pdf/PdfActionButton";
import PdfToolHero from "@/components/pdf/PdfToolHero";
import { ExecutionManager } from "@/lib/execution/ExecutionManager";
import { runComparison, type ComparisonResult } from "@/lib/execution/pdftools/compareClient";
import { describePageCounts, type PageDiff } from "@/lib/execution/pdftools/textDiff";

import { Button } from "@/components/ui/Button";
type View = "inline" | "side";

function SegmentText({ diff, side }: { diff: PageDiff; side?: "a" | "b" }) {
    return (
        <p className="whitespace-pre-wrap break-words text-sm leading-7">
            {diff.segments.map((segment, index) => {
                if (segment.kind === "same") return <span key={index}>{segment.text} </span>;
                if (side === "a" && segment.kind === "added") return null;
                if (side === "b" && segment.kind === "removed") return null;
                return segment.kind === "added" ? (
                    <ins key={index} className="rounded bg-[var(--success-subtle)] px-0.5 no-underline">
                        <span className="sr-only">Added: </span>{segment.text}{" "}
                    </ins>
                ) : (
                    <del key={index} className="rounded bg-[var(--error-subtle)] px-0.5">
                        <span className="sr-only">Removed: </span>{segment.text}{" "}
                    </del>
                );
            })}
        </p>
    );
}

export default function ComparePdfWorkspace() {
    const { requireAuth } = useAuth();
    const router = useRouter();
    const { toolId, file, setFile, setDownloadData } = useSharedTool();

    const [fileA, setFileA] = useState<File | null>(null);
    const [fileB, setFileB] = useState<File | null>(null);
    const [result, setResult] = useState<ComparisonResult | null>(null);
    const [progress, setProgress] = useState(0);
    const [isRunning, setIsRunning] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [view, setView] = useState<View>("inline");
    const [onlyChanged, setOnlyChanged] = useState(true);
    const abortRef = useRef<AbortController | null>(null);

    useEffect(() => {
        if (!file) return;
        const batch = (file as File & { initialBatch?: File[] }).initialBatch ?? [file];
        let active = true;
        queueMicrotask(() => {
            if (!active) return;
            setFileA(batch[0] ?? file);
            setFileB(batch[1] ?? null);
            setResult(null);
        });
        return () => { active = false; };
    }, [file]);

    useEffect(() => () => abortRef.current?.abort(), []);

    const compare = async () => {
        if (!fileA || !fileB) return;
        const controller = new AbortController();
        abortRef.current = controller;
        setIsRunning(true);
        setProgress(0);
        setError(null);
        setResult(null);
        try {
            setResult(await runComparison(fileA, fileB, { signal: controller.signal, onProgress: setProgress }));
        } catch (err) {
            if ((err as { code?: string }).code === "USER_CANCELLATION") {
                setError("Comparison cancelled.");
            } else {
                console.error(err);
                setError(err instanceof Error ? err.message : "These files could not be compared.");
            }
        } finally {
            setIsRunning(false);
            abortRef.current = null;
        }
    };

    const downloadReport = (format: "html" | "text") => {
        if (!result || !fileA || !fileB) return;
        setDownloadData(null);
        requireAuth(async () => {
            try {
                const out = await ExecutionManager.run({
                    tool: "compare_pdf",
                    files: [fileA, fileB],
                    params: { comparison: result, format },
                    mode: "device",
                });
                const name = format === "text" ? out.fileName.replace(/\.html$/, ".txt") : out.fileName;
                setDownloadData({ blob: out.blob, fileName: name });
                router.push(`/${toolId}/download`);
            } catch (err) {
                console.error(err);
                handleClientError(err);
            }
        });
    };

    if (!file) return null;

    const shown = result ? result.diffs.filter((d) => !onlyChanged || d.added > 0 || d.removed > 0) : [];

    return (
        <>
            <PdfToolHero
                title="Compare PDF Text"
                description="Pick two PDFs and see which words were added or removed, page by page. This compares extracted text only."
            />

            <div className="mt-12 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-8 ">
                <div className="space-y-6">
                    <div className="grid gap-4 md:grid-cols-2">
                        <div>
                            <p className="mb-2 text-sm font-semibold">File A (original)</p>
                            {fileA && <PdfFileInfo file={fileA} onClear={() => { setFile(null); router.push(`/${toolId}`); }} />}
                        </div>
                        <div>
                            <p className="mb-2 text-sm font-semibold">File B (changed)</p>
                            {fileB ? (
                                <PdfFileInfo file={fileB} onClear={() => { setFileB(null); setResult(null); }} />
                            ) : (
                                <div className="rounded-[var(--radius-press)] border border-dashed border-[var(--outline)] p-4">
                                    <label htmlFor="compare-second-file" className="block text-sm font-medium">Choose the second PDF</label>
                                    <input
                                        id="compare-second-file"
                                        type="file"
                                        accept=".pdf,application/pdf"
                                        className="mt-2 block w-full text-sm"
                                        onChange={(event) => {
                                            const picked = event.target.files?.[0] ?? null;
                                            setResult(null);
                                            setError(null);
                                            setFileB(picked);
                                        }}
                                    />
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="rounded-[var(--radius-press)] border border-[var(--warning)] bg-[var(--warning-subtle)] p-4 text-xs text-[var(--muted)]">
                        <p className="font-semibold">What this compares</p>
                        <ul className="mt-1 list-disc pl-5">
                            <li>Extracted text only, word by word. Layout, images, fonts, colours and other formatting are not compared.</li>
                            <li>Page N of A is compared with page N of B. If text moves to another page, it shows as removed on one page and added on the other.</li>
                            <li>Scanned PDFs have no text layer. Run them through <Link className="underline" href="/image-to-searchable-pdf">Image to Searchable PDF</Link> first.</li>
                            <li>Password-protected PDFs must be <Link className="underline" href="/unlock-pdf">unlocked</Link> first. Limits: 300 pages per file and 3,000 words per page.</li>
                        </ul>
                    </div>

                    {isRunning ? (
                        <div className="flex items-center gap-3" role="status">
                            <Loader2 size={18} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
                            <progress value={progress} max={100} aria-label="Comparison progress" className="h-2 flex-1" />
                            <span className="text-sm tabular-nums">{progress}%</span>
                            <Button variant="secondary" size="sm" type="button" onClick={() => abortRef.current?.abort()}>
                                <X size={14} aria-hidden="true" /> Cancel
                            </Button>
                        </div>
                    ) : (
                        <PdfActionButton text="Compare text" loadingText="Comparing..." disabled={!fileA || !fileB} onClick={compare} />
                    )}

                    {error && <div className="flex items-start gap-2 border-l-2 border-[var(--error)] pl-2"><AlertCircle size={14} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--error)]" /><span aria-hidden="true" className="mt-px shrink-0 font-mono text-[11px] font-medium uppercase leading-[15px] tracking-[0.8px] text-[var(--foreground)]">Error</span><p role="alert" data-testid="compare-error" className="min-w-0 text-sm text-[var(--foreground)]">{error}</p></div>}

                    {result && (
                        <section aria-labelledby="compare-summary" className="space-y-4">
                            <h3 id="compare-summary" className="flex items-center gap-2 font-display text-[22px] leading-7 tracking-[-0.25px] font-medium">
                                <GitCompare size={18} className="text-[var(--primary)]" aria-hidden="true" /> Summary
                            </h3>
                            <ul data-testid="compare-summary" className="grid gap-2 text-sm sm:grid-cols-2">
                                <li>{describePageCounts(result.summary)}</li>
                                <li>Pages with text changes: <strong>{result.summary.pagesChanged}</strong></li>
                                <li>Added words: <strong data-testid="compare-added">{result.summary.added}</strong></li>
                                <li>Removed words: <strong data-testid="compare-removed">{result.summary.removed}</strong></li>
                            </ul>

                            <div className="flex flex-wrap items-center gap-4 text-sm">
                                <fieldset className="flex gap-3">
                                    <legend className="sr-only">View</legend>
                                    {(["inline", "side"] as const).map((value) => (
                                        <label key={value} className="flex items-center gap-1">
                                            <input className="accent-[var(--primary)]" type="radio" name="compare-view" checked={view === value} onChange={() => setView(value)} />
                                            {value === "inline" ? "Inline" : "Side by side"}
                                        </label>
                                    ))}
                                </fieldset>
                                <label className="flex items-center gap-1">
                                    <input className="accent-[var(--primary)]" type="checkbox" checked={onlyChanged} onChange={(e) => setOnlyChanged(e.target.checked)} />
                                    Only pages with changes
                                </label>
                            </div>

                            <div className="space-y-4" data-testid="compare-pages">
                                {shown.length === 0 && <p className="text-sm text-[var(--muted)]">No text differences were found.</p>}
                                {shown.map((diff) => (
                                    <article key={diff.page} aria-label={`Page ${diff.page}`} className="rounded-[var(--radius-press)] border border-[var(--outline)] p-4">
                                        <h4 className="mb-2 text-sm font-medium">
                                            Page {diff.page}: +{diff.added} / −{diff.removed} words
                                            {!diff.inA && " (page only in B)"}{!diff.inB && " (page only in A)"}
                                        </h4>
                                        {view === "inline" ? (
                                            <SegmentText diff={diff} />
                                        ) : (
                                            <div className="grid gap-4 md:grid-cols-2">
                                                <div><p className="mb-1 text-xs font-semibold text-[var(--muted)]">A</p><SegmentText diff={diff} side="a" /></div>
                                                <div><p className="mb-1 text-xs font-semibold text-[var(--muted)]">B</p><SegmentText diff={diff} side="b" /></div>
                                            </div>
                                        )}
                                    </article>
                                ))}
                            </div>

                            <div className="flex flex-wrap gap-3">
                                <Button variant="secondary" size="sm" type="button" onClick={() => downloadReport("html")}>
                                    Download HTML report
                                </Button>
                                <Button variant="secondary" size="sm" type="button" onClick={() => downloadReport("text")}>
                                    Download plain-text report
                                </Button>
                            </div>
                        </section>
                    )}
                </div>
            </div>
        </>
    );
}
