"use client";

import { useMemo, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, FileText, Loader2, Scissors, ShieldCheck } from "lucide-react";
import { getFriendlyErrorMessage, handleClientError } from "@/lib/errorHandler";
import { notify } from "@/lib/notify";
import { useAuth } from "@/context/AuthContext";
import { useSharedTool } from "@/app/(site)/[toolId]/ClientToolLayout";
import PdfFileInfo from "@/components/pdf/PdfFileInfo";
import PdfActionButton from "@/components/pdf/PdfActionButton";
import PdfToolHero from "@/components/pdf/PdfToolHero";

import { usePreviews } from "@/lib/preview/usePreviews";
import { ExecutionManager } from "@/lib/execution/ExecutionManager";
import { ProcessingModeSelector } from "@/components/shared/ProcessingModeSelector";
import { ProcessingMode } from "@/lib/execution/types";
import { getInitialProcessingMode } from "@/lib/security/pdfInputPreparation";

import LazyPdfThumbnail from "@/components/pdf/LazyPdfThumbnail";

import { Button } from "@/components/ui/Button";
function formatMB(bytes: number) {
    return (bytes / 1024 / 1024).toFixed(2);
}

export default function SplitPdfWorkspace() {
    const { requireAuth } = useAuth();
    const router = useRouter();
    const { toolId, file, setFile, setDownloadData } = useSharedTool();

    const [pageCount, setPageCount] = useState<number>(0);
    const [selectedPages, setSelectedPages] = useState<Set<number>>(new Set());
    const [lastSelectedIndex, setLastSelectedIndex] = useState<number | null>(null);
    const [processingMode, setProcessingMode] = useState<ProcessingMode>(() => getInitialProcessingMode(file));

    const [isProcessing, setIsProcessing] = useState(false);
    const [isReadingTotal, setIsReadingTotal] = useState(false);
    const [success, setSuccess] = useState(false);

    useEffect(() => {
        if (!file) {
            setPageCount(0);
            setSelectedPages(new Set());
            setLastSelectedIndex(null);
            return;
        }

        const loadPdfStructure = async () => {
            setSuccess(false);
            setSelectedPages(new Set());
            setLastSelectedIndex(null);
            setIsReadingTotal(true);

            let pdf: any = null;
            try {
                const pdfjsLib = await import("pdfjs-dist");
                pdfjsLib.GlobalWorkerOptions.workerSrc = window.location.origin + "/pdf.worker.mjs";

                const arrayBuffer = await file.arrayBuffer();
                const typedArray = new Uint8Array(arrayBuffer);

                pdf = await pdfjsLib.getDocument({ data: typedArray }).promise;
                const totalPages = pdf.numPages;
                setPageCount(totalPages);
            } catch (error) {
                console.error(error);
                notify("Could not read the structural metadata of this document.","error");
            } finally {
                if (pdf && typeof pdf.destroy === "function") {
                    try { pdf.destroy(); } catch {}
                }
                setIsReadingTotal(false);
            }
        };

        loadPdfStructure();
    }, [file]);

    const fileExtractedSize = useMemo(() => {
        if (!file) return "0.00";
        return formatMB(file.size);
    }, [file]);

    const togglePageSelection = (pageNum: number, event: React.MouseEvent) => {
        if (event.shiftKey) {
            event.preventDefault();
        }

        setSelectedPages((prev) => {
            const next = new Set(prev);

            if (event.shiftKey && lastSelectedIndex !== null) {
                const start = Math.min(lastSelectedIndex, pageNum);
                const end = Math.max(lastSelectedIndex, pageNum);
                const shouldSelectRange = prev.has(lastSelectedIndex);

                for (let i = start; i <= end; i++) {
                    if (shouldSelectRange) {
                        next.add(i);
                    } else {
                        next.delete(i);
                    }
                }
                return next;
            }

            if (next.has(pageNum)) {
                next.delete(pageNum);
            } else {
                next.add(pageNum);
            }
            return next;
        });

        if (!event.shiftKey) {
            setLastSelectedIndex(pageNum);
        }
    };

    const selectAll = () => {
        const all = new Set<number>();
        for (let i = 1; i <= pageCount; i++) all.add(i);
        setSelectedPages(all);
    };

    const clearSelection = () => {
        setSelectedPages(new Set());
        setLastSelectedIndex(null);
    };

    const compiledPageString = useMemo(() => {
        return Array.from(selectedPages).sort((a, b) => a - b).join(", ");
    }, [selectedPages]);

    const handleSplitProcessing = async () => {
        setDownloadData(null);
        requireAuth(async () => {
            if (!file || selectedPages.size === 0) return;

            try {
                setIsProcessing(true);
                setSuccess(false);

                const result = await ExecutionManager.run({
                    tool: "split",
                    files: [file],
                    params: { pages: compiledPageString },
                    mode: processingMode,
                    password: (file as any).originalPassword,
                });

                setDownloadData({
                    blob: result.blob,
                    fileName: result.fileName,
                });

                setSuccess(true);
                setSelectedPages(new Set());
                setLastSelectedIndex(null);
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
                title="Split PDF"
                description="Select specific pages visually from your document and extract them into a clean, unified file instantly."
            />

            <div className="mt-12 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-8  w-full">
                <div className="space-y-6">
                    <PdfFileInfo file={file} onClear={() => {
                        setFile(null);
                        router.push(`/${toolId}`);
                    }} />

                    <ProcessingModeSelector
                        mode={processingMode}
                        onChange={setProcessingMode}
                        toolPolicy="CLIENT_PREFERRED"
                        disabled={isProcessing}
                    />

                    <div className="rounded-[var(--radius-press)] border border-[var(--outline)] p-5 bg-[var(--background)]">
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                            <h3 className="font-display text-[22px] leading-7 tracking-[-0.25px] font-medium flex items-center gap-2">
                                <Scissors size={18} className="text-[var(--primary)]" />
                                Visual Page Selector
                            </h3>

                            {pageCount > 0 && !isReadingTotal && (
                                <div className="flex gap-3 text-sm">
                                    <Button variant="ghost" size="sm" onClick={selectAll}>Select All</Button>
                                    <Button variant="ghost" size="sm" onClick={clearSelection}>Clear</Button>
                                </div>
                            )}
                        </div>

                        {isReadingTotal ? (
                            <div className="flex flex-col justify-center items-center py-12 text-[var(--muted)]">
                                <Loader2 size={32} className="animate-spin motion-reduce:animate-none mb-4 text-[var(--primary)]" />
                                <p>Scanning document layout matrices...</p>
                            </div>
                        ) : (
                            <>
                                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-4 max-h-[500px] overflow-y-auto p-2">
                                    {Array.from({ length: pageCount }).map((_, idx) => {
                                        const pageNum = idx + 1;
                                        const isSelected = selectedPages.has(pageNum);

                                        return (
                                            <button
                                                type="button"
                                                key={pageNum}
                                                onClick={(e) => togglePageSelection(pageNum, e)}
                                                className={`
                                                    relative flex flex-col items-center justify-center p-2 rounded-[var(--radius-press)] border-2 transition-all aspect-[1/1.4] overflow-hidden group select-none
                                                    ${isSelected
                                                    ? "border-[var(--primary)] bg-[var(--container)] "
                                                    : "border-[var(--outline)] hover:border-[var(--ink)] bg-[var(--surface)]"}
                                                `}
                                            >
                                                <LazyPdfThumbnail file={file} page={pageNum} scale={0.3} className="w-full h-full pointer-events-none">
                                                    {({ src, isLoading }) =>
                                                        src ? (
                                                            <img
                                                                src={src}
                                                                alt={`Page ${pageNum}`}
                                                                className={`w-full h-full object-cover rounded-[var(--radius-press)] transition-opacity pointer-events-none ${isSelected ? 'opacity-100' : 'opacity-80 group-hover:opacity-100'}`}
                                                            />
                                                        ) : (
                                                            <div className="flex flex-col items-center justify-center w-full h-full text-[var(--muted)] opacity-50">
                                                                <FileText size={24} className="mb-2" />
                                                                {isLoading && <Loader2 size={14} className="animate-spin motion-reduce:animate-none mt-1" />}
                                                            </div>
                                                        )
                                                    }
                                                </LazyPdfThumbnail>

                                                <div className="absolute bottom-0 w-full py-1 text-center text-[11px] font-semibold  bg-[var(--container)] text-[var(--foreground)]">
                                                    Pg {pageNum}
                                                </div>

                                                {isSelected && (
                                                    <div className="absolute top-2 right-2 bg-[var(--primary)] rounded-full text-[var(--on-primary)]  scale-110 z-10">
                                                        <CheckCircle2 size={20} className="fill-[var(--primary)] stroke-[var(--on-primary)]" />
                                                    </div>
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>

                                <div className="mt-6 flex items-center justify-between border-t border-[var(--outline)] pt-4">
                                    <p className="text-sm text-[var(--muted)]">Target Extraction Array:</p>
                                    <p className="font-mono text-sm font-medium text-[var(--foreground)] bg-[var(--container)] px-3 py-1 rounded-[var(--radius-press)]">
                                        {compiledPageString || "No pages selected"}
                                    </p>
                                </div>
                            </>
                        )}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="rounded-[var(--radius-press)] border border-[var(--outline)] p-4 bg-transparent">
                            <p className="text-sm text-[var(--muted)]">Source document size</p>
                            <p className="mt-1 font-display text-[32px] font-medium leading-[38px] tabular-nums text-[var(--foreground)]">{fileExtractedSize} MB</p>
                        </div>
                        <div className="rounded-[var(--radius-press)] border border-[var(--outline)] p-4 bg-transparent">
                            <p className="text-sm text-[var(--muted)]">Selected Pages</p>
                            <p className="mt-1 font-display text-[32px] font-medium leading-[38px] tabular-nums text-[var(--primary)]">{selectedPages.size} / {pageCount}</p>
                        </div>
                    </div>

                    {success && (
                        <div className="rounded-[var(--radius-press)] border border-[var(--success)] bg-[var(--success-subtle)] p-5 text-[var(--foreground)] flex items-start gap-3">
                            <ShieldCheck className="text-[var(--foreground)] mt-0.5 shrink-0" size={18} />
                            <div>
                                <p className="text-sm font-semibold">Document sub-page split successful!</p>
                                <p className="text-xs mt-1 text-[var(--foreground)]">
                                    The targeted page matrices were extracted on the backend and updated.
                                </p>
                            </div>
                        </div>
                    )}

                    <PdfActionButton
                        text={`Extract ${selectedPages.size} ${selectedPages.size === 1 ? 'Page' : 'Pages'}`}
                        loadingText="Piping Configuration to Backend Node..."
                        loading={isProcessing}
                        disabled={selectedPages.size === 0}
                        onClick={handleSplitProcessing}
                    />
                </div>
            </div>
        </>
    );
}