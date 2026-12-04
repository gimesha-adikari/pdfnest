"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { PenTool, ShieldCheck, Loader2, Plus, ChevronLeft, ChevronRight } from "lucide-react";
import { getFriendlyErrorMessage } from "@/lib/errorHandler";
import { notify } from "@/lib/notify";
import { useAuth } from "@/context/AuthContext";
import { useSharedTool } from "@/app/(site)/[toolId]/ClientToolLayout";
import PdfFileInfo from "@/components/pdf/PdfFileInfo";
import PdfActionButton from "@/components/pdf/PdfActionButton";
import SignaturePad from "@/components/pdf/SignaturePad";
import PdfToolHero from "@/components/pdf/PdfToolHero";
import { DraggableSignaturePlaceholder } from "@/components/pdf/DraggableSignaturePlaceholder";
import { usePreview } from "@/lib/preview/usePreview";
import type { PreviewError } from "@/lib/preview/types";
import { usePdfOutputOperation } from "@/lib/security/usePdfOutputOperation";
import { ExecutionManager } from "@/lib/execution/ExecutionManager";
import { ProcessingModeSelector } from "@/components/shared/ProcessingModeSelector";
import type { ProcessingMode } from "@/lib/execution/types";
import { getInitialProcessingMode } from "@/lib/security/pdfInputPreparation";

import { Button } from "@/components/ui/Button";
type Stamp = {
    id: number;
    page: number;
    x: number;
    y: number;
    w: number;
    h: number;
};

