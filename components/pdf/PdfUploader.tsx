"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { UploadCloud, Lock, Loader2, ShieldAlert, XCircle } from "lucide-react";
import { Button, buttonClassName } from "@/components/ui/Button";
import { uploadAndDownloadFile } from "@/lib/api";
import { ExecutionManager } from "@/lib/execution/ExecutionManager";
import { ExecutionError, type ProcessingMode } from "@/lib/execution/types";
import { inspectPdf, isPdfCandidate, type PdfInputPolicy } from "@/lib/pdf/localPreparation";
import {
    hasCloudSubmissionInitiated,
    getPdfInputPreparation,
    markPdfInputPreparation,
    orderPreparedPdfInputs,
    setTransientOriginalPassword,
} from "@/lib/security/pdfInputPreparation";
import PasswordField from "@/components/ui/PasswordField";

type ProtectedFileHandling =
    | "fail-closed"
    | "choose-mode"
    | "current-mode"
    | "cloud-only"
    | "cloud-consent"
    | "explicit-unlock"
    | "cloud-session-consent";

type UploadAcceptance = {
    processingMode: ProcessingMode;
};

function errorCode(error: unknown): string | undefined {
    if (!error || typeof error !== "object") return undefined;
    const record = error as Record<string, unknown>;
    if (typeof record.code === "string") return record.code;
    if (record.originalError && typeof record.originalError === "object") {
        const original = record.originalError as Record<string, unknown>;
        if (typeof original.code === "string") return original.code;
    }
    return undefined;
}

function hasPdfHeader(blob: Blob): Promise<boolean> {
    return blob.slice(0, 5).text().then((header) => header === "%PDF-");
}

interface PdfUploaderProps {
    onFilesAccepted: (files: File[], acceptance?: UploadAcceptance) => void | Promise<void>;
    /** Fires synchronously when a new picker/drop operation begins. */
    onFilesSelected?: (files: File[]) => void;
    title?: string;
    description?: string;
    accept?: string;
    multiple?: boolean;
    bypassEncryptionCheck?: boolean;
    protectedFileHandling?: ProtectedFileHandling;
    processingMode?: ProcessingMode;
    inputRef?: React.Ref<HTMLInputElement>;
    showDropZone?: boolean;
    initialFiles?: File[];
    inputPolicy?: PdfInputPolicy;
    /** Optional synchronous admission check, before inspection or Cloud consent. */
    validateFile?: (file: File) => string | null;
    /** Real per-route upload limit label such as "100 MB". Shown as "MAX 100 MB · PDF ONLY"; omitted when not given. */
    maxSize?: string;
}

interface UploadQueue {
    remaining: File[];
    originalFiles: File[];
    preparedByOriginal: Map<File, File>;
    processingMode: ProcessingMode;
    cloudSubmissionInitiated: boolean;
}

function isPdfOnlyAccept(accept: string): boolean {
    const types = accept.toLowerCase();
    return (types.includes("pdf") && !types.includes("image") && !types.includes("*/*")) || types === "";
}

const ACCEPT_TOKEN_LABEL: Record<string, string> = {
    "application/pdf": "PDF",
    "image/*": "IMAGES",
    "text/markdown": "MD",
};

/** "PDF ONLY" style label for the platen bed from the existing `accept` prop; undefined when it cannot be stated honestly. */
export function acceptedTypeLabel(accept: string): string | undefined {
    const tokens = accept.split(",").map((token) => token.trim().toLowerCase()).filter(Boolean);
    if (tokens.length === 0) return "PDF ONLY";
    const labels: string[] = [];
    for (const token of tokens) {
        const label = token.startsWith(".") ? token.slice(1).toUpperCase() : ACCEPT_TOKEN_LABEL[token];
        if (!label || !/^[A-Z0-9]+$/.test(label)) return undefined;
        if (!labels.includes(label)) labels.push(label);
    }
    if (labels.length === 0 || labels.length > 3) return undefined;
    return `${labels.join(" · ")} ONLY`;
}

/** Corner label above the bed's limit label: "MAX 100 MB · PDF ONLY", or only the part that is known. */
export function bedLimitLabel(accept: string, maxSize?: string): string | undefined {
    const parts = [maxSize ? `MAX ${maxSize}` : undefined, acceptedTypeLabel(accept)].filter(Boolean);
    return parts.length > 0 ? parts.join(" · ") : undefined;
}

