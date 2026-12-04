"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { arrayMove, SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
    AlertCircle,
    Check,
    CheckCircle2,
    Download,
    GripVertical,
    ImagePlus,
    Languages,
    Loader2,
    RefreshCw,
    RotateCcw,
    ShieldCheck,
    X,
    XCircle,
} from "lucide-react";

import { useSharedTool } from "@/app/(site)/[toolId]/ClientToolLayout";
import PdfUploader from "@/components/pdf/PdfUploader";
import PdfToolHero from "@/components/pdf/PdfToolHero";
import OcrLanguagePicker from "@/components/tools/OcrLanguagePicker";
import OcrLimitsNotice from "@/components/tools/OcrLimitsNotice";
import { JobSubmission, JobSubmissionRecoveryError, isConfirmedJobRejection } from "@/lib/jobSubmission";
import { revokeCloudProcessingAuthorization } from "@/lib/security/pdfInputPreparation";
import {
    cancelSearchablePdfV2Job,
    createSearchablePdfV2Job,
    downloadSearchablePdfV2Result,
    getSearchablePdfV2Capabilities,
    getSearchablePdfV2Job,
    newSearchablePdfV2RequestIdentity,
    normalizeSearchablePdfV2State,
    safeMessageForSearchablePdfCode,
    searchablePdfV2RetryDelayMs,
    type SearchablePdfV2Capabilities,
    type SearchablePdfV2JobStatus,
    type SearchablePdfV2RoutingPolicy,
    type SearchablePdfV2State,
    type SearchablePdfV2Download,
    SearchablePdfV2ApiError,
} from "@/lib/searchablePdfV2";

import { Button } from "@/components/ui/Button";
import { RollerBar } from "@/components/ui/Roller";
/* Local object URLs are intentionally used for user-selected image previews. */
/* eslint-disable @next/next/no-img-element */

const RESUME_STORAGE_KEY = "pdfnest:searchable-pdf-v2:active-job";
const JOB_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

interface SearchablePage {
    id: string;
    file: File;
    previewUrl: string;
}

interface FileWithInitialBatch extends File {
    initialBatch?: File[];
}

interface StoredSearchableJob {
    jobId: string;
    fileNames: string[];
    language: string;
    routingPolicy: SearchablePdfV2RoutingPolicy;
}

function isJobId(value: string | null): value is string {
    return Boolean(value && JOB_ID_PATTERN.test(value));
}

function readStoredJob(): StoredSearchableJob | null {
    if (typeof window === "undefined") return null;
    try {
        const value: unknown = JSON.parse(window.localStorage.getItem(RESUME_STORAGE_KEY) || "null");
        if (!value || typeof value !== "object") return null;
        const candidate = value as Partial<StoredSearchableJob>;
        if (
            typeof candidate.jobId !== "string" ||
            !isJobId(candidate.jobId) ||
            !Array.isArray(candidate.fileNames) ||
            !candidate.fileNames.every((item) => typeof item === "string") ||
            typeof candidate.language !== "string"
        ) return null;
        const routingPolicy = candidate.routingPolicy;
        if (routingPolicy !== "AUTO" && routingPolicy !== "FAST" && routingPolicy !== "QUALITY") return null;
        return { jobId: candidate.jobId, fileNames: candidate.fileNames, language: candidate.language, routingPolicy };
    } catch {
        return null;
    }
}

function saveStoredJob(job: StoredSearchableJob): void {
    try {
        window.localStorage.setItem(RESUME_STORAGE_KEY, JSON.stringify(job));
    } catch {
        // Resume is optional and must not interrupt a durable server job.
    }
}

function displayError(error: unknown): string {
    if (error instanceof JobSubmissionRecoveryError) return error.message;
    if (error instanceof SearchablePdfV2ApiError) return safeMessageForSearchablePdfCode(error.code);
    return "The searchable PDF could not be completed. Please try again.";
}

function errorCode(error: unknown): string {
    return error instanceof SearchablePdfV2ApiError ? error.code : "ENGINE_FAILURE";
}

function isTransientPollError(error: unknown): boolean {
    if (!(error instanceof SearchablePdfV2ApiError)) return false;
    return error.status === 0 || error.status === 429 || error.status >= 500;
}

