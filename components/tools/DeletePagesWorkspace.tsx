"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, ShieldCheck, Loader2, FileText } from "lucide-react";
import { getFriendlyErrorMessage, handleClientError } from "@/lib/errorHandler";
import { notify } from "@/lib/notify";
import { FileWithPassword } from "@/lib/types";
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

export default function DeletePagesWorkspace() {
    const { requireAuth } = useAuth();
    const router = useRouter();
    const { toolId, file, setFile, setDownloadData } = useSharedTool();

    const [pageCount, setPageCount] = useState<number>(0);
    const [pagesToDelete, setPagesToDelete] = useState<Set<number>>(new Set());
    const [lastSelectedIndex, setLastSelectedIndex] = useState<number | null>(null);
    const [processingMode, setProcessingMode] = useState<ProcessingMode>(() => getInitialProcessingMode(file));

    const [isProcessing, setIsProcessing] = useState(false);
    const [isReadingTotal, setIsReadingTotal] = useState(false);
    const [success, setSuccess] = useState(false);

    useEffect(() => {
        if (!file) return;

        const loadPdfMetadata = async () => {
            setSuccess(false);
            setPagesToDelete(new Set());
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
                notify("Could not read the structural metadata of this document.", "error");
            } finally {
                if (pdf && typeof pdf.destroy === "function") {
                    try { pdf.destroy(); } catch {}
                }
                setIsReadingTotal(false);
            }
        };

        loadPdfMetadata();
    }, [file]);

    const fileExtractedSize = useMemo(() => {
        if (!file) return "0.00";
        return formatMB(file.size);
    }, [file]);

    const togglePageDeletion = (pageNum: number, event: React.MouseEvent) => {
        if (event.shiftKey) {
            event.preventDefault();
        }

        setPagesToDelete((prev) => {
            const next = new Set(prev);

            if (event.shiftKey && lastSelectedIndex !== null) {
                const start = Math.min(lastSelectedIndex, pageNum);
                const end = Math.max(lastSelectedIndex, pageNum);
                const shouldSelect = prev.has(lastSelectedIndex);

                for (let i = start; i <= end; i++) {
                    if (shouldSelect) {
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
        setPagesToDelete(all);
    };

    const clearSelection = () => {
        setPagesToDelete(new Set());
        setLastSelectedIndex(null);
    };

    const compiledPageString = useMemo(() => {
        return Array.from(pagesToDelete).sort((a, b) => a - b).join(", ");
    }, [pagesToDelete]);

    const handleDeleteProcessing = async () => {
        setDownloadData(null);
        requireAuth(async () => {
            if (!file || pagesToDelete.size === 0) return;
            if (pagesToDelete.size === pageCount) {
                notify("Cannot remove every single page from the document tree model container.","warning");
                return;
            }

            try {
                setIsProcessing(true);
                setSuccess(false);

                const typedFile = file as FileWithPassword;
                const result = await ExecutionManager.run({
                    tool: "delete",
                    files: [file],
                    params: { pages: compiledPageString },
                    mode: processingMode,
                    password: typedFile.originalPassword,
                });

                setDownloadData({
                    blob: result.blob,
                    fileName: result.fileName,
                });

                setSuccess(true);
                setPagesToDelete(new Set());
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
                title="Delete PDF Pages"
                description="Select specific pages visually from your document and discard them instantly while keeping the remaining structural streams fully intact."
            />

            <div className="mt-12 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-8 ">
                <div className="mt-8 space-y-6">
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
                                <Trash2 size={18} className="text-[var(--foreground)]" />
                                Visual Removal Grid Selector
                            </h3>
                            {pageCount > 0 && (
                                <div className="flex gap-3 text-sm">
                                    <Button variant="ghost" size="sm" onClick={selectAll}>Select All</Button>
                                    <Button variant="ghost" size="sm" onClick={clearSelection}>Reset</Button>
                                </div>
                            )}
                        </div>

                        {isReadingTotal ? (
                            <div className="flex flex-col justify-center items-center py-12 text-[var(--muted)]">
                                <Loader2 size={32} className="animate-spin motion-reduce:animate-none mb-4 text-[var(--primary)]" />
                                <p>Scanning document page indices...</p>
                            </div>
                        ) : (
                            <>
                                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-4 max-h-[500px] overflow-y-auto p-2">
                                    {Array.from({ length: pageCount }).map((_, idx) => {
                                        const pageNum = idx + 1;
                                        const isSelectedForDeletion = pagesToDelete.has(pageNum);

                                        return (
                                            <button
                                                key={pageNum}
                                                onClick={(e) => togglePageDeletion(pageNum, e)}
                                                className={`
                                                    relative flex flex-col items-center justify-center p-2 rounded-[var(--radius-press)] border-2 transition-all aspect-[1/1.4] overflow-hidden group select-none
                                                    ${isSelectedForDeletion
                                                    ? "border-[var(--error)] bg-[var(--error-subtle)]  grayscale opacity-40 hover:opacity-60"
                                                    : "border-[var(--outline)] hover:border-[var(--error)] bg-[var(--surface)]"}
                                                `}
                                            >
                                                <LazyPdfThumbnail
                                                    file={file}
                                                    page={pageNum}
                                                    scale={0.3}
                                                    className="w-full h-full pointer-events-none"
                                                >
                                                    {({ src, isLoading }) =>
                                                        src ? (
                                                            <img
                                                                src={src}
                                                                alt={`Page ${pageNum}`}
                                                                className="w-full h-full object-cover rounded-[var(--radius-press)] pointer-events-none"
                                                            />
                                                        ) : (
                                                            <div className="flex flex-col items-center justify-center w-full h-full text-[var(--muted)] opacity-50">
                                                                <FileText size={24} className="mb-2" />
                                                                {isLoading && <Loader2 size={14} className="animate-spin motion-reduce:animate-none mt-1" />}
                                                            </div>
                                                        )
                                                    }
                                                </LazyPdfThumbnail>

                                                <div className={`absolute bottom-0 w-full py-1 text-center text-xs font-semibold  ${isSelectedForDeletion ? 'bg-[var(--error-subtle)] text-[var(--foreground)]' : 'bg-[var(--container)] text-[var(--foreground)]'}`}>
                                                    {isSelectedForDeletion ? 'Delete Pg ' + pageNum : 'Pg ' + pageNum}
                                                </div>

                                                {isSelectedForDeletion && (
                                                    <div className="absolute top-2 right-2 bg-[var(--primary)] rounded-full text-[var(--on-primary)]  scale-110 z-10 p-1">
                                                        <Trash2 size={14} />
                                                    </div>
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>

                                <div className="mt-6 flex items-center justify-between border-t border-[var(--outline)] pt-4">
                                    <p className="text-sm text-[var(--muted)]">Target Removal Array Indices:</p>
                                    <p className="font-mono text-sm font-medium text-[var(--foreground)] bg-[var(--error-subtle)] px-3 py-1 rounded-[var(--radius-press)]">
                                        {compiledPageString || "No pages marked for removal"}
                                    </p>
                                </div>
                            </>
                        )}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="rounded-[var(--radius-press)] border border-[var(--outline)] p-4 bg-transparent">
                            <p className="text-sm text-[var(--muted)]">Source document size</p>
                            <p className="mt-1 font-display text-[32px] font-medium leading-[38px] tabular-nums">{fileExtractedSize} MB</p>
                        </div>
                        <div className="rounded-[var(--radius-press)] border border-[var(--outline)] p-4 bg-transparent">
                            <p className="text-sm text-[var(--muted)]">Pages Remaining After Execution</p>
                            <p className="mt-1 font-display text-[32px] font-medium leading-[38px] tabular-nums text-[var(--primary)]">{pageCount - pagesToDelete.size} / {pageCount}</p>
                        </div>
                    </div>

                    {success && (
                        <div className="rounded-[var(--radius-press)] border border-[var(--success)] bg-[var(--success-subtle)] p-5 text-[var(--foreground)] flex items-start gap-3">
                            <ShieldCheck className="text-[var(--foreground)] mt-0.5 shrink-0" size={18} />
                            <div>
                                <p className="text-sm font-semibold">Document sub-page tree reduction successful!</p>
                                <p className="text-xs mt-1 text-[var(--foreground)]">
                                    The targeted structural segments were pruned away on the backend and downloaded cleanly.
                                </p>
                            </div>
                        </div>
                    )}

                    <PdfActionButton
                        text={`Remove ${pagesToDelete.size} ${pagesToDelete.size === 1 ? 'Page' : 'Pages'}`}
                        loadingText="Piping Pruning Request Configuration Array to Server..."
                        loading={isProcessing}
                        disabled={pagesToDelete.size === 0}
                        onClick={handleDeleteProcessing}
                    />
                </div>
            </div>
        </>
    );
}