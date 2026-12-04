"use client";

import { useState } from "react";
import { FileText, Loader2, ShieldCheck, CloudOff } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useBackendHealth } from "@/context/BackendHealthContext";
import { uploadAndDownloadFile } from "@/lib/api";
import { handleClientError} from "@/lib/errorHandler";
import { notify } from "@/lib/notify";
import { FileWithPassword } from "@/lib/types";
import type { StudioExportProps, StudioExportResult } from "./PdfExport";

function downloadBlob(blob: Blob, fileName: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}

export default function WordExport({ file, onExportedFile }: StudioExportProps) {
    const { requireAuth } = useAuth();
    const { isAvailable, status } = useBackendHealth();
    const isCloudOffline = !isAvailable;
    const isChecking = status === "unknown" || status === "checking";

    const [isProcessing, setIsProcessing] = useState(false);
    const [success, setSuccess] = useState(false);

    const handleExport = () => {
        if (isCloudOffline) {
            notify(isChecking ? "Checking service availability. Please wait before exporting Word." : "Word conversion requires cloud services, which are currently offline. Please use PDF Export instead.", "warning");
            return;
        }

        requireAuth(async () => {
            try {
                setIsProcessing(true);
                setSuccess(false);

                const formData = new FormData();
                formData.append("file", file);

                const typedFile = file as FileWithPassword;
                if (typedFile.originalPassword) {
                    formData.append("file_password", typedFile.originalPassword);
                }

                const responseBlob = await uploadAndDownloadFile(
                    "/api/conversion/pdf-to-word",
                    formData,
                    undefined,
                    undefined,
                    "non-pdf"
                );

                const result: StudioExportResult = {
                    blob: responseBlob,
                    fileName: file.name.replace(/\.pdf$/i, "") + ".docx",
                    mimeType:
                        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                };

                if (onExportedFile) {
                    await onExportedFile(result);
                } else {
                    downloadBlob(result.blob, result.fileName);
                }

                setSuccess(true);
                notify("Word export ready.","success");
            } catch (err) {
                if (err instanceof Error) {
                    if (err.message === "Network Error") {
                        notify("Unsupported file or network error","error");
                    } else {
                        console.error(err);
                        handleClientError(err);
                    }
                } else {
                    console.error(err);
                    handleClientError(err);
                }
            } finally {
                setIsProcessing(false);
            }
        });
    };

    return (
        <div className="space-y-4">
            <div className="flex items-start justify-between gap-3 rounded-[var(--radius-press)] border border-[var(--outline)] bg-(--background)/40 p-4">
                <div>
                    <p className="text-sm font-semibold text-[var(--foreground)]">
                        Word (.docx)
                    </p>
                    <p className="mt-1 text-xs text-muted">
                        Export the edited PDF as a Microsoft Word document.
                    </p>
                </div>
                <FileText size={32} className="text-[var(--foreground)]" />
            </div>

            {isCloudOffline && (
                <div className="flex items-start gap-2.5 rounded-[var(--radius-press)] border border-[var(--warning)] bg-[var(--warning-subtle)] p-3.5 text-xs text-[var(--foreground)] ">
                    <CloudOff size={16} className="text-[var(--warning-text)] mt-0.5 shrink-0" />
                    <div>
                        <p className="font-semibold">{isChecking ? "Checking service availability…" : "Cloud Conversion Unavailable"}</p>
                        <p className="mt-0.5 text-[11px] text-[var(--foreground)] ">
                            Word conversion requires server-side processing. You can switch to PDF format to export immediately on your device.
                        </p>
                    </div>
                </div>
            )}

            {success && (
                <div className="flex items-start gap-3 rounded-[var(--radius-press)] border border-[var(--success)] bg-[var(--success-subtle)] p-4 text-[var(--foreground)] ">
                    <ShieldCheck className="mt-0.5 shrink-0 text-[var(--success)]" size={18} />
                    <div>
                        <p className="text-sm font-semibold">Word export complete!</p>
                        <p className="mt-1 text-xs text-[var(--foreground)] ">
                            The converted Word file is ready.
                        </p>
                    </div>
                </div>
            )}

            <button
                type="button"
                onClick={handleExport}
                disabled={isProcessing || isCloudOffline}
                className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-press)] bg-[var(--primary-container)] px-4 py-3 text-sm font-bold text-[var(--accent-foreground)] transition hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
            >
                {isProcessing ? <Loader2 size={16} className="animate-spin" /> : isCloudOffline ? <CloudOff size={16} /> : <FileText size={16} />}
                {isProcessing ? "Exporting..." : isChecking ? "Checking service availability…" : isCloudOffline ? "Word Export Offline (Use PDF Export)" : "Export Word (.docx)"}
            </button>
        </div>
    );
}
