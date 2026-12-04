"use client";

import { useMemo, useState } from "react";
import { ShieldCheck, FileBox, Sparkles, Check } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { handleClientError } from "@/lib/errorHandler";
import { notify } from "@/lib/notify";
import { FileWithPassword } from "@/lib/types";
import { ExecutionManager } from "@/lib/execution/ExecutionManager";

interface CompressToolProps {
    baseFile: File | null;
    onCompressedFile: (file: File) => Promise<void>;
}

type CompressionLevel = "low" | "medium" | "high";

function formatBytes(bytes: number): string {
    if (bytes === 0) return "0 B";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function CompressTool({ baseFile, onCompressedFile }: CompressToolProps) {
    const { requireAuth } = useAuth();

    const [compressionLevel, setCompressionLevel] = useState<CompressionLevel>("medium");
    const [isProcessing, setIsProcessing] = useState(false);
    const [success, setSuccess] = useState(false);
    const [reductionInfo, setReductionInfo] = useState<string | null>(null);

    const originalFormatted = useMemo(() => {
        if (!baseFile) return "0 B";
        return formatBytes(baseFile.size);
    }, [baseFile]);

    const handleCompression = () => {
        if (!baseFile) return;

        requireAuth(async () => {
            try {
                setIsProcessing(true);
                setSuccess(false);
                setReductionInfo(null);

                const typedFile = baseFile as FileWithPassword;
                const password = typedFile.originalPassword;

                const result = await ExecutionManager.run({
                    tool: "compress",
                    files: [baseFile],
                    params: { level: compressionLevel },
                    mode: "auto",
                    password,
                });

                const compressedFile = new File(
                    [result.blob],
                    `optimized_${baseFile.name}`,
                    { type: "application/pdf" }
                );

                const origSz = baseFile.size;
                const compSz = compressedFile.size;
                const pct = origSz > compSz ? Math.round(((origSz - compSz) / origSz) * 1000) / 10 : 0;
                setReductionInfo(
                    pct > 0
                        ? `Reduced by ${pct}% (${formatBytes(origSz)} → ${formatBytes(compSz)})`
                        : "Already fully optimized"
                );

                await onCompressedFile(compressedFile);
                setSuccess(true);
                notify("Compressed PDF loaded back into Studio.", "success");
            } catch (err) {
                console.error("Studio compress error:", err);
                handleClientError(err);
            } finally {
                setIsProcessing(false);
            }
        });
    };

    if (!baseFile) {
        return (
            <div className="flex h-full w-full items-center justify-center p-6 text-sm text-[color:var(--muted)]">
                <div className="text-center">
                    <FileBox size={18} className="mx-auto mb-2 opacity-60" />
                    <p>Select or upload a PDF to start.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="flex h-full min-h-0 w-full flex-col overflow-y-auto p-4">
            <div className="space-y-4 rounded-[var(--radius-press)] border border-[color:var(--outline)] bg-[var(--surface)] p-4 ">
                <div>
                    <h3 className="text-sm font-semibold text-[color:var(--foreground)]">
                        Compress PDF
                    </h3>
                    <p className="mt-1 text-xs text-[color:var(--muted)]">
                        Reduce file size with lossless structural compaction and multi-level optimization.
                    </p>
                </div>

                {/* Level selector */}
                <div className="space-y-2">
                    <label className="text-xs font-semibold text-[color:var(--foreground)] flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-[var(--foreground)]" />
                        Compression Level
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                        {(["low", "medium", "high"] as CompressionLevel[]).map((lvl) => (
                            <button
                                key={lvl}
                                type="button"
                                disabled={isProcessing}
                                onClick={() => setCompressionLevel(lvl)}
                                className={`flex flex-col items-center justify-center p-2 rounded-[var(--radius-press)] border text-center transition-all ${
                                    compressionLevel === lvl
                                        ? "border-[var(--ink)] bg-[var(--container)] ring-1 ring-[var(--ink)]"
                                        : "border-[color:var(--outline)] hover:border-[var(--ink)] bg-transparent"
                                }`}
                            >
                                <span className="text-xs font-bold capitalize text-[color:var(--foreground)]">
                                    {lvl}
                                </span>
                            </button>
                        ))}
                    </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-[var(--radius-press)] border border-[color:var(--outline)] p-3 bg-[color:var(--background)]/40">
                        <p className="text-xs text-[color:var(--muted)]">Original file size</p>
                        <p className="mt-1 text-lg font-bold text-[var(--error)]">{originalFormatted}</p>
                    </div>
                    <div className="rounded-[var(--radius-press)] border border-[color:var(--outline)] p-3 bg-[color:var(--background)]/40">
                        <p className="text-xs text-[color:var(--muted)]">Status</p>
                        <p className="mt-1 text-lg font-bold text-[var(--foreground)]">
                            {success ? "Optimized" : "Ready"}
                        </p>
                    </div>
                </div>

                {success && (
                    <div className="flex items-start gap-3 rounded-[var(--radius-press)] border border-[var(--success)] bg-[var(--success-subtle)] p-3 text-[var(--foreground)] ">
                        <ShieldCheck className="mt-0.5 shrink-0 text-[var(--success)]" size={16} />
                        <div>
                            <p className="text-xs font-semibold">Optimization complete!</p>
                            <p className="mt-0.5 text-[11px] text-[var(--foreground)] ">
                                {reductionInfo || "Loaded back into Studio."}
                            </p>
                        </div>
                    </div>
                )}

                <button
                    type="button"
                    onClick={handleCompression}
                    disabled={isProcessing}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-press)] bg-[var(--primary-container)] px-4 py-3 text-sm font-bold text-[var(--accent-foreground)] transition hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {isProcessing ? (
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--outline)] border-t-[var(--foreground)]" />
                    ) : null}
                    Optimize and Compress PDF
                </button>
            </div>
        </div>
    );
}