function defaultUploadDescription(accept: string): string {
    const types = accept.toLowerCase();
    const pdfOnly = types.includes("pdf") && !types.includes("image") && !types.includes("*/*");
    return pdfOnly || types === "" ? "Drop PDF files here or click to browse" : "Drop files here or click to browse";
}

const NOTE_SURFACE = "flex w-full flex-col items-center justify-center rounded-[var(--radius-press)] border border-l-4 border-[var(--ink)] border-l-[var(--warning)] bg-[var(--surface)] p-8 text-[var(--foreground)] sm:p-10";
const NOTE_COPY = "text-[13px] leading-[19px] text-[var(--muted)]";
const NOTE_WARNING = "border-l-2 border-[var(--warning)] pl-2 text-[13px] leading-[19px] text-[var(--foreground)]";

/** Error line: icon + mono label + message. The message alone is the live region, so its text is unchanged. */
function UploadError({ message, className }: { message: string; className?: string }) {
    return (
        <div className={`flex items-start gap-2 border-l-2 border-[var(--error)] bg-[var(--surface)] py-1 pl-2 text-left ${className ?? ""}`}>
            <XCircle size={14} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--error)]" />
            <span aria-hidden="true" className="mt-px shrink-0 font-mono text-[11px] font-medium uppercase leading-[15px] tracking-[0.8px] text-[var(--foreground)]">Error</span>
            <span role="alert" className="min-w-0 text-[13px] leading-[19px] text-[var(--foreground)]">{message}</span>
        </div>
    );
}

