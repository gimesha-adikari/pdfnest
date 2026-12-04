"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { FileText, ShieldCheck } from "lucide-react";
import { uploadAndDownloadFile } from "@/lib/api";
import {getFriendlyErrorMessage, handleClientError} from "@/lib/errorHandler";
import { notify } from "@/lib/notify";
import { useAuth } from "@/context/AuthContext";
import { useSharedTool } from "@/app/(site)/[toolId]/ClientToolLayout";
import PdfFileInfo from "@/components/pdf/PdfFileInfo";
import PdfActionButton from "@/components/pdf/PdfActionButton";
import PdfToolHero from "@/components/pdf/PdfToolHero";

function formatMB(bytes: number) {
    return (bytes / 1024 / 1024).toFixed(2);
}

export default function WordToPdfWorkspace() {
    const { requireAuth } = useAuth();
    const router = useRouter();
    const { toolId, file, setFile, setDownloadData } = useSharedTool();

    const [isProcessing, setIsProcessing] = useState(false);
    const [success, setSuccess] = useState(false);

    useEffect(() => {
        if (!file) {
            setSuccess(false);
        }
    }, [file]);

    const fileExtractedSize = useMemo(() => {
        if (!file) return "0.00";
        return formatMB(file.size);
    }, [file]);

    const handleConversionProcessing = async () => {
        requireAuth(async () => {
            if (!file) return;

            try {
                setIsProcessing(true);
                setSuccess(false);

                const formData = new FormData();
                formData.append("file", file);

                const responseBlob = await uploadAndDownloadFile(
                    "/api/conversion/word-to-pdf",
                    formData
                );

                setDownloadData({
                    blob: responseBlob,
                    fileName: `${file.name.replace(/\.(doc|docx)$/i, "")}.pdf`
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
                title="Convert Word to PDF"
                description="Transform Microsoft Word templates (.docx) into exact standardized document formats instantly."
                icon={<FileText size={32} className="text-[var(--foreground)]" />}
            />

            <div className="mt-12 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-8  w-full max-w-4xl mx-auto">
                <div className="space-y-6">
                    <PdfFileInfo file={file} onClear={() => {
                        setFile(null);
                        router.push(`/${toolId}`);
                    }} />

                    <div className="rounded-[var(--radius-press)] border border-[var(--outline)] p-5 bg-[var(--background)] flex items-center gap-4">
                        <div className="p-3 bg-[var(--info-subtle)] text-[var(--foreground)] rounded-[var(--radius-press)]">
                            <FileText size={24} />
                        </div>
                        <div>
                            <h3 className="text-sm font-medium text-[var(--foreground)]">Format Conversion Staging Area</h3>
                            <p className="text-xs text-[var(--muted)] mt-0.5">Your office file will be compiled securely into a sanitized vector document on our backend container nodes.</p>
                        </div>
                    </div>

                    <div className="rounded-[var(--radius-press)] border border-[var(--outline)] p-4 bg-transparent">
                        <p className="text-sm text-[var(--muted)]">Source document template payload footprint</p>
                        <p className="mt-1 font-display text-[32px] font-medium leading-[38px] tabular-nums text-[var(--foreground)]">{fileExtractedSize} MB</p>
                    </div>

                    {success && (
                        <div className="rounded-[var(--radius-press)] border border-[var(--success)] bg-[var(--success-subtle)] p-5 text-[var(--foreground)] flex items-start gap-3">
                            <ShieldCheck className="text-[var(--foreground)] mt-0.5 shrink-0" size={18} />
                            <div>
                                <p className="text-sm font-semibold">Document schema generation complete!</p>
                                <p className="text-xs mt-1 text-[var(--foreground)]">
                                    The Word text components and visual layouts have been bound and rendered into a unified layout structure successfully.
                                </p>
                            </div>
                        </div>
                    )}

                    <PdfActionButton
                        text="Convert to PDF Format"
                        loadingText="Rendering Document Geometry Layers..."
                        loading={isProcessing}
                        disabled={isProcessing}
                        onClick={handleConversionProcessing}
                    />
                </div>
            </div>
        </>
    );
}