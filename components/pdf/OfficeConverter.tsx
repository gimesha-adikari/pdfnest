"use client";

import {useMemo, useState} from "react";
import {useRouter} from "next/navigation";
import {FileText, Loader2, ShieldCheck} from "lucide-react";
import {uploadAndDownloadFile} from "@/lib/api";
import {getFriendlyErrorMessage, handleClientError} from "@/lib/errorHandler";
import { useSharedTool } from "@/app/(site)/[toolId]/ClientToolLayout";
import PdfActionButton from "@/components/pdf/PdfActionButton";
import PdfFileInfo from "@/components/pdf/PdfFileInfo";
import {notify} from "@/lib/notify";
import {FileWithPassword} from "@/lib/types";
import {useAuth} from "@/context/AuthContext";
import {useBackendHealth} from "@/context/BackendHealthContext";
import BackendUnavailableNotice from "@/components/pdf/BackendUnavailableNotice";
import { assertCloudProcessingAuthorized } from "@/lib/security/pdfInputPreparation";

interface OfficeConverterProps {
    targetFormat: "docx" | "xlsx" | "pptx";
    title: string;
    description: string;
    icon: React.ReactNode;
}

function formatMB(bytes: number) {
    return (bytes / 1024 / 1024).toFixed(2);
}

export default function OfficeConverter({targetFormat, title, description, icon}: OfficeConverterProps) {
    const {requireAuth} = useAuth();
    const {status} = useBackendHealth();
    const router = useRouter();
    const {toolId, file, setFile, setDownloadData} = useSharedTool();

    const [isProcessing, setIsProcessing] = useState(false);
    const [success, setSuccess] = useState(false);

    const isOffline = status === "offline";

    const fileExtractedSize = useMemo(() => {
        if (!file) return "0.00";
        return formatMB(file.size);
    }, [file]);

    const formatLabel = useMemo(() => {
        if (targetFormat === "docx") return "Word (.docx)";
        if (targetFormat === "xlsx") return "Excel (.xlsx)";
        return "PowerPoint (.pptx)";
    }, [targetFormat]);

    const apiEndpoint = useMemo(() => {
        const type = targetFormat === "docx" ? "word" : targetFormat === "xlsx" ? "excel" : "powerpoint";
        return `/api/conversion/pdf-to-${type}`;
    }, [targetFormat]);

    const handleConversion = async () => {
        requireAuth(async () => {
            if (!file) return;

            try {
                assertCloudProcessingAuthorized(file, toolId);
                setIsProcessing(true);
                setSuccess(false);

                const formData = new FormData();
                formData.append("file", file);

                const typedFile = file as FileWithPassword;
                if (typedFile.originalPassword) {
                    formData.append("file_password", typedFile.originalPassword);
                }

                const responseBlob = await uploadAndDownloadFile(apiEndpoint, formData, undefined, undefined, "non-pdf");

                const baseName = file.name.replace(/\.pdf$/i, "");

                setDownloadData({
                    blob: responseBlob,
                    fileName: `${baseName}.${targetFormat}`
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
        <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-8 w-full animate-in fade-in">
            <div className="lg:col-span-5 space-y-6">
                <PdfFileInfo file={file} onClear={() => {
                    setFile(null);
                    setSuccess(false);
                    router.push(`/${toolId}`);
                }}/>

                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-[var(--radius-press)] border border-[var(--outline)] p-4 bg-transparent">
                        <p className="text-sm text-[var(--muted)]">Source document weight</p>
                        <p className="mt-1 font-display text-[32px] font-medium leading-[38px] tabular-nums">{fileExtractedSize} MB</p>
                    </div>
                    <div className="rounded-[var(--radius-press)] border border-[var(--outline)] p-4 bg-transparent">
                        <p className="text-sm text-[var(--muted)]">Target office syntax</p>
                        <p className="mt-1 text-md font-semibold text-[var(--primary)]">{formatLabel}</p>
                    </div>
                </div>

                {isOffline && (
                    <BackendUnavailableNotice toolName={`PDF to ${formatLabel}`} />
                )}

                {success && (
                    <div
                        className="rounded-[var(--radius-press)] border border-[var(--success)] bg-[var(--success-subtle)] p-5 text-[var(--foreground)] flex items-start gap-3 animate-in fade-in duration-200">
                        <ShieldCheck className="text-[var(--foreground)] mt-0.5 shrink-0" size={18}/>
                        <div>
                            <p className="text-sm font-semibold">Conversion pipeline success!</p>
                            <p className="text-xs mt-1 text-[var(--foreground)]">
                                The typography coordinate grids were mapped safely and transformed to native elements.
                            </p>
                        </div>
                    </div>
                )}

                <PdfActionButton
                    text={`Convert PDF to ${targetFormat.toUpperCase()}`}
                    loadingText="Deconstructing Layout Matrices..."
                    loading={isProcessing}
                    disabled={isProcessing || isOffline}
                    onClick={handleConversion}
                />
            </div>

            <div
                className="lg:col-span-7 flex flex-col items-center justify-center bg-(--background)/30 border
                border-[var(--outline)] rounded-[var(--radius-press)] p-8 text-center min-h-65 relative overflow-hidden">
                {isProcessing ? (
                    <div
                        className="space-y-3 flex flex-col items-center justify-center text-[var(--muted)] motion-safe:animate-pulse">
                        <Loader2 className="animate-spin motion-reduce:animate-none text-[var(--primary)] mb-1" size={32}/>
                        <p className="text-sm font-semibold text-foreground">Invoking Formatting
                            Subprocesses...</p>
                        <p className="text-xs max-w-xs mx-auto">Rebuilding paragraphs, calculating grid bounds, and
                            compiling structural object tracks.</p>
                    </div>
                ) : (
                    <div className="space-y-4 text-[var(--muted)] flex flex-col items-center">
                        <div className="p-4 rounded-[var(--radius-press)] bg-[var(--container)] text-[var(--foreground)]">
                            <FileText size={32}/>
                        </div>
                        <div>
                            <h4 className="text-md font-medium text-foreground">Ready for Extraction
                                Pipeline</h4>
                            <p className="text-xs mt-1 max-w-sm mx-auto">
                                Executing this module maps visual tables and multi-font flow channels safely into native
                                workspace element attributes.
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