export default function PdfUploader({
    onFilesAccepted,
    onFilesSelected,
    title,
    description,
    accept = "*/*",
    multiple = false,
    bypassEncryptionCheck = false,
    protectedFileHandling = "fail-closed",
    processingMode = "auto",
    inputRef,
    showDropZone = true,
    initialFiles,
    inputPolicy = "strict",
    validateFile,
    maxSize,
}: PdfUploaderProps) {
    // The input keeps its original accessible name; the visible serif prompt is adapted for the platen bed.
    const inputLabel = title ?? "Select or Drop Files Here";
    const bedTitle = title ?? (isPdfOnlyAccept(accept) ? "Drop PDFs onto the platen" : "Drop files onto the platen");
    const [dragActive, setDragActive] = useState(false);
    const [queue, setQueue] = useState<UploadQueue | null>(null);
    const [sessionConsentFiles, setSessionConsentFiles] = useState<File[] | null>(null);
    const [password, setPassword] = useState("");
    const [isInspecting, setIsInspecting] = useState(false);
    const [isPreparing, setIsPreparing] = useState(false);
    const [activePreparationMode, setActivePreparationMode] = useState<ProcessingMode | null>(null);
    const [error, setError] = useState<string | null>(null);
    const operationIdRef = useRef(0);
    const preparingRef = useRef(false);
    const activeAbortRef = useRef<AbortController | null>(null);
    const handledInitialFilesRef = useRef<File[] | null>(null);

    useEffect(() => () => {
        operationIdRef.current += 1;
        activeAbortRef.current?.abort();
    }, []);

    const handleFiles = useCallback(async (files: File[]) => {
        if (files.length === 0) return;

        const operationId = ++operationIdRef.current;
        activeAbortRef.current?.abort();
        const controller = new AbortController();
        activeAbortRef.current = controller;
        preparingRef.current = false;
        setQueue(null);
        setSessionConsentFiles(null);
        setPassword("");
        setError(null);
        onFilesSelected?.(files);
        const validationError = files.map((file) => validateFile?.(file)).find(Boolean);
        if (validationError) {
            controller.abort();
            activeAbortRef.current = null;
            setIsInspecting(false);
            setIsPreparing(false);
            setActivePreparationMode(null);
            setError(validationError);
            return;
        }

        const selectedMode = processingMode;

        if (bypassEncryptionCheck) {
            if (protectedFileHandling === "explicit-unlock") {
                const accepted = files.map((file) => {
                    const previous = getPdfInputPreparation(file);
                    return markPdfInputPreparation(file, {
                        sourceProtected: "unchecked",
                        bytesState: "unchecked",
                        preparedOn: "none",
                        processingMode: selectedMode,
                        cloudSubmissionInitiated: previous?.cloudSubmissionInitiated ?? false,
                        derivedFromProtectedInput: previous?.derivedFromProtectedInput,
                        transferredFromTool: previous?.transferredFromTool,
                    });
                });
                await onFilesAccepted(accepted, { processingMode: selectedMode });
                return;
            }

            if (protectedFileHandling === "cloud-session-consent") {
                setSessionConsentFiles(files);
                return;
            }

            setError("This upload path skips PDF protection inspection and has no approved preparation policy. No file was submitted.");
            return;
        }

        setIsInspecting(true);
        const plain: File[] = [];
        const protectedFiles: File[] = [];

        try {
            for (const file of files) {
                try {
                    if (operationId !== operationIdRef.current || controller.signal.aborted) return;
                    const candidate = inputPolicy === "repair" || await isPdfCandidate(file, controller.signal);
                    if (!candidate) {
                        plain.push(file);
                        continue;
                    }
                    const encrypted = await inspectPdf(file, controller.signal, inputPolicy);
                    if (operationId !== operationIdRef.current || controller.signal.aborted) return;
                    (encrypted ? protectedFiles : plain).push(file);
                } catch (cause: unknown) {
                    if (operationId === operationIdRef.current && !controller.signal.aborted) {
                        setError(cause instanceof ExecutionError
                            ? cause.message
                            : "Could not verify the selected document. No file was submitted. Select a valid file and try again.");
                    }
                    return;
                }
            }
        } finally {
            if (operationId === operationIdRef.current) setIsInspecting(false);
            if (activeAbortRef.current === controller) activeAbortRef.current = null;
        }

        if (operationId !== operationIdRef.current) return;

        if (protectedFiles.length > 0) {
            const cloudSubmissionInitiated = hasCloudSubmissionInitiated(files);
            if (protectedFileHandling !== "choose-mode" && protectedFileHandling !== "current-mode") {
                setQueue({
                    remaining: protectedFiles,
                    originalFiles: files,
                    preparedByOriginal: new Map(plain.map((file) => [file, file])),
                    processingMode: cloudSubmissionInitiated
                        ? "cloud"
                        : protectedFileHandling === "cloud-only" ? "device" : selectedMode,
                    cloudSubmissionInitiated,
                });
                return;
            }

            setQueue({
                remaining: protectedFiles,
                originalFiles: files,
                preparedByOriginal: new Map(plain.map((file) => [file, file])),
                processingMode: cloudSubmissionInitiated
                    ? "cloud"
                    : protectedFileHandling === "choose-mode" ? "auto" : selectedMode,
                cloudSubmissionInitiated,
            });
            return;
        }

        const accepted = plain.map((file) => {
            const previous = getPdfInputPreparation(file);
            return markPdfInputPreparation(file, {
                sourceProtected: false,
                bytesState: "plain",
                preparedOn: "none",
                processingMode: selectedMode,
                cloudSubmissionInitiated: previous?.cloudSubmissionInitiated ?? false,
                derivedFromProtectedInput: previous?.derivedFromProtectedInput,
                transferredFromTool: previous?.transferredFromTool,
            });
        });
        await onFilesAccepted(accepted, { processingMode: selectedMode });
    }, [bypassEncryptionCheck, inputPolicy, onFilesAccepted, onFilesSelected, processingMode, protectedFileHandling, validateFile]);

    useEffect(() => {
        if (!initialFiles?.length || handledInitialFilesRef.current === initialFiles) return;
        let active = true;
        void Promise.resolve().then(() => {
            if (!active || handledInitialFilesRef.current === initialFiles) return;
            handledInitialFilesRef.current = initialFiles;
            void handleFiles(initialFiles);
        });
        return () => {
            active = false;
        };
    }, [handleFiles, initialFiles]);

    const handleChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(event.target.files || []);
        void handleFiles(files);
        event.target.value = "";
    }, [handleFiles]);

    const handleDrop = useCallback((event: React.DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        event.stopPropagation();
        setDragActive(false);
        void handleFiles(Array.from(event.dataTransfer.files || []));
    }, [handleFiles]);

    const handleDragOver = useCallback((event: React.DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        event.stopPropagation();
        setDragActive(true);
    }, []);

    const handleDragLeave = useCallback((event: React.DragEvent<HTMLDivElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragActive(false);
    }, []);

    const acceptCloudSessionUpload = useCallback(async () => {
        if (!sessionConsentFiles || preparingRef.current) return;
        const operationId = ++operationIdRef.current;
        preparingRef.current = true;
        setIsPreparing(true);
        const accepted = sessionConsentFiles.map((file) => {
            const previous = getPdfInputPreparation(file);
            return markPdfInputPreparation(file, {
                sourceProtected: previous?.sourceProtected ?? "unchecked",
                bytesState: previous?.bytesState ?? "unchecked",
                preparedOn: "none",
                processingMode: "cloud",
                cloudSubmissionInitiated: previous?.cloudSubmissionInitiated ?? false,
                derivedFromProtectedInput: previous?.derivedFromProtectedInput,
                transferredFromTool: previous?.transferredFromTool,
            });
        });
        setSessionConsentFiles(null);
        setError(null);
        try {
            await onFilesAccepted(accepted, { processingMode: "cloud" });
        } finally {
            if (operationId === operationIdRef.current) {
                preparingRef.current = false;
                setIsPreparing(false);
            }
        }
    }, [onFilesAccepted, sessionConsentFiles]);

    const cancelPreparation = useCallback((message?: string) => {
        operationIdRef.current += 1;
        activeAbortRef.current?.abort();
        activeAbortRef.current = null;
        preparingRef.current = false;
        setActivePreparationMode(null);
        setIsPreparing(false);
        setQueue(null);
        setSessionConsentFiles(null);
        setPassword("");
        setError(message || null);
    }, []);

    const handleProtectedFile = useCallback(async (preparationMode?: ProcessingMode) => {
        if (!queue || queue.remaining.length === 0 || !password || preparingRef.current) return;

        const operationId = operationIdRef.current;
        const currentLockedFile = queue.remaining[0];
        const mode = preparationMode ?? queue.processingMode;
        const controller = new AbortController();
        activeAbortRef.current = controller;
        preparingRef.current = true;
        setIsPreparing(true);
        setActivePreparationMode(mode);
        setError(null);

        try {
            let preparedBlob: Blob;
            let preparedOn: "device" | "cloud";
            let currentFileCloudSubmissionInitiated = Boolean(
                getPdfInputPreparation(currentLockedFile)?.cloudSubmissionInitiated
            );
            const queueCloudSubmissionInitiated = queue.cloudSubmissionInitiated;

            if (mode === "cloud") {
                const formData = new FormData();
                formData.append("file", currentLockedFile);
                formData.append("password", password);
                preparedBlob = await uploadAndDownloadFile(
                    "/api/security/unlock",
                    formData,
                    undefined,
                    controller.signal
                );
                currentFileCloudSubmissionInitiated = hasCloudSubmissionInitiated(currentLockedFile);
                preparedOn = "cloud";
            } else {
                const result = await ExecutionManager.run({
                    tool: "unlock",
                    files: [currentLockedFile],
                    mode: "device",
                    allowFallback: false,
                    password,
                    signal: controller.signal,
                });
                if (result.executionMode !== "client" || result.fallbackOccurred) {
                    throw new Error("Local unlock did not complete on this device.");
                }
                preparedBlob = result.blob;
                preparedOn = "device";
            }

            if (operationId !== operationIdRef.current || controller.signal.aborted) return;
            if (!(await hasPdfHeader(preparedBlob))) {
                throw new Error("PDF preparation did not return a valid PDF.");
            }

            const unlockedFile = new File([preparedBlob], currentLockedFile.name, {
                type: "application/pdf",
                lastModified: currentLockedFile.lastModified,
            });
            if (await inspectPdf(unlockedFile, controller.signal)) {
                throw new Error("PDF preparation returned an encrypted document.");
            }
            if (operationId !== operationIdRef.current || controller.signal.aborted) return;
            setTransientOriginalPassword(unlockedFile, password);
            const sourcePreparation = getPdfInputPreparation(currentLockedFile);
            markPdfInputPreparation(unlockedFile, {
                sourceProtected: true,
                bytesState: "decrypted",
                preparedOn,
                processingMode: mode,
                cloudSubmissionInitiated: currentFileCloudSubmissionInitiated,
                derivedFromProtectedInput: sourcePreparation?.derivedFromProtectedInput,
                transferredFromTool: sourcePreparation?.transferredFromTool,
            });

            const nextPreparedByOriginal = new Map(queue.preparedByOriginal);
            nextPreparedByOriginal.set(currentLockedFile, unlockedFile);
            const nextRemaining = queue.remaining.slice(1);
            setPassword("");

            if (nextRemaining.length === 0) {
                const acceptedMode = protectedFileHandling === "cloud-only" ? "cloud" : mode;
                const ordered = orderPreparedPdfInputs(queue.originalFiles, nextPreparedByOriginal);
                const accepted = ordered.map((file) => {
                    const existing = getPdfInputPreparation(file);
                    return markPdfInputPreparation(file, existing
                        ? { ...existing, processingMode: acceptedMode }
                        : {
                            sourceProtected: false,
                            bytesState: "plain",
                            preparedOn: "none",
                            processingMode: acceptedMode,
                            cloudSubmissionInitiated: false,
                        });
                });
                await onFilesAccepted(accepted, { processingMode: acceptedMode });
                if (operationId === operationIdRef.current && !controller.signal.aborted) {
                    setQueue(null);
                }
            } else {
                setQueue({
                    ...queue,
                    remaining: nextRemaining,
                    preparedByOriginal: nextPreparedByOriginal,
                    cloudSubmissionInitiated: queueCloudSubmissionInitiated || currentFileCloudSubmissionInitiated,
                });
            }
        } catch (cause: unknown) {
            if (operationId !== operationIdRef.current || controller.signal.aborted) return;
            const code = errorCode(cause);
            if (code === "USER_CANCELLATION" || (cause instanceof Error && cause.name === "AbortError")) {
                setError(hasCloudSubmissionInitiated(currentLockedFile)
                    ? "Preparation was cancelled after a Cloud request started. The request may have sent the file or password, and any transfer cannot be recalled."
                    : "Preparation was cancelled before a Cloud request started. No file or password was sent to Cloud.");
            } else if (mode === "cloud") {
                const cloudRequestStarted = hasCloudSubmissionInitiated(currentLockedFile);
                setError(cloudRequestStarted
                    ? "Cloud could not unlock this file. Check the password or cancel and select a fresh source for a local attempt. The request may already have sent the file and password."
                    : "Cloud could not start this unlock request because local validation failed. No file or password was sent. Check the file and try again.");
                if (cloudRequestStarted) {
                    setQueue((current) => current ? {
                        ...current,
                        processingMode: "cloud",
                        cloudSubmissionInitiated: true,
                    } : current);
                }
            } else if (code === "DECRYPTION_AUTH_FAILED" || (cause instanceof ExecutionError && cause.code === "DECRYPTION_AUTH_FAILED")) {
                setError("Incorrect password. The protected file and password were not sent to Cloud.");
            } else {
                setError(protectedFileHandling === "cloud-only"
                    ? "Local preparation failed and no Cloud fallback occurred. You can cancel or explicitly authorize Cloud unlock below."
                    : "This device could not unlock the file. No Cloud fallback occurred. You can choose Cloud and explicitly authorize a Cloud unlock, or cancel.");
            }
        } finally {
            if (operationId === operationIdRef.current) {
                preparingRef.current = false;
                activeAbortRef.current = null;
                setActivePreparationMode(null);
                setIsPreparing(false);
            }
        }
    }, [onFilesAccepted, password, protectedFileHandling, queue]);

    const activeLockedFile = queue?.remaining[0];
    const selectedMode = queue?.processingMode ?? "auto";
    const canChooseMode = protectedFileHandling === "choose-mode";
    const cloudOnly = protectedFileHandling === "cloud-only";
    const cloudConsent = protectedFileHandling === "cloud-consent";
    const deviceLockedOut = Boolean(queue?.cloudSubmissionInitiated);

    if (sessionConsentFiles) {
        return (
            <div role="dialog" aria-labelledby="cloud-upload-title" className={NOTE_SURFACE}>
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-[var(--radius-press)] border border-[var(--ink)] bg-[var(--container)] text-[var(--foreground)]"><Lock size={22} aria-hidden="true" /></div>
                <h2 id="cloud-upload-title" className="mb-2 text-center font-display text-[22px] font-medium leading-7 tracking-[-0.25px] text-[var(--foreground)]">Cloud upload authorization</h2>
                <p className={`${NOTE_COPY} mb-5 max-w-md text-center`}>
                    This workflow sends the selected file to Platen Cloud to create or update an online Studio document. Protection inspection is intentionally skipped here, so this authorization applies to every selected file.
                </p>
                <div className="flex gap-3">
                    <Button type="button" variant="ghost" size="sm" onClick={() => cancelPreparation()}>Cancel upload</Button>
                    <Button type="button" size="sm" onClick={() => void acceptCloudSessionUpload()}>Authorize Cloud upload</Button>
                </div>
            </div>
        );
    }

    if (activeLockedFile) {
        const failClosed = protectedFileHandling === "fail-closed";
        const explicitUnlock = protectedFileHandling === "explicit-unlock";

        return (
            <div role="dialog" aria-labelledby="protected-document-title" className={`${NOTE_SURFACE} select-none`}>
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-[var(--radius-press)] border border-[var(--ink)] bg-[var(--container)] text-[var(--foreground)]"><Lock size={22} aria-hidden="true" /></div>
                <h2 id="protected-document-title" className="mb-1 text-center font-display text-[22px] font-medium leading-7 tracking-[-0.25px] text-[var(--foreground)]">
                    Protected document detected {queue.remaining.length > 1 && `(1 of ${queue.remaining.length})`}
                </h2>
                <p className={`${NOTE_COPY} mb-4 max-w-sm text-center`}>
                    {cloudOnly
                        ? `“${activeLockedFile.name}” is encrypted. Cloud processing is required for this tool. Entering the password unlocks the PDF locally; the prepared file is sent only after you authorize this tool's Cloud processing on the next screen.`
                        : cloudConsent
                            ? `“${activeLockedFile.name}” is encrypted. Some annotation modes can send the prepared PDF to Platen Cloud. Password preparation stays local; the route will ask before Cloud processing.`
                        : deviceLockedOut
                            ? `“${activeLockedFile.name}” is encrypted and a Cloud request was already started for this source. File delivery may have occurred, and this preparation action cannot recall the request.`
                            : `“${activeLockedFile.name}” is encrypted. Preparation stays on this device unless you explicitly authorize Cloud unlock below.`}
                </p>

                {failClosed ? (
                    <div className={`${NOTE_COPY} max-w-sm text-center`}>
                        This workflow does not have an approved protected-PDF preparation path. Choose an unlocked PDF or use a workflow with an explicit preparation choice. No file or password has been sent.
                    </div>
                ) : explicitUnlock ? (
                    <div className={`${NOTE_COPY} max-w-sm text-center`}>
                        Unlock PDF accepts the protected source for its intentional unlock operation. No preparation request has been made yet.
                    </div>
                ) : (
                    <div className="w-full max-w-sm flex flex-col gap-3 pointer-events-auto">
                        {canChooseMode && (
                            <div role="group" aria-label="Processing mode for protected input" className="grid grid-cols-3 gap-1 rounded-[var(--radius-press)] border border-[var(--outline-strong)] bg-[var(--background)] p-1">
                                {(["device", "auto", "cloud"] as const).map((mode) => (
                                    <button
                                        key={mode}
                                        type="button"
                                        aria-pressed={selectedMode === mode}
                                        disabled={isPreparing || (mode === "device" && deviceLockedOut)}
                                        onClick={() => setQueue((current) => current ? { ...current, processingMode: mode } : current)}
                                        className={`rounded-[var(--radius-press)] border px-2 py-2 font-mono text-[11px] font-medium uppercase leading-[15px] tracking-[0.8px] transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${selectedMode === mode ? "border-[var(--ink)] bg-[var(--foreground)] text-[var(--background)]" : "border-transparent text-[var(--muted)] hover:bg-[var(--container)] hover:text-[var(--foreground)]"}`}
                                    >
                                        {mode === "device" ? "Device" : mode === "auto" ? "Auto" : "Cloud"}
                                    </button>
                                ))}
                            </div>
                        )}

                        {deviceLockedOut && (
                            <p role="status" className={NOTE_WARNING}>
                                A Cloud request was already started for this source. File delivery may have occurred, so Device-only mode is unavailable.
                            </p>
                        )}

                        <PasswordField
                            value={password}
                            onChange={(event) => setPassword(event.target.value)}
                            placeholder="Enter PDF password"
                            autoComplete="off"
                            disabled={isPreparing}
                            aria-label="PDF password"
                            className="w-full rounded-[var(--radius-press)] border border-[var(--outline-strong)] bg-[var(--surface)] px-4 py-2.5 text-center text-[13px] text-[var(--foreground)] placeholder:text-[var(--muted)] hover:border-[var(--ink)]"
                            onKeyDown={(event) => {
                                if (event.key === "Enter" && password && !isPreparing) void handleProtectedFile();
                            }}
                        />

                        {cloudOnly ? (
                            <p className={NOTE_COPY}>
                                Local password preparation and Cloud processing have separate consent steps. No file or password is sent during local unlock.
                            </p>
                        ) : cloudConsent ? (
                            <p className={NOTE_COPY}>
                                Local password preparation and any Cloud submission have separate consent steps. No file or password is sent during local unlock.
                            </p>
                        ) : selectedMode === "cloud" ? (
                            <p className={NOTE_WARNING}>
                                Clicking “Authorize Cloud unlock” sends this encrypted PDF and its password to Platen Cloud now. Auto fallback alone does not authorize this request.
                            </p>
                        ) : (
                            <p className={NOTE_COPY}>
                                The password is used for local unlock now. Auto applies only to later processing; a local unlock failure will not fall back to Cloud.
                            </p>
                        )}

                        {error && <UploadError message={error} />}
                        {isPreparing && activePreparationMode === "cloud" && hasCloudSubmissionInitiated(queue?.remaining[0]) && (
                            <span className={NOTE_WARNING}>
                                A Cloud request was started. Cancelling stops follow-on work, but file delivery may have occurred and cannot be recalled.
                            </span>
                        )}
                    </div>
                )}

                <div className="mt-4 flex flex-wrap justify-center gap-3">
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                            const cloudRequestStarted = isPreparing && activePreparationMode === "cloud" &&
                                hasCloudSubmissionInitiated(queue?.remaining[0]);
                            cancelPreparation(isPreparing
                                ? cloudRequestStarted
                                    ? "Cancelled after a Cloud request started. File delivery may have occurred, and any transfer cannot be recalled."
                                    : "Preparation was cancelled before a Cloud request started. No file or password was sent."
                                : undefined);
                        }}
                    >
                        {isPreparing ? "Cancel preparation" : "Cancel all"}
                    </Button>
                    {!failClosed && !explicitUnlock && (
                        <>
                            <Button
                                type="button"
                                size="sm"
                                onClick={() => void handleProtectedFile()}
                                disabled={isPreparing || !password || (!cloudOnly && selectedMode === "device" && deviceLockedOut)}
                            >
                                {isPreparing
                                    ? <><Loader2 className="animate-spin motion-reduce:animate-none" size={13} aria-hidden="true" />{activePreparationMode === "cloud" ? "Authorizing Cloud unlock…" : "Preparing…"}</>
                                    : cloudOnly
                                        ? "Unlock locally"
                                        : selectedMode === "cloud" ? "Authorize Cloud unlock" : "Unlock on this device"}
                            </Button>
                            {(cloudOnly || cloudConsent) && error && (
                                <Button
                                    type="button"
                                    variant="secondary"
                                    size="sm"
                                    onClick={() => void handleProtectedFile("cloud")}
                                    disabled={isPreparing || !password}
                                >
                                    Authorize Cloud unlock
                                </Button>
                            )}
                        </>
                    )}
                </div>
            </div>
        );
    }

    const fileInput = (
        <input
            ref={inputRef}
            type="file"
            accept={accept}
            multiple={multiple}
            onChange={handleChange}
            aria-label={inputLabel}
            className={showDropZone ? "absolute inset-0 z-20 h-full w-full cursor-pointer opacity-0" : "sr-only"}
        />
    );

    if (!showDropZone) {
        return <>{fileInput}{error && <UploadError message={error} className="mt-2" />}</>;
    }

    const state: BedState = isInspecting ? "inspecting" : error ? "error" : dragActive ? "drag" : "idle";

    return (
        <PlatenBed
            state={state}
            title={bedTitle}
            hint={isInspecting ? "Checking PDF protection locally…" : description ?? defaultUploadDescription(accept)}
            limit={bedLimitLabel(accept, maxSize)}
            multiple={multiple}
            paper={acceptedTypeLabel(accept) === "PDF ONLY"}
            error={error}
            input={fileInput}
            rootProps={{ onDrop: handleDrop, onDragOver: handleDragOver, onDragLeave: handleDragLeave }}
        />
    );
}

