"use client";

import MarkdownPreview from "@/components/markdown/MarkdownPreview";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Clipboard, Download, FileText, Loader2, RotateCcw, ShieldCheck, UploadCloud, XCircle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useSharedTool } from "@/app/(site)/[toolId]/ClientToolLayout";
import PdfToolHero from "@/components/pdf/PdfToolHero";
import PdfUploader from "@/components/pdf/PdfUploader";
import OcrLanguagePicker from "@/components/tools/OcrLanguagePicker";
import { useBackendOnlyToolAvailability } from "@/components/pdf/BackendOnlyToolGuard";
import BackendUnavailableNotice from "@/components/pdf/BackendUnavailableNotice";
import { assertCloudProcessingAuthorized } from "@/lib/security/pdfInputPreparation";
import {
    cancelStructuredOcrV2Job, createStructuredOcrV2Job, getStructuredOcrV2Job, getStructuredOcrV2Result,
    getStructuredCapabilities, normalizeStructuredState, safeStructuredMessage, structuredDownloadName,
    type StructuredOcrV2Capabilities, type StructuredOcrV2Job, type StructuredOcrV2Profile, type StructuredOcrV2Result, type StructuredOcrV2RoutingPolicy, type StructuredOcrV2State,
    StructuredOcrV2ApiError, projectStructuredWarnings, isGoneStructuredError, isTransientStructuredError,
} from "@/lib/structuredOcrV2";

import { Button } from "@/components/ui/Button";
import { RollerBar } from "@/components/ui/Roller";
const JOB_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// After the first failed status poll, nine retries over ~57 s (10 attempts in all)
// before the page says the connection was lost. The job keeps running server-side.
const POLL_RETRY_DELAYS_MS = [2000, 3000, 4000, 5000, 6000, 7000, 8000, 10000, 12000];
const DEFAULT_LANGUAGE = "eng";
const PROGRESS_HINT = "Scanned documents can take a few minutes. You can leave this page and come back; your job keeps running.";
const LOST_CONNECTION_MESSAGE = "Lost connection to the document service. Your job may still be running.";

function keyFor(profile: StructuredOcrV2Profile): string { return `pdfnest:ocr-v2:${profile.toLowerCase()}:active-job`; }

interface SavedJob {
    jobId: string;
    fileName: string;
    fileSize?: number;
    fileLastModified?: number;
    idempotencyKey?: string;
    language?: string;
    routingPolicy?: StructuredOcrV2RoutingPolicy;
    startedAt?: number;
}

function readSavedJob(profile: StructuredOcrV2Profile): SavedJob | null {
    try {
        const raw = JSON.parse(window.localStorage.getItem(keyFor(profile)) || "null") as Record<string, unknown> | null;
        if (!raw || !isJobId(raw.jobId)) return null;
        const policy = raw.routingPolicy;
        return {
            jobId: raw.jobId,
            fileName: typeof raw.fileName === "string" ? raw.fileName : "",
            fileSize: typeof raw.fileSize === "number" ? raw.fileSize : undefined,
            fileLastModified: typeof raw.fileLastModified === "number" ? raw.fileLastModified : undefined,
            idempotencyKey: typeof raw.idempotencyKey === "string" ? raw.idempotencyKey : undefined,
            language: typeof raw.language === "string" ? raw.language : undefined,
            routingPolicy: policy === "AUTO" || policy === "FAST" || policy === "QUALITY" ? policy : undefined,
            startedAt: typeof raw.startedAt === "number" && Number.isFinite(raw.startedAt) ? raw.startedAt : undefined,
        };
    } catch { return null; }
}

function writeSavedJob(profile: StructuredOcrV2Profile, saved: SavedJob): void {
    try { window.localStorage.setItem(keyFor(profile), JSON.stringify(saved)); } catch { /* optional resume state */ }
}

function clearSavedJob(profile: StructuredOcrV2Profile): void {
    try { window.localStorage.removeItem(keyFor(profile)); } catch { /* optional resume state */ }
}

/** A saved job belongs to the selected file only when name, size and modification time all match. */
function savedJobMatchesFile(saved: SavedJob, file: File): boolean {
    return saved.fileName === file.name && saved.fileSize === file.size && saved.fileLastModified === file.lastModified;
}

function defaultLanguage(languages: Array<{ code: string }>): string {
    return languages.some((item) => item.code === DEFAULT_LANGUAGE) ? DEFAULT_LANGUAGE : (languages[0]?.code || "");
}

function formatElapsed(ms: number): string {
    const total = Math.max(0, Math.floor(ms / 1000));
    const hours = Math.floor(total / 3600); const minutes = Math.floor((total % 3600) / 60); const seconds = total % 60;
    const pad = (value: number) => String(value).padStart(2, "0");
    return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${minutes}:${pad(seconds)}`;
}
function safeError(error: unknown): string { return error instanceof StructuredOcrV2ApiError ? safeStructuredMessage(error.code) : safeStructuredMessage("STRUCTURED_OUTPUT_INVALID"); }
function errorCode(error: unknown): string { return error instanceof StructuredOcrV2ApiError ? error.code : "STRUCTURED_OUTPUT_INVALID"; }
function isJobId(value: unknown): value is string { return typeof value === "string" && JOB_ID_PATTERN.test(value); }
interface Props { profile: StructuredOcrV2Profile; }

export default function StructuredDocumentV2Workspace({ profile }: Props) {
    const router = useRouter();
    const { openAuthModal, requireAuth, isAuthenticated, isGuest, isLoading: authLoading } = useAuth();
    const { toolId, toolConfig, file, setFile } = useSharedTool();
    const { isExecutable, unavailableService } = useBackendOnlyToolAvailability();
    const isMarkdown = profile === "PDF_MARKDOWN_V2";
    const targetRoute = toolId ? `/${toolId}` : (isMarkdown ? "/pdf-to-markdown-v2" : "/document-extraction-v2");
    const canUseProduct = isAuthenticated;
    const title = isMarkdown ? "Convert PDF to Markdown" : "Extract Data from PDF";
    const description = isMarkdown ? "Turn native, scanned, and mixed PDFs into clean Markdown with durable processing." : "Extract structured text, sections, lists, tables, and document content from scanned or digital PDFs.";
    const [capabilities, setCapabilities] = useState<StructuredOcrV2Capabilities | null>(null);
    const [capabilityError, setCapabilityError] = useState<StructuredOcrV2ApiError | null>(null);
    const [isLoadingCapabilities, setIsLoadingCapabilities] = useState(false);
    const [language, setLanguage] = useState("");
    const [routingPolicy, setRoutingPolicy] = useState<StructuredOcrV2RoutingPolicy>("AUTO");
    const [state, setState] = useState<StructuredOcrV2State>(file ? "FILE_READY" : "IDLE");
    const [jobId, setJobId] = useState<string | null>(null);
    const [job, setJob] = useState<StructuredOcrV2Job | null>(null);
    const [result, setResult] = useState<StructuredOcrV2Result | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [errorCodeValue, setErrorCodeValue] = useState<string | null>(null);
    const [resumedFileName, setResumedFileName] = useState("");
    const [copyState, setCopyState] = useState(false);
    const [connectionLost, setConnectionLost] = useState(false);
    const [startedAt, setStartedAt] = useState<number | null>(null);
    const [now, setNow] = useState(() => Date.now());
    const inputRef = useRef<HTMLInputElement>(null);
    const loadedResultRef = useRef<string | null>(null);
    const fileName = file?.name || resumedFileName || "your PDF";
    const effectiveState: StructuredOcrV2State = state === "IDLE" && file ? "FILE_READY" : state;
    const active = effectiveState === "SUBMITTING" || effectiveState === "QUEUED" || effectiveState === "RUNNING" || effectiveState === "CANCELLING";
    const languageFallback = effectiveState === "FAILED" && errorCodeValue === "LANGUAGE_DETECTION_UNCERTAIN";
    const languageReady = language !== "" && (!languageFallback || language !== "auto");
    const canSubmit = Boolean(file && canUseProduct && isExecutable && capabilities && languageReady && (effectiveState === "FILE_READY" || languageFallback));
    const polling = Boolean(jobId) && active && !connectionLost && canUseProduct;
    // Pages and percent come from completed/total, never from the server percent.
    const totalPages = Math.max(0, job?.progress?.total_pages || 0);
    const completedPages = Math.max(0, Math.min(totalPages, job?.progress?.completed_pages || 0));
    const progressPercent = totalPages > 0 && completedPages > 0 ? Math.round((completedPages / totalPages) * 100) : undefined;
    const startMs = startedAt ?? (job?.created_at ? Date.parse(job.created_at) : Number.NaN);
    const elapsed = Number.isFinite(startMs) ? formatElapsed(now - startMs) : null;
    const phaseLabel = effectiveState === "SUBMITTING" ? "Uploading" : effectiveState === "QUEUED" ? "Queued" : effectiveState === "CANCELLING" ? "Cancelling" : "Processing";
    const resultText = useMemo(() => result ? (isMarkdown ? result.markdown || "" : JSON.stringify(result, null, 2)) : "", [isMarkdown, result]);
    const formattingNotes = useMemo(() => projectStructuredWarnings(result?.warnings || []), [result?.warnings]);

    const loadCapabilities = useCallback(async () => {
        setIsLoadingCapabilities(true);
        setCapabilityError(null);
        try {
            const next = await getStructuredCapabilities();
            const usableLanguages = next.languages.filter((item) => item.code && item.name);
            if (usableLanguages.length === 0) throw new StructuredOcrV2ApiError("UNSUPPORTED_LANGUAGE", "No OCR languages are currently available.", 200);
            setCapabilities({ ...next, languages: usableLanguages });
            // English is the default; auto-detect stays selectable but is slower on long scans.
            setLanguage((current) => {
                if (current === "auto") return current;
                if (current === "") return defaultLanguage(usableLanguages);
                return current.split("+").filter((code) => usableLanguages.some((item) => item.code === code)).join("+");
            });
        } catch (loadError) {
            setCapabilities(null);
            setCapabilityError(loadError instanceof StructuredOcrV2ApiError ? loadError : new StructuredOcrV2ApiError("TASK_STORAGE_UNAVAILABLE", safeStructuredMessage("TASK_STORAGE_UNAVAILABLE"), 0));
        } finally {
            setIsLoadingCapabilities(false);
        }
    }, []);

    useEffect(() => {
        if (authLoading) return;
        const timer = window.setTimeout(() => { void loadCapabilities(); }, 0);
        return () => window.clearTimeout(timer);
    }, [authLoading, loadCapabilities]);

    // Resume a saved job after any remount: with no file selected (tab reopened) or
    // with the same file still selected (navigation, health notice, tab switch).
    useEffect(() => {
        if (jobId || typeof window === "undefined") return;
        const saved = readSavedJob(profile);
        if (!saved || (file && !savedJobMatchesFile(saved, file))) return;
        const timer = window.setTimeout(() => {
            setJobId(saved.jobId);
            setResumedFileName(file ? "" : saved.fileName);
            setLanguage(saved.language || DEFAULT_LANGUAGE);
            if (saved.routingPolicy) setRoutingPolicy(saved.routingPolicy);
            setStartedAt(saved.startedAt ?? null);
            setConnectionLost(false);
            setState("QUEUED");
        }, 0);
        return () => window.clearTimeout(timer);
    }, [file, jobId, profile]);

    useEffect(() => {
        if (!jobId || !polling) return;
        let mounted = true;
        let timer: number | undefined;
        let failures = 0;
        const poll = async () => {
            try {
                const next = await getStructuredOcrV2Job(profile, jobId);
                if (!mounted) return;
                failures = 0;
                setJob(next);
                const nextState = normalizeStructuredState(next.status);
                if (nextState === "SUCCEEDED") {
                    if (loadedResultRef.current !== jobId) {
                        const structuredResult = await getStructuredOcrV2Result(profile, jobId);
                        if (!mounted) return;
                        loadedResultRef.current = jobId;
                        setResult(structuredResult);
                    }
                    setState("SUCCEEDED");
                    return;
                }
                if (nextState === "FAILED" || nextState === "CANCELLED") {
                    setState(nextState);
                    const nextErrorCode = next.error?.code || (nextState === "CANCELLED" ? "CANCELLED" : "STRUCTURED_OUTPUT_INVALID");
                    setErrorCodeValue(nextErrorCode);
                    if (nextErrorCode === "LANGUAGE_DETECTION_UNCERTAIN") setLanguage("");
                    setError(safeStructuredMessage(nextErrorCode));
                    return;
                }
                setState(nextState === "CANCELLING" ? "CANCELLING" : nextState);
                timer = window.setTimeout(poll, nextState === "QUEUED" ? 2000 : 1500);
            } catch (pollError) {
                if (!mounted) return;
                if (isTransientStructuredError(pollError)) {
                    // The job may still be running: retry with backoff and keep the job id.
                    failures += 1;
                    if (failures > POLL_RETRY_DELAYS_MS.length) { setConnectionLost(true); return; }
                    timer = window.setTimeout(poll, POLL_RETRY_DELAYS_MS[failures - 1]);
                    return;
                }
                if (isGoneStructuredError(pollError)) clearSavedJob(profile);
                setState("FAILED"); setErrorCodeValue(errorCode(pollError)); setError(safeError(pollError));
            }
        };
        void poll();
        return () => { mounted = false; if (timer !== undefined) window.clearTimeout(timer); };
    }, [jobId, polling, profile]);

    // Elapsed-time counter while a job is active.
    useEffect(() => {
        if (!active) return;
        const interval = window.setInterval(() => setNow(Date.now()), 1000);
        return () => window.clearInterval(interval);
    }, [active]);

    // Coming back to the tab after the connection was lost checks the job again.
    useEffect(() => {
        if (!connectionLost) return;
        const onVisibilityChange = () => { if (document.visibilityState === "visible") setConnectionLost(false); };
        document.addEventListener("visibilitychange", onVisibilityChange);
        return () => document.removeEventListener("visibilitychange", onVisibilityChange);
    }, [connectionLost]);

    const chooseFile = (next: File | null) => {
        if (!next) return;
        if (next.type !== "application/pdf" && !next.name.toLowerCase().endsWith(".pdf")) { setError("Choose a PDF file to continue."); return; }
        setFile(next); setState("FILE_READY"); setError(null); setResult(null); setJob(null); setJobId(null); setResumedFileName(""); setConnectionLost(false); setStartedAt(null);
    };

    const submit = useCallback(async () => {
        if (!file || !canSubmit) return;
        setState("SUBMITTING"); setError(null); setErrorCodeValue(null); setResult(null); setJob(null); setConnectionLost(false); loadedResultRef.current = null;
        const requestId = crypto.randomUUID(); const idempotencyKey = crypto.randomUUID();
        try {
            assertCloudProcessingAuthorized(file, toolId);
            const created = await createStructuredOcrV2Job(file, profile, language, routingPolicy, idempotencyKey, requestId);
            if (!isJobId(created.job_id)) throw new StructuredOcrV2ApiError("STRUCTURED_OUTPUT_INVALID", "The service returned an invalid job reference.", 502);
            const submittedAt = Date.now();
            writeSavedJob(profile, { jobId: created.job_id, fileName: file.name, fileSize: file.size, fileLastModified: file.lastModified, idempotencyKey, language, routingPolicy, startedAt: submittedAt });
            setStartedAt(submittedAt); setJobId(created.job_id); setJob(created); setState(normalizeStructuredState(created.status));
        } catch (submitError) { setState("FAILED"); setErrorCodeValue(errorCode(submitError)); setError(safeError(submitError)); }
    }, [canSubmit, file, language, profile, routingPolicy, toolId]);

    const reset = useCallback(() => {
        clearSavedJob(profile);
        setJobId(null);
        setConnectionLost(false);
        setStartedAt(null);
        setJob(null);
        setResult(null);
        setError(null);
        setErrorCodeValue(null);
        setResumedFileName("");
        setState("IDLE");
        setFile(null);
        router.push(targetRoute);
    }, [profile, router, setFile, targetRoute]);

    const cancel = async () => {
        if (!jobId || (state !== "QUEUED" && state !== "RUNNING")) return;
        setState("CANCELLING");
        try { setJob(await cancelStructuredOcrV2Job(profile, jobId)); clearSavedJob(profile); } catch (cancelError) { setError(safeError(cancelError)); }
    };

    const download = () => {
        if (!result) return;
        const blob = new Blob([resultText], { type: isMarkdown ? "text/markdown;charset=utf-8" : "application/json;charset=utf-8" });
        const url = URL.createObjectURL(blob); const anchor = document.createElement("a"); anchor.href = url; anchor.download = structuredDownloadName(fileName, profile); anchor.click(); URL.revokeObjectURL(url);
    };

    const copy = async () => { if (!resultText) return; try { await navigator.clipboard.writeText(resultText); setCopyState(true); window.setTimeout(() => setCopyState(false), 1800); } catch { setError("Copy was blocked by the browser. Select the result and copy it manually."); } };

    // Worker readiness gates only new submissions. Anything already submitted (or a
    // result, or an error from a submission) stays on screen whatever a probe says.
    const hasJobContext = Boolean(jobId) || Boolean(result) || (state !== "IDLE" && state !== "FILE_READY");
    if (!isExecutable && !hasJobContext) {
        return <div className="mx-auto max-w-5xl px-4 py-8"><BackendUnavailableNotice toolName={toolConfig?.name || title} availabilityService={unavailableService ?? "backend"} /></div>;
    }

    return <>
        <PdfToolHero title={title} description={description} />
        <div className="mx-auto mt-10 max-w-5xl space-y-6">
            <section className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-5 sm:p-8">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 items-center gap-3"><div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-press)] bg-[var(--container)] text-[var(--foreground)]"><FileText size={22} /></div><div className="min-w-0"><p className="truncate text-sm font-semibold text-[var(--foreground)]">{fileName}</p><p className="mt-1 text-xs text-[var(--muted)]">{file ? `${(file.size / 1024 / 1024).toFixed(2)} MB · PDF` : jobId ? "Resuming a durable structured job" : "PDF input"}</p></div></div>
                    {(file || jobId) && state !== "SUCCEEDED" && <Button variant="secondary" size="sm" type="button" onClick={reset}><RotateCcw size={14} /> New document</Button>}
                </div>
                {!file && !jobId && (
                    <div className="mt-7 rounded-[var(--radius-press)] border border-dashed border-[var(--primary)] bg-[var(--container)] p-7 text-center">
                        <UploadCloud className="mx-auto text-[var(--primary)]" size={28} />
                        <p className="mt-3 text-sm font-semibold text-[var(--foreground)]">
                            {isMarkdown ? "Choose a PDF to convert to Markdown" : "Choose a PDF to extract document data"}
                        </p>
                        <Link href={targetRoute} className="mt-4 inline-flex rounded-[var(--radius-press)] bg-[var(--primary)] px-4 py-2.5 text-sm font-semibold text-[var(--on-primary)] transition hover:bg-[var(--container)]">
                            Choose PDF
                        </Link>
                    </div>
                )}
                <PdfUploader
                    inputRef={inputRef}
                    onFilesAccepted={(files) => chooseFile(files[0] || null)}
                    title="Choose a PDF document"
                    description="Choose a PDF to send to the structured document service."
                    accept="application/pdf,.pdf"
                    multiple={false}
                    protectedFileHandling="fail-closed"
                    showDropZone={false}
                />
                {file && !active && !result && <div className="mt-7 grid gap-5 sm:grid-cols-2"><div className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] p-5"><div className="text-sm font-semibold">Language</div><p className="mt-1 text-xs text-[var(--muted)]">English is selected. Choose the document’s language, or detect it automatically.</p>{authLoading || isLoadingCapabilities ? <div className="mt-5 flex items-center gap-2 text-sm text-[var(--muted)]"><Loader2 className="animate-spin motion-reduce:animate-none" size={16} /> Loading available languages…</div> : capabilityError ? <div className="mt-5 space-y-3"><p className="text-xs text-[var(--foreground)]">{capabilityError.status === 401 || capabilityError.status === 403 ? (isMarkdown ? "Sign in to convert this document." : "Sign in to extract document data.") : capabilityError.status === 0 ? "We couldn't connect to the processing service." : "We couldn't load the available languages."}</p>{capabilityError.status === 401 || capabilityError.status === 403 ? <Button variant="secondary" size="sm" type="button" onClick={() => openAuthModal("login")}><ShieldCheck size={14} /> Sign in</Button> : <Button variant="secondary" size="sm" type="button" onClick={() => void loadCapabilities()}><RotateCcw size={14} /> Try again</Button>}</div> : !canUseProduct ? <div className="mt-5 space-y-3"><p className="text-sm font-semibold text-[var(--foreground)]">{isMarkdown ? "Sign in to convert this document." : "Sign in to extract document data."}</p><Button variant="secondary" size="sm" type="button" onClick={() => openAuthModal("login")}><ShieldCheck size={14} /> Sign in</Button></div> : <OcrLanguagePicker languages={capabilities?.languages || []} value={language} onChange={setLanguage} disabled={!capabilities || active} autoBadge={null} autoNote="Slower on long scanned documents." />}</div><div className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] p-5"><div className="flex items-center gap-2 text-sm font-semibold"><ShieldCheck size={17} className="text-[var(--foreground)]" /> Processing mode</div><p className="mt-1 block text-xs text-[var(--muted)]">Choose how you want the document handled. The service selects the best available method for each page.</p><div className="mt-5 grid gap-2">{(capabilities?.routing_modes || []).filter((mode) => mode.id === "AUTO" || mode.id === "FAST" || mode.id === "QUALITY").map((mode) => { const label = mode.id === "AUTO" ? "Automatic" : mode.id === "FAST" ? "Fast" : "Best quality"; const description = mode.id === "AUTO" ? "Automatically chooses the best available method for each page." : mode.id === "FAST" ? "Prioritizes a quicker standard extraction path." : "Uses the enhanced extraction path when available."; return <button key={mode.id} type="button" disabled={!mode.available || active} onClick={() => setRoutingPolicy(mode.id)} className={`rounded-[var(--radius-press)] border px-3 py-3 text-left transition ${routingPolicy === mode.id ? "border-[var(--primary)] bg-[var(--container)]" : "border-[var(--outline)] hover:border-[var(--ink)]"} disabled:cursor-not-allowed disabled:opacity-50`}><span className="flex items-center justify-between text-sm font-semibold"><span>{label}{mode.id === "AUTO" && <span className="ml-1 text-xs font-normal text-[var(--foreground)]">Recommended</span>}</span>{routingPolicy === mode.id && <CheckCircle2 size={15} className="text-[var(--primary)]" />}</span><span className="mt-1 block text-xs text-[var(--muted)]">{description}{!mode.available && " Not currently available."}</span></button>; })}</div></div></div>}
                {file && !active && !result && (effectiveState === "FILE_READY" || languageFallback) && <div className="mt-6 flex flex-col gap-3"><Button variant="primary" size="sm" type="button" onClick={() => requireAuth(() => { if (!authLoading && canUseProduct) void submit(); })} disabled={!canSubmit || authLoading}><ShieldCheck size={16} /> {isMarkdown ? "Convert to Markdown" : "Extract data"}</Button>{isGuest && canSubmit && <p className="text-center text-xs text-[var(--muted)]">Guest access is available. Guest usage limits apply.</p>}{!canSubmit && <p className="text-center text-xs font-semibold text-[var(--foreground)]" role="status">{!canUseProduct ? "Sign in required" : !isExecutable ? "Processing service unavailable" : !capabilities ? "Languages unavailable" : !languageReady ? "Choose at least one language" : "Choose a PDF first"}</p>}</div>}
                {active && <div className="mt-7 rounded-[var(--radius-press)] border border-[var(--primary)] bg-[var(--container)] p-5">
                    <div className="flex items-center justify-between gap-3">
                        <div role="status" aria-live="polite">
                            <p className="text-sm font-semibold">{phaseLabel}</p>
                            <p className="mt-1 text-xs text-[var(--muted)]">{connectionLost ? LOST_CONNECTION_MESSAGE : progressPercent !== undefined ? `${completedPages} of ${totalPages} pages` : totalPages > 0 ? `${totalPages} page${totalPages === 1 ? "" : "s"}` : effectiveState === "SUBMITTING" ? "Sending your PDF" : "Preparing page progress"}</p>
                        </div>
                        <div className="flex shrink-0 gap-2">
                            {connectionLost && <Button variant="secondary" size="sm" type="button" onClick={() => setConnectionLost(false)}><RotateCcw size={15} /> Retry</Button>}
                            {(state === "QUEUED" || state === "RUNNING") && <Button variant="secondary" size="sm" type="button" onClick={() => void cancel()}><XCircle size={15} /> Cancel</Button>}
                        </div>
                    </div>
                    <div className="mt-5">
                        <div className="flex justify-between text-xs font-semibold"><span>{elapsed ? `Elapsed ${elapsed}` : ""}</span><span>{progressPercent !== undefined ? `${progressPercent}%` : ""}</span></div>
                        <div className="mt-2"><RollerBar value={progressPercent} state={connectionLost ? "failed" : "active"} /></div>
                    </div>
                    {jobId && progressPercent === undefined && !connectionLost && effectiveState !== "CANCELLING" && <p className="mt-3 text-xs text-[var(--muted)]">{PROGRESS_HINT}</p>}
                </div>}
                {(state === "FAILED" || state === "CANCELLED") && <div className="mt-7 rounded-[var(--radius-press)] border border-[var(--error)] bg-[var(--error-subtle)] p-5" role="alert"><div className="flex items-start gap-3"><AlertCircle className="mt-0.5 text-[var(--foreground)]" size={18} /><div><p className="text-sm font-semibold">Processing could not finish</p><p className="mt-1 text-sm text-[var(--muted)]">{error || safeStructuredMessage(errorCodeValue || "STRUCTURED_OUTPUT_INVALID")}</p></div></div><Button variant="secondary" size="sm" type="button" onClick={() => file ? setState("FILE_READY") : reset()}><RotateCcw size={14} /> Try again</Button></div>}
            </section>
            {result && state === "SUCCEEDED" && <section className="overflow-hidden rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] "><div className="flex flex-col gap-3 border-b border-[var(--outline)] p-5 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-center gap-3"><CheckCircle2 className="text-[var(--foreground)]" size={22} /><div><h2 className="font-display text-[22px] leading-7 tracking-[-0.25px] font-medium">{isMarkdown ? "Your Markdown result" : "Your structured document result"}</h2><p className="mt-1 text-xs text-[var(--muted)]">{result.pages.length} page{result.pages.length === 1 ? "" : "s"} · Formatting preserved where supported</p></div></div><div className="flex flex-wrap gap-2"><Button variant="secondary" size="sm" type="button" onClick={() => void copy()}><Clipboard size={14} /> {copyState ? "Copied" : "Copy"}</Button><Button variant="primary" size="sm" type="button" onClick={download}><Download size={14} /> Download {isMarkdown ? ".md" : ".json"}</Button><Button variant="secondary" size="sm" type="button" onClick={reset}><RotateCcw size={14} /> New document</Button></div></div>{formattingNotes.length > 0 && <details className="border-b border-[var(--warning)] bg-[var(--warning-subtle)] px-5 py-4 text-xs text-[var(--foreground)]"><summary className="cursor-pointer font-semibold">Formatting notes</summary><ul className="mt-2 list-disc space-y-1 pl-5">{formattingNotes.map((note) => <li key={note}>{note}</li>)}</ul></details>}{isMarkdown ? <div className="p-5"><MarkdownPreview source={resultText} label="Markdown result" maxHeightClass="max-h-[620px]" /></div> : <pre className="max-h-[620px] overflow-auto whitespace-pre-wrap break-words bg-[var(--background)] p-5 text-sm leading-7">{resultText}</pre>}</section>}
            {!canUseProduct && !authLoading && <p className="text-center text-xs text-[var(--muted)]">Sign in is required before the durable job can be submitted.</p>}
        </div>
    </>;
}