export default function SignPdfWorkspace() {
    const { requireAuth } = useAuth();
    const router = useRouter();
    const { toolId, file, setFile, setDownloadData } = useSharedTool();
    const beginOutput = usePdfOutputOperation(file, toolId || "sign-pdf", () => setDownloadData(null));

    const [pageDimensions, setPageDimensions] = useState<
        Record<number, { width: number; height: number }>
    >({});

    const [signatureBlob, setSignatureBlob] = useState<Blob | null>(null);
    const [signatureUrl, setSignatureUrl] = useState<string | null>(null);
    const [processingMode, setProcessingMode] = useState<ProcessingMode>(() => getInitialProcessingMode(file));

    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [processingSource, setProcessingSource] = useState<File | null>(null);
    const isProcessing = Boolean(file && processingSource === file);
    const setIsProcessing = (value: boolean) => setProcessingSource(value ? file : null);
    const [success, setSuccess] = useState(false);
    const previewContainerRef = useRef<HTMLDivElement>(null);

    const [stamps, setStamps] = useState<Stamp[]>([]);

    // ─── Session-based preview hook ───────────────────────────────────────────
    const { src: pagePreviewUrl, isLoading: isPreviewLoading } = usePreview({
        file,
        page: currentPage,
        scale: 2.0,
        onError: (err: PreviewError) => notify(err.message, "error"),
    });

    useEffect(() => {
        if (signatureBlob) {
            const url = URL.createObjectURL(signatureBlob);
            setSignatureUrl(url);
            return () => URL.revokeObjectURL(url);
        } else {
            setSignatureUrl(null);
            setStamps([]);
        }
    }, [signatureBlob]);

    // Load PDF with PDF.js only to extract page count and dimensions for coordinate mapping.
    useEffect(() => {
        if (!file) {
            setCurrentPage(1);
            setTotalPages(1);
            setStamps([]);
            return;
        }

        const parsePdfLength = async () => {
            setSuccess(false);
            setStamps([]);
            setCurrentPage(1);

            try {
                const pdfjs = await import("pdfjs-dist");
                pdfjs.GlobalWorkerOptions.workerSrc = window.location.origin + "/pdf.worker.mjs";
                const arrayBuffer = await file.arrayBuffer();
                const pdfDoc = await pdfjs.getDocument({ data: arrayBuffer }).promise;
                setTotalPages(pdfDoc.numPages);

                const dims: Record<number, { width: number; height: number }> = {};

                for (let i = 1; i <= pdfDoc.numPages; i++) {
                    const page = await pdfDoc.getPage(i);
                    const viewport = page.getViewport({ scale: 1 });

                    dims[i] = {
                        width: viewport.width,
                        height: viewport.height,
                    };
                }

                setPageDimensions(dims);
            } catch (err) {
                console.warn("Could not read PDF page count", err);
                setTotalPages(999);
            }
        };

        parsePdfLength();
    }, [file]);

    const handlePageChange = useCallback((newPage: number) => {
        if (newPage < 1 || newPage > totalPages || !file) return;
        setCurrentPage(newPage);
    }, [file, totalPages]);

    const handleAddStamp = () => {
        if (!signatureUrl) return;

        const page = previewContainerRef.current;

        const x = page
            ? page.clientWidth / 2 - 75
            : 50;

        const y = page
            ? page.clientHeight / 2 - 25
            : 50;

        setStamps(prev => [
            ...prev,
            {
                id: Date.now(),
                page: currentPage,
                x,
                y,
                w: 150,
                h: 50,
            },
        ]);
    };

    const updateStampPosition = (
        id: number,
        x: number,
        y: number,
        w: number,
        h: number,
    ) => {
        setStamps(prev =>
            prev.map(s => {
                if (s.id !== id) return s;

                if (
                    s.x === x &&
                    s.y === y &&
                    s.w === w &&
                    s.h === h
                ) {
                    return s;
                }

                return {
                    ...s,
                    x,
                    y,
                    w,
                    h,
                };
            }),
        );
    };

    const removeStamp = (id: number) => {
        setStamps(prevStamps => prevStamps.filter(s => s.id !== id));
    };

    const handleSignDocument = async () => {
        setDownloadData(null);
        requireAuth(async () => {
            if (!file || !signatureBlob || stamps.length === 0) {
                notify("Please place at least one signature on the document.", "warning");
                return;
            }

            const operation = beginOutput();
            if (!operation) return;
            try {
                setIsProcessing(true);
                setSuccess(false);

                const container = previewContainerRef.current;
                const img = container?.querySelector("img");
                const rect = img ? img.getBoundingClientRect() : (container ? container.getBoundingClientRect() : { width: 600, height: 800 });
                const baseWidth = (rect.width && rect.width > 0) ? rect.width : 600;
                const baseHeight = (rect.height && rect.height > 0) ? rect.height : 800;

                const backendStamps = stamps.map(stamp => {
                    const pageDim = pageDimensions[stamp.page] || { width: 600, height: 800 };

                    const scaleX = pageDim.width / baseWidth;
                    const scaleY = pageDim.height / baseHeight;

                    return {
                        page: stamp.page,
                        x: stamp.x * scaleX,
                        y: stamp.y * scaleY,
                        width: stamp.w * scaleX,
                        height: stamp.h * scaleY,
                    };
                });

                const result = await ExecutionManager.run({
                    tool: "sign",
                    signal: operation.signal,
                    files: [file],
                    mode: processingMode,
                    params: {
                        signature: signatureBlob,
                        stamps: backendStamps,
                    },
                    password: (file as any).originalPassword,
                });

                if (!operation.isCurrent()) return;
                setDownloadData({
                    provenance: operation.provenance(),
                    blob: result.blob,
                    fileName: result.fileName,
                });

                setSuccess(true);
                router.push(`/${toolId}/download`);
            } catch (err: any) {
                if (!operation.isCurrent()) return;
                notify(getFriendlyErrorMessage(err) || "Failed to sign document", "error");
            } finally {
                if (operation.isCurrent()) setIsProcessing(false);
                operation.finish();
            }
        });
    };

    const currentPageStamps = stamps.filter(s => s.page === currentPage);

    if (!file) return null;

    return (
        <>
            <PdfToolHero title="e-Sign PDF Document" description="Place your signature on any page." icon={<PenTool size={32} className="text-[var(--primary)]" />} />

            <div className="mt-12 max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-start w-full">
                <div className="lg:col-span-5 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-6  space-y-6">
                    <h2 className="text-sm font-medium uppercase tracking-wider text-[var(--muted)]">1. Create Signature</h2>
                    <SignaturePad onSignatureChange={setSignatureBlob} />

                    <hr className="border-[var(--outline)]" />

                    <h2 className="text-sm font-medium uppercase tracking-wider text-[var(--muted)]">2. Document Info & Settings</h2>
                    <div className="space-y-4">
                        <PdfFileInfo file={file} onClear={() => {
                            setFile(null);
                            setStamps([]);
                            router.push(`/${toolId}`);
                        }} />

                        <ProcessingModeSelector
                            mode={processingMode}
                            onChange={setProcessingMode}
                            disabled={isProcessing}
                        />

                        {success && (
                            <div className="rounded-[var(--radius-press)] border border-[var(--success)] bg-[var(--success-subtle)] p-4 text-[var(--foreground)] flex items-start gap-3">
                                <ShieldCheck className="text-[var(--foreground)] shrink-0" size={18} />
                                <p className="text-xs font-semibold mt-0.5">Signed successfully!</p>
                            </div>
                        )}

                        <PdfActionButton
                            text={`Stamp ${stamps.length} Signature${stamps.length !== 1 ? 's' : ''}`}
                            loadingText="Applying signatures..."
                            loading={isProcessing}
                            disabled={isProcessing || !signatureBlob || stamps.length === 0}
                            onClick={handleSignDocument}
                        />
                    </div>
                </div>

                <div className="lg:col-span-7 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-6  min-h-[600px] flex flex-col w-full">
                    <div className="flex items-center justify-between mb-4 bg-[var(--background)] p-2 rounded-[var(--radius-press)] border border-[var(--outline)]">
                        <div className="flex items-center gap-2">
                            <Button variant="secondary" size="sm"
                                onClick={() => handlePageChange(currentPage - 1)}
                                disabled={currentPage <= 1 || isPreviewLoading}
                            >
                                <ChevronLeft size={18} />
                            </Button>
                            <span className="text-sm font-semibold text-[var(--muted)] px-2">
                                Page {currentPage} of {totalPages === 999 ? "?" : totalPages}
                            </span>
                            <Button variant="secondary" size="sm"
                                onClick={() => handlePageChange(currentPage + 1)}
                                disabled={currentPage >= totalPages || isPreviewLoading}
                            >
                                <ChevronRight size={18} />
                            </Button>
                        </div>

                        {signatureUrl && (
                            <Button variant="primary" size="sm" onClick={handleAddStamp}>
                                <Plus size={14} /> Add Signature to Page {currentPage}
                            </Button>
                        )}
                    </div>

                    <div className="flex-1 relative w-full rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] overflow-hidden flex items-center justify-center p-4">
                        {isPreviewLoading && (
                            <div className="absolute inset-0 bg-[var(--surface)]  z-10 flex flex-col items-center justify-center gap-3">
                                <Loader2 className="animate-spin motion-reduce:animate-none text-[var(--primary)]" size={32} />
                                <p className="text-xs font-semibold text-[var(--muted)]">Loading Page {currentPage}...</p>
                            </div>
                        )}

                        {pagePreviewUrl && (
                            <div ref={previewContainerRef} className="relative  border border-[var(--outline)]">
                                <img src={pagePreviewUrl} alt={`Page ${currentPage}`} className="max-w-full max-h-[700px] object-contain pointer-events-none" />

                                {currentPageStamps.map((stamp) => (
                                    <DraggableSignaturePlaceholder
                                        key={stamp.id}
                                        signatureUrl={signatureUrl!}
                                        initialX={stamp.x}
                                        initialY={stamp.y}
                                        initialWidth={stamp.w}
                                        initialHeight={stamp.h}
                                        onPositionChange={(x, y, w, h) =>
                                            updateStampPosition(stamp.id, x, y, w, h)
                                        }
                                        onRemove={() => removeStamp(stamp.id)}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}