function makePage(file: File): SearchablePage {
    return {
        id: newSearchablePdfV2RequestIdentity(),
        file,
        previewUrl: URL.createObjectURL(file),
    };
}

function isSupportedImage(file: File, formats: string[]): boolean {
    const name = file.name.toLowerCase();
    const type = file.type.toLowerCase();
    if (formats.length === 0) return [".jpg", ".jpeg", ".png", ".webp"].some((extension) => name.endsWith(extension));
    return formats.some((format) => {
        const normalized = format.toLowerCase();
        return normalized === type || (normalized === "image/*" && type.startsWith("image/")) || name.endsWith(normalized.replace("image/", "."));
    });
}

function progressPercent(job: SearchablePdfV2JobStatus | null): number {
    const percent = job?.progress?.percent;
    return typeof percent === "number" ? Math.max(0, Math.min(100, percent)) : 0;
}

function statusLabel(state: SearchablePdfV2State): string {
    switch (state) {
        case "IDLE": return "Ready when you are";
        case "FILES_READY": return "Images ready to process";
        case "SUBMITTING": return "Starting searchable PDF";
        case "QUEUED": return "Waiting to start";
        case "RUNNING": return "Creating your searchable PDF";
        case "SUCCEEDED": return "Searchable PDF ready";
        case "FAILED": return "Searchable PDF could not be completed";
        case "CANCELLING": return "Cancelling processing";
        case "CANCELLED": return "Processing cancelled";
    }
}

function SortablePageCard({
    page,
    index,
    disabled,
    onRemove,
    onMove,
}: {
    page: SearchablePage;
    index: number;
    disabled: boolean;
    onRemove: () => void;
    onMove: (direction: "up" | "down") => void;
}) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: page.id });
    const style = { transform: CSS.Transform.toString(transform), transition };

    return (
        <li ref={setNodeRef} style={style} className={`rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] p-3 ${isDragging ? "z-10  ring-2 ring-[var(--primary)]" : ""}`}>
            <div className="flex items-center gap-3">
                <Button variant="ghost" size="sm"
                    type="button"
                    {...attributes}
                    {...listeners}
                    disabled={disabled}
                    aria-label={`Drag page ${index + 1} to reorder`}
                    title="Drag to reorder"
                >
                    <GripVertical size={18} />
                </Button>
                <img src={page.previewUrl} alt={`Preview of page ${index + 1}, ${page.file.name}`} className="h-16 w-16 rounded-[var(--radius-press)] border border-[var(--outline)] object-cover" />
                <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[var(--foreground)]">Page {index + 1}</p>
                    <p className="truncate text-xs text-[var(--muted)]">{page.file.name}</p>
                    <p className="mt-1 text-[11px] text-[var(--muted)]">{(page.file.size / 1024).toFixed(0)} KB</p>
                </div>
                <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
                    <Button variant="secondary" size="sm" type="button" onClick={() => onMove("up")} disabled={disabled || index === 0} aria-label={`Move page ${index + 1} up`}>Up</Button>
                    <Button variant="secondary" size="sm" type="button" onClick={() => onMove("down")} disabled={disabled} aria-label={`Move page ${index + 1} down`}>Down</Button>
                    <Button variant="ghost" size="sm" type="button" onClick={onRemove} disabled={disabled} aria-label={`Remove page ${index + 1}`}><X size={16} /></Button>
                </div>
            </div>
        </li>
    );
}

