import axios from "axios";
import { backendHealth } from "@/lib/health/backendHealth";
import { markCloudSubmissionInitiated, assertCloudProcessingAuthorizedInputs, getInitialProcessingMode, getPdfInputPreparation } from "@/lib/security/pdfInputPreparation";
import { verifyProtectedPdfBlob } from "@/lib/security/verifyProtectedPdf";

export interface BackendError {
    code: string;
    message: string;
    title?: string;
    description?: string;
    window?: string;
    resetAt?: string;
    upgradeRecommended?: boolean;
    remainingCredits?: number;
    requestedUnits?: number;
    tool?: string;
}

export interface ClientError extends Error {
    status?: number;
    billing?: BackendError;
    backend?: BackendError;
    raw?: unknown;
}

export type UploadOutputKind = "pdf" | "non-pdf";

function getHeader(headers: unknown, key: string): string {
    if (!headers || typeof headers !== "object") return "";

    const h = headers as Record<string, unknown>;

    const direct = h[key];
    if (typeof direct === "string") return direct;

    const lower = h[key.toLowerCase()];
    if (typeof lower === "string") return lower;

    const maybeGet = (headers as { get?: (k: string) => unknown }).get;
    if (typeof maybeGet === "function") {
        const val = maybeGet.call(headers, key);
        if (typeof val === "string") return val;
    }

    return "";

}

function requestPath(targetUrl: string, baseUrl: string): string {
    try {
        return new URL(targetUrl, baseUrl).pathname.replace(/\/+$/, "");
    } catch {
        return targetUrl.split("?", 1)[0].replace(/\/+$/, "");
    }
}

async function isPdfResponse(responseBlob: Blob, contentType: string): Promise<boolean> {
    const declaredType = contentType.split(";", 1)[0].trim().toLowerCase();
    const blobType = responseBlob.type.split(";", 1)[0].trim().toLowerCase();
    if (declaredType === "application/pdf" || blobType === "application/pdf") return true;

    // Some endpoints return PDF bytes with a missing, generic, or otherwise
    // incorrect media type. Treat a header only as a candidate signal;
    // verifyProtectedPdfBlob still has to parse the artifact and prove that the
    // expected password is required and correct. Callers with a known non-PDF
    // contract pass outputKind="non-pdf" to avoid probing exports or task payloads.
    const prefix = await responseBlob.slice(0, 1024).text();
    return /%PDF-\d\.\d/.test(prefix);
}

function createRequestCancellationError(): ClientError {
    const error = new Error("Request cancelled by user.") as ClientError & { code: string };
    error.name = "AbortError";
    error.code = "USER_CANCELLATION";
    return error;
}

function isRequestCancelled(error: unknown, signal?: AbortSignal): boolean {
    if (signal?.aborted || axios.isCancel(error)) return true;
    if (typeof error !== "object" || error === null) return false;
    const candidate = error as { name?: unknown; code?: unknown };
    return candidate.name === "AbortError" ||
        candidate.name === "CanceledError" ||
        candidate.code === "ERR_CANCELED" ||
        candidate.code === "USER_CANCELLATION";
}

function createProtectionRestorationError(status?: number): ClientError & { code: string } {
    const error = new Error(
        "PDF password protection could not be restored and verified. No result is available."
    ) as ClientError & { code: string };
    error.code = "PDF_PROTECTION_RESTORE_FAILED";
    if (typeof status === "number" && (status < 200 || status >= 300)) error.status = status;
    return error;
}

