"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
    ShieldCheck,
    Loader2,
    RefreshCw,
    Cpu,
    Languages,
    ChevronDown,
    Check,
    AlertTriangle,
    Lock,
} from "lucide-react";
import { resolveDownloadUrl, uploadAndDownloadFile } from "@/lib/api";
import { handleClientError } from "@/lib/errorHandler";
import { notify } from "@/lib/notify";
import { useAuth } from "@/context/AuthContext";
import { useBackendHealth } from "@/context/BackendHealthContext";
import { useSharedTool } from "@/app/(site)/[toolId]/ClientToolLayout";
import PdfFileInfo from "@/components/pdf/PdfFileInfo";
import PdfActionButton from "@/components/pdf/PdfActionButton";
import { PdfProgressTracker } from "@/components/pdf/PdfProgressTracker";
import PdfToolHero from "@/components/pdf/PdfToolHero";
import { getOCRLanguages, type OCRLanguage } from "@/lib/ocr";
import { useAsyncTask } from "@/hooks/useAsyncTask";
import { ExecutionManager } from "@/lib/execution/ExecutionManager";
import { guardWorkerCapabilitySubmission, isWorkerCapabilityAvailable } from "@/lib/health/workerAvailability";
import { ProcessingModeSelector } from "@/components/shared/ProcessingModeSelector";
import { ProcessingMode } from "@/lib/execution/types";
import {
    assertCloudProcessingAuthorized,
    authorizeCloudProcessing,
    getInitialProcessingMode,
    hasCloudSubmissionInitiated,
    isCloudProcessingAuthorized,
    requiresCloudProcessingAuthorization,
} from "@/lib/security/pdfInputPreparation";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
const AUTO_LANGUAGE: OCRLanguage = { code: "auto", name: "Auto detect" };

export default function PdfToTextWorkspace() {
    const { requireAuth } = useAuth();
    const {
        isAvailable: backendAvailable,
        status: backendStatus,
        workerReadiness,
        workerCapabilities,
        checkHealth,
        checkWorkerHealth,
    } = useBackendHealth();
    const router = useRouter();
    const { toolId, file, setFile, setDownloadData } = useSharedTool();
    const cloudSubmissionInitiated = hasCloudSubmissionInitiated(file);

    const [isProcessingLocal, setIsProcessingLocal] = useState(false);
    const [localProgress, setLocalProgress] = useState(0);
    const [isLocalCancelling, setIsLocalCancelling] = useState(false);
    const [localStatus, setLocalStatus] = useState<string | null>(null);
    const localAbortControllerRef = useRef<AbortController | null>(null);
    const [success, setSuccess] = useState(false);
    const [processingMode, setProcessingMode] = useState<ProcessingMode>(() => getInitialProcessingMode(file));
    const [deviceOcrWarning, setDeviceOcrWarning] = useState<string | null>(null);
    const [cloudConsentFile, setCloudConsentFile] = useState<File | null>(null);
    const [cloudOcrUnavailable, setCloudOcrUnavailable] = useState(false);
    const canUseCloudOcr = backendAvailable && isWorkerCapabilityAvailable("ocr", workerReadiness, workerCapabilities);
    const isCheckingCloudOcr = backendStatus === "checking" || workerReadiness === "checking";
    const cloudOcrAvailabilityRef = useRef({ backendAvailable, workerReadiness, workerCapabilities, processingMode });
    useLayoutEffect(() => {
        cloudOcrAvailabilityRef.current = { backendAvailable, workerReadiness, workerCapabilities, processingMode };
    }, [backendAvailable, workerReadiness, workerCapabilities, processingMode]);

    const canSubmitCloudOcrNow = () => {
        const current = cloudOcrAvailabilityRef.current;
        return current.processingMode !== "device" && current.backendAvailable &&
            isWorkerCapabilityAvailable("ocr", current.workerReadiness, current.workerCapabilities);
    };

    const cloudOcrPreflight = () => {
        const available = canSubmitCloudOcrNow();
        if (!available) setCloudOcrUnavailable(true);
        return available;
    };

    const [languages, setLanguages] = useState<OCRLanguage[]>([
        AUTO_LANGUAGE,
        { code: "eng", name: "English" },
    ]);
    const [defaultLang, setDefaultLang] = useState("auto");
    const [lang, setLang] = useState("auto");
    const [isLoadingLanguages, setIsLoadingLanguages] = useState(true);
    const [isLanguageOpen, setIsLanguageOpen] = useState(false);
    const [languageSearch, setLanguageSearch] = useState("");

    const languagePickerRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        return () => {
            if (localAbortControllerRef.current) {
                localAbortControllerRef.current.abort();
                localAbortControllerRef.current = null;
            }
        };
    }, []);

    useEffect(() => {
        let cancelled = false;

        (async () => {
            try {
                setIsLoadingLanguages(true);
                const data = await getOCRLanguages();

                if (cancelled) return;

                const nextLanguages = data.languages?.length
                    ? data.languages
                    : [{ code: "eng", name: "English" }];

                const nextLanguagesWithAuto = [
                    AUTO_LANGUAGE,
                    ...nextLanguages.filter((item) => item.code !== "auto"),
                ];

                setLanguages(nextLanguagesWithAuto);
                setDefaultLang("auto");
                setLang("auto");
            } catch (err) {
                // Expected when offline; gracefully fall back to default languages
                if (!cancelled) {
                    setLanguages([
                        AUTO_LANGUAGE,
                        { code: "eng", name: "English" },
                    ]);
                    setDefaultLang("auto");
                    setLang("auto");
                }
            } finally {
                if (!cancelled) setIsLoadingLanguages(false);
            }
        })();

        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        const onMouseDown = (event: MouseEvent) => {
            if (!languagePickerRef.current) return;
            if (!languagePickerRef.current.contains(event.target as Node)) {
                setIsLanguageOpen(false);
                setLanguageSearch("");
            }
        };

        document.addEventListener("mousedown", onMouseDown);
        return () => document.removeEventListener("mousedown", onMouseDown);
    }, []);

    const selectedLanguage = useMemo(() => {
        return (
            languages.find((item) => item.code === lang) ?? {
                code: lang,
                name: lang,
            }
        );
    }, [lang, languages]);

    const filteredLanguages = useMemo(() => {
        const q = languageSearch.trim().toLowerCase();
        if (!q) return languages;

        return languages.filter(
            (item) =>
                item.name.toLowerCase().includes(q) ||
                item.code.toLowerCase().includes(q)
        );
    }, [languageSearch, languages]);

    const handleTaskComplete = async (downloadUrl: string) => {
        try {
            // The durable task contract may return either a backend-relative
            // path or the absolute authenticated download URL built by
            // useAsyncTask. Do not concatenate the base twice.
            const response = await fetch(resolveDownloadUrl(downloadUrl), {
                credentials: "include",
            });
            if (!response.ok) {
                throw new Error("Could not download compiled plaintext payload.");
            }

            const responseBlob = await response.blob();
            const txtDownloadName = `${file?.name.replace(/\.pdf$/i, "")}-extracted-text.txt`;

            setDownloadData({
                blob: responseBlob,
                fileName: txtDownloadName,
            });

            setSuccess(true);
            setIsProcessingLocal(false);
            router.push(`/${toolId}/download`);
        } catch (err) {
            console.error(err);
            notify("Failed to cache processed plain text asset locally.", "error");
            setIsProcessingLocal(false);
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
    } = useAsyncTask("pdf-to-text", handleTaskComplete);

    const isProcessing = isProcessingLocal || isSubmitting || taskStatus === "PENDING" || taskStatus === "PROCESSING";

    const triggerCloudOcrTask = async (targetFile: File, password?: string, selectedLang: string = "eng") => {
        if (!cloudOcrPreflight()) return;
        setCloudOcrUnavailable(false);

        const submitFn = async () => {
            const formData = new FormData();
            formData.append("file", targetFile);

            if (password) {
                formData.append("file_password", password);
            }

            formData.append("lang", selectedLang);

            const responseBlob = await uploadAndDownloadFile(
                "/api/ocr/extract-text-async",
                formData,
                undefined,
                undefined,
                "non-pdf"
            );

            const jsonText = await responseBlob.text();
            const data = JSON.parse(jsonText);

            if (data.taskId) {
                return data.taskId;
            } else {
                throw new Error(data.error || "Failed to acquire task queue tracker.");
            }
        };

        const guardedSubmitFn = guardWorkerCapabilitySubmission(
            canSubmitCloudOcrNow,
            submitFn,
            () => setCloudOcrUnavailable(true),
        );

        registerSubmission(guardedSubmitFn);

        const formData = new FormData();
        formData.append("file", targetFile);
        if (password) {
            formData.append("file_password", password);
        }
        formData.append("lang", selectedLang);

        await submitTask("/api/ocr/extract-text-async", formData, guardedSubmitFn, cloudOcrPreflight);
    };

    const handleCancelLocal = () => {
        if (localAbortControllerRef.current) {
            setIsLocalCancelling(true);
            localAbortControllerRef.current.abort();
            localAbortControllerRef.current = null;
            setIsProcessingLocal(false);
            setLocalStatus("CANCELLED");
        }
    };

    const handleClearOrReset = () => {
        if (localAbortControllerRef.current) {
            localAbortControllerRef.current.abort();
            localAbortControllerRef.current = null;
        }
        resetTask();
        setIsProcessingLocal(false);
        setIsLocalCancelling(false);
        setLocalStatus(null);
        setLocalProgress(0);
        setFile(null);
        setSuccess(false);
        setDeviceOcrWarning(null);
        setCloudOcrUnavailable(false);
        router.push(`/${toolId}`);
    };

    const handleTextExtraction = async () => {
        const processingToolId = toolId || "pdf-to-text";
        if (
            file &&
            processingMode === "cloud" &&
            requiresCloudProcessingAuthorization(file) &&
            !isCloudProcessingAuthorized(file, processingToolId)
        ) {
            setCloudConsentFile(file);
            return;
        }

        requireAuth(async () => {
            if (!file) return;

            const controller = new AbortController();
            localAbortControllerRef.current = controller;

            try {
                setIsProcessingLocal(true);
                setIsLocalCancelling(false);
                setLocalStatus("PROCESSING");
                setLocalProgress(0);
                setSuccess(false);
                setDeviceOcrWarning(null);

                const targetFile = file;
                const password = (file as any).originalPassword;
                const selectedLang = lang.trim() || defaultLang || "auto";

                // Explicit Cloud Mode: Directly initiate the cloud OCR task
                if (processingMode === "cloud") {
                    setIsProcessingLocal(false);
                    setLocalStatus(null);
                    assertCloudProcessingAuthorized(targetFile, processingToolId);
                    await triggerCloudOcrTask(targetFile, password, selectedLang);
                    return;
                }

                // Auto or Device mode: Attempt local extraction via ExecutionManager
                try {
                    const result = await ExecutionManager.run({
                        tool: "pdf_to_text",
                        files: [targetFile],
                        params: { lang: selectedLang, mode: processingMode },
                        mode: processingMode,
                        password,
                        allowFallback: false,
                        signal: controller.signal,
                        onProgress: (pct) => {
                            if (!controller.signal.aborted) {
                                setLocalProgress(pct);
                            }
                        },
                    });

                    if (controller.signal.aborted) {
                        return;
                    }

                    // Check if result has scanned pages warning in Device mode
                    const hasScanned = (result.blob as any)?.hasScannedPages;
                    if (hasScanned && processingMode === "device") {
                        const scannedPages = (result.blob as any)?.scannedPages || [];
                        setDeviceOcrWarning(
                            `Device Mode: ${scannedPages.length} image-only page(s) contain no selectable text layer. Full OCR character extraction requires Cloud processing.`
                        );
                    }

                    const txtDownloadName = `${targetFile.name.replace(/\.pdf$/i, "")}-extracted-text.txt`;
                    setDownloadData({
                        blob: result.blob,
                        fileName: txtDownloadName,
                    });

                    setSuccess(true);
                    setLocalStatus("COMPLETED");
                    setLocalProgress(100);
                    router.push(`/${toolId}/download`);
                } catch (clientErr: any) {
                    if (
                        controller.signal.aborted ||
                        clientErr?.code === "USER_CANCELLATION" ||
                        clientErr?.name === "AbortError"
                    ) {
                        setLocalStatus("CANCELLED");
                        return;
                    }

                    // In Auto mode, if local extraction detected scanned pages requiring OCR, fall back to Cloud OCR task
                    if (processingMode === "auto" && clientErr?.code === "UNSUPPORTED_CLIENT_OP") {
                        setIsProcessingLocal(false);
                        setLocalStatus(null);
                        await triggerCloudOcrTask(targetFile, password, selectedLang);
                        return;
                    }
                    throw clientErr;
                }
            } catch (err: any) {
                if (
                    controller.signal.aborted ||
                    err?.code === "USER_CANCELLATION" ||
                    err?.name === "AbortError"
                ) {
                    setLocalStatus("CANCELLED");
                    return;
                }
                console.error(err);
                handleClientError(err);
            } finally {
                localAbortControllerRef.current = null;
                setIsProcessingLocal(false);
                setIsLocalCancelling(false);
            }
        });
    };

    const authorizeCloudTextExtraction = () => {
        if (!file || cloudConsentFile !== file) return;
        if (!canUseCloudOcr) {
            setCloudOcrUnavailable(true);
            setCloudConsentFile(null);
            return;
        }
        authorizeCloudProcessing(file, toolId || "pdf-to-text");
        setCloudConsentFile(null);
        void handleTextExtraction();
    };

    if (!file) return null;

    return (
        <>
            <PdfToolHero
                title="PDF to Text & OCR Extractor"
                description="Extract native vector text layers directly on this device or convert scanned image-only PDF pages into searchable plain text."
            />

            {cloudConsentFile === file && (
                <section role="dialog" aria-labelledby="cloud-ocr-consent-title" className="mx-auto mt-6 max-w-xl rounded-[var(--radius-press)] border border-[var(--warning)] bg-[var(--warning-subtle)] p-6 text-center">
                    <h2 id="cloud-ocr-consent-title" className="font-display text-[22px] leading-7 tracking-[-0.25px] font-medium text-[var(--foreground)]">Authorize Cloud text extraction</h2>
                    <p className="mt-3 text-sm text-[var(--muted)]">This text extraction request will send the current PDF and any associated password to Platen Cloud. Permission to unlock the PDF in Cloud does not authorize this separate OCR request.</p>
                    <div className="mt-5 flex justify-center gap-3">
                        <Button variant="ghost" size="sm" type="button" onClick={() => setCloudConsentFile(null)}>Cancel</Button>
                        <Button variant="ghost" size="sm" type="button" onClick={authorizeCloudTextExtraction} disabled={!canUseCloudOcr}>Authorize and extract text</Button>
                    </div>
                </section>
            )}

            <div className="mt-12 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-8  w-full">
                <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-8">
                    <div className="lg:col-span-5 space-y-6">
                        <PdfFileInfo
                            file={file}
                            onClear={handleClearOrReset}
                        />

                        {/* Processing Mode Selector */}
                        <div className="space-y-3">
                            <ProcessingModeSelector
                                mode={processingMode}
                                onChange={(m) => {
                                    setProcessingMode(m);
                                    if (m !== "cloud") setCloudConsentFile(null);
                                    setDeviceOcrWarning(null);
                                    setCloudOcrUnavailable(false);
                                }}
                                disabled={isProcessing}
                            />
                            {((processingMode === "cloud" && !canUseCloudOcr) || (cloudOcrUnavailable && !canUseCloudOcr)) && (
                                <div role="status" aria-live="polite" className="rounded-[var(--radius-press)] border border-[var(--warning)] bg-[var(--warning-subtle)] p-3 text-xs text-[var(--muted)]">
                                    <p>{isCheckingCloudOcr
                                        ? "Checking Cloud OCR availability…"
                                        : "Cloud OCR is temporarily unavailable or could not be confirmed. Device text extraction remains available."}</p>
                                    <Button variant="secondary" size="sm"
                                        type="button"
                                        onClick={async () => {
                                            await checkHealth(true);
                                            await checkWorkerHealth(true);
                                        }}
                                        disabled={isCheckingCloudOcr}
                                    >
                                        {isCheckingCloudOcr ? "Checking…" : "Check Cloud OCR availability"}
                                    </Button>
                                </div>
                            )}

                            <div className="flex items-center gap-2 text-xs text-[var(--muted)] px-1">
                                <Lock size={12} className="text-[var(--foreground)] shrink-0" />
                                <span>
                                    {cloudSubmissionInitiated
                                        ? "A Cloud request was started for this input. File delivery may have occurred, and changing modes cannot recall the request."
                                        : processingMode === "cloud"
                                            ? "Cloud Mode: Full document and scanned pages processed via server-side OCR engine."
                                            : processingMode === "device"
                                                ? "Device mode extracts the text layer in your browser when the local engine supports it."
                                                : "Auto uses local text extraction when eligible and may use Cloud OCR for scanned pages."}
                                </span>
                            </div>
                        </div>

                        {/* OCR Language Selector (Relevant for Cloud / Scanned Fallback) */}
                        <div className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-4">
                            <div className="flex items-center gap-2 mb-3 text-[var(--foreground)]">
                                <Languages size={14} className="text-[var(--primary)]" />
                                <h4 className="text-sm font-medium">OCR language (for scanned pages)</h4>
                            </div>

                            <div ref={languagePickerRef} className="relative">
                                <Button variant="secondary" size="sm"
                                    type="button"
                                    onClick={() => {
                                        setIsLanguageOpen((prev) => !prev);
                                        setLanguageSearch("");
                                    }}
                                    aria-expanded={isLanguageOpen}
                                    aria-haspopup="listbox"
                                >
                                    <div className="min-w-0">
                                        <div className="truncate font-semibold">
                                            {selectedLanguage.name}
                                        </div>
                                        <div className="truncate text-[11px] text-[var(--muted)]">
                                            {selectedLanguage.code}
                                        </div>
                                    </div>
                                    <ChevronDown
                                        size={16}
                                        className={`shrink-0 transition ${isLanguageOpen ? "rotate-180" : ""}`}
                                    />
                                </Button>

                                {isLanguageOpen && (
                                    <div className="absolute left-0 top-[calc(100%+8px)] z-50 w-full rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] ">
                                        <div className="border-b border-[var(--outline)] p-3">
                                            <div className="relative">
                                                <Input
                                                    value={languageSearch}
                                                    onChange={(e) => setLanguageSearch(e.target.value)}
                                                    placeholder="Search language..."
                                                    autoComplete="off"
                                                />
                                            </div>
                                        </div>

                                        <div className="max-h-72 overflow-y-auto p-2">
                                            {isLoadingLanguages ? (
                                                <div className="px-3 py-4 text-sm text-[var(--muted)]">
                                                    Loading languages...
                                                </div>
                                            ) : filteredLanguages.length === 0 ? (
                                                <div className="px-3 py-4 text-sm text-[var(--muted)]">
                                                    No languages match your search.
                                                </div>
                                            ) : (
                                                filteredLanguages.map((item) => {
                                                    const active = item.code === lang;

                                                    return (
                                                        <button
                                                            key={item.code}
                                                            type="button"
                                                            onClick={() => {
                                                                setLang(item.code);
                                                                setIsLanguageOpen(false);
                                                                setLanguageSearch("");
                                                            }}
                                                            className={`flex w-full items-center justify-between gap-3 rounded-[var(--radius-press)] px-3 py-2 text-left transition ${
                                                                active
                                                                    ? "bg-[var(--container)] text-[var(--foreground)]"
                                                                    : "hover:bg-[var(--background)]"
                                                            }`}
                                                        >
                                                            <div className="min-w-0">
                                                                <div className="truncate text-sm font-medium">
                                                                    {item.name}
                                                                </div>
                                                                <div className="truncate text-[11px] text-[var(--muted)]">
                                                                    {item.code}
                                                                </div>
                                                            </div>
                                                            {active && (
                                                                <Check size={14} className="shrink-0 text-[var(--primary)]" />
                                                            )}
                                                        </button>
                                                    );
                                                })
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <p className="mt-2 text-[11px] leading-5 text-[var(--muted)]">
                                Used when server-side OCR is needed for image-only pages.
                            </p>
                        </div>

                        {deviceOcrWarning && (
                            <div className="rounded-[var(--radius-press)] border border-[var(--warning)] bg-[var(--warning-subtle)] p-4 text-[var(--foreground)] flex items-start gap-3">
                                <AlertTriangle className="text-[var(--foreground)] mt-0.5 shrink-0" size={16} />
                                <div className="text-xs">
                                    <p className="font-semibold">Partial Text Extracted</p>
                                    <p className="mt-0.5 text-[var(--foreground)]">
                                        {deviceOcrWarning}
                                    </p>
                                </div>
                            </div>
                        )}

                        {success && (
                            <div className="rounded-[var(--radius-press)] border border-[var(--success)] bg-[var(--success-subtle)] p-4 text-[var(--foreground)] flex items-start gap-3">
                                <ShieldCheck className="text-[var(--foreground)] mt-0.5 shrink-0" size={16} />
                                <div className="text-xs">
                                    <p className="font-semibold">Text extracted successfully!</p>
                                    <p className="mt-0.5 text-[var(--foreground)]">
                                        The document text layer was parsed successfully and your plaintext file is ready.
                                    </p>
                                </div>
                            </div>
                        )}

                        <div className="w-full space-y-4">
                            <PdfActionButton
                                text={processingMode === "cloud" ? "Extract Text via Cloud OCR" : "Extract Text"}
                                loadingText="Extracting text layers..."
                                loading={isProcessing && !taskId}
                                disabled={!file || isProcessing || (processingMode === "cloud" && !canUseCloudOcr)}
                                onClick={handleTextExtraction}
                            />

                            {!isProcessing && (
                                <Button variant="secondary" size="sm"
                                    type="button"
                                    onClick={handleClearOrReset}
                                >
                                    <RefreshCw size={12} /> Reset and Upload Another Document
                                </Button>
                            )}
                        </div>
                    </div>

                    <div className="lg:col-span-7 flex flex-col items-center justify-center bg-[var(--background)] border border-dashed border-[var(--outline)] rounded-[var(--radius-press)] p-8 text-center min-h-[260px] relative overflow-hidden">
                        {taskId || taskStatus ? (
                            <div className="w-full flex flex-col items-center justify-center space-y-4">
                                <PdfProgressTracker
                                    taskId={taskId}
                                    status={taskStatus || undefined}
                                    progress={progress}
                                    error={taskError}
                                    isCancelling={isCancelling}
                                    canRestart={canRestart}
                                    onCancel={cancelTask}
                                    onRestart={restartTask}
                                    onReupload={handleClearOrReset}
                                    onComplete={handleTaskComplete}
                                />
                            </div>
                        ) : isProcessingLocal || localStatus ? (
                            <div className="w-full flex flex-col items-center justify-center space-y-4">
                                <PdfProgressTracker
                                    taskId=""
                                    status={
                                        isLocalCancelling
                                            ? "CANCELLED"
                                            : localStatus === "CANCELLED"
                                            ? "CANCELLED"
                                            : localStatus === "COMPLETED"
                                            ? "COMPLETED"
                                            : "PROCESSING"
                                    }
                                    progress={localProgress}
                                    error={localStatus === "CANCELLED" ? "Text extraction was cancelled." : undefined}
                                    isCancelling={isLocalCancelling}
                                    canRestart={localStatus === "CANCELLED"}
                                    onCancel={handleCancelLocal}
                                    onRestart={() => {
                                        setLocalStatus(null);
                                        setLocalProgress(0);
                                        handleTextExtraction();
                                    }}
                                    onReupload={handleClearOrReset}
                                />
                            </div>
                        ) : (
                            <div className="space-y-4 text-[var(--muted)] flex flex-col items-center">
                                <div className="p-4 rounded-[var(--radius-press)] bg-[var(--container)] text-[var(--foreground)]">
                                    <Cpu size={32} />
                                </div>
                                <div>
                                    <h4 className="text-md font-medium text-[var(--foreground)]">
                                        Ready for Text Extraction
                                    </h4>
                                    <p className="text-xs mt-1 max-w-sm">
                                        Extract selectable vector text directly on your device, or run server-side OCR on scanned documents.
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}
