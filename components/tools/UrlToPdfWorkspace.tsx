"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Eye, Globe, Loader2, ShieldCheck, Sliders } from "lucide-react";
import { getBaseUrl, resolveDownloadUrl, uploadAndDownloadFile } from "@/lib/api";
import { notify } from "@/lib/notify";
import { useAuth } from "@/context/AuthContext";
import { useSharedTool } from "@/app/(site)/[toolId]/ClientToolLayout";
import PdfActionButton from "@/components/pdf/PdfActionButton";
import { PdfProgressTracker } from "@/components/pdf/PdfProgressTracker";
import PdfToolHero from "@/components/pdf/PdfToolHero";
import { useAsyncTask } from "@/hooks/useAsyncTask";
import { isPublicHttpUrl } from "@/lib/safeUrl";
import { markPdfInputPreparation } from "@/lib/security/pdfInputPreparation";

import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
export default function UrlToPdfWorkspace() {
    const { requireAuth } = useAuth();
    const router = useRouter();
    const { toolId, file, setFile, setDownloadData } = useSharedTool();

    const [url, setUrl] = useState("");
    const [isProcessing, setIsProcessing] = useState(false);
    const [isPreviewLoadingLocal, setIsPreviewLoadingLocal] = useState(false);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);
    const [finalBlob, setFinalBlob] = useState<Blob | null>(null);

    const [paperSize, setPaperSize] = useState("A4");
    const [margins, setMargins] = useState({ top: 0.0, bottom: 0.0, left: 0.0, right: 0.0 });

    useEffect(() => {
        if (file) {
            const ingestedUrl = (file as any).targetUrl;
            if (ingestedUrl && !url) {
                // eslint-disable-next-line react-hooks/set-state-in-effect
                setUrl(ingestedUrl);
            }
        } else {
            const placeholder = new File([], "placeholder.pdf", { type: "application/pdf" });
            markPdfInputPreparation(placeholder, {
                sourceProtected: false,
                bytesState: "plain",
                preparedOn: "device",
                processingMode: "cloud",
                cloudSubmissionInitiated: false,
                derivedFromProtectedInput: false,
                transferredFromTool: false,
            });
            setFile(placeholder);
        }
    }, [file, setFile, url]);

    const handleTaskComplete = async (downloadUrl: string) => {
        try {
            const response = await fetch(resolveDownloadUrl(downloadUrl), {
                credentials: "include",
            });
            if (!response.ok) throw new Error("Re-download framework pipeline error.");

            const pdfBlob = await response.blob();
            setFinalBlob(pdfBlob);

            let cleanName = "web_capture";
            try {
                if (url) {
                    const parsedDomain = new URL(url);
                    cleanName = parsedDomain.hostname.replace("www.", "") + "_layout";
                }
            } catch (_) {}

            setDownloadData({
                blob: pdfBlob,
                fileName: `${cleanName}.pdf`,
            });

            const previewFormData = new FormData();
            previewFormData.append("file", new File([pdfBlob], "web_snapshot.pdf", { type: "application/pdf" }));

            uploadAndDownloadFile("/api/conversion/preview/page", previewFormData)
                .then((imageBlob) => {
                    if (previewUrl) window.URL.revokeObjectURL(previewUrl);
                    setPreviewUrl(window.URL.createObjectURL(imageBlob));
                })
                .catch((err) => {
                    console.warn("Could not render the preview image for this capture:", err);
                });

            setSuccess(true);
            setIsPreviewLoadingLocal(false);
            router.push(`/${toolId}/download`);
        } catch (err) {
            console.error(err);
            notify("Failed to collect final generated binary asset stream from backend cluster nodes safely.", "error");
            setIsPreviewLoadingLocal(false);
        }
    };

    const {
        taskId,
        status: taskStatus,
        progress,
        error: taskError,
        isSubmitting,
        isCancelling,
        canRestart,
        submitTask,
        cancelTask,
        restartTask,
        resetTask,
        registerSubmission,
    } = useAsyncTask("url-to-pdf", handleTaskComplete);

    const isPreviewLoading = isPreviewLoadingLocal || isSubmitting || taskStatus === "PENDING" || taskStatus === "PROCESSING";

    const generateLiveWebPreview = useCallback(async () => {
        requireAuth(async () => {
            if (!url || taskStatus === "PENDING" || taskStatus === "PROCESSING" || isSubmitting) return;

            if (!isPublicHttpUrl(url)) {
                notify("Enter a public http:// or https:// address.", "error");
                return;
            }

            try {
                setIsPreviewLoadingLocal(true);
                setSuccess(false);

                const currentUrl = url;
                const currentPaperSize = paperSize;
                const currentMargins = { ...margins };

                const submitFn = async () => {
                    const formData = new FormData();
                    formData.append("url", currentUrl);
                    formData.append("paperSize", currentPaperSize);
                    formData.append("marginTop", currentMargins.top.toString());
                    formData.append("marginBottom", currentMargins.bottom.toString());
                    formData.append("marginLeft", currentMargins.left.toString());
                    formData.append("marginRight", currentMargins.right.toString());

                    const response = await fetch(`${getBaseUrl()}/api/conversion/html-to-pdf-async`, {
                        method: "POST",
                        body: formData,
                        credentials: "include",
                    });

                    if (!response.ok) throw new Error("Could not initialize remote HTML headless layout context instance nodes.");

                    const data = await response.json();
                    return data.taskId;
                };

                registerSubmission(submitFn);

                const formData = new FormData();
                formData.append("url", currentUrl);
                formData.append("paperSize", currentPaperSize);
                formData.append("marginTop", currentMargins.top.toString());
                formData.append("marginBottom", currentMargins.bottom.toString());
                formData.append("marginLeft", currentMargins.left.toString());
                formData.append("marginRight", currentMargins.right.toString());

                await submitTask("/api/conversion/html-to-pdf-async", formData, submitFn);
            } catch (err: any) {
                console.error(err);
                notify(err.message || "Could not generate target viewport snapshot preview.", "error");
            } finally {
                setIsPreviewLoadingLocal(false);
            }
        });
    }, [url, paperSize, margins, requireAuth, submitTask, registerSubmission, taskStatus, isSubmitting]);

    useEffect(() => {
        if (url && isPublicHttpUrl(url) && !taskId && !taskStatus) {
            const delayDebounceHook = setTimeout(() => {
                generateLiveWebPreview();
            }, 800);
            return () => clearTimeout(delayDebounceHook);
        }
    }, [url, paperSize, margins.top, margins.bottom, margins.left, margins.right, taskId, taskStatus, generateLiveWebPreview]);

    const handleFinalDownload = (e: React.FormEvent) => {
        e.preventDefault();
        if (!finalBlob || !url) return;

        setIsProcessing(true);
        let cleanName = "web_capture";
        try {
            const parsedDomain = new URL(url);
            cleanName = parsedDomain.hostname.replace("www.", "") + "_layout";
        } catch (_) {}

        setDownloadData({
            blob: finalBlob,
            fileName: `${cleanName}.pdf`
        });

        setSuccess(true);
        setIsProcessing(false);
        router.push(`/${toolId}/download`);
    };

    return (
        <>
            <PdfToolHero
                title="URL to PDF Converter"
                description="Capture and convert complex webpage viewport DOM documents into high-fidelity printable vector sheets with full real-time adjustments."
                icon={<Globe size={32} className="text-[var(--primary)]" />}
            />

            <div className="mx-auto max-w-7xl px-4 py-8 w-full">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    <div className="lg:col-span-5 space-y-6">
                        <div className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-6  space-y-5">
                            <h2 className="text-xs font-medium uppercase tracking-wider text-[var(--muted)]">1. Webpage Address Link</h2>
                            <div className="space-y-2">
                                <label className="text-xs font-medium text-[var(--muted)]">Target Web URL</label>
                                <div className="relative flex items-center">
                                    <Globe className="absolute left-4 text-[var(--muted)]" size={18} />
                                    <Input
                                        type="url"
                                        placeholder="https://example.com/portfolio"
                                        value={url}
                                        onChange={(e) => {
                                            setUrl(e.target.value);
                                            setSuccess(false);
                                        }}
                                    />
                                </div>
                            </div>
                        </div>

                        {url && url.startsWith("http") && (
                            <div className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-6  space-y-5 animate-in fade-in slide-in-from-bottom-3 duration-200">
                                <h2 className="text-xs font-medium uppercase tracking-wider text-[var(--muted)] flex items-center gap-2">
                                    <Sliders size={14} />
                                    <span>2. Format Printing Boundaries</span>
                                </h2>

                                <div className="space-y-2">
                                    <label className="text-xs font-medium text-[var(--muted)]">Target Sheet Dimensions</label>
                                    <Select value={paperSize} onChange={(e) => { setPaperSize(e.target.value); setSuccess(false); }}>
                                        <option value="A4">A4 HD Print Matrix Layout</option>
                                        <option value="letter">US Letter Format</option>
                                        <option value="legal">US Legal Scale</option>
                                    </Select>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-xs font-medium text-[var(--muted)]">Print Margins Overrides (Inches)</label>
                                    <div className="grid grid-cols-2 gap-2">
                                        <div className="flex items-center gap-2 border border-[var(--outline)] bg-[var(--background)] px-3 py-1.5 rounded-[var(--radius-press)]">
                                            <span className="text-[11px] uppercase font-semibold text-[var(--muted)] w-8">Top</span>
                                            <Input type="number" step="0.05" min="0" max="2" value={margins.top} onChange={(e) => { setMargins({ ...margins, top: parseFloat(e.target.value) || 0 }); setSuccess(false); }} />
                                        </div>
                                        <div className="flex items-center gap-2 border border-[var(--outline)] bg-[var(--background)] px-3 py-1.5 rounded-[var(--radius-press)]">
                                            <span className="text-[11px] uppercase font-semibold text-[var(--muted)] w-8">Bottom</span>
                                            <Input type="number" step="0.05" min="0" max="2" value={margins.bottom} onChange={(e) => { setMargins({ ...margins, bottom: parseFloat(e.target.value) || 0 }); setSuccess(false); }} />
                                        </div>
                                        <div className="flex items-center gap-2 border border-[var(--outline)] bg-[var(--background)] px-3 py-1.5 rounded-[var(--radius-press)]">
                                            <span className="text-[11px] uppercase font-semibold text-[var(--muted)] w-8">Left</span>
                                            <Input type="number" step="0.05" min="0" max="2" value={margins.left} onChange={(e) => { setMargins({ ...margins, left: parseFloat(e.target.value) || 0 }); setSuccess(false); }} />
                                        </div>
                                        <div className="flex items-center gap-2 border border-[var(--outline)] bg-[var(--background)] px-3 py-1.5 rounded-[var(--radius-press)]">
                                            <span className="text-[11px] uppercase font-semibold text-[var(--muted)] w-8">Right</span>
                                            <Input type="number" step="0.05" min="0" max="2" value={margins.right} onChange={(e) => { setMargins({ ...margins, right: parseFloat(e.target.value) || 0 }); setSuccess(false); }} />
                                        </div>
                                    </div>
                                </div>

                                {success && (
                                    <div className="rounded-[var(--radius-press)] border border-[var(--success)] bg-[var(--success-subtle)] p-4 text-[var(--foreground)] flex items-start gap-3">
                                        <ShieldCheck className="text-[var(--foreground)] mt-0.5 shrink-0" size={18} />
                                        <p className="text-xs font-semibold">Web capture output extracted successfully!</p>
                                    </div>
                                )}

                                <PdfActionButton
                                    text="Save Captured Webpage PDF"
                                    loadingText="Locking Vector Tracks..."
                                    loading={isProcessing}
                                    disabled={isProcessing || !finalBlob}
                                    onClick={handleFinalDownload}
                                />
                            </div>
                        )}
                    </div>

                    <div className="lg:col-span-7 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-6  space-y-4 w-full">
                        <h2 className="text-sm font-medium uppercase tracking-wider text-[var(--muted)] flex items-center gap-2">
                            <Eye size={16} />
                            <span>3. Real-Time Document Layout</span>
                        </h2>

                        <div className="relative w-full aspect-[3/4] rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] overflow-hidden flex items-center justify-center p-4">
                            {taskId || taskStatus ? (
                                <div className="absolute inset-0 bg-[var(--surface)]  z-10 flex flex-col items-center justify-center p-6">
                                    <PdfProgressTracker
                                        taskId={taskId}
                                        status={taskStatus || undefined}
                                        progress={progress}
                                        error={taskError}
                                        isCancelling={isCancelling}
                                        canRestart={canRestart}
                                        onCancel={cancelTask}
                                        onRestart={restartTask}
                                        onReupload={() => {
                                            resetTask();
                                            setUrl("");
                                        }}
                                        onComplete={handleTaskComplete}
                                    />
                                </div>
                            ) : isPreviewLoading ? (
                                <div className="absolute inset-0 bg-[var(--surface)]  z-10 flex flex-col items-center justify-center gap-3">
                                    <Loader2 className="animate-spin motion-reduce:animate-none text-[var(--primary)]" size={32} />
                                    <p className="text-xs font-semibold text-[var(--muted)] text-center max-w-xs px-4">Contacting remote address clusters...</p>
                                </div>
                            ) : null}

                            {previewUrl ? (
                                <div className="w-full h-full flex items-center justify-center overflow-auto  bg-[var(--container)] rounded-[var(--radius-press)] p-2">
                                    <img src={previewUrl} alt="Webpage Document Capture Preview" className="max-w-full max-h-full object-contain rounded-[var(--radius-press)] border border-[var(--outline)]/50  transition-transform duration-200" />
                                </div>
                            ) : (
                                <div className="text-center p-8 space-y-2">
                                    <Globe size={40} className="mx-auto text-[color:var(--border)] stroke-[1.5]" />
                                    <p className="text-xs font-medium text-[var(--muted)] max-w-xs mx-auto"> Staging workspace inactive. Input a valid link on the left to compile preview vectors. </p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