export type BedState = "idle" | "drag" | "inspecting" | "error";

interface PlatenBedProps {
    state: BedState;
    title: string;
    hint: string;
    /** Corner label such as "MAX 100 MB · PDF ONLY"; omitted when nothing real is known. */
    limit?: string;
    multiple?: boolean;
    /** Show the paper size ("8.5×11 / A4") in the corner label: only for tools whose accepted type is PDF only. */
    paper?: boolean;
    error?: string | null;
    /** The native file input (absolute, covers the bed). Omitted in the /design review. */
    input?: React.ReactNode;
    rootProps?: React.HTMLAttributes<HTMLDivElement>;
}

/**
 * The "platen bed" (spec §4 Dropzone): ink frame with crop marks, mono corner labels, dashed inner bed, icon tile, serif
 * prompt and a visual "Select files" stamp. State drives the border and background: idle (hover ink), drag (primary 2px dashed on
 * container), inspecting (solid ink, spinner) and error (error dashed border plus an icon + "Error" label line).
 * Presentational, so /design can show every state; PdfUploader owns the behaviour.
 */
export function PlatenBed({ state, title, hint, limit, multiple, paper, error, input, rootProps }: PlatenBedProps) {
    return (
        <div
            {...rootProps}
            data-dropzone
            data-drag-active={state === "drag" ? "true" : "false"}
            data-state={state}
            aria-busy={state === "inspecting" || undefined}
            className="group relative overflow-hidden border border-[var(--ink)] bg-[var(--surface)] p-6 text-[var(--foreground)] has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-[var(--ink)] sm:p-8"
        >
            <CropMarks />
            {input}

            {/* Corner labels (decorative; the input carries the accessible name). */}
            <div aria-hidden="true" className="pointer-events-none mb-4 flex items-center justify-between gap-4 font-mono text-[11px] font-medium uppercase leading-[15px] tracking-[0.8px]">
                <span className="flex min-w-0 items-center gap-2 text-[var(--secondary)]">
                    <RegistrationTarget className="shrink-0 text-[var(--secondary)]" />
                    <span className="truncate">{paper ? "Platen bed · 8.5×11 / A4" : "Platen bed"}</span>
                </span>
                {limit ? (
                    <span className="flex min-w-0 items-center gap-2 text-[var(--muted)]">
                        <span data-bed-limit className="truncate">{limit}</span>
                        <RegistrationTarget className="shrink-0 text-[var(--primary)]" />
                    </span>
                ) : (
                    <RegistrationTarget className="shrink-0 text-[var(--primary)]" />
                )}
            </div>

            <div
                className={`pointer-events-none flex w-full select-none flex-col items-center justify-center px-6 py-14 text-center transition-colors duration-[var(--duration-stamp)] ${
                    state === "drag"
                        ? "border-2 border-dashed border-[var(--primary)] bg-[var(--container)]"
                        : state === "inspecting"
                            ? "border border-solid border-[var(--ink)] bg-[var(--background)]"
                            : state === "error"
                                ? "border border-dashed border-[var(--error)] bg-[var(--background)]"
                                : "border border-dashed border-[var(--outline-strong)] bg-[var(--background)] group-hover:border-[var(--ink)]"
                }`}
            >
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-[var(--radius-press)] border border-[var(--ink)] bg-[var(--surface)] text-[var(--primary)]">
                    {state === "inspecting" ? <Loader2 className="animate-spin motion-reduce:animate-none" size={22} aria-hidden="true" /> : <UploadCloud size={22} aria-hidden="true" />}
                </div>
                <p className="mb-1 font-display text-[22px] font-medium leading-7 tracking-[-0.25px] text-[var(--foreground)]">{title}</p>
                <p className="mb-5 max-w-sm text-[13px] leading-[19px] text-[var(--muted)]">{hint}</p>
                {/* Visual "Select files" stamp: the whole bed is one native file input, so this is not a second control. */}
                <span aria-hidden="true" className={buttonClassName("primary", "md", "pointer-events-none")}>
                    <UploadCloud size={16} aria-hidden="true" />
                    {multiple ? "Select files" : "Select file"}
                </span>
            </div>

            {error && <UploadError message={error} className="relative z-30 mt-4" />}
            {state === "inspecting" && <ShieldAlert className="sr-only" aria-label="No file has been submitted while protection is checked" />}
        </div>
    );
}

/** Four 16px crop marks at 8px inset (spec §4 "Dropzone"). */
function CropMarks() {
    const mark = "pointer-events-none absolute text-[var(--ink)]";
    const svg = (rotate: string, position: string) => (
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" className={`${mark} ${position}`} style={{ transform: rotate }}>
            <path d="M0.6 15V0.6H15" fill="none" stroke="currentColor" strokeWidth="1.2" />
        </svg>
    );
    return (
        <>
            {svg("rotate(0deg)", "left-2 top-2")}
            {svg("rotate(90deg)", "right-2 top-2")}
            {svg("rotate(270deg)", "bottom-2 left-2")}
            {svg("rotate(180deg)", "bottom-2 right-2")}
        </>
    );
}

/** 16px registration target glyph (circle and cross). */
function RegistrationTarget({ className }: { className?: string }) {
    return (
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" className={className}>
            <circle cx="8" cy="8" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
            <path d="M8 1V15M1 8H15" stroke="currentColor" strokeWidth="1.2" />
        </svg>
    );
}
