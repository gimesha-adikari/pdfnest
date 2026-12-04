"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { uploadAndDownloadFile } from "@/lib/api";
import {handleClientError} from "@/lib/errorHandler";
import { useSharedTool } from "@/app/(site)/[toolId]/ClientToolLayout";
import PdfActionButton from "@/components/pdf/PdfActionButton";
import PdfFileInfo from "@/components/pdf/PdfFileInfo";
import { useAuth } from "@/context/AuthContext";
import { assertCloudProcessingAuthorized } from "@/lib/security/pdfInputPreparation";

interface PdfSimpleActionProps {
    title: string;
    description: string;
    icon: React.ReactNode;
    apiEndpoint: string;
    actionText: string;
    loadingText: string;
    successMessage: string;
}

export default function PdfSimpleAction({
                                            title,
                                            description,
                                            icon,
                                            apiEndpoint,
                                            actionText,
                                            loadingText,
                                            successMessage
                                        }: PdfSimpleActionProps) {
    const { requireAuth } = useAuth();
    const router = useRouter();
    const { toolId, file, setFile, setDownloadData } = useSharedTool();

    const [isProcessing, setIsProcessing] = useState(false);
    const [success, setSuccess] = useState(false);

    const handleProcess = async () => {
        requireAuth(async () => {
            if (!file) return;

            try {
                assertCloudProcessingAuthorized(file, toolId);
                setIsProcessing(true);
                setSuccess(false);

                const formData = new FormData();
                formData.append("file", file);

                const responseBlob = await uploadAndDownloadFile(apiEndpoint, formData, undefined, undefined, "pdf");

                const prefix = apiEndpoint.split('/').pop() || "processed";

                setDownloadData({
                    blob: responseBlob,
                    fileName: `${prefix}_${file.name}`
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
        <div className="space-y-6 animate-in fade-in w-full">
            <PdfFileInfo file={file} onClear={() => {
                setFile(null);
                setSuccess(false);
                router.push(`/${toolId}`);
            }} />

            {success && (
                <div className="flex items-start gap-3 rounded-[var(--radius-press)] border border-l-4 border-[var(--outline)] border-l-[var(--success)] bg-[var(--surface)] p-5 text-[var(--foreground)]">
                    <ShieldCheck className="mt-0.5 shrink-0 text-[var(--success)]" size={18} aria-hidden="true" />
                    <div>
                        <p className="text-[15px] font-semibold leading-[22px]">Processing Complete!</p>
                        <p className="mt-1 text-[13px] leading-[19px] text-[var(--muted)]">
                            {successMessage}
                        </p>
                    </div>
                </div>
            )}

            <PdfActionButton
                text={actionText}
                loadingText={loadingText}
                loading={isProcessing}
                disabled={isProcessing}
                onClick={handleProcess}
            />
        </div>
    );
}