export default function SearchablePdfV2Workspace() {
    const { file, setFile, setDownloadData } = useSharedTool();
    const [pages, setPages] = useState<SearchablePage[]>([]);
    const [capabilities, setCapabilities] = useState<SearchablePdfV2Capabilities | null>(null);
    const [capabilityError, setCapabilityError] = useState<string | null>(null);
    const [isLoadingCapabilities, setIsLoadingCapabilities] = useState(false);
    const [language, setLanguage] = useState("auto");
    const [routingPolicy, setRoutingPolicy] = useState<SearchablePdfV2RoutingPolicy>("AUTO");
    const [state, setState] = useState<SearchablePdfV2State>("IDLE");
    const [jobId, setJobId] = useState<string | null>(null);
    const [job, setJob] = useState<SearchablePdfV2JobStatus | null>(null);
    const [artifact, setArtifact] = useState<SearchablePdfV2Download | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [errorCodeValue, setErrorCodeValue] = useState<string | null>(null);
    const [resumedFileNames, setResumedFileNames] = useState<string[]>([]);
    const [isDownloading, setIsDownloading] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const seededFileRef = useRef<File | null>(null);
    const pollingJobRef = useRef<string | null>(null);
    const cancelRequestedRef = useRef(false);
    const resultLoadedRef = useRef<string | null>(null);
    const pagesRef = useRef<SearchablePage[]>([]);
    const submissionRef = useRef(new JobSubmission());

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
    );
    const active = state === "SUBMITTING" || state === "QUEUED" || state === "RUNNING" || state === "CANCELLING";
    const selectedFormats = useMemo(() => capabilities?.searchable_pdf?.input_formats || [], [capabilities]);
    const routingModes = capabilities?.routing_modes.filter((mode) => (mode.id === "AUTO" || mode.id === "FAST" || mode.id === "QUALITY") && mode.available) || [];
    const fileNames = pages.map((page) => page.file.name);
    const displayedFileNames = fileNames.length > 0 ? fileNames : resumedFileNames;
    const canSubmit = pages.length > 0 && Boolean(language) && Boolean(capabilities?.searchable_pdf?.available) && state === "FILES_READY";
    const totalPages = job?.progress?.total_pages || pages.length || resumedFileNames.length;
    const completedPages = job?.progress?.completed_pages || 0;

    const releasePages = useCallback((items: SearchablePage[]) => {
        for (const page of items) URL.revokeObjectURL(page.previewUrl);
    }, []);

    useEffect(() => {
        pagesRef.current = pages;
    }, [pages]);

    useEffect(() => () => releasePages(pagesRef.current), [releasePages]);

    useEffect(() => {
        if (!artifact) {
            // The preview URL is derived from the authenticated artifact and is revoked on cleanup.
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setPreviewUrl(null);
            return;
        }
        const nextUrl = URL.createObjectURL(artifact.blob);
        setPreviewUrl(nextUrl);
        return () => URL.revokeObjectURL(nextUrl);
    }, [artifact]);

    useEffect(() => {
        // Ignore a superseded landing-page handoff before allocating previews
        // or publishing its asynchronously accepted input into workspace state.
        let current = true;
        void Promise.resolve().then(() => {
            if (!current || !file || seededFileRef.current === file) return;
            seededFileRef.current = file;
            const initialBatch = (file as FileWithInitialBatch).initialBatch || [file];
            const supported = initialBatch.filter((item) => isSupportedImage(item, selectedFormats));
            for (const old of pagesRef.current) {
                if (!supported.includes(old.file)) {
                    revokeCloudProcessingAuthorization(old.file, "searchable-pdf-v2");
                    URL.revokeObjectURL(old.previewUrl);
                }
            }
            const nextPages = supported.map(makePage);
            setPages(nextPages);
            setState(nextPages.length > 0 ? "FILES_READY" : "IDLE");
            if (supported.length !== initialBatch.length) {
                setError("One or more files were skipped because their format is not available.");
            }
        });
        return () => { current = false; };
    }, [file, selectedFormats]);

    const loadCapabilities = useCallback(async () => {
        setIsLoadingCapabilities(true);
        setCapabilityError(null);
        try {
            const next = await getSearchablePdfV2Capabilities();
            const usableLanguages = next.languages.filter((item) => item.code && item.name);
            if (!next.searchable_pdf?.available) throw new SearchablePdfV2ApiError("ENGINE_UNAVAILABLE", "Searchable PDF processing is not currently available.", 503);
            if (usableLanguages.length === 0) throw new SearchablePdfV2ApiError("UNSUPPORTED_LANGUAGE", "No OCR languages are currently available.", 200);
            setCapabilities({ ...next, languages: usableLanguages });
            setLanguage((current) => {
                if (current === "auto") return current;
                const filtered = current.split("+").filter((code) => usableLanguages.some((item) => item.code === code)).sort().join("+");
                return filtered || "auto";
            });
            setRoutingPolicy((current) => next.routing_modes.some((mode) => mode.id === current && mode.available) ? current : ((next.routing_modes.find((mode) => mode.available)?.id as SearchablePdfV2RoutingPolicy) || "AUTO"));
        } catch (loadError) {
            setCapabilities(null);
            setCapabilityError(displayError(loadError));
        } finally {
            setIsLoadingCapabilities(false);
        }
    }, []);

    useEffect(() => {
        const timer = window.setTimeout(() => { void loadCapabilities(); }, 0);
        return () => window.clearTimeout(timer);
    }, [loadCapabilities]);

    useEffect(() => {
        if (jobId || file) return;
        const stored = readStoredJob();
        if (!stored) return;
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setJobId(stored.jobId);
        setLanguage(stored.language);
        setRoutingPolicy(stored.routingPolicy);
        setResumedFileNames(stored.fileNames);
        setState("QUEUED");
    }, [file, jobId]);

    useEffect(() => {
        if (!jobId || pollingJobRef.current === jobId) return;
        pollingJobRef.current = jobId;
        let mounted = true;
        let timer: number | undefined;
        let interval = 1200;
        let transientRetryAttempt = 0;

        const scheduleTransientPoll = (pollError?: unknown) => {
            const delay = searchablePdfV2RetryDelayMs(pollError, transientRetryAttempt);
            transientRetryAttempt = Math.min(transientRetryAttempt + 1, 3);
            timer = window.setTimeout(() => { void poll(); }, delay);
        };

        const loadResult = async (): Promise<boolean> => {
            if (!mounted || resultLoadedRef.current === jobId) return true;
            try {
                const nextArtifact = await downloadSearchablePdfV2Result(jobId);
                if (!mounted) return true;
                resultLoadedRef.current = jobId;
                setArtifact(nextArtifact);
                setState("SUCCEEDED");
                setError(null);
                return true;
            } catch (resultError) {
                if (!mounted) return true;
                if (isTransientPollError(resultError)) {
                    scheduleTransientPoll(resultError);
                    return true;
                }
                setErrorCodeValue(errorCode(resultError));
                setError(displayError(resultError));
                setState("FAILED");
                return true;
            }
        };

        const poll = async () => {
            try {
                const nextJob = await getSearchablePdfV2Job(jobId);
                if (!mounted) return;
                setJob(nextJob);
                transientRetryAttempt = 0;
                const nextState = normalizeSearchablePdfV2State(nextJob.status);
                if (nextState === "SUCCEEDED") {
                    await loadResult();
                    return;
                }
                if (nextState === "FAILED" || nextState === "CANCELLED") {
                    setState(nextState);
                    setErrorCodeValue(nextJob.error?.code || (nextState === "CANCELLED" ? "CANCELLED" : "ENGINE_FAILURE"));
                    setError(nextJob.error?.message || safeMessageForSearchablePdfCode(nextState === "CANCELLED" ? "CANCELLED" : "ENGINE_FAILURE"));
                    return;
                }
                setState(cancelRequestedRef.current ? "CANCELLING" : nextState);
                interval = nextState === "QUEUED" ? 1800 : 1300;
                timer = window.setTimeout(() => { void poll(); }, interval);
            } catch (pollError) {
                if (!mounted) return;
                if (isTransientPollError(pollError)) {
                    scheduleTransientPoll(pollError);
                    return;
                }
                setErrorCodeValue(errorCode(pollError));
                setError(displayError(pollError));
                setState("FAILED");
            }
        };

        void poll();
        return () => {
            mounted = false;
            if (timer !== undefined) window.clearTimeout(timer);
        };
    }, [jobId]);

    const persistResume = useCallback((nextJobId: string) => {
        saveStoredJob({ jobId: nextJobId, fileNames, language, routingPolicy });
    }, [fileNames, language, routingPolicy]);

    const addFiles = useCallback((incoming: File[]) => {
        if (active || incoming.length === 0) return;
        const supported = incoming.filter((item) => isSupportedImage(item, selectedFormats));
        if (supported.length === 0) {
            setError("Choose a supported image file to continue.");
            return;
        }
        const nextPages = supported.map(makePage);
        setPages((current) => [...current, ...nextPages]);
        setState("FILES_READY");
        setError(supported.length !== incoming.length ? "Some files were skipped because their format is not available." : null);
        // Accept only the exact File objects inspected by PdfUploader.
        // Preparation is never inferred from image MIME types or extensions.
        if (!file) {
            seededFileRef.current = supported[0];
            setFile(supported[0]);
        }
    }, [active, file, selectedFormats, setFile]);

    const handleDragEnd = useCallback((event: DragEndEvent) => {
        const { active: activeItem, over } = event;
        if (!over || activeItem.id === over.id || active) return;
        setPages((current) => {
            const oldIndex = current.findIndex((page) => page.id === activeItem.id);
            const newIndex = current.findIndex((page) => page.id === over.id);
            return oldIndex === -1 || newIndex === -1 ? current : arrayMove(current, oldIndex, newIndex);
        });
        setError(null);
    }, [active]);

    const removePage = useCallback((id: string) => {
        if (active) return;
        const page = pages.find((item) => item.id === id);
        if (page) {
            revokeCloudProcessingAuthorization(page.file, "searchable-pdf-v2");
            URL.revokeObjectURL(page.previewUrl);
        }
        const remaining = pages.filter((item) => item.id !== id);
        setPages(remaining);
        setState(remaining.length > 0 ? "FILES_READY" : "IDLE");
        const nextFile = remaining[0]?.file || null;
        seededFileRef.current = nextFile;
        setFile(nextFile);
    }, [active, pages, setFile]);

    const movePage = useCallback((index: number, direction: "up" | "down") => {
        if (active) return;
        setPages((current) => {
            const target = direction === "up" ? index - 1 : index + 1;
            return target < 0 || target >= current.length ? current : arrayMove(current, index, target);
        });
        setError(null);
    }, [active]);

    const prepareRetry = useCallback(() => {
        submissionRef.current.retryAfterTerminalFailure(job?.status);
        try { window.localStorage.removeItem(RESUME_STORAGE_KEY); } catch { /* optional storage */ }
        setJobId(null);
        setJob(null);
        setArtifact(null);
        setError(null);
        setErrorCodeValue(null);
        setState(pages.length > 0 ? "FILES_READY" : "IDLE");
        pollingJobRef.current = null;
        resultLoadedRef.current = null;
        cancelRequestedRef.current = false;
    }, [job, pages.length]);

    const submit = useCallback(async () => {
        if (!canSubmit || !language || !capabilities) return;
        const inputs = pages.map((page) => page.file);
        let attempt;
        try {
            attempt = submissionRef.current.begin(inputs, JSON.stringify({ language, routingPolicy }));
        } catch (cause) {
            setState("FAILED");
            setError(displayError(cause));
            return;
        }
        if (!attempt) return;
        setState("SUBMITTING");
        setError(null);
        setErrorCodeValue(null);
        setArtifact(null);
        setJob(null);
        setJobId(null);
        pollingJobRef.current = null;
        resultLoadedRef.current = null;
        cancelRequestedRef.current = false;
        try {
            const response = attempt.jobId ? await getSearchablePdfV2Job(attempt.jobId) :
                await createSearchablePdfV2Job(inputs, language, routingPolicy, attempt.identity.idempotencyKey, attempt.identity.requestId);
            if (!response) throw new SearchablePdfV2ApiError("INVALID_ENGINE_OUTPUT", "The service returned no job reference.", 502);
            if (!isJobId(response.job_id)) throw new SearchablePdfV2ApiError("INVALID_ENGINE_OUTPUT", "The service returned an invalid job reference.", 502);
            submissionRef.current.accepted(attempt, response.job_id);
            setJob(response);
            setJobId(response.job_id);
            setState(normalizeSearchablePdfV2State(response.status));
            persistResume(response.job_id);
        } catch (submitError) {
            if (!attempt.jobId && isConfirmedJobRejection(submitError)) submissionRef.current.rejected(attempt);
            setState("FAILED");
            setErrorCodeValue(errorCode(submitError));
            setError(isConfirmedJobRejection(submitError) ? displayError(submitError) :
                "The submission outcome is not confirmed. Retry with the same images and settings to recover the existing operation.");
        } finally {
            submissionRef.current.finish(attempt);
        }
    }, [canSubmit, capabilities, language, pages, persistResume, routingPolicy]);

    const cancel = useCallback(async () => {
        if (!jobId || (state !== "QUEUED" && state !== "RUNNING")) return;
        cancelRequestedRef.current = true;
        setState("CANCELLING");
        try {
            const nextJob = await cancelSearchablePdfV2Job(jobId);
            setJob(nextJob);
            const nextState = normalizeSearchablePdfV2State(nextJob.status);
            setState(nextState === "QUEUED" || nextState === "RUNNING" ? "CANCELLING" : nextState);
            if (nextState === "CANCELLED") setError(safeMessageForSearchablePdfCode("CANCELLED"));
        } catch (cancelError) {
            cancelRequestedRef.current = false;
            setState(job?.status ? normalizeSearchablePdfV2State(job.status) : "RUNNING");
            setErrorCodeValue(errorCode(cancelError));
            setError(displayError(cancelError));
        }
    }, [job, jobId, state]);

    const reset = useCallback(() => {
        if (!submissionRef.current.reset()) return;
        for (const page of pages) revokeCloudProcessingAuthorization(page.file, "searchable-pdf-v2");
        try { window.localStorage.removeItem(RESUME_STORAGE_KEY); } catch { /* optional storage */ }
        releasePages(pages);
        setPages([]);
        setJobId(null);
        setJob(null);
        setArtifact(null);
        setError(null);
        setErrorCodeValue(null);
        setResumedFileNames([]);
        setState("IDLE");
        pollingJobRef.current = null;
        resultLoadedRef.current = null;
        cancelRequestedRef.current = false;
        seededFileRef.current = null;
        setFile(null);
    }, [pages, releasePages, setFile]);

    const download = useCallback(() => {
        if (!artifact) return;
        setIsDownloading(true);
        try {
            setDownloadData(artifact);
            const url = URL.createObjectURL(artifact.blob);
            const anchor = document.createElement("a");
            anchor.href = url;
            anchor.download = artifact.fileName;
            document.body.appendChild(anchor);
            anchor.click();
            anchor.remove();
            window.setTimeout(() => URL.revokeObjectURL(url), 0);
        } finally {
            setIsDownloading(false);
        }
    }, [artifact, setDownloadData]);

    const handleSubmit = () => { void submit(); };
    const selectedLanguageName = useMemo(() => language === "auto"
        ? "Detect automatically"
        : language.split("+").filter(Boolean).map((code) => capabilities?.languages.find((item) => item.code === code)?.name || code).join(" + ") || language, [capabilities, language]);

    return (
        <>
            <PdfToolHero title="Build a searchable PDF" description="Turn scanned page images (JPG, PNG or WebP) into one searchable PDF. You choose the page order." />
            <div className="mx-auto mt-10 max-w-5xl space-y-6 px-4 pb-10">
                <section className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-5  sm:p-8">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                            <div className="flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-press)] bg-[var(--container)] text-[var(--foreground)]"><ImagePlus size={22} /></div><div><h1 className="font-display text-[22px] leading-7 tracking-[-0.25px] font-medium text-[var(--foreground)]">Build a searchable PDF</h1><p className="mt-1 text-xs text-[var(--muted)]">Add images, arrange them in reading order, then start the server job.</p></div></div>
                        </div>
                        {(pages.length > 0 || jobId) && state !== "SUCCEEDED" && <Button variant="secondary" size="sm" type="button" onClick={reset} disabled={active}><RotateCcw size={14} /> Start over</Button>}
                    </div>

                    {displayedFileNames.length > 0 && jobId && pages.length === 0 && <div className="mt-6 rounded-[var(--radius-press)] border border-[var(--primary)] bg-[var(--container)] p-4 text-sm" role="status" aria-live="polite"><p className="font-semibold text-[var(--foreground)]">Resuming your searchable PDF job</p><p className="mt-1 text-xs text-[var(--muted)]">The server is authoritative. Image bytes are not stored in the browser.</p><p className="mt-3 text-xs text-[var(--muted)]">{displayedFileNames.join(" · ")}</p></div>}

                    {!active && !jobId && <div className="mt-7"><PdfUploader
                        inputRef={inputRef}
                        onFilesAccepted={addFiles}
                        title={pages.length ? "Add more images" : "Drop images here"}
                        description="Select supported images. You choose the page order."
                        accept={selectedFormats.length > 0 ? selectedFormats.join(",") : "image/jpeg,image/png,image/webp"}
                        multiple
                        protectedFileHandling="fail-closed"
                    /></div>}

                    {pages.length > 0 && !active && !jobId && <div className="mt-7"><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-sm font-medium text-[var(--foreground)]">Pages in order</h2><p className="mt-1 text-xs text-[var(--muted)]">Drag a page, or use Up and Down for keyboard-friendly reordering.</p></div><><Button variant="secondary" size="sm" type="button" onClick={() => inputRef.current?.click()}><ImagePlus size={15} /> Add more</Button></></div><DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}><SortableContext items={pages.map((page) => page.id)} strategy={verticalListSortingStrategy}><ol aria-label="Selected image pages" className="mt-4 grid gap-3">{pages.map((page, index) => <SortablePageCard key={page.id} page={page} index={index} disabled={active} onRemove={() => removePage(page.id)} onMove={(direction) => movePage(index, direction)} />)}</ol></SortableContext></DndContext></div>}

                    {!active && !jobId && <OcrLimitsNotice kind="images" maxLanguages={capabilities?.language_policy?.max_languages} />}

                    {pages.length > 0 && !active && !jobId && <div className="mt-7 grid gap-5 lg:grid-cols-[1fr_1fr]"><div className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] p-5"><div className="flex items-center gap-2 text-sm font-semibold text-[var(--foreground)]"><Languages size={17} className="text-[var(--primary)]" /> Language</div><p className="mt-1 text-xs text-[var(--muted)]">Detect the languages automatically, or choose one or more languages manually.</p>{isLoadingCapabilities ? <div className="mt-5 flex items-center gap-2 text-sm text-[var(--muted)]"><Loader2 className="animate-spin motion-reduce:animate-none" size={16} /> Loading available languages…</div> : capabilityError ? <div className="mt-5 space-y-3"><p className="text-xs text-[var(--foreground)]">{capabilityError}</p><Button variant="secondary" size="sm" type="button" onClick={() => void loadCapabilities()}><RefreshCw size={14} /> Try again</Button></div> : <OcrLanguagePicker languages={capabilities?.languages || []} value={language} onChange={setLanguage} disabled={!capabilities || active} />}</div><div className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] p-5"><div className="flex items-center gap-2 text-sm font-semibold text-[var(--foreground)]"><ShieldCheck size={17} className="text-[var(--foreground)]" /> Processing mode</div><p className="mt-1 text-xs text-[var(--muted)]">Choose how quickly to create the PDF. The service selects the actual processing method.</p><div className="mt-5 grid gap-2">{routingModes.map((mode) => <button key={mode.id} type="button" onClick={() => setRoutingPolicy(mode.id as SearchablePdfV2RoutingPolicy)} className={`rounded-[var(--radius-press)] border px-3 py-3 text-left transition ${routingPolicy === mode.id ? "border-[var(--primary)] bg-[var(--container)]" : "border-[var(--outline)] hover:border-[var(--ink)]"}`}><span className="flex items-center justify-between text-sm font-semibold text-[var(--foreground)]"><span>{mode.label}</span>{routingPolicy === mode.id && <Check size={15} className="text-[var(--primary)]" />}</span><span className="mt-1 block text-xs text-[var(--muted)]">{mode.description}</span></button>)}{routingModes.length === 0 && <p className="text-xs text-[var(--muted)]">No processing modes are currently available.</p>}</div></div></div>}

                    {pages.length > 0 && !active && !jobId && <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><p className="text-xs text-[var(--muted)]">{pages.length} page{pages.length === 1 ? "" : "s"} will be submitted in exactly this order.</p><Button variant="primary" size="sm" type="button" onClick={handleSubmit} disabled={!canSubmit}><ShieldCheck size={16} /> Create searchable PDF</Button></div>}

                    {active && <div className="mt-7 rounded-[var(--radius-press)] border border-[var(--primary)] bg-[var(--container)] p-5" role="status" aria-live="polite"><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-semibold text-[var(--foreground)]">{statusLabel(state)}</p><p className="mt-1 text-xs text-[var(--muted)]">{state === "QUEUED" ? "Your images are safely queued." : state === "CANCELLING" ? "Waiting for the server to confirm cancellation." : `Using ${selectedLanguageName || "the selected language"}.`}</p></div>{(state === "QUEUED" || state === "RUNNING") && <Button variant="secondary" size="sm" type="button" onClick={() => void cancel()}><XCircle size={15} /> Cancel</Button>}{state === "CANCELLING" && <span className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--foreground)]"><Loader2 className="animate-spin motion-reduce:animate-none" size={15} /> Cancelling…</span>}</div><div className="mt-5" role="progressbar" aria-label="Searchable PDF page progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progressPercent(job)}><div className="flex items-center justify-between text-xs font-semibold text-[var(--muted)]"><span>{totalPages ? `${completedPages} of ${totalPages} pages complete` : "Preparing page progress…"}</span><span>{totalPages ? `${progressPercent(job)}%` : ""}</span></div><div className="mt-2"><RollerBar value={totalPages ? progressPercent(job) : undefined} /></div>{job?.progress?.current_page !== undefined && state === "RUNNING" && <p className="mt-3 text-xs text-[var(--muted)]">Working on page {job.progress.current_page + 1} of {totalPages}.</p>}</div></div>}

                    {(state === "FAILED" || state === "CANCELLED") && !artifact && <div className="mt-7 rounded-[var(--radius-press)] border border-[var(--error)] bg-[var(--error-subtle)] p-5" role="alert"><div className="flex items-start gap-3"><AlertCircle className="mt-0.5 shrink-0 text-[var(--foreground)]" size={18} /><div><p className="text-sm font-semibold text-[var(--foreground)]">{statusLabel(state)}</p><p className="mt-1 text-sm text-[var(--muted)]">{error || safeMessageForSearchablePdfCode(errorCodeValue || "ENGINE_FAILURE")}</p><p className="mt-2 text-xs text-[var(--muted)]">No new request was started automatically.</p></div></div><Button variant="secondary" size="sm" type="button" onClick={() => errorCodeValue === "INPUT_DOWNLOAD" ? reset() : pages.length > 0 ? prepareRetry() : reset()}><RefreshCw size={14} /> {errorCodeValue === "INPUT_DOWNLOAD" ? "Upload images again" : pages.length > 0 ? "Try again" : "Choose images"}</Button></div>}
                </section>

                {artifact && state === "SUCCEEDED" && <section className="overflow-hidden rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] "><div className="flex flex-col gap-4 border-b border-[var(--outline)] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"><div className="flex items-center gap-3"><CheckCircle2 className="text-[var(--foreground)]" size={22} /><div><h2 className="font-display text-[22px] leading-7 tracking-[-0.25px] font-medium text-[var(--foreground)]">Your searchable PDF is ready</h2><p className="mt-1 text-xs text-[var(--muted)]">{displayedFileNames.length} page{displayedFileNames.length === 1 ? "" : "s"} · {selectedLanguageName || "Selected language"}</p></div></div><div className="flex flex-wrap gap-2"><Button variant="primary" size="sm" type="button" onClick={download} disabled={isDownloading}><Download size={14} /> Download PDF</Button><Button variant="secondary" size="sm" type="button" onClick={reset} disabled={active}><RotateCcw size={14} /> New PDF</Button></div></div>{previewUrl && <div className="bg-[var(--background)] p-3 sm:p-5"><iframe title="Searchable PDF preview" src={previewUrl} className="h-[560px] w-full rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--page-paper)]" /></div>}<div className="border-t border-[var(--outline)] px-5 py-4 text-xs text-[var(--muted)] sm:px-6">The visual pages are preserved, with searchable text added by the server.</div></section>}
            </div>
        </>
    );
}
