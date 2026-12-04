"use client";

import { useMemo, useState, useEffect, useLayoutEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { RotateCw, ShieldCheck, Loader2, FileText } from "lucide-react";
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

type RotateOperation = {
    id: number;
    file: File;
    mode: ProcessingMode;
    rotations: Record<number, number>;
    controller: AbortController;
};

export default function RotatePdfWorkspace() {
    const { requireAuth } = useAuth();
    const router = useRouter();
    const { toolId, file, setFile, setDownloadData } = useSharedTool();

    const [pageCount, setPageCount] = useState<number>(0);
    const [pageRotations, setPageRotations] = useState<Record<number, number>>({});
    const [processingMode, setProcessingMode] = useState<ProcessingMode>(() => getInitialProcessingMode(file));

    const [isProcessing, setIsProcessing] = useState(false);
    const [isReadingTotal, setIsReadingTotal] = useState(false);
    const [success, setSuccess] = useState(false);
    const [lastExecutionVenue, setLastExecutionVenue] = useState<"client" | "cloud" | null>(null);

    const currentFileRef = useRef(file);
    const currentModeRef = useRef(processingMode);
    const currentRotationsRef = useRef(pageRotations);
    const operationGenerationRef = useRef(0);
    const activeOperationRef = useRef<RotateOperation | null>(null);

    const cancelActiveOperation = (publishState = true) => {
        const operation = activeOperationRef.current;
        if (!operation) return;

        activeOperationRef.current = null;
        operationGenerationRef.current += 1;
        operation.controller.abort();
        if (publishState) {
            setIsProcessing(false);
            setSuccess(false);
        }
    };

    const isCurrentOperation = (operation: RotateOperation) =>
        activeOperationRef.current === operation &&
        operationGenerationRef.current === operation.id &&
        currentFileRef.current === operation.file &&
        currentModeRef.current === operation.mode &&
        currentRotationsRef.current === operation.rotations &&
        !operation.controller.signal.aborted;

    useLayoutEffect(() => {
        currentFileRef.current = file;
        currentModeRef.current = processingMode;
        currentRotationsRef.current = pageRotations;

        const operation = activeOperationRef.current;
        if (
            operation &&
            (operation.file !== file || operation.mode !== processingMode || operation.rotations !== pageRotations)
        ) {
            cancelActiveOperation();
        }
    }, [file, processingMode, pageRotations]);

    useEffect(() => () => {
        cancelActiveOperation(false);
    }, []);

    useEffect(() => {
        if (!file) {
            setPageCount(0);
            setPageRotations({});
            return;
        }

        const parsePdfGeometry = async () => {
            setSuccess(false);
            setPageRotations({});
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

        parsePdfGeometry();
    }, [file]);

    const fileExtractedSize = useMemo(() => {
        if (!file) return "0.00";
        return formatMB(file.size);
    }, [file]);

    const rotatePageClockwise = (pageNum: number) => {
        setPageRotations((prev) => {
            const currentRotation = prev[pageNum] || 0;
            const nextRotation = (currentRotation + 90) % 360;
            return {
                ...prev,
                [pageNum]: nextRotation,
            };
        });
    };

    const rotateAllClockwise = () => {
        setPageRotations((prev) => {
            const updated: Record<number, number> = {};
            for (let i = 1; i <= pageCount; i++) {
                const currentRotation = prev[i] || 0;
                updated[i] = (currentRotation + 90) % 360;
            }
            return updated;
        });
    };

    const clearAllRotations = () => {
        setPageRotations({});
    };

    const handleRotateProcessing = () => {
        if (!file || activeOperationRef.current) return;

        const operation: RotateOperation = {
            id: operationGenerationRef.current + 1,
            file,
            mode: processingMode,
            rotations: pageRotations,
            controller: new AbortController(),
        };
        operationGenerationRef.current = operation.id;
        activeOperationRef.current = operation;

        requireAuth(async () => {
            if (!isCurrentOperation(operation)) return;
            setIsProcessing(true);
            setSuccess(false);

            try {
                const groupedRotations: Record<string, number> = {};
                Object.entries(operation.rotations).forEach(([pageStr, degrees]) => {
                    if (degrees > 0) {
                        if (!groupedRotations[pageStr]) {
                            groupedRotations[pageStr] = degrees;
                        }
                    }
                });

                const result = await ExecutionManager.run({
                    tool: "rotate",
                    files: [operation.file],
                    params: { rotations: groupedRotations },
                    mode: operation.mode,
                    password: (operation.file as any).originalPassword,
                    signal: operation.controller.signal,
                });

                if (!isCurrentOperation(operation)) return;
                setLastExecutionVenue(result.executionMode);
                setDownloadData({
                    blob: result.blob,
                    fileName: result.fileName,
                });

                setSuccess(true);
                setPageRotations({});
                router.push(`/${toolId}/download`);
            } catch (err) {
                if (!isCurrentOperation(operation)) return;
                console.error(err);
                handleClientError(err);
            } finally {
                if (activeOperationRef.current === operation) {
                    activeOperationRef.current = null;
                    setIsProcessing(false);
                }
            }
        });
    };

    if (!file) return null;

    return (
        <>
            <PdfToolHero
                title="Rotate PDF"
                description="Rotate individual pages or the entire document layout visually before applying native adjustments."
            />

            <div className="mt-12 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-8  w-full">
                <div className="space-y-6">
                    <PdfFileInfo file={file} onClear={() => {
                        cancelActiveOperation();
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
                                <RotateCw size={18} className="text-[var(--primary)]" />
                                Visual Rotation Interface
                            </h3>
                            {pageCount > 0 && !isReadingTotal && (
                                <div className="flex gap-3 text-sm">
                                    <Button variant="ghost" size="sm" onClick={rotateAllClockwise}>Rotate All 90°</Button>
                                    <Button variant="ghost" size="sm" onClick={clearAllRotations}>Reset</Button>
                                </div>
                            )}
                        </div>

                        {isReadingTotal ? (
                            <div className="flex flex-col justify-center items-center py-12 text-[var(--muted)]">
                                <Loader2 size={32} className="animate-spin motion-reduce:animate-none mb-4 text-[var(--primary)]" />
                                <p>Parsing document geometry grids...</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-4 max-h-[500px] overflow-y-auto p-2">
                                {Array.from({ length: pageCount }).map((_, idx) => {
                                    const pageNum = idx + 1;
                                    const rotation = pageRotations[pageNum] || 0;

                                    return (
                                        <div
                                            key={pageNum}
                                            className="flex flex-col items-center bg-[var(--surface)] border border-[var(--outline)] rounded-[var(--radius-press)] p-2 relative  transition "
                                        >
                                            <div className="absolute top-2 left-2 bg-[var(--container)]  text-[var(--foreground)] rounded-[var(--radius-press)] text-[11px] font-semibold px-1.5 py-0.5 z-10">
                                                Pg {pageNum}
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() => rotatePageClockwise(pageNum)}
                                                className="absolute top-2 right-2 p-1.5 rounded-[var(--radius-press)] bg-[var(--primary)] hover:bg-[var(--container)] text-[var(--on-primary)]  transition z-10"
                                            >
                                                <RotateCw size={12} />
                                            </button>

                                            <div className="w-full aspect-[1/1.4] flex items-center justify-center overflow-hidden rounded-[var(--radius-press)] bg-[var(--background)] mt-6 mb-2">
                                                <div
                                                    style={{ transform: `rotate(${rotation}deg)` }}
                                                    className="w-full h-full transition-transform duration-200 ease-out"
                                                >
                                                    <LazyPdfThumbnail
                                                        file={file}
                                                        page={pageNum}
                                                        scale={0.3}
                                                        className="w-full h-full"
                                                    >
                                                        {({ src, isLoading }) =>
                                                            src ? (
                                                                <img
                                                                    src={src}
                                                                    alt={`Page ${pageNum}`}
                                                                    className="w-full h-full object-cover rounded-[var(--radius-press)]"
                                                                />
                                                            ) : (
                                                                <div className="flex flex-col items-center justify-center w-full h-full text-[var(--muted)] opacity-50">
                                                                    <FileText size={24} className="mb-2" />
                                                                    {isLoading && <Loader2 size={14} className="animate-spin motion-reduce:animate-none mt-1" />}
                                                                </div>
                                                            )
                                                        }
                                                    </LazyPdfThumbnail>
                                                </div>
                                            </div>

                                            {rotation > 0 && (
                                                <div className="text-[11px] font-mono text-[var(--foreground)] font-medium bg-[var(--container)] px-2 py-0.5 rounded-[var(--radius-press)] mt-1">
                                                    +{rotation}°
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="rounded-[var(--radius-press)] border border-[var(--outline)] p-4 bg-transparent">
                            <p className="text-sm text-[var(--muted)]">Source document size</p>
                            <p className="mt-1 font-display text-[32px] font-medium leading-[38px] tabular-nums text-[var(--foreground)]">{fileExtractedSize} MB</p>
                        </div>
                        <div className="rounded-[var(--radius-press)] border border-[var(--outline)] p-4 bg-transparent">
                            <p className="text-sm text-[var(--muted)]">Total Adjusted Pages</p>
                            <p className="mt-1 font-display text-[32px] font-medium leading-[38px] tabular-nums text-[var(--primary)]">
                                {Object.values(pageRotations).filter(deg => deg > 0).length} / {pageCount}
                            </p>
                        </div>
                    </div>

                    {success && (
                        <div className="rounded-[var(--radius-press)] border border-[var(--success)] bg-[var(--success-subtle)] p-5 text-[var(--foreground)] flex items-start gap-3">
                            <ShieldCheck className="text-[var(--foreground)] mt-0.5 shrink-0" size={18} />
                            <div>
                                <p className="text-sm font-semibold">Page rotation adjustments successful!</p>
                                <p className="text-xs mt-1 text-[var(--foreground)]">
                                    The requested rotation matrix values were processed on the server and updated.
                                </p>
                            </div>
                        </div>
                    )}

                    <PdfActionButton
                        text="Apply Rotation Matrices"
                        loadingText="Processing Vector Orientations on Backend Node..."
                        loading={isProcessing}
                        disabled={Object.values(pageRotations).filter(deg => deg > 0).length === 0}
                        onClick={handleRotateProcessing}
                    />
                </div>
            </div>
        </>
    );
}
