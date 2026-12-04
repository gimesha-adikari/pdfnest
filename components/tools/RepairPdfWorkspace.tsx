"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Wrench, ShieldCheck, CheckCircle2 } from "lucide-react";
import { getFriendlyErrorMessage } from "@/lib/errorHandler";
import { notify } from "@/lib/notify";
import { useAuth } from "@/context/AuthContext";
import { useSharedTool } from "@/app/(site)/[toolId]/ClientToolLayout";
import PdfFileInfo from "@/components/pdf/PdfFileInfo";
import PdfActionButton from "@/components/pdf/PdfActionButton";
import PdfToolHero from "@/components/pdf/PdfToolHero";
import { ExecutionManager } from "@/lib/execution/ExecutionManager";
import { ProcessingModeSelector } from "@/components/shared/ProcessingModeSelector";
import type { ProcessingMode } from "@/lib/execution/types";
import { getInitialProcessingMode } from "@/lib/security/pdfInputPreparation";

export default function RepairPdfWorkspace() {
    const { requireAuth } = useAuth();
    const router = useRouter();
    const { toolId, file, setFile, setDownloadData } = useSharedTool();

    const [isProcessing, setIsProcessing] = useState(false);
    const [success, setSuccess] = useState(false);
    const [processingMode, setProcessingMode] = useState<ProcessingMode>(() => getInitialProcessingMode(file));

    const handleRepairDocument = async () => {
        setDownloadData(null);
        requireAuth(async () => {
            if (!file) return;

            try {
                setIsProcessing(true);
                setSuccess(false);

                const result = await ExecutionManager.run({
                    tool: "repair",
                    files: [file],
                    mode: processingMode,
                    password: (file as any).originalPassword,
                });

                setDownloadData({
                    blob: result.blob,
                    fileName: result.fileName,
                });

                setSuccess(true);
                router.push(`/${toolId}/download`);
            } catch (err: any) {
                notify(getFriendlyErrorMessage(err) || "Failed to repair document structure.", "error");
            } finally {
                setIsProcessing(false);
            }
        });
    };

    if (!file) return null;

    return (
        <div className="space-y-6 animate-in fade-in w-full max-w-4xl mx-auto">
            <PdfToolHero
                title="Repair Corrupt PDF"
                description="Rebuild broken dictionary trees, reconstruct xref tables, and fix damaged PDF files so they can be opened cleanly."
                icon={<Wrench size={32} className="text-[var(--foreground)]" />}
            />

            <div className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-6 md:p-8  space-y-6">
                <PdfFileInfo
                    file={file}
                    onClear={() => {
                        setFile(null);
                        setSuccess(false);
                        router.push(`/${toolId}`);
                    }}
                />

                <div className="border-t border-[var(--outline)] pt-6 space-y-4">
                    <h3 className="text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
                        Execution Mode Settings
                    </h3>
                    <ProcessingModeSelector
                        mode={processingMode}
                        onChange={setProcessingMode}
                        disabled={isProcessing}
                    />
                </div>

                {success && (
                    <div className="rounded-[var(--radius-press)] border border-[var(--success)] bg-[var(--success-subtle)] p-5 text-[var(--foreground)] flex items-start gap-3">
                        <CheckCircle2 className="text-[var(--foreground)] mt-0.5 shrink-0" size={18} />
                        <div>
                            <p className="text-sm font-semibold">Document Structure Repaired!</p>
                            <p className="text-xs mt-1 text-[var(--foreground)]">
                                All cross-reference tables and dictionary tree layouts have been successfully rewritten.
                            </p>
                        </div>
                    </div>
                )}

                <PdfActionButton
                    text="Repair PDF Document"
                    loadingText="Rebuilding xref tables..."
                    loading={isProcessing}
                    disabled={isProcessing}
                    onClick={handleRepairDocument}
                />
            </div>
        </div>
    );
}