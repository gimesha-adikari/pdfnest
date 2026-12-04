"use client";

import { useMemo, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { CopyPlus, Loader2, ShieldCheck, ChevronLeft, ChevronRight, Eye, AlertCircle, Sparkles } from "lucide-react";
import { getFriendlyErrorMessage, handleClientError } from "@/lib/errorHandler";
import { notify } from "@/lib/notify";
import { useAuth } from "@/context/AuthContext";
import { useSharedTool } from "@/app/(site)/[toolId]/ClientToolLayout";
import PdfFileInfo from "@/components/pdf/PdfFileInfo";
import PdfActionButton from "@/components/pdf/PdfActionButton";
import PdfToolHero from "@/components/pdf/PdfToolHero";

import { usePreview } from "@/lib/preview/usePreview";
import { ExecutionManager } from "@/lib/execution/ExecutionManager";
import { ProcessingModeSelector } from "@/components/shared/ProcessingModeSelector";
import { ProcessingMode } from "@/lib/execution/types";
import { getInitialProcessingMode } from "@/lib/security/pdfInputPreparation";

import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
interface CustomPdfFile extends File {
    originalPassword?: string;
}

function formatMB(bytes: number) {
    return (bytes / 1024 / 1024).toFixed(2);
}

export default function DuplicatePagesWorkspace() {
    const { requireAuth } = useAuth();
    const router = useRouter();
    const { toolId, file, setFile, setDownloadData } = useSharedTool();

    const [pageSelection, setPageSelection] = useState<string>("1");
    const [numCopies, setNumCopies] = useState<number>(1);
    const [processingMode, setProcessingMode] = useState<ProcessingMode>(() => getInitialProcessingMode(file));

    const [isProcessing, setIsProcessing] = useState(false);
    const [success, setSuccess] = useState(false);


    const [currentPage, setCurrentPage] = useState<number>(1);
    const [totalPages, setTotalPages] = useState<number>(0);

    const preview = usePreview({
        file,
        page: currentPage,
        scale: 1.2,
        mode: "page",
        renderer: "client",
    });

    const fileExtractedSize = useMemo(() => {
        if (!file) return "0.00";
        return formatMB(file.size);
    }, [file]);

    const validationError = useMemo(() => {
        if (!pageSelection.trim() || totalPages === 0) return null;

        const segments = pageSelection.split(",");
        for (const segment of segments) {
            const clean = segment.trim();
            if (!clean) continue;

            if (clean.includes("-")) {
                const range = clean.split("-");
                const start = parseInt(range[0]);
                const end = parseInt(range[1]);
                if (isNaN(start) || isNaN(end) || start > totalPages || end > totalPages || start < 1 || end < 1) {
                    return `Range "${clean}" falls outside available document boundaries (Pages 1-${totalPages})`;
                }
            } else {
                const pageNum = parseInt(clean);
                if (isNaN(pageNum) || pageNum > totalPages || pageNum < 1) {
                    return `Page index "${clean}" is invalid or exceeds document limit (${totalPages})`;
                }
            }
        }
        return null;
    }, [pageSelection, totalPages]);

    useEffect(() => {
        if (!file) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setTotalPages(0);
            setCurrentPage(1);
            return;
        }

        const loadPdf = async () => {
            try {
                const pdfjsLib = await import("pdfjs-dist");
                pdfjsLib.GlobalWorkerOptions.workerSrc = window.location.origin + "/pdf.worker.mjs";

                const arrayBuffer = await file.arrayBuffer();
                const typedArray = new Uint8Array(arrayBuffer);
                const loadingTask = pdfjsLib.getDocument({ data: typedArray });
                const pdf = await loadingTask.promise;

                setTotalPages(pdf.numPages);
                setCurrentPage(1);
            } catch (err) {
                console.error("Failed to parse document context:", err);
            }
        };

        loadPdf();
    }, [file]);

    const applyPreset = (type: "current" | "all" | "even" | "odd") => {
        if (totalPages === 0) return;
        if (type === "current") setPageSelection(String(currentPage));
        if (type === "all") setPageSelection(`1-${totalPages}`);
        if (type === "even") {
            const evens = [];
            for (let i = 2; i <= totalPages; i += 2) evens.push(i);
            setPageSelection(evens.join(", ") || "2");
        }
        if (type === "odd") {
            const odds = [];
            for (let i = 1; i <= totalPages; i += 2) odds.push(i);
            setPageSelection(odds.join(", ") || "1");
        }
    };

    function getSelectedPageCount(selection: string): number {
        let count = 0;

        for (const part of selection.split(",")) {
            const item = part.trim();
            if (!item) continue;

            if (item.includes("-")) {
                const [start, end] = item.split("-").map(Number);

                if (!Number.isNaN(start) && !Number.isNaN(end) && end >= start) {
                    count += end - start + 1;
                }
            } else if (!Number.isNaN(Number(item))) {
                count++;
            }
        }

        return count;
    }

    const handleDuplicateProcessing = async () => {
        if (!file) return;
        if (!pageSelection.trim()) {
            notify("Please provide the page number(s) you wish to duplicate.","warning");
            return;
        }
        if (validationError) {
            notify(validationError,"error");
            return;
        }

        const selectedPageCount = getSelectedPageCount(pageSelection);

        if (selectedPageCount > 5) {
            notify("You can duplicate a maximum of 5 pages at one time.","warning");
            return;
        }

        if (numCopies > 2) {
            notify("Maximum allowed copies per page is 2.","warning");
            return;
        }
        const validFile = file as CustomPdfFile;

        setDownloadData(null);
        requireAuth(async () => {
            try {
                setIsProcessing(true);
                setSuccess(false);

                const result = await ExecutionManager.run({
                    tool: "duplicate",
                    files: [validFile],
                    params: {
                        pages: pageSelection.trim(),
                        copies: numCopies,
                        page: pageSelection.trim(),
                    },
                    mode: processingMode,
                    password: validFile.originalPassword,
                });

                setDownloadData({
                    blob: result.blob,
                    fileName: result.fileName,
                });

                setSuccess(true);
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
                title="Duplicate PDF Pages"
                description="Clone specific pages or custom range layouts multiple times within your document sequence instantly."
            />

            <div className="mt-12 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-8  w-full">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 w-full">

                    {/* Controls Sidebar */}
                    <div className="lg:col-span-5 space-y-6">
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

                        <div className="rounded-[var(--radius-press)] border border-[var(--outline)] p-5 bg-[var(--background)] space-y-4">
                            <h3 className="text-sm font-medium flex items-center gap-2">
                                <CopyPlus size={16} className="text-[var(--primary)]" />
                                Duplication Configurations
                            </h3>


                            {/* Preset Selection Buttons Wrapper */}
                            <div className="flex flex-wrap gap-1.5 pb-1">
                                <Button variant="secondary" size="sm" type="button" onClick={() => applyPreset("current")}>
                                    <Sparkles size={10} /> Current Page
                                </Button>
                                <Button variant="secondary" size="sm" type="button" onClick={() => applyPreset("all")}>
                                    All Pages
                                </Button>
                                <Button variant="secondary" size="sm" type="button" onClick={() => applyPreset("even")}>
                                    Evens
                                </Button>
                                <Button variant="secondary" size="sm" type="button" onClick={() => applyPreset("odd")}>
                                    Odds
                                </Button>
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <label className="text-[11px] text-[var(--muted)] font-semibold uppercase">
                                    Target Page Numbers
                                </label>
                                <Input
                                    type="text"
                                    value={pageSelection}
                                    onChange={(e) => setPageSelection(e.target.value)}
                                    placeholder="e.g. 1, 3, 5-7"
                                />

                                {validationError ? (
                                    <span className="text-[11px] text-[var(--foreground)] font-medium flex items-center gap-1 mt-0.5 motion-safe:animate-pulse">
                                        <AlertCircle size={12} /> {validationError}
                                    </span>
                                ) : (
                                    <span className="text-[11px] text-[var(--muted)]">
                                        Specify discrete numbers or intervals using commas or hyphens. Maximum 5 selected pages.
                                    </span>
                                )}
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <label className="text-[11px] text-[var(--muted)] font-semibold uppercase">
                                    Number of Clones / Copies per Page (Max 2)
                                </label>
                                <Input
                                    type="number"
                                    min={1}
                                    max={50}
                                    value={numCopies}
                                    onChange={(e) =>
                                        setNumCopies(
                                            Math.min(2, Math.max(1, parseInt(e.target.value, 10) || 1))
                                        )
                                    }
                                />
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="rounded-[var(--radius-press)] border border-[var(--outline)] p-4 bg-transparent">
                                <p className="text-sm text-[var(--muted)]">Document size</p>
                                <p className="mt-1 text-xl font-semibold text-[var(--foreground)]">{fileExtractedSize} MB</p>
                            </div>
                            <div className="rounded-[var(--radius-press)] border border-[var(--outline)] p-4 bg-transparent">
                                <p className="text-sm text-[var(--muted)]">Total Sheets</p>
                                <p className="mt-1 text-xl font-semibold text-[var(--primary)]">{totalPages} Pages</p>
                            </div>
                        </div>

                        <PdfActionButton
                            text="Duplicate Pages Now"
                            loadingText="Cloning Target Elements..."
                            loading={isProcessing}
                            disabled={isProcessing || preview.isLoading || !!validationError}
                            onClick={handleDuplicateProcessing}
                        />
                    </div>

                    {/* Simulator Preview Area */}
                    <div className="lg:col-span-7 flex flex-col bg-[var(--background)] border border-[var(--outline)] rounded-[var(--radius-press)] p-6 relative w-full">
                        {preview.isLoading && (
                            <div className="absolute inset-0 bg-[var(--background)]  rounded-[var(--radius-press)] z-20 flex flex-col items-center justify-center text-xs font-medium text-[var(--muted)]">
                                <Loader2 className="animate-spin motion-reduce:animate-none text-[var(--primary)] mb-2" size={24} />
                                Rendering Document Preview Matrix...
                            </div>
                        )}

                        <div className="w-full flex items-center justify-between border-b border-[var(--outline)] pb-3 text-[var(--foreground)] text-sm font-semibold mb-4">
                            <span className="flex items-center gap-2"><Eye size={16} className="text-[var(--primary)]" /> Document Reference Viewport</span>
                            {totalPages > 0 && (
                                <div className="flex items-center gap-2 border border-[var(--outline)] px-2 py-0.5 rounded-[var(--radius-press)] bg-[var(--surface)] text-xs text-[var(--muted)] font-mono select-none">
                                    <Button variant="ghost" size="sm" type="button" disabled={currentPage <= 1} onClick={() => setCurrentPage(p => p - 1)}><ChevronLeft size={14} /></Button>
                                    <span>Page {currentPage} of {totalPages}</span>
                                    <Button variant="ghost" size="sm" type="button" disabled={currentPage >= totalPages} onClick={() => setCurrentPage(p => p + 1)}><ChevronRight size={14} /></Button>
                                </div>
                            )}
                        </div>

                        <div className="w-full flex flex-col items-center justify-center bg-[var(--container)] rounded-[var(--radius-press)] border border-[var(--outline)] p-4 relative overflow-hidden min-h-[420px] group">
                            <div className="relative  rounded border border-[var(--outline)]/20 bg-[var(--page-paper)] max-w-full h-auto">
                                {preview.src ? (
                                    <img src={preview.src} alt={`Page ${currentPage}`} className="max-w-full h-auto block rounded" />
                                ) : (
                                    <div className="flex flex-col items-center justify-center p-12 text-[var(--muted)] opacity-50">
                                        <Loader2 size={24} className="animate-spin motion-reduce:animate-none mb-2 text-[var(--primary)]" />
                                    </div>
                                )}
                            </div>

                            {/* "Use This Page" Overlay Helper */}
                            <button
                                type="button"
                                onClick={() => setPageSelection(String(currentPage))}
                                className="absolute bottom-4 bg-[var(--foreground)] text-[var(--background)] font-medium text-xs px-3 py-1.5 rounded-[var(--radius-press)]  opacity-0 group-hover:opacity-100  hover:bg-[var(--container)] transition duration-200"
                            >
                                Duplicate This Page ({currentPage})
                            </button>
                        </div>

                        {success && (
                            <div className="w-full mt-6 rounded-[var(--radius-press)] border border-[var(--success)] bg-[var(--success-subtle)] p-4 text-[var(--foreground)] flex items-start gap-3">
                                <ShieldCheck className="text-[var(--foreground)] mt-0.5 shrink-0" size={16} />
                                <div className="text-xs">
                                    <p className="font-semibold">Duplication successful!</p>
                                    <p className="mt-0.5 text-[var(--foreground)]">
                                        The document matrix copies were added successfully.
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>

                </div>
            </div>
        </>
    );
}