import { getBaseUrl } from "@/lib/api";
import { markCloudSubmissionInitiated } from "@/lib/security/pdfInputPreparation";

export type StructuredOcrV2Profile = "DOCUMENT_EXTRACTION_V2" | "PDF_MARKDOWN_V2";
export type StructuredOcrV2State = "IDLE" | "FILE_READY" | "SUBMITTING" | "QUEUED" | "RUNNING" | "SUCCEEDED" | "FAILED" | "CANCELLING" | "CANCELLED";
export type StructuredOcrV2RoutingPolicy = "AUTO" | "FAST" | "QUALITY";

export interface StructuredOcrV2Language {
    code: string;
    name: string;
}

export interface StructuredOcrV2RoutingMode {
    id: StructuredOcrV2RoutingPolicy;
    label: string;
    description: string;
    available: boolean;
}

export interface StructuredOcrV2Capabilities {
    schema_version?: string;
    service_ready?: boolean;
    languages: StructuredOcrV2Language[];
    routing_modes: StructuredOcrV2RoutingMode[];
    language_policy?: {
        modes: string[];
        default_mode: string;
        max_languages: number;
        auto_statuses: string[];
    };
}

export interface StructuredOcrV2Progress {
    completed_pages: number;
    total_pages: number;
    failed_pages?: number[];
    current_page?: number;
    page_statuses: Record<string, string>;
    percent: number;
}

export interface StructuredOcrV2Job {
    job_id: string;
    status: string;
    created_at: string;
    updated_at: string;
    started_at?: string;
    finished_at?: string;
    profile: string;
    language: string;
    routing_policy: string;
    progress: StructuredOcrV2Progress;
    warnings: string[];
    result_available: boolean;
    error?: { code: string; message: string };
}

export interface StructuredOcrV2Result {
    schema_version: string;
    result_id: string;
    source: Record<string, unknown>;
    elements: Array<Record<string, unknown>>;
    pages: Array<Record<string, unknown>>;
    capabilities: string[];
    available_capabilities: string[];
    warnings: string[];
    validation: Record<string, unknown>;
    markdown?: string;
}

export class StructuredOcrV2ApiError extends Error {
    readonly code: string;
    readonly status: number;

    constructor(code: string, message: string, status: number) {
        super(message);
        this.name = "StructuredOcrV2ApiError";
        this.code = code;
        this.status = status;
    }
}

function endpoint(path: string): string {
    return `${getBaseUrl()}${path}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

function pathFor(profile: StructuredOcrV2Profile): string {
    return profile === "PDF_MARKDOWN_V2" ? "pdf-to-markdown-v2" : "document-extraction-v2";
}

function fallbackCode(status: number): string {
    if (status === 401) return "AUTHENTICATION_REQUIRED";
    if (status === 403) return "FORBIDDEN";
    if (status === 404) return "NOT_FOUND";
    if (status === 402) return "QUOTA_EXCEEDED";
    if (status === 409) return "RESULT_NOT_READY";
    if (status === 410) return "RESULT_EXPIRED";
    if (status === 429) return "SERVER_BUSY";
    if (status >= 500) return "TASK_STORAGE_UNAVAILABLE";
    return "INVALID_INPUT";
}

/**
 * Fixed, safe copy for every code the V2 structured routes (backend, billing
 * middleware, limiter, idempotency, uploads) and the worker job ledger can
 * return. Server-supplied messages are never shown.
 */
export function safeStructuredMessage(code: string): string {
    switch (code) {
        case "AUTHENTICATION_REQUIRED": return "Sign in to use this document tool.";
        case "FORBIDDEN": return "This document job is not available for your account.";
        case "INVALID_INPUT":
        case "INVALID_MULTIPART_FORM":
        case "BAD_REQUEST": return "Choose a valid PDF and try again.";
        case "UNSUPPORTED_LANGUAGE": return "Choose one of the available languages to continue.";
        case "LANGUAGE_DETECTION_UNCERTAIN": return "We couldn't reliably determine the document language.";
        case "STRUCTURED_ENGINE_UNAVAILABLE":
        case "ENGINE_FAILURE": return "Document processing could not finish. Try again, choose English instead of auto-detect, or split the PDF into fewer pages.";
        case "ENGINE_UNAVAILABLE": return "Text recognition is temporarily unavailable. Please try again in a few minutes.";
        case "TIMEOUT": return "Processing took too long and was stopped. Choose English instead of auto-detect, or split the PDF into fewer pages.";
        case "INVALID_CONFIGURATION":
        case "WORKER_AUTHENTICATION_FAILED": return "Document processing is temporarily unavailable. Please try again later.";
        case "PDF_RENDER_FAILURE": return "A page of this PDF could not be read. Check the file and try again.";
        case "STRUCTURED_OUTPUT_INVALID":
        case "INVALID_ENGINE_OUTPUT": return "The document result could not be validated safely.";
        case "STRUCTURED_PROFILE_NOT_ELIGIBLE":
        case "PROFILE_NOT_ELIGIBLE": return "This document is not eligible for the selected structured output.";
        case "TABLE_STRUCTURE_UNAVAILABLE": return "Text was extracted, but table structure was not available for this document.";
        case "FORMULA_STRUCTURE_UNAVAILABLE": return "Text was extracted, but formula structure was not available for this document.";
        case "PASSWORD_REQUIRED": return "This PDF is password-protected. Unlock it and try again.";
        case "WRONG_PASSWORD": return "The PDF password was rejected. Check the password and try again.";
        case "RESULT_NOT_READY": return "The document result is not ready yet.";
        case "RESULT_EXPIRED": return "This result is no longer available. Start a new document.";
        case "NOT_FOUND": return "This document job could not be found. It may have expired. Start a new document.";
        case "CANCELLED": return "Processing was cancelled.";
        case "JOB_CANCELLED": return "This job was cancelled, so its result is not available.";
        case "TASK_STORAGE_UNAVAILABLE": return "The document service is temporarily unavailable. Please try again.";
        case "UPLOAD_STAGE_FAILURE": return "The upload could not be saved. Please try again.";
        case "SERVER_BUSY": return "The service is busy right now. Wait a few seconds and try again.";
        case "IDEMPOTENCY_REQUEST_IN_PROGRESS": return "This document is already being submitted. Wait a moment and try again.";
        case "BILLING_UNAVAILABLE": return "Unable to process request.";
        case "HOURLY_LIMIT_REACHED": return "You've reached your usage limit for now. Try again later or upgrade your plan.";
        case "DAILY_LIMIT_REACHED": return "You've reached today's usage limit. Try again tomorrow or upgrade your plan.";
        case "MONTHLY_LIMIT_REACHED": return "You've used this month's allowance. Upgrade your plan or wait for it to reset.";
        case "CREDITS_EXHAUSTED": return "You have no credits left. Add credits or upgrade your plan to continue.";
        case "QUOTA_EXCEEDED": return "You've reached your usage limit. Upgrade your plan or try again later.";
        case "BILLING_ERROR": return "We couldn't confirm your usage allowance. Please try again.";
        default: return "The document could not be processed. Please try again.";
    }
}

/** A failed status poll worth retrying: the job may still be running. */
export function isTransientStructuredError(error: unknown): boolean {
    if (!(error instanceof StructuredOcrV2ApiError)) return false;
    return error.status === 0 || error.status === 408 || error.status === 425 || error.status === 429 || error.status >= 500;
}

/** The job can never be resumed (gone or unknown), so its saved reference is useless. */
export function isGoneStructuredError(error: unknown): boolean {
    return error instanceof StructuredOcrV2ApiError && (error.status === 404 || error.status === 410);
}

export function projectStructuredWarnings(warnings: string[]): string[] {
    const counts = new Map<string, number>();
    const tablePages = new Set<string>();
    for (const warning of warnings) {
        const code = warning.replace(/:\d+$/, "");
        counts.set(code, (counts.get(code) || 0) + 1);
        if (warning.startsWith("TABLE_STRUCTURE_UNAVAILABLE:")) tablePages.add(warning.slice(warning.lastIndexOf(":") + 1));
    }
    const messages: string[] = [];
    const tableCount = Math.max(tablePages.size, counts.has("STRUCTURED_TABLES_REQUIRE_NATIVE_TABLES_OR_STRUCTURED_ENGINE") ? 1 : 0);
    if (tableCount > 0) {
        messages.push(tableCount === 1
            ? "Some table formatting could not be recovered reliably."
            : `Some table formatting could not be recovered reliably from ${tableCount} pages.`);
    }
    if (counts.has("FORMULA_STRUCTURE_UNAVAILABLE_WITH_CURRENT_LOCAL_ENGINES") || counts.has("FORMULA_STRUCTURE_UNAVAILABLE")) {
        messages.push("Some equations may appear as plain text.");
    }
    return messages;
}

async function parseError(response: Response): Promise<StructuredOcrV2ApiError> {
    let payload: unknown = null;
    try { payload = await response.json(); } catch { /* safe fallback below */ }
    const root = isRecord(payload) ? payload : {};
    const detail = isRecord(root.detail) ? root.detail : root;
    const code = typeof detail.code === "string" ? detail.code : fallbackCode(response.status);
    const message = typeof detail.message === "string" ? detail.message : safeStructuredMessage(code);
    return new StructuredOcrV2ApiError(code, message, response.status);
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
    let response: Response;
    try {
        response = await fetch(endpoint(path), { ...init, credentials: "include" });
    } catch {
        throw new StructuredOcrV2ApiError("TASK_STORAGE_UNAVAILABLE", safeStructuredMessage("TASK_STORAGE_UNAVAILABLE"), 0);
    }
    if (!response.ok) throw await parseError(response);
    try { return await response.json() as T; } catch {
        throw new StructuredOcrV2ApiError("STRUCTURED_OUTPUT_INVALID", safeStructuredMessage("STRUCTURED_OUTPUT_INVALID"), response.status);
    }
}

export async function getStructuredCapabilities(): Promise<StructuredOcrV2Capabilities> {
    return requestJson<StructuredOcrV2Capabilities>("/api/v2/ocr/structured/capabilities");
}

export async function createStructuredOcrV2Job(file: File, profile: StructuredOcrV2Profile, language: string, routingPolicy: StructuredOcrV2RoutingPolicy, idempotencyKey: string, requestId: string): Promise<StructuredOcrV2Job> {
    const form = new FormData();
    form.append("file", file);
    form.append("language", language);
    form.append("language_mode", language === "auto" ? "AUTO" : "EXPLICIT");
    if (language !== "auto") for (const code of language.split("+").filter(Boolean)) form.append("languages", code);
    form.append("routing_policy", routingPolicy);
    form.append("profile", profile);
    markCloudSubmissionInitiated([file]);
    return requestJson<StructuredOcrV2Job>(`/api/v2/ocr/${pathFor(profile)}/jobs`, {
        method: "POST",
        headers: { "Idempotency-Key": idempotencyKey, "X-Request-ID": requestId },
        body: form,
    });
}

export function getStructuredOcrV2Job(profile: StructuredOcrV2Profile, jobId: string): Promise<StructuredOcrV2Job> {
    return requestJson<StructuredOcrV2Job>(`/api/v2/ocr/${pathFor(profile)}/jobs/${encodeURIComponent(jobId)}`);
}

export function getStructuredOcrV2Result(profile: StructuredOcrV2Profile, jobId: string): Promise<StructuredOcrV2Result> {
    return requestJson<StructuredOcrV2Result>(`/api/v2/ocr/${pathFor(profile)}/jobs/${encodeURIComponent(jobId)}/result`);
}

export function cancelStructuredOcrV2Job(profile: StructuredOcrV2Profile, jobId: string): Promise<StructuredOcrV2Job> {
    return requestJson<StructuredOcrV2Job>(`/api/v2/ocr/${pathFor(profile)}/jobs/${encodeURIComponent(jobId)}`, { method: "DELETE" });
}

export function normalizeStructuredState(status: string): StructuredOcrV2State {
    switch (status.toUpperCase()) {
        case "QUEUED": return "QUEUED";
        case "RUNNING":
        case "PROCESSING": return "RUNNING";
        case "SUCCEEDED":
        case "COMPLETED": return "SUCCEEDED";
        case "CANCELLED":
        case "CANCELED": return "CANCELLED";
        case "CANCEL_REQUESTED": return "CANCELLING";
        case "FAILED": return "FAILED";
        default: return "FAILED";
    }
}

export function structuredDownloadName(fileName: string, profile: StructuredOcrV2Profile): string {
    const base = fileName.replace(/\.pdf$/i, "").replace(/[^a-z0-9._-]+/gi, "-").replace(/^-+|-+$/g, "") || "document";
    return `${base}-${profile === "PDF_MARKDOWN_V2" ? "markdown" : "structured"}.${profile === "PDF_MARKDOWN_V2" ? "md" : "json"}`;
}