function isObjectLike(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

function parseBackendErrorPayload(payload: unknown): BackendError | null {
    if (!isObjectLike(payload)) return null;

    const code = typeof payload.code === "string" ? payload.code : "";
    const message =
        typeof payload.message === "string"
            ? payload.message
            : typeof payload.error === "string"
                ? payload.error
                : "";

    if (!code && !message) return null;

    return {
        code: code || "REQUEST_FAILED",
        message: message || "Request failed.",
        title: typeof payload.title === "string" ? payload.title : undefined,
        description: typeof payload.description === "string" ? payload.description : undefined,
        window: typeof payload.window === "string" ? payload.window : undefined,
        resetAt: typeof payload.resetAt === "string" ? payload.resetAt : undefined,
        upgradeRecommended:
            typeof payload.upgradeRecommended === "boolean"
                ? payload.upgradeRecommended
                : false,
        remainingCredits:
            typeof payload.remainingCredits === "number"
                ? payload.remainingCredits
                : undefined,
        requestedUnits:
            typeof payload.requestedUnits === "number"
                ? payload.requestedUnits
                : undefined,
        tool: typeof payload.tool === "string" ? payload.tool : undefined,
    };

}

function createClientError(message: string, status: number, backend: BackendError | undefined, raw: unknown): ClientError {
    const err = new Error(message) as ClientError;
    err.status = status;
    err.backend = backend;
    // Only known billing contracts may trigger quota/subscription guidance.
    if (backend && [
        "HOURLY_LIMIT_REACHED", "DAILY_LIMIT_REACHED", "MONTHLY_LIMIT_REACHED",
        "CREDITS_EXHAUSTED", "SUBSCRIPTION_REQUIRED", "BILLING_ERROR",
        "PURCHASES_DISABLED", "BILLING_POLICY_UNAVAILABLE",
    ].includes(backend.code)) {
        err.billing = backend;
    }
    err.raw = raw;
    return err;
}

async function readResponseErrorPayload(response: {
    data: unknown;
    headers?: unknown;
}): Promise<{ backend?: BackendError; message: string }> {
    const data = response.data;

    if (data instanceof Blob) {
        let text = "";
        try {
            text = await data.text();
        } catch {
            return {
                message: "Failed to read error response from the server.",
            };
        }

        try {
            const parsed = JSON.parse(text);
            const backend = parseBackendErrorPayload(parsed);
            if (backend) {
                return {backend, message: backend.message};
            }

            if (isObjectLike(parsed)) {
                const msg =
                    typeof parsed.message === "string"
                        ? parsed.message
                        : typeof parsed.error === "string"
                            ? parsed.error
                            : text;

                return {message: msg || "Server error occurred."};
            }

            return {message: text || "Server error occurred."};
        } catch {
            return {
                message: text || "Server error occurred.",
            };
        }
    }

    if (typeof data === "string") {
        try {
            const parsed = JSON.parse(data);
            const backend = parseBackendErrorPayload(parsed);
            if (backend) {
                return {backend, message: backend.message};
            }

            if (isObjectLike(parsed)) {
                const msg =
                    typeof parsed.message === "string"
                        ? parsed.message
                        : typeof parsed.error === "string"
                            ? parsed.error
                            : data;

                return {message: msg || "Server error occurred."};
            }

            return {message: data || "Server error occurred."};
        } catch {
            return {message: data || "Server error occurred."};
        }
    }

    if (isObjectLike(data)) {
        const backend = parseBackendErrorPayload(data);
        if (backend) {
            return {backend, message: backend.message};
        }

        const message =
            typeof data.message === "string"
                ? data.message
                : typeof data.error === "string"
                    ? data.error
                    : "Server error occurred.";

        return {message};
    }

    return {
        message: `Server rejected request with status ${response.headers ? "" : ""}`.trim(),
    };

}

async function handleAxiosError(error: unknown): Promise<never> {
    if (axios.isCancel(error) || (error as any)?.name === "CanceledError" || (error as any)?.name === "AbortError") {
        const cancelErr = new Error("Request cancelled by user.") as ClientError;
        (cancelErr as any).code = "USER_CANCELLATION";
        throw cancelErr;
    }

    if (!axios.isAxiosError(error)) {
        throw new Error("Unexpected non-Axios error occurred.");
    }

    const response = error.response;
    const configUrl = error.config?.url || "";

    if (!response) {
        backendHealth.markOffline(error.message || "Network transport failure");
        const clientErr = new Error("Platen PDF processing service is currently unavailable.") as ClientError;
        clientErr.status = 0;
        clientErr.raw = error;
        throw clientErr;
    }

    if (response.status >= 502 && response.status <= 504) {
        backendHealth.markOffline(`Service unavailable (HTTP ${response.status})`);
    } else if (response.status < 500) {
        backendHealth.markOnline();
    }

    const isAuthEndpoint = configUrl.includes("/status") || configUrl.includes("/auth") || configUrl.includes("/security/unlock");
    if (response.status === 401 && !isAuthEndpoint) {
        if (typeof window !== "undefined") {
            const currentPath = encodeURIComponent(window.location.pathname + window.location.search);
            window.location.href = `/login?callbackUrl=${currentPath}`;
            return new Promise(() => {
            }) as Promise<never>;
        }
    }

    const parsed = await readResponseErrorPayload({
        data: response.data,
        headers: response.headers,
    });

    throw createClientError(parsed.message, response.status, parsed.backend, response.data);

}

export function getBaseUrl(): string {
    return process.env.NEXT_PUBLIC_API_URL || "https://api.platenpdf.com";
}

/**
 * Resolve a task artifact against the configured API origin exactly once.
 *
 * Task APIs may return an absolute API URL, an API-relative path, or a
 * root-relative path. Storage references (for example r2:// keys) and
 * cross-origin/unsupported URLs are not browser download contracts and are
 * rejected instead of being concatenated into an unusable or unsafe URL.
 */
export function resolveDownloadUrl(downloadUrl: string): string {
    const value = String(downloadUrl ?? "").trim();
    if (!value) throw new Error("Download URL is empty.");

    const apiBase = getBaseUrl().replace(/\/+$/, "");
    let apiOrigin: string;
    try {
        apiOrigin = new URL(apiBase).origin;
    } catch {
        throw new Error("Configured API URL is malformed.");
    }

    if (/^https?:\/\//i.test(value)) {
        let absolute: URL;
        try {
            absolute = new URL(value);
        } catch {
            throw new Error("Download URL is malformed.");
        }
        if (absolute.origin !== apiOrigin) {
            throw new Error("Download URL origin is not allowed.");
        }
        return absolute.toString();
    }

    if (value.startsWith("//") || /^[a-z][a-z\d+.-]*:/i.test(value)) {
        throw new Error("Download URL must use the configured API origin.");
    }

    const resolved = new URL(`${apiBase}/${value.replace(/^\/+/, "")}`);
    if (resolved.origin !== apiOrigin) {
        throw new Error("Download URL origin is not allowed.");
    }
    return resolved.toString();
}

/** Restore only an explicitly required single-source PDF password contract. */
async function restorePdfPassword(blob: Blob, source: File, password: string, signal?: AbortSignal): Promise<Blob> {
    try {
        const lockForm = new FormData();

        const processedFile = new File(
            [blob],
            source.name,
            {type: "application/pdf"}
        );

        lockForm.append("file", processedFile);
        lockForm.append("password", password);

        const lockResponse = await axios.post(
            `${getBaseUrl()}/api/security/lock`,
            lockForm,
            {
                responseType: "blob",
                withCredentials: true,
                signal,
            }
        );

        const status = lockResponse.status;
        if (typeof status !== "number" || status < 200 || status >= 300) {
            throw createProtectionRestorationError(status);
        }
        if (!(lockResponse.data instanceof Blob)) {
            throw createProtectionRestorationError(status);
        }

        // The media type is metadata, not evidence of encryption. Let PDF.js
        // determine whether the response is a valid protected PDF and whether
        // the expected password contract is satisfied.
        await verifyProtectedPdfBlob(lockResponse.data, password, signal);
        return lockResponse.data;
    } catch (error) {
        if (isRequestCancelled(error, signal)) throw createRequestCancellationError();
        const status = typeof error === "object" && error !== null &&
            typeof (error as { status?: unknown }).status === "number"
            ? (error as { status: number }).status
            : undefined;
        throw createProtectionRestorationError(status);
    }
}

/** Queued PDF results use the same verified restoration as synchronous results.
 * Authorization is rechecked before sending the output or its password to Cloud.
 */
export function captureCloudPdfOutputRestoration(source: File, toolId: string) {
    const password = (source as File & { originalPassword?: string }).originalPassword;
    const required = getPdfInputPreparation(source)?.sourceProtected === true && getPdfInputPreparation(source)?.bytesState === "decrypted";
    const mode = getInitialProcessingMode(source);
    return async (blob: Blob, signal?: AbortSignal): Promise<Blob> => {
        if (signal?.aborted) throw createRequestCancellationError();
        if (!password) {
            if (required) throw createProtectionRestorationError();
            return blob;
        }
        if (mode === "device" || getInitialProcessingMode(source) === "device") throw createProtectionRestorationError();
        assertCloudProcessingAuthorizedInputs([source], toolId);
        markCloudSubmissionInitiated([source]);
        return restorePdfPassword(blob, source, password, signal);
    };
}

export async function uploadAndDownloadFile(
    endpoint: string,
    formData: FormData,
    onProgress?: (percentage: number) => void,
    signal?: AbortSignal,
    outputKind?: UploadOutputKind,
    onCloudSubmissionInitiated?: () => void,
): Promise<Blob> {
    const apiUrl = getBaseUrl();
    const targetUrl = endpoint.startsWith("http")
        ? endpoint
        : `${apiUrl}${endpoint}`;
    const endpointPath = requestPath(targetUrl, apiUrl);

    const fileEntry = formData.get("file");

    if (fileEntry instanceof File && fileEntry.size > 50 * 1024 * 1024) {
        throw new Error("File payload exceeds maximum platform allowance of 50MB.");
    }

    const passwordToRestore = fileEntry instanceof File
        ? (fileEntry as File & { originalPassword?: string }).originalPassword : undefined;
    const preparation = fileEntry instanceof File ? getPdfInputPreparation(fileEntry) : undefined;
    const requiresRestoration = preparation?.sourceProtected === true && preparation.bytesState === "decrypted";

    if (outputKind === "pdf" && requiresRestoration && !passwordToRestore &&
        endpointPath !== "/api/security/unlock" && endpointPath !== "/api/security/lock") {
        throw createProtectionRestorationError();
    }

    let responseBlob: Blob;
    let contentType = "";

    const submittedFiles: File[] = [];
    if (typeof File !== "undefined") {
        formData.forEach((value) => {
            if (value instanceof File) submittedFiles.push(value);
        });
    }

    try {
        // The request is now locally validated and is about to leave this browser.
        // Keep this marker if the request later fails or is cancelled.
        markCloudSubmissionInitiated(submittedFiles);
        onCloudSubmissionInitiated?.();
        const response = await axios.post(targetUrl, formData, {
            responseType: "blob",
            withCredentials: true,
            signal,
            headers: {
                "Content-Type": "multipart/form-data",
            },
            onUploadProgress: (e) => {
                if (onProgress && e.total) {
                    const percent = (e.loaded * 100) / e.total;
                    onProgress(Math.min(Math.round(percent), 90));
                }
            },
        });

        responseBlob = response.data;
        contentType = getHeader(response.headers, "content-type");
        backendHealth.markOnline();
    } catch (error: unknown) {
        throw await handleAxiosError(error);
    }

    const isPdf = outputKind === "pdf"
        ? true
        : outputKind === "non-pdf"
            ? false
            : await isPdfResponse(responseBlob, contentType);

    if (isPdf && requiresRestoration && !passwordToRestore &&
        endpointPath !== "/api/security/unlock" && endpointPath !== "/api/security/lock") {
        throw createProtectionRestorationError();
    }

    let resultBlob = responseBlob;

    if (
        passwordToRestore &&
        isPdf &&
        endpointPath !== "/api/security/unlock" &&
        endpointPath !== "/api/security/lock" &&
        fileEntry instanceof File
    ) {
        if (signal?.aborted) throw createRequestCancellationError();

        resultBlob = await restorePdfPassword(responseBlob, fileEntry, passwordToRestore, signal);
    }

    if (signal?.aborted) throw createRequestCancellationError();
    onProgress?.(100);
    return resultBlob;

}

export async function fetchJson<T = unknown>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const API_URL = getBaseUrl() + "/api";
    const url = `${API_URL}${endpoint}`;

    // The API is cross-origin: a JSON Content-Type makes the browser send a
    // CORS preflight first. Body-less reads have nothing to describe, so they
    // stay simple requests; state-changing methods keep the header.
    const method = (options.method ?? "GET").toUpperCase();
    const isBodylessRead = (method === "GET" || method === "HEAD") && options.body == null;

    const config: RequestInit = {
        ...options,
        credentials: "include",
        headers: {
            ...(isBodylessRead ? {} : { "Content-Type": "application/json" }),
            ...(options.headers || {}),
        },
    };

    let response: Response;
    try {
        response = await fetch(url, config);
    } catch (networkError: unknown) {
        const message = networkError instanceof Error ? networkError.message : "Failed to connect to backend";
        backendHealth.markOffline(message);
        const clientErr = new Error("Platen PDF processing service is currently unavailable.") as ClientError;
        clientErr.status = 0;
        clientErr.raw = networkError;
        throw clientErr;
    }

    if (response.status >= 502 && response.status <= 504) {
        backendHealth.markOffline(`Service unavailable (HTTP ${response.status})`);
    } else if (response.ok || response.status < 500) {
        backendHealth.markOnline();
    }

    if (!response.ok) {
        const isAuthEndpoint =
            endpoint.includes("/status") ||
            endpoint.includes("/auth") ||
            endpoint === "/user/settings/password";

        if (response.status === 401 && !isAuthEndpoint) {
            if (typeof window !== "undefined") {
                const currentPath = encodeURIComponent(window.location.pathname + window.location.search);
                window.location.href = `/login?callbackUrl=${currentPath}`;
                return new Promise(() => {
                }) as Promise<T>;
            }
        }

        const text = await response.text().catch(() => "");
        let parsed: unknown = null;

        if (text) {
            try {
                parsed = JSON.parse(text);
            } catch {
                parsed = text;
            }
        }

        const backend = parseBackendErrorPayload(parsed);
        if (backend) {
            throw createClientError(backend.message, response.status, backend, parsed);
        }

        if (isObjectLike(parsed)) {
            throw new Error(
                (typeof parsed.message === "string" && parsed.message) ||
                (typeof parsed.error === "string" && parsed.error) ||
                `Network error: ${response.status}`
            );
        }

        throw new Error(text || `Network error: ${response.status}`);
    }

    if (response.status === 204) return {} as T;

    return response.json();

}

/**
 * Fetch a binary API response through the same configured backend boundary as
 * fetchJson.  Download-only endpoints must not use a relative /api URL: that
 * URL resolves against the Next.js frontend origin rather than the backend.
 */
export async function fetchBlob(endpoint: string, options: RequestInit = {}): Promise<Blob> {
    const API_URL = getBaseUrl() + "/api";
    const url = endpoint.startsWith("http")
        ? endpoint
        : `${API_URL}${endpoint}`;

    const config: RequestInit = {
        ...options,
        credentials: "include",
        headers: {
            ...(options.headers || {}),
        },
    };

    let response: Response;
    try {
        response = await fetch(url, config);
    } catch (networkError: unknown) {
        const message = networkError instanceof Error ? networkError.message : "Failed to connect to backend";
        backendHealth.markOffline(message);
        const clientErr = new Error("Platen PDF processing service is currently unavailable.") as ClientError;
        clientErr.status = 0;
        clientErr.raw = networkError;
        throw clientErr;
    }

    if (response.status >= 502 && response.status <= 504) {
        backendHealth.markOffline(`Service unavailable (HTTP ${response.status})`);
    } else if (response.ok || response.status < 500) {
        backendHealth.markOnline();
    }

    if (!response.ok) {
        const isAuthEndpoint = endpoint.includes("/status") || endpoint.includes("/auth");

        if (response.status === 401 && !isAuthEndpoint) {
            if (typeof window !== "undefined") {
                const currentPath = encodeURIComponent(window.location.pathname + window.location.search);
                window.location.href = `/login?callbackUrl=${currentPath}`;
                return new Promise(() => {
                }) as Promise<Blob>;
            }
        }

        const text = await response.text().catch(() => "");
        let parsed: unknown = null;
        if (text) {
            try {
                parsed = JSON.parse(text);
            } catch {
                parsed = text;
            }
        }

        const backend = parseBackendErrorPayload(parsed);
        if (backend) {
            throw createClientError(backend.message, response.status, backend, parsed);
        }

        if (isObjectLike(parsed)) {
            throw new Error(
                (typeof parsed.message === "string" && parsed.message) ||
                (typeof parsed.error === "string" && parsed.error) ||
                `Network error: ${response.status}`
            );
        }

        throw new Error(text || `Network error: ${response.status}`);
    }

    return response.blob();
}

export async function submitContactTicket(formData: FormData): Promise<{ success: boolean; ticketNumber: string; message: string }> {
    const url = `${getBaseUrl()}/api/contact`;

    try {
        const response = await axios.post(url, formData, {
            withCredentials: true,
            headers: {
                "Content-Type": "multipart/form-data",
            },
        });
        return response.data;
    } catch (error: unknown) {
        throw await handleAxiosError(error);
    }
}

export function getMailDomain(): string {
    return process.env.MAIL_DOMAIN || "platenpdf.com";
}
