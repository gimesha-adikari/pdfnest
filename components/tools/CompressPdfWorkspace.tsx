"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
    ShieldCheck,
    AlertTriangle,
    Check,
    Sparkles,
} from "lucide-react";
import { handleClientError } from "@/lib/errorHandler";
import { notify } from "@/lib/notify";
import { FileWithPassword } from "@/lib/types";
import { useAuth } from "@/context/AuthContext";
import { useSharedTool } from "@/app/(site)/[toolId]/ClientToolLayout";
import PdfFileInfo from "@/components/pdf/PdfFileInfo";
import PdfActionButton from "@/components/pdf/PdfActionButton";
import { PdfProgressTracker } from "@/components/pdf/PdfProgressTracker";
import PdfToolHero from "@/components/pdf/PdfToolHero";
import { usePdfOutputOperation } from "@/lib/security/usePdfOutputOperation";
import { ExecutionManager } from "@/lib/execution/ExecutionManager";
import { ProcessingModeSelector } from "@/components/shared/ProcessingModeSelector";
import { ProcessingMode } from "@/lib/execution/types";
import { getInitialProcessingMode } from "@/lib/security/pdfInputPreparation";

type CompressionLevel = "low" | "medium" | "high";

function formatBytes(bytes: number): string {
    if (bytes === 0) return "0 B";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function CompressPdfWorkspace() {
    const { requireAuth } = useAuth();
    const router = useRouter();
    const { toolId, file, setFile, setDownloadData } = useSharedTool();
    const beginOutput = usePdfOutputOperation(file, toolId || "compress-pdf", () => setDownloadData(null));

    const [processingMode, setProcessingMode] = useState<ProcessingMode>(() => getInitialProcessingMode(file));
    const [compressionLevel, setCompressionLevel] = useState<CompressionLevel>("medium");

    const [processingSource, setProcessingSource] = useState<File | null>(null);
    const isProcessing = Boolean(file && processingSource === file);
    const setIsProcessing = (value: boolean) => setProcessingSource(value ? file : null);
    const [progress, setProgress] = useState(0);
    const [statusMessage, setStatusMessage] = useState<string | null>(null);
    const [isCancelling, setIsCancelling] = useState(false);
    const [success, setSuccess] = useState(false);
    const [resultMetrics, setResultMetrics] = useState<{
        originalSize: number;
        compressedSize: number;
        reductionPercent: number;
        bytesSaved: number;
        zeroExpansionApplied: boolean;
        hasRasterLimitation?: boolean;
    } | null>(null);

    const abortControllerRef = useRef<AbortController | null>(null);

    useEffect(() => {
        return () => {
            if (abortControllerRef.current) {
                abortControllerRef.current.abort();
                abortControllerRef.current = null;
            }
        };
    }, []);

    const originalFormatted = useMemo(() => {
        if (!file) return "0 B";
        return formatBytes(file.size);
    }, [file]);

    const handleCancel = () => {
        if (!isProcessing || isCancelling) return;
        setIsCancelling(true);
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
        }
        notify("Cancelling PDF compression...", "info");
    };

    const handleCompression = async () => {
        setDownloadData(null);
        requireAuth(async () => {
            if (!file) return;

            const operation = beginOutput();
            if (!operation) return;
            const controller = new AbortController();
            const abort = () => controller.abort();
            operation.signal.addEventListener("abort", abort, { once: true });
            abortControllerRef.current = controller;

            setIsProcessing(true);
            setProgress(5);
            setStatusMessage("Analyzing document structure & object streams...");
            setIsCancelling(false);
            setSuccess(false);
            setResultMetrics(null);

            try {
                const typedFile = file as FileWithPassword;
                const password = typedFile.originalPassword;

                const result = await ExecutionManager.run({
                    tool: "compress",
                    files: [file],
                    params: {
                        level: compressionLevel,
                    },
                    mode: processingMode,
                    password,
                    signal: controller.signal,
                    onProgress: (pct) => {
                        setProgress(pct);
                        if (pct < 30) {
                            setStatusMessage("Scanning document streams & xref tables...");
                        } else if (pct < 70) {
                            setStatusMessage("Applying structural compaction & stream deflation...");
                        } else {
                            setStatusMessage("Validating PDF integrity & catalog streams...");
                        }
                    },
                });

                if (!operation.isCurrent() || controller.signal.aborted) return;
                const outputBlob = result.blob;
                const originalSize = (outputBlob as any).originalSize ?? file.size;
                const compressedSize = (outputBlob as any).compressedSize ?? outputBlob.size;
                const reductionPercent =
                    (outputBlob as any).reductionPercent ??
                    (originalSize > compressedSize
                        ? Math.round(((originalSize - compressedSize) / originalSize) * 1000) / 10
                        : 0);
                const bytesSaved = Math.max(0, originalSize - compressedSize);
                const zeroExpansionApplied =
                    (outputBlob as any).zeroExpansionApplied ?? compressedSize >= originalSize;
                const hasRasterLimitation = (outputBlob as any).hasRasterLimitation ?? false;

                setResultMetrics({
                    originalSize,
                    compressedSize,
                    reductionPercent,
                    bytesSaved,
                    zeroExpansionApplied,
                    hasRasterLimitation,
                });

                setDownloadData({
                    provenance: operation.provenance(),
                    blob: outputBlob,
                    fileName: result.fileName || `compressed_${file.name}`,
                });

                setSuccess(true);
                notify(
                    zeroExpansionApplied
                        ? "Document already fully optimized."
                        : `PDF compressed by ${reductionPercent}%!`,
                    "success"
                );
                router.push(`/${toolId}/download`);
            } catch (err: any) {
                if (!operation.isCurrent()) return;
                if (
                    err?.name === "AbortError" ||
                    err?.code === "USER_CANCELLATION" ||
                    err?.message?.toLowerCase().includes("cancel")
                ) {
                    notify("Compression cancelled.", "info");
                } else {
                    console.error("Compression error:", err);
                    handleClientError(err);
                }
            } finally {
                operation.signal.removeEventListener("abort", abort);
                if (operation.isCurrent()) setIsProcessing(false);
                operation.finish();
                setIsCancelling(false);
                setProgress(0);
                setStatusMessage(null);
                abortControllerRef.current = null;
            }
        });
    };

    if (!file) return null;

    return (
        <>
            <PdfToolHero
                title="Compress PDF"
                description="Optimize and shrink PDF documents instantly with lossless structural compaction and multi-level compression."
            />
            <div className="mt-12 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-8 ">
                <div className="mt-8 space-y-6">
                    <PdfFileInfo
                        file={file}
                        onClear={() => {
                            setFile(null);
                            router.push(`/${toolId}`);
                        }}
                    />

                    {/* Processing Mode Selector */}
                    <div className="pt-2">
                        <ProcessingModeSelector
                            mode={processingMode}
                            onChange={setProcessingMode}
                            disabled={isProcessing}
                        />
                    </div>

                    {/* Compression Level Selector */}
                    <div className="space-y-3">
                        <label className="text-sm font-semibold text-[var(--foreground)] flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-[var(--primary)]" />
                            Compression Level
                        </label>
                        <div className="grid gap-3 sm:grid-cols-3">
                            {/* LOW */}
                            <button
                                type="button"
                                disabled={isProcessing}
                                onClick={() => setCompressionLevel("low")}
                                className={`flex flex-col items-start p-4 rounded-[var(--radius-press)] border text-left transition-all ${
                                    compressionLevel === "low"
                                        ? "border-[var(--primary)] bg-[var(--container)] ring-2 ring-[var(--primary)]"
                                        : "border-[var(--outline)] hover:border-[var(--ink)] bg-transparent"
                                }`}
                            >
                                <div className="flex items-center justify-between w-full">
                                    <span className="font-semibold text-sm text-[var(--foreground)]">
                                        Low
                                    </span>
                                    {compressionLevel === "low" && (
                                        <Check className="w-4 h-4 text-[var(--primary)]" />
                                    )}
                                </div>
                                <p className="mt-1 text-xs text-[var(--muted)]">
                                    Best quality · minimal size reduction
                                </p>
                                <span className="mt-3 inline-flex items-center text-[11px] font-semibold px-2 py-0.5 rounded-[var(--radius-press)] bg-[var(--success-subtle)] text-[var(--foreground)]">
                                    100% Lossless
                                </span>
                            </button>

                            {/* MEDIUM */}
                            <button
                                type="button"
                                disabled={isProcessing}
                                onClick={() => setCompressionLevel("medium")}
                                className={`flex flex-col items-start p-4 rounded-[var(--radius-press)] border text-left transition-all ${
                                    compressionLevel === "medium"
                                        ? "border-[var(--primary)] bg-[var(--container)] ring-2 ring-[var(--primary)]"
                                        : "border-[var(--outline)] hover:border-[var(--ink)] bg-transparent"
                                }`}
                            >
                                <div className="flex items-center justify-between w-full">
                                    <span className="font-semibold text-sm text-[var(--foreground)]">
                                        Medium
                                    </span>
                                    {compressionLevel === "medium" && (
                                        <Check className="w-4 h-4 text-[var(--primary)]" />
                                    )}
                                </div>
                                <p className="mt-1 text-xs text-[var(--muted)]">
                                    Balanced quality and file size
                                </p>
                                <span className="mt-3 inline-flex items-center text-[11px] font-semibold px-2 py-0.5 rounded-[var(--radius-press)] bg-[var(--container)] text-[var(--foreground)]">
                                    Recommended
                                </span>
                            </button>

                            {/* HIGH */}
                            <button
                                type="button"
                                disabled={isProcessing}
                                onClick={() => setCompressionLevel("high")}
                                className={`flex flex-col items-start p-4 rounded-[var(--radius-press)] border text-left transition-all ${
                                    compressionLevel === "high"
                                        ? "border-[var(--primary)] bg-[var(--container)] ring-2 ring-[var(--primary)]"
                                        : "border-[var(--outline)] hover:border-[var(--ink)] bg-transparent"
                                }`}
                            >
                                <div className="flex items-center justify-between w-full">
                                    <span className="font-semibold text-sm text-[var(--foreground)]">
                                        High
                                    </span>
                                    {compressionLevel === "high" && (
                                        <Check className="w-4 h-4 text-[var(--primary)]" />
                                    )}
                                </div>
                                <p className="mt-1 text-xs text-[var(--muted)]">
                                    Smallest files · greater image quality loss
                                </p>
                                <span className="mt-3 inline-flex items-center text-[11px] font-semibold px-2 py-0.5 rounded-[var(--radius-press)] bg-[var(--warning-subtle)] text-[var(--foreground)]">
                                    Max Reduction
                                </span>
                            </button>
                        </div>
                    </div>

                    {/* Notice for HIGH + Device Mode */}
                    {compressionLevel === "high" && processingMode === "device" && (
                        <div className="rounded-[var(--radius-press)] border border-[var(--warning)] bg-[var(--warning-subtle)] p-4 text-[var(--foreground)] flex items-start gap-3">
                            <AlertTriangle className="text-[var(--foreground)] mt-0.5 shrink-0" size={18} />
                            <div className="text-xs space-y-1">
                                <p className="font-semibold">Local Execution Limitation</p>
                                <p className="text-[var(--foreground)]">
                                    Device mode executes fast lossless structural optimization locally.
                                    Aggressive raster image downsampling (72 DPI) requires Cloud mode.
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Live Progress Tracker */}
                    {isProcessing && (
                        <div className="rounded-[var(--radius-press)] border border-[var(--outline)] p-4 bg-[var(--surface)]">
                            <PdfProgressTracker
                                taskId="compress-task"
                                progress={progress}
                                status={statusMessage || "Optimizing PDF..."}
                                onCancel={handleCancel}
                                isCancelling={isCancelling}
                            />
                        </div>
                    )}

                    {/* File Size & Status Cards */}
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="rounded-[var(--radius-press)] border border-[var(--outline)] p-4 bg-transparent">
                            <p className="text-sm text-[var(--muted)]">Original file size</p>
                            <p className="mt-1 font-display text-[32px] font-medium leading-[38px] tabular-nums text-[var(--foreground)]/90">
                                {originalFormatted}
                            </p>
                        </div>
                        <div className="rounded-[var(--radius-press)] border border-[var(--outline)] p-4 bg-transparent">
                            <p className="text-sm text-[var(--muted)]">Status</p>
                            <p className="mt-1 font-display text-[32px] font-medium leading-[38px] tabular-nums text-[var(--primary)]">
                                {success ? "Optimized" : "Ready"}
                            </p>
                        </div>
                    </div>

                    {/* Success Notice with Real Metrics */}
                    {success && resultMetrics && (
                        <div className="rounded-[var(--radius-press)] border border-[var(--success)] bg-[var(--success-subtle)] p-5 text-[var(--foreground)] flex items-start gap-3">
                            <ShieldCheck className="text-[var(--foreground)] mt-0.5 shrink-0" size={20} />
                            <div className="space-y-1">
                                <p className="text-sm font-semibold">Document optimization complete!</p>
                                {resultMetrics.zeroExpansionApplied ? (
                                    <p className="text-xs text-[var(--foreground)]">
                                        This document was already fully optimized. Original file
                                        preserved without byte bloat.
                                    </p>
                                ) : (
                                    <p className="text-xs text-[var(--foreground)]">
                                        Reduced from {formatBytes(resultMetrics.originalSize)} to{" "}
                                        {formatBytes(resultMetrics.compressedSize)} (
                                        <span className="font-semibold text-[var(--foreground)]">
                                            {resultMetrics.reductionPercent}% reduction
                                        </span>
                                        , saved {formatBytes(resultMetrics.bytesSaved)}).
                                    </p>
                                )}
                            </div>
                        </div>
                    )}

                    <PdfActionButton
                        text="Optimize and Compress PDF"
                        loadingText="Optimizing PDF..."
                        loading={isProcessing}
                        disabled={isProcessing}
                        onClick={handleCompression}
                    />
                </div>
            </div>
        </>
    );
}
