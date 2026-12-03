"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ScissorsLineDashed } from "lucide-react";
import { handleClientError } from "@/lib/errorHandler";
import { notify } from "@/lib/notify";
import { useAuth } from "@/context/AuthContext";
import { useSharedTool } from "@/app/(site)/[toolId]/ClientToolLayout";
import PdfFileInfo from "@/components/pdf/PdfFileInfo";
import PdfActionButton from "@/components/pdf/PdfActionButton";
import PdfToolHero from "@/components/pdf/PdfToolHero";
import PageThumbGrid from "@/components/tools/PageThumbGrid";
import { ExecutionManager } from "@/lib/execution/ExecutionManager";
import { formatPageSelection, parsePageSelection } from "@/lib/execution/pdftools/pageRange";

export default function ExtractPagesWorkspace() {
    const { requireAuth } = useAuth();
    const router = useRouter();
    const { toolId, file, setFile, setDownloadData } = useSharedTool();

    const [pageCount, setPageCount] = useState(0);
    const [text, setText] = useState("");
    const [lastClicked, setLastClicked] = useState<number | null>(null);
    const [isReading, setIsReading] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);

    useEffect(() => {
        if (!file) return;
        let cancelled = false;
        (async () => {
            setIsReading(true);
            setText("");
            setLastClicked(null);
            let pdf: { numPages: number; destroy?: () => unknown } | null = null;
            try {
                const pdfjsLib = await import("pdfjs-dist");
                pdfjsLib.GlobalWorkerOptions.workerSrc = window.location.origin + "/pdf.worker.mjs";
                pdf = await pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
                if (!cancelled) setPageCount(pdf.numPages);
            } catch (error) {
                console.error(error);
                notify("Could not read the pages of this document.", "error");
            } finally {
                try { await pdf?.destroy?.(); } catch {}
                if (!cancelled) setIsReading(false);
            }
        })();
        return () => { cancelled = true; };
    }, [file]);

    const parsed = useMemo(() => (text.trim() ? parsePageSelection(text, pageCount) : null), [text, pageCount]);
    const selected = useMemo(() => new Set(parsed?.ok ? parsed.pages : []), [parsed]);
    const error = parsed && !parsed.ok ? parsed.error : null;

    const toggle = (page: number, event: React.MouseEvent) => {
        const next = new Set(selected);
        if (event.shiftKey && lastClicked !== null) {
            const [from, to] = [Math.min(lastClicked, page), Math.max(lastClicked, page)];
            const add = !selected.has(page);
            for (let p = from; p <= to; p++) {
                if (add) next.add(p);
                else next.delete(p);
            }
        } else if (next.has(page)) {
            next.delete(page);
        } else {
            next.add(page);
        }
        setLastClicked(page);
        setText(formatPageSelection(next));
    };

    const handleExtract = () => {
        setDownloadData(null);
        requireAuth(async () => {
            if (!file || !parsed?.ok) return;
            try {
                setIsProcessing(true);
                const result = await ExecutionManager.run({
                    tool: "extract_pages",
                    files: [file],
                    params: { pages: formatPageSelection(parsed.pages) },
                    mode: "device",
                });
                setDownloadData({ blob: result.blob, fileName: result.fileName });
                router.push(`/${toolId}/download`);
            } catch (err) {
                console.error(err);
                handleClientError(err);
            } finally {
                setIsProcessing(false);
            }
        });
    };

    if (!file) return null;

    return (
        <>
            <PdfToolHero
                title="Extract Pages from PDF"
                description="Type page numbers or ranges, or tick pages in the preview, and save just those pages as a new PDF. Pages keep their original order."
            />

            <div className="mt-12 rounded-3xl border border-[color:var(--border)] bg-[var(--card)] p-8 shadow-lg">
                <div className="space-y-6">
                    <PdfFileInfo file={file} onClear={() => { setFile(null); router.push(`/${toolId}`); }} />

                    <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--background)]/50 p-5">
                        <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold">
                            <ScissorsLineDashed size={18} className="text-[var(--primary)]" aria-hidden="true" />
                            Pages to extract
                        </h3>

                        <label htmlFor="extract-pages-input" className="block text-sm font-medium">
                            Page numbers or ranges
                        </label>
                        <input
                            id="extract-pages-input"
                            type="text"
                            inputMode="text"
                            autoComplete="off"
                            value={text}
                            placeholder="1,3-5"
                            onChange={(event) => setText(event.target.value)}
                            aria-invalid={error ? true : undefined}
                            aria-describedby="extract-pages-help extract-pages-error"
                            className="mt-2 w-full rounded-xl border border-[color:var(--border)] bg-transparent px-4 py-2 font-mono text-sm"
                        />
                        <p id="extract-pages-help" className="mt-2 text-xs text-[color:var(--muted)]">
                            {pageCount > 0 ? `This document has ${pageCount} ${pageCount === 1 ? "page" : "pages"}. ` : ""}
                            Use commas and dashes, for example 1,3-5 or 7- for page 7 to the end. The new PDF keeps the original page order,
                            whatever order you type.
                        </p>
                        <p id="extract-pages-error" role="alert" className="mt-2 min-h-[1.25rem] text-sm text-rose-600">
                            {error}
                        </p>

                        <div className="mt-4">
                            {isReading ? (
                                <div className="flex flex-col items-center justify-center py-12 text-[color:var(--muted)]">
                                    <Loader2 size={32} className="mb-4 animate-spin text-[var(--primary)]" />
                                    <p>Reading pages…</p>
                                </div>
                            ) : (
                                <PageThumbGrid
                                    file={file}
                                    pageCount={pageCount}
                                    selected={selected}
                                    onToggle={toggle}
                                    selectedLabel="Extract"
                                    actionLabel="Extract"
                                />
                            )}
                        </div>

                        <p className="mt-4 border-t border-[color:var(--border)] pt-4 text-sm text-[color:var(--muted)]" aria-live="polite">
                            {selected.size > 0
                                ? `${selected.size} of ${pageCount} pages selected: ${formatPageSelection(selected)}`
                                : "No pages selected yet."}
                        </p>
                    </div>

                    <p className="text-xs text-[color:var(--muted)]">
                        Page content is copied unchanged. Bookmarks, document-level form data and attachments from the original are not
                        carried into the extracted file.
                    </p>

                    <PdfActionButton
                        text={`Extract ${selected.size || ""} ${selected.size === 1 ? "Page" : "Pages"}`.replace("  ", " ")}
                        loadingText="Extracting pages in your browser..."
                        loading={isProcessing}
                        disabled={!parsed?.ok}
                        onClick={handleExtract}
                    />
                </div>
            </div>
        </>
    );
}
