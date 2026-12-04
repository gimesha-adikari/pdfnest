"use client";
import { captureCloudPdfOutputRestoration } from "@/lib/api";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, FileText, Highlighter, Languages, Loader2, RotateCcw, ShieldCheck, Strikethrough, Underline, AlertCircle } from "lucide-react";

import { useSharedTool } from "@/app/(site)/[toolId]/ClientToolLayout";
import { useAuth } from "@/context/AuthContext";
import OcrLanguagePicker from "@/components/tools/OcrLanguagePicker";
import PdfUploader from "@/components/pdf/PdfUploader";
import MarkupPdfPreview, { type MarkupFindState, type MarkupPreviewState, type MarkupTextSelection } from "@/components/tools/MarkupPdfPreview";
import { fetchOcrMarkupPreview, safeOcrMarkupPreviewMessage, type OcrMarkupPreview } from "@/lib/ocrMarkupPreview";
import { MarkupActivityGate, markupPreviewKey } from "@/lib/markupActivity";
import { JobSubmission, JobSubmissionRecoveryError, isConfirmedJobRejection } from "@/lib/jobSubmission";
import { rememberOcrMarkupPreview } from "@/lib/ocrMarkupPreviewCache";
import {
    cancelOcrAwareMarkup,
    downloadOcrAwareMarkup,
    getOcrAwareMarkupCapabilities,
    fetchOcrAwareMarkupJob,
    isMarkupCapacityRejection,
    OcrAwareMarkupError,
    safeOcrAwareMarkupMessage,
    submitOcrAwareMarkup,
    waitForOcrAwareMarkupJob,
    type OcrAwareMarkupAction,
    type OcrAwareMarkupCapabilities,
    type OcrAwareMarkupJob,
    type OcrAwareMarkupMode,
} from "@/lib/ocrAwareMarkupV2";
import { assertCloudProcessingAuthorizedInputs } from "@/lib/security/pdfInputPreparation";

import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
const MAX_PDF_BYTES = 100 * 1024 * 1024;

const LABELS: Record<OcrAwareMarkupAction, { title: string; verb: string; color: string }> = {
    highlight: { title: "Highlight text in PDF", verb: "Highlight", color: "#FFFF00" },
    underline: { title: "Underline text in PDF", verb: "Underline", color: "#2563EB" },
    strikeout: { title: "Strike out text in PDF", verb: "Strike out", color: "#DC2626" },
};

const ACTION_INSTRUCTIONS: Record<OcrAwareMarkupAction, string> = {
    highlight: "highlight it",
    underline: "underline it",
    strikeout: "strike it out",
};

const ICONS = { highlight: Highlighter, underline: Underline, strikeout: Strikethrough };
const DEFAULT_MODES: OcrAwareMarkupMode[] = ["smart", "ocr", "native"];

function applyCapabilities(next: OcrAwareMarkupCapabilities): OcrAwareMarkupCapabilities {
    return { ...next, languages: next.languages.filter((item) => item.code && item.name) };
}

function capabilityFailure(cause: unknown): string {
    if (cause instanceof OcrAwareMarkupError && (cause.status === 401 || cause.status === 403 || cause.code === "AUTHENTICATION_REQUIRED")) {
        return "Sign in to load available languages.";
    }
    if (cause instanceof OcrAwareMarkupError && cause.status === 0) return "We couldn't connect to the processing service.";
    return "We couldn't load the available languages.";
}

function errorMessage(cause: unknown): string {
    if (cause instanceof JobSubmissionRecoveryError) return cause.message;
    if (cause instanceof OcrAwareMarkupError) return safeOcrAwareMarkupMessage(cause.code);
    if (cause instanceof DOMException && cause.name === "AbortError") return "Markup processing was cancelled.";
    return "We couldn't connect to the processing service.";
}

function validatePdf(file: File): string | null {
    const hasPdfType = file.type === "application/pdf";
    const hasPdfExtension = file.name.toLocaleLowerCase().endsWith(".pdf");
    if (!hasPdfType && !hasPdfExtension) return "Choose a PDF file to continue.";
    if (file.size <= 0) return "This PDF is empty. Choose another file.";
    if (file.size > MAX_PDF_BYTES) return "This PDF is too large. Choose a file under 100 MB.";
    return null;
}

function formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function statusLabel(job: OcrAwareMarkupJob): string {
    if (job.status === "QUEUED") return "Queued";
    if (job.status === "RUNNING") {
        const currentPage = job.progress?.current_page;
        return currentPage ? `Processing page ${currentPage} of ${job.progress.total_pages}` : "Processing your PDF";
    }
    if (job.status === "SUCCEEDED") return "Complete";
    if (job.status === "CANCELLED") return "Cancelled";
    if (job.status === "FAILED") return "Could not complete";
    return "Processing";
}

export default function OcrAwareMarkupV2Workspace({ action }: { action: OcrAwareMarkupAction }) {
    const router = useRouter();
    const { toolId, file, setFile, setDownloadData } = useSharedTool();
    const currentInputRef = useRef(file);
    useLayoutEffect(() => { currentInputRef.current = file; }, [file]);
    const { openAuthModal, isAuthenticated, isGuest, isLoading: isAuthLoading } = useAuth();
    const [query, setQuery] = useState("");
    const [mode, setMode] = useState<OcrAwareMarkupMode>("smart");
    const [language, setLanguage] = useState("auto");
    const [color, setColor] = useState(LABELS[action].color);
    const [capabilities, setCapabilities] = useState<OcrAwareMarkupCapabilities | null>(null);
    const [capabilityError, setCapabilityError] = useState<string | null>(null);
    const [isLoadingCapabilities, setIsLoadingCapabilities] = useState(true);
    const [job, setJob] = useState<OcrAwareMarkupJob | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [uploadError, setUploadError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isPreviewProcessing, setIsPreviewProcessing] = useState(false);
    const [capacityRejected, setCapacityRejected] = useState(false);
    const [recoveryRequired, setRecoveryRequired] = useState(false);
    const [selection, setSelection] = useState<MarkupTextSelection | null>(null);
    const [previewState, setPreviewState] = useState<MarkupPreviewState>({ status: "idle", page: 1, pageCount: 0, pageHasSelectableText: false, pageHasScannedContent: false });
    const [ocrPreview, setOcrPreview] = useState<OcrMarkupPreview | null>(null);
    const [ocrPreviewStatus, setOcrPreviewStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
    const [ocrPreviewError, setOcrPreviewError] = useState<string | null>(null);
    const [findQuery, setFindQuery] = useState("");
    const [submittedFindQuery, setSubmittedFindQuery] = useState("");
    const [findOccurrence, setFindOccurrence] = useState(0);
    const [findState, setFindState] = useState<MarkupFindState>({ count: 0, activeIndex: -1, current: null });
    const previewPageRef = useRef(1);
    const activityRef = useRef(new MarkupActivityGate());
    const submissionRef = useRef(new JobSubmission());
    const mountedRef = useRef(true);
    const cancelRequestedRef = useRef(false);
    const previewContextRef = useRef<{ file: File | null; language: string; page: number } | null>(null);
    const attemptedPreviewKeyRef = useRef<string | null>(null);
    const ocrPreviewCacheRef = useRef<Map<string, OcrMarkupPreview>>(new Map());
    const abortRef = useRef<AbortController | null>(null);
    const ocrPreviewRequestRef = useRef<{ key: string; controller: AbortController } | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const loadCapabilities = useCallback(async () => {
        setIsLoadingCapabilities(true);
        setCapabilityError(null);
        try {
            const next = applyCapabilities(await getOcrAwareMarkupCapabilities());
            if (next.languages.length === 0) throw new OcrAwareMarkupError("UNSUPPORTED_LANGUAGE", "No languages are available.", 200);
            setCapabilities(next);
        } catch (cause) {
            setCapabilities(null);
            setCapabilityError(capabilityFailure(cause));
        } finally {
            setIsLoadingCapabilities(false);
        }
    }, []);

    useEffect(() => {
        // Capability discovery is an external request; its completion updates UI state.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        void loadCapabilities();
    }, [loadCapabilities]);

    useEffect(() => {
        mountedRef.current = true;
        return () => {
            mountedRef.current = false;
            abortRef.current?.abort();
            ocrPreviewRequestRef.current?.controller.abort();
        };
    }, []);

    useEffect(() => {
        previewContextRef.current = { file, language, page: previewState.page };
    }, [file, language, previewState.page]);

    const openFileChooser = useCallback(() => {
        const input = fileInputRef.current;
        if (!input) return;
        // Clear only the native input value. The selected document stays intact
        // until a replacement file is actually chosen.
        input.value = "";
        input.click();
    }, []);

    const cancelActiveJobWithoutAwait = useCallback(() => {
        abortRef.current?.abort();
        if (job && ["QUEUED", "RUNNING"].includes(job.status)) {
            void cancelOcrAwareMarkup(job.job_id).catch(() => undefined);
        }
    }, [job]);

    const handleFilesAccepted = (files: File[]) => {
        if (abortRef.current) return;
        const nextFile = files[0];
        if (!nextFile) return;
        const validationError = validatePdf(nextFile);
        if (validationError) {
            setUploadError(validationError);
            return;
        }

        // A rejected replacement must preserve the existing uncertain operation.
        if (!submissionRef.current.reset()) return;
        setRecoveryRequired(false);
        cancelActiveJobWithoutAwait();
        // Keep an in-flight preview excluded until its actual response settles.
        // A replacement invalidates its UI evidence without assuming termination.
        previewContextRef.current = null;
        ocrPreviewCacheRef.current.clear();
        setUploadError(null);
        setError(null);
        setCapacityRejected(false);
        setJob(null);
        setSelection(null);
        setQuery("");
        setLanguage("auto");
        setMode("smart");
        setOcrPreview(null);
        setOcrPreviewStatus("idle");
        setOcrPreviewError(null);
        setFindQuery("");
        setSubmittedFindQuery("");
        setFindOccurrence(0);
        setFindState({ count: 0, activeIndex: -1, current: null });
        setFile(nextFile);
    };

    const handleTextSelected = useCallback((nextSelection: MarkupTextSelection) => {
        setSelection(nextSelection);
        setQuery(nextSelection.text);
        setMode(nextSelection.source === "ocr" ? "ocr" : "native");
        setError(null);
    }, []);

    const handleFindStateChange = useCallback((next: MarkupFindState) => {
        setFindState(next);
    }, []);

    const handlePreviewStateChange = useCallback((next: MarkupPreviewState) => {
        if (previewPageRef.current !== next.page) {
            previewPageRef.current = next.page;
            setSelection(null);
            setQuery("");
            setError(null);
        }
        setPreviewState(next);
    }, []);

    const runFind = useCallback(() => {
        const nextQuery = findQuery.trim();
        setSubmittedFindQuery(nextQuery);
        setFindOccurrence(0);
        setError(null);
    }, [findQuery]);

    const selectFindOccurrence = () => {
        if (findState.current) handleTextSelected(findState.current);
    };

    const previousFindOccurrence = useCallback(() => {
        if (findState.count === 0) return;
        setFindOccurrence((findState.activeIndex - 1 + findState.count) % findState.count);
    }, [findState.activeIndex, findState.count]);

    const nextFindOccurrence = useCallback(() => {
        if (findState.count === 0) return;
        setFindOccurrence((findState.activeIndex + 1) % findState.count);
    }, [findState.activeIndex, findState.count]);

    const handleLanguageChange = useCallback((value: string) => {
        previewContextRef.current = null;
        setLanguage(value);
        setOcrPreview(null);
        setOcrPreviewStatus("idle");
        setOcrPreviewError(null);
        setFindQuery("");
        setSubmittedFindQuery("");
        setFindOccurrence(0);
        setFindState({ count: 0, activeIndex: -1, current: null });
        if (selection?.source === "ocr") {
            setSelection(null);
            setQuery("");
        }
    }, [selection]);

    useEffect(() => {
        const previewFile = file;
        const finalActive = isSubmitting || recoveryRequired || Boolean(job && ["QUEUED", "RUNNING"].includes(job.status));
        if (!previewFile || !capabilities || !isAuthenticated || isAuthLoading || finalActive || !previewState.pageHasScannedContent) return;

        const previewKey = markupPreviewKey(previewFile, language, previewState.page);
        const cachedPreview = ocrPreviewCacheRef.current.get(previewKey);
        if (cachedPreview) {
            setOcrPreview((current) => {
                const pages = [...(current?.pages || []).filter((item) => item.page_number !== previewState.page), ...cachedPreview.pages];
                return { ...cachedPreview, page_count: cachedPreview.page_count || current?.page_count || previewState.pageCount, pages };
            });
            setOcrPreviewStatus("ready");
            setOcrPreviewError(null);
            return;
        }
        // A failed preview is not automatically retried on a state rerender.
        if (attemptedPreviewKeyRef.current === previewKey) return;
        const activity = activityRef.current.begin("preview");
        if (!activity) return;
        attemptedPreviewKeyRef.current = previewKey;
        const controller = new AbortController();
        ocrPreviewRequestRef.current = { key: previewKey, controller };
        setIsPreviewProcessing(true);
        setOcrPreviewStatus("loading");
        setOcrPreviewError(null);
        const isCurrent = () => {
            const context = previewContextRef.current;
            return mountedRef.current && !controller.signal.aborted && activityRef.current.owns(activity) &&
                context?.file === previewFile && context.language === language && context.page === previewState.page;
        };
        void fetchOcrMarkupPreview(previewFile, language, previewState.page - 1, controller.signal)
            .then((next) => {
                if (!isCurrent()) return;
                rememberOcrMarkupPreview(ocrPreviewCacheRef.current, previewKey, next);
                setOcrPreview((current) => {
                    const pages = [...(current?.pages || []).filter((item) => item.page_number !== previewState.page), ...next.pages];
                    return { ...next, page_count: next.page_count || current?.page_count || previewState.pageCount, pages };
                });
                setOcrPreviewStatus("ready");
            })
            .catch((cause: unknown) => {
                if (!isCurrent()) return;
                setOcrPreview((current) => current ? { ...current, pages: current.pages.filter((item) => item.page_number !== previewState.page) } : null);
                setOcrPreviewStatus("error");
                setOcrPreviewError(safeOcrMarkupPreviewMessage(cause));
            })
            .finally(() => {
                if (ocrPreviewRequestRef.current?.controller === controller) ocrPreviewRequestRef.current = null;
                if (activityRef.current.finish(activity) && mountedRef.current) setIsPreviewProcessing(false);
            });
    }, [capabilities, file, isAuthLoading, isAuthenticated, language, previewState.page, previewState.pageCount, previewState.pageHasScannedContent, isSubmitting, isPreviewProcessing, job, recoveryRequired]);

    const submit = useCallback(async () => {
        const selectedGeometry = selection?.geometry;
        if (!file || (!query.trim() && !selectedGeometry) || !capabilities ||
            isSubmitting || (!recoveryRequired && job && ["QUEUED", "RUNNING"].includes(job.status)) ||
            previewState.status === "idle" || previewState.status === "loading" ||
            (previewState.pageHasScannedContent && ocrPreviewStatus === "idle")) return;
        if (!isAuthenticated) {
            openAuthModal("login");
            return;
        }
        // Synchronous guard also protects form submission and double clicks
        // before React has rendered either busy flag.
        const activity = activityRef.current.begin("submission");
        if (!activity) return;
        let attempt;
        try {
            assertCloudProcessingAuthorizedInputs([file], toolId || `${action}-pdf-v2`);
            attempt = submissionRef.current.begin([file], JSON.stringify({ action, query: query.trim(), mode, language, color, selection: selectedGeometry }));
        } catch (cause) {
            setError(errorMessage(cause));
            activityRef.current.finish(activity);
            return;
        }
        if (!attempt) { activityRef.current.finish(activity); return; }
        setError(null);
        setCapacityRejected(false);
        setJob(null);
        setDownloadData(null);
        const restoreOutput = captureCloudPdfOutputRestoration(file, toolId || `${action}-pdf-v2`);
        setIsSubmitting(true);
        setRecoveryRequired(false);
        cancelRequestedRef.current = false;
        const controller = new AbortController();
        abortRef.current = controller;
        const isCurrent = () => mountedRef.current && currentInputRef.current === file && !controller.signal.aborted && activityRef.current.owns(activity);
        const updateJob = (next: OcrAwareMarkupJob) => { if (isCurrent()) setJob(next); };

        try {
            const created = attempt.jobId ? await fetchOcrAwareMarkupJob(attempt.jobId) :
                await submitOcrAwareMarkup(action, file, query.trim(), mode, language, color, selectedGeometry, attempt.identity);
            if (!created || typeof created.job_id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(created.job_id)) {
                throw new OcrAwareMarkupError("INVALID_ENGINE_OUTPUT", "Invalid job reference.", 202);
            }
            submissionRef.current.accepted(attempt, created.job_id);
            if (!isCurrent()) return;
            updateJob(created);
            if (cancelRequestedRef.current) await cancelOcrAwareMarkup(created.job_id);
            const completed = await waitForOcrAwareMarkupJob(created.job_id, updateJob, controller.signal);
            if (!isCurrent()) return;
            updateJob(completed);
            if (completed.status !== "SUCCEEDED") {
                submissionRef.current.rejected(attempt);
                setError(safeOcrAwareMarkupMessage(completed.error?.code || completed.status));
                return;
            }
            if (cancelRequestedRef.current) return;
            const downloaded = await downloadOcrAwareMarkup(created.job_id);
            if (!isCurrent() || cancelRequestedRef.current) return;
            const blob = await restoreOutput(downloaded, controller.signal);
            if (!isCurrent() || cancelRequestedRef.current) return;
            const suffix = action === "highlight" ? "highlighted" : action === "underline" ? "underlined" : "strikeout";
            const baseName = file.name.replace(/\.pdf$/i, "");
            setDownloadData({ blob, fileName: `${baseName}-${suffix}.pdf` });
            router.push(`/${toolId || `${action}-pdf-v2`}/download`);
        } catch (cause) {
            const rejected = !attempt.jobId && isConfirmedJobRejection(cause);
            if (rejected) submissionRef.current.rejected(attempt);
            if (isCurrent()) {
                setRecoveryRequired(!rejected);
                setCapacityRejected(isMarkupCapacityRejection(cause));
                setError(isMarkupCapacityRejection(cause)
                    ? safeOcrAwareMarkupMessage("SERVER_BUSY") : rejected ? errorMessage(cause) :
                        `${errorMessage(cause)} Recover retries the same operation; your document and mark are kept.`);
            }
        } finally {
            submissionRef.current.finish(attempt);
            if (abortRef.current === controller) abortRef.current = null;
            if (activityRef.current.finish(activity) && mountedRef.current) setIsSubmitting(false);
        }
    }, [action, capabilities, color, file, isAuthenticated, language, mode, openAuthModal, query, router, selection?.geometry, setDownloadData, toolId, isSubmitting, job, previewState.status, previewState.pageHasScannedContent, ocrPreviewStatus, recoveryRequired]);

    const cancel = useCallback(async () => {
        // Keep polling/exclusion until the accepted job reports a terminal state.
        cancelRequestedRef.current = true;
        const controller = abortRef.current;
        if (job && ["QUEUED", "RUNNING"].includes(job.status)) {
            try {
                const cancelled = await cancelOcrAwareMarkup(job.job_id);
                if (mountedRef.current && abortRef.current === controller) setJob(cancelled);
            } catch {
                if (mountedRef.current && abortRef.current === controller) setError("We couldn't cancel this markup job.");
            }
        }
    }, [job]);

    const startOver = useCallback(() => {
        if (abortRef.current) return;
        if (!submissionRef.current.reset()) return;
        setRecoveryRequired(false);
        cancelActiveJobWithoutAwait();
        setFile(null);
        setQuery("");
        setSelection(null);
        setJob(null);
        setError(null);
        setUploadError(null);
        setLanguage("auto");
        setMode("smart");
        setOcrPreview(null);
        setOcrPreviewStatus("idle");
        setOcrPreviewError(null);
        previewContextRef.current = null;
        ocrPreviewCacheRef.current.clear();
        setFindQuery("");
        setSubmittedFindQuery("");
        setFindOccurrence(0);
        setFindState({ count: 0, activeIndex: -1, current: null });
        openFileChooser();
    }, [cancelActiveJobWithoutAwait, openFileChooser, setFile]);

    const meta = LABELS[action];
    const Icon = ICONS[action];
    const availableModes = (capabilities?.modes || DEFAULT_MODES).filter((item, index, values) => values.indexOf(item) === index);
    const active = isSubmitting || (!recoveryRequired && Boolean(job && ["QUEUED", "RUNNING"].includes(job.status)));
    const canShowOcrPreview = isAuthenticated && !isAuthLoading && Boolean(capabilities);
    const visibleOcrPreview = canShowOcrPreview ? ocrPreview : null;
    const visibleOcrPreviewStatus = canShowOcrPreview ? ocrPreviewStatus : "idle";
    const visibleOcrPreviewError = canShowOcrPreview ? ocrPreviewError : null;
    const hasSelectedGeometry = Boolean(selection?.geometry);
    const disabledReason = isSubmitting
        ? "Processing…"
        : isPreviewProcessing || previewState.status === "loading" || (file && previewState.status === "idle") || (previewState.pageHasScannedContent && ocrPreviewStatus === "idle")
            ? "Preparing selectable text… Your selection is kept. Apply your mark when preview processing finishes."
        : !file
            ? "Choose a PDF first."
            : uploadError
                ? uploadError
                : isLoadingCapabilities
                    ? "Loading available languages…"
                    : !capabilities
                        ? "Languages unavailable."
                        : !query.trim() && !hasSelectedGeometry
                            ? "Select text in the preview or enter a phrase."
                            : isAuthLoading || !isAuthenticated
                                ? "Sign in required."
                                : null;
    const canSubmit = !disabledReason;

    return (
        <div className="mx-auto w-full max-w-7xl space-y-6" data-testid={`markup-v2-${action}`}>
            <div className="text-center">
                <div className="mb-4 flex justify-center"><div className="flex h-12 w-12 items-center justify-center rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--container)]"><FileText className="text-[var(--primary)]" /></div></div>
                <h1 className="text-3xl font-medium text-[var(--foreground)]">{meta.title}</h1>
                <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[var(--muted)]">Review your PDF, select text visually or find a phrase, then {ACTION_INSTRUCTIONS[action]} with a durable PDF result.</p>
            </div>

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(20rem,0.65fr)] lg:items-start">
                <div className="space-y-4">
                    <section className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-4  sm:p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <h2 className="text-base font-medium text-[var(--foreground)]">Review your document</h2>
                                <p className="mt-1 text-xs text-[var(--muted)]">Check the page and drag across selectable text before you apply a mark.</p>
                            </div>
                            {file && <button type="button" data-testid="markup-v2-choose-another" onClick={openFileChooser} disabled={active} className="inline-flex items-center gap-2 rounded-[var(--radius-press)] border border-[var(--outline)] px-3 py-2 text-xs font-semibold"><RotateCcw size={14} /> Choose another PDF</button>}
                        </div>
                        <div className="mt-4">
                            <MarkupPdfPreview file={file} ocrPreview={visibleOcrPreview} ocrPreviewStatus={visibleOcrPreviewStatus} ocrPreviewError={visibleOcrPreviewError} findQuery={submittedFindQuery} activeFindOccurrence={findOccurrence} onTextSelected={handleTextSelected} onFindStateChange={handleFindStateChange} onStateChange={handlePreviewStateChange} />
                        </div>
                    </section>
                </div>

                <form onSubmit={(event) => { event.preventDefault(); void submit(); }} className="space-y-5 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-5  sm:p-6">
                    <div>
                        <h2 className="text-base font-medium text-[var(--foreground)]">Set up your mark</h2>
                        <p className="mt-1 text-xs text-[var(--muted)]">Choose text in the preview or use Find text for a keyboard-friendly workflow.</p>
                    </div>

                    <div className="block text-sm font-medium text-[var(--foreground)]">
                        <span>PDF document</span>
                        <div className="mt-2 flex flex-wrap items-center gap-3">
                            {!file && <button type="button" data-testid="markup-v2-choose-pdf" onClick={openFileChooser} disabled={active} className="inline-flex items-center gap-2 rounded-[var(--radius-press)] bg-[var(--primary)] px-3 py-2 text-sm font-semibold text-[var(--on-primary)]"><FileText size={15} /> Choose PDF</button>}
                            <span className="text-xs font-normal text-[var(--muted)]">Choose a PDF to review before applying a mark.</span>
                        </div>
                        <PdfUploader
                            inputRef={fileInputRef}
                            onFilesAccepted={handleFilesAccepted}
                            title="Choose a PDF document"
                            description="Choose a PDF to review before applying a mark."
                            accept="application/pdf,.pdf"
                            multiple={false}
                            protectedFileHandling="fail-closed"
                            showDropZone={false}
                        />
                    </div>
                    {file && <div data-testid="markup-v2-selected-file" className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--container)] px-3 py-2 text-sm"><p className="truncate font-semibold text-[var(--foreground)]">{file.name}</p><p className="mt-1 text-xs text-[var(--muted)]">{formatFileSize(file.size)} · PDF selected</p></div>}
                    {uploadError && <div className="flex items-start gap-2 border-l-2 border-[var(--error)] pl-2"><AlertCircle size={14} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--error)]" /><span aria-hidden="true" className="mt-px shrink-0 font-mono text-[11px] font-medium uppercase leading-[15px] tracking-[0.8px] text-[var(--foreground)]">Error</span><p role="alert" data-testid="markup-v2-upload-error" className="min-w-0 text-xs text-[var(--foreground)]">{uploadError}</p></div>}

                    <label className="block text-sm font-medium text-[var(--foreground)]">
                        <span>Text to {meta.verb.toLowerCase()}</span>
                        <Input data-testid="markup-v2-query" aria-label="Text query" value={query} onChange={(event) => { setQuery(event.target.value); setSelection(null); setError(null); }} placeholder="Select text in the preview or enter an exact phrase" />
                    </label>

                    <div className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--container)] p-3" data-testid="markup-v2-find">
                        <label className="block text-sm font-medium text-[var(--foreground)]" htmlFor="markup-v2-find-query">
                            <span>Find text in this page</span>
                            <div className="mt-2 flex gap-2">
                                <Input id="markup-v2-find-query" data-testid="markup-v2-find-query" aria-label="Find text in this page" value={findQuery} onChange={(event) => { const value = event.target.value; setFindQuery(value); if (!value.trim()) { setSubmittedFindQuery(""); setFindOccurrence(0); } }} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); runFind(); } }} placeholder="Search the visible page" />
                                <button type="button" data-testid="markup-v2-find-submit" onClick={runFind} disabled={!findQuery.trim()} className="rounded-[var(--radius-press)] border border-[var(--primary)] px-3 py-2 text-xs font-semibold text-[var(--primary)] disabled:cursor-not-allowed disabled:opacity-50">Find</button>
                            </div>
                        </label>
                        {submittedFindQuery && <div className="mt-3 flex flex-wrap items-center gap-2 text-xs" role="status" aria-live="polite" data-testid="markup-v2-find-status">
                            {findState.count === 0 ? <span className="font-semibold text-[var(--foreground)]">No matches on this page.</span> : <><span className="font-semibold text-[var(--foreground)]">Match {findState.activeIndex + 1} of {findState.count}</span><button type="button" data-testid="markup-v2-find-previous" onClick={previousFindOccurrence} aria-label="Previous text match" className="rounded border border-[var(--outline)] px-2 py-1">Previous</button><button type="button" data-testid="markup-v2-find-next" onClick={nextFindOccurrence} aria-label="Next text match" className="rounded border border-[var(--outline)] px-2 py-1">Next</button><button type="button" data-testid="markup-v2-find-select" onClick={selectFindOccurrence} disabled={!findState.current} className="rounded bg-[var(--primary)] px-2 py-1 font-semibold text-[var(--on-primary)] disabled:cursor-not-allowed disabled:opacity-50">Use this match</button></>}
                        </div>}
                        <p className="mt-2 text-xs text-[var(--muted)]">Find highlights text already discovered on the visible page. It does not start the final mark.</p>
                    </div>

                    {selection && <div data-testid="markup-v2-selection-summary" className="rounded-[var(--radius-press)] border border-[var(--primary)] bg-[var(--container)] px-3 py-3 text-xs text-[var(--muted)]"><p className="font-semibold text-[var(--foreground)]">Selected text</p><p className="mt-1 break-words">“{selection.text}”</p><p className="mt-2">Page {selection.page} · {selection.geometry ? "Only this selected range will be marked." : "All matching occurrences will be marked."}</p></div>}
                    {query.trim() && !selection && <p className="text-xs text-[var(--muted)]">Find text mode marks every matching occurrence of this phrase.</p>}

                    <label className="block text-sm font-medium text-[var(--foreground)]">
                        <span>How should we find the text?</span>
                        <Select data-testid="markup-v2-mode" aria-label="How should we find the text?" value={mode} onChange={(event) => setMode(event.target.value as OcrAwareMarkupMode)} disabled={active}>
                            {availableModes.map((item) => <option key={item} value={item}>{item === "smart" ? "Smart (recommended)" : item === "ocr" ? "Recognize scanned text" : "Use existing PDF text"}</option>)}
                        </Select>
                        <span className="mt-2 block text-xs font-normal text-[var(--muted)]">{mode === "smart" ? "Uses existing PDF text when available and OCR when needed." : mode === "ocr" ? "Finds text in image-based pages with OCR." : "Uses the PDF's existing text layer."}</span>
                    </label>

                    <div className="rounded-[var(--radius-press)] border border-[var(--outline)] p-4">
                        <div className="flex items-center gap-2 text-sm font-medium text-[var(--foreground)]"><Languages size={16} className="text-[var(--primary)]" /> Language</div>
                        <p className="mt-1 text-xs text-[var(--muted)]">Detect automatically, or choose languages manually when the document needs guidance.</p>
                        {isLoadingCapabilities ? <p className="mt-3 text-xs text-[var(--muted)]">Loading available languages…</p> : capabilityError ? <div className="mt-3 space-y-3"><p role="alert" className="text-xs text-[var(--foreground)]">{capabilityError}</p><button type="button" data-testid="markup-v2-capability-retry" onClick={() => void loadCapabilities()} className="rounded-[var(--radius-press)] border border-[var(--outline)] px-3 py-1.5 text-xs font-semibold">Try again</button></div> : <OcrLanguagePicker languages={capabilities?.languages || []} value={language} onChange={handleLanguageChange} disabled={active} />}
                    </div>

                    <label className="block text-sm font-medium text-[var(--foreground)]">Mark color<input aria-label="Mark color" type="color" value={color} onChange={(event) => setColor(event.target.value)} disabled={active} className="mt-2 h-10 w-full cursor-pointer rounded-[var(--radius-press)] border border-[var(--outline)] bg-transparent p-1" /></label>

                    {isGuest && <div className="rounded-[var(--radius-press)] border border-[var(--success)] bg-[var(--success-subtle)] px-3 py-3 text-xs text-[var(--muted)]"><p className="flex items-center gap-2 font-semibold text-[var(--foreground)]"><ShieldCheck size={14} /> Guest access is available.</p><p className="mt-1">Guest usage limits still apply to processing.</p></div>}
                    {!isAuthLoading && !isAuthenticated && <div className="rounded-[var(--radius-press)] border border-[var(--warning)] bg-[var(--warning-subtle)] px-3 py-3 text-xs text-[var(--muted)]"><p className="flex items-center gap-2 font-semibold text-[var(--foreground)]"><ShieldCheck size={14} /> Sign in to continue when guest access is unavailable.</p><Button variant="secondary" size="sm" type="button" onClick={() => openAuthModal("login")}>Sign in</Button></div>}

                    <div className="flex flex-wrap gap-3">
                        <button data-testid="markup-v2-submit" type="submit" disabled={!canSubmit || active} className="inline-flex items-center gap-2 rounded-[var(--radius-press)] bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-[var(--on-primary)] disabled:cursor-not-allowed disabled:opacity-50">{isSubmitting ? <Loader2 className="animate-spin motion-reduce:animate-none" size={16} /> : <Icon size={16} />}{isSubmitting ? "Processing" : recoveryRequired ? `Recover ${meta.verb.toLowerCase()}` : capacityRejected ? `Retry ${meta.verb.toLowerCase()}` : `${meta.verb} text`}</button>
                        {active && <button data-testid="markup-v2-cancel" type="button" onClick={() => void cancel()} className="inline-flex items-center gap-2 rounded-[var(--radius-press)] border border-[var(--outline)] px-4 py-2 text-sm font-semibold">Cancel processing</button>}
                        <button data-testid="markup-v2-reset" type="button" onClick={startOver} disabled={active} className="inline-flex items-center gap-2 rounded-[var(--radius-press)] border border-[var(--outline)] px-4 py-2 text-sm"><RotateCcw size={16} /> Start over</button>
                    </div>
                    {disabledReason && <p data-testid="markup-v2-disabled-reason" className="text-xs text-[var(--muted)]">{disabledReason}</p>}

                    {job && <div aria-live="polite" data-testid="markup-v2-job-status" className="rounded-[var(--radius-press)] border border-[var(--outline)] p-3 text-sm"><div className="flex items-center gap-2 font-semibold text-[var(--foreground)]"><span>{statusLabel(job)}</span>{job.status === "SUCCEEDED" && <CheckCircle2 className="text-[var(--foreground)]" size={17} />}</div><p className="mt-1 text-xs text-[var(--muted)]">{job.progress?.completed_pages || 0}/{job.progress?.total_pages || 0} pages · {job.progress?.percent || 0}%</p></div>}
                    {error && <p role="alert" data-testid="markup-v2-error" className="rounded-[var(--radius-press)] border border-[var(--error)] bg-[var(--error-subtle)] px-3 py-2 text-sm text-[var(--foreground)]">{error}</p>}
                </form>
            </div>

            {previewState.status === "loading" && <span className="sr-only" role="status">Loading PDF preview</span>}
        </div>
    );
}
