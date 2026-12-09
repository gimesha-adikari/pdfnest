import assert from "assert";
import {
    createStructuredOcrV2Job,
    getStructuredCapabilities,
    getStructuredOcrV2Job,
    getStructuredOcrV2Result,
    normalizeStructuredState,
    safeStructuredMessage,
    projectStructuredWarnings,
    StructuredOcrV2ApiError,
    structuredDownloadName,
    isGoneStructuredError,
    isTransientStructuredError,
} from "@/lib/structuredOcrV2";

assert.strictEqual(normalizeStructuredState("queued"), "QUEUED");
assert.strictEqual(normalizeStructuredState("processing"), "RUNNING");
assert.strictEqual(normalizeStructuredState("completed"), "SUCCEEDED");
assert.strictEqual(normalizeStructuredState("cancel_requested"), "CANCELLING");
assert.strictEqual(normalizeStructuredState("failed"), "FAILED");
assert.strictEqual(structuredDownloadName("Quarterly report.pdf", "PDF_MARKDOWN_V2"), "Quarterly-report-markdown.md");
assert.strictEqual(structuredDownloadName(".pdf", "DOCUMENT_EXTRACTION_V2"), "document-structured.json");
assert.strictEqual(safeStructuredMessage("STRUCTURED_ENGINE_UNAVAILABLE"), "Document processing could not finish. Try again, choose English instead of auto-detect, or split the PDF into fewer pages.");
// Owner-approved copy, verbatim.
assert.strictEqual(safeStructuredMessage("PASSWORD_REQUIRED"), "This PDF is password-protected. Unlock it and try again.");
assert.strictEqual(safeStructuredMessage("WRONG_PASSWORD"), "The PDF password was rejected. Check the password and try again.");
assert.strictEqual(safeStructuredMessage("JOB_CANCELLED"), "This job was cancelled, so its result is not available.");
assert.strictEqual(safeStructuredMessage("BILLING_UNAVAILABLE"), "Unable to process request.");
// Every code the V2 structured routes and job ledger can return has its own copy.
const generic = safeStructuredMessage("SOMETHING_UNMAPPED");
for (const code of ["HOURLY_LIMIT_REACHED", "DAILY_LIMIT_REACHED", "MONTHLY_LIMIT_REACHED", "CREDITS_EXHAUSTED", "BILLING_ERROR", "QUOTA_EXCEEDED", "SERVER_BUSY",
    "NOT_FOUND", "CANCELLED", "ENGINE_UNAVAILABLE", "ENGINE_FAILURE", "TIMEOUT", "INVALID_CONFIGURATION", "WORKER_AUTHENTICATION_FAILED", "PDF_RENDER_FAILURE",
    "INVALID_ENGINE_OUTPUT", "PROFILE_NOT_ELIGIBLE", "UPLOAD_STAGE_FAILURE", "IDEMPOTENCY_REQUEST_IN_PROGRESS", "INVALID_MULTIPART_FORM", "BAD_REQUEST"]) {
    assert.notStrictEqual(safeStructuredMessage(code), generic, `${code} has a specific message`);
}
assert.ok(!/temporarily unavailable/i.test(safeStructuredMessage("STRUCTURED_ENGINE_UNAVAILABLE")), "engine failure does not read like a site outage");
assert.strictEqual(isTransientStructuredError(new StructuredOcrV2ApiError("TASK_STORAGE_UNAVAILABLE", "", 0)), true);
assert.strictEqual(isTransientStructuredError(new StructuredOcrV2ApiError("TASK_STORAGE_UNAVAILABLE", "", 503)), true);
assert.strictEqual(isTransientStructuredError(new StructuredOcrV2ApiError("SERVER_BUSY", "", 429)), true);
assert.strictEqual(isTransientStructuredError(new StructuredOcrV2ApiError("NOT_FOUND", "", 404)), false);
assert.strictEqual(isGoneStructuredError(new StructuredOcrV2ApiError("JOB_CANCELLED", "", 410)), true);
assert.strictEqual(isGoneStructuredError(new StructuredOcrV2ApiError("FORBIDDEN", "", 403)), false);
assert.deepStrictEqual(projectStructuredWarnings(["TABLE_STRUCTURE_UNAVAILABLE:0", "TABLE_STRUCTURE_UNAVAILABLE:1", "FORMULA_STRUCTURE_UNAVAILABLE_WITH_CURRENT_LOCAL_ENGINES"]), ["Some table formatting could not be recovered reliably from 2 pages.", "Some equations may appear as plain text."]);
assert.deepStrictEqual(projectStructuredWarnings(["MIXED_PAGE_RECONCILED:0"]), []);

const originalFetch = globalThis.fetch;
let lastRequest: { url: string; method: string; headers: Headers; body: FormData | null } | null = null;
globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    lastRequest = { url: String(input), method: init?.method || "GET", headers: new Headers(init?.headers), body: init?.body instanceof FormData ? init.body : null };
    const response = {
        job_id: "123e4567-e89b-12d3-a456-426614174000",
        status: "queued",
        created_at: "2026-08-30T00:00:00Z",
        updated_at: "2026-08-30T00:00:00Z",
        profile: "DOCUMENT_EXTRACTION_V2",
        language: "eng",
        routing_policy: "AUTO",
        progress: { completed_pages: 0, total_pages: 1, failed_pages: [], page_statuses: {}, percent: 0 },
        warnings: [],
        result_available: false,
    };
    if (String(input).endsWith("/structured/capabilities")) {
        return new Response(JSON.stringify({
            schema_version: "ocr_v2_structured_capabilities.v1",
            service_ready: true,
            native_first: true,
            languages: [{ code: "eng", name: "English" }, { code: "jpn_vert", name: "jpn_vert" }],
            routing_modes: [{ id: "AUTO", label: "Automatic", description: "Automatic", available: true }],
            language_policy: { modes: ["EXPLICIT", "AUTO"], default_mode: "AUTO", max_languages: 3, auto_statuses: ["DETECTED", "UNCERTAIN"] },
        }), { status: 200 });
    }
    if (String(input).endsWith("/result")) {
        return new Response(JSON.stringify({ schema_version: "ocr_v2_structured_document.v1", result_id: "result-1", source: {}, pages: [], capabilities: [], available_capabilities: [], warnings: [], validation: { valid: true } }), { status: 200 });
    }
    return new Response(JSON.stringify(response), { status: init?.method === "POST" ? 202 : 200 });
};

async function run(): Promise<void> {
    try {
        const capabilities = await getStructuredCapabilities();
        assert.deepStrictEqual(capabilities.languages.map((item) => item.code), ["eng", "jpn_vert"]);
        assert.strictEqual(capabilities.routing_modes[0].id, "AUTO");
        const created = await createStructuredOcrV2Job(new File(["%PDF-1.7"], "sample.pdf", { type: "application/pdf" }), "DOCUMENT_EXTRACTION_V2", "eng", "AUTO", "idem-1", "request-1");
        assert.strictEqual(created.job_id, "123e4567-e89b-12d3-a456-426614174000");
        assert.strictEqual(lastRequest?.headers.get("Idempotency-Key"), "idem-1");
        assert.strictEqual(lastRequest?.headers.get("X-Request-ID"), "request-1");
        assert.strictEqual(lastRequest?.body?.get("profile"), "DOCUMENT_EXTRACTION_V2");
        await getStructuredOcrV2Job("DOCUMENT_EXTRACTION_V2", created.job_id);
        const result = await getStructuredOcrV2Result("DOCUMENT_EXTRACTION_V2", created.job_id);
        assert.strictEqual(result.schema_version, "ocr_v2_structured_document.v1");
        globalThis.fetch = async (): Promise<Response> => new Response(JSON.stringify({ code: "DAILY_LIMIT_REACHED", title: "Daily limit reached", message: "server text" }), { status: 429 });
        await assert.rejects(() => createStructuredOcrV2Job(new File(["%PDF-1.7"], "sample.pdf", { type: "application/pdf" }), "PDF_MARKDOWN_V2", "eng", "AUTO", "idem-2", "request-2"), (error: unknown) => error instanceof StructuredOcrV2ApiError && error.code === "DAILY_LIMIT_REACHED" && error.status === 429);
        globalThis.fetch = async (): Promise<Response> => new Response(JSON.stringify({ code: "BILLING_UNAVAILABLE", message: "Unable to process request." }), { status: 503 });
        await assert.rejects(() => createStructuredOcrV2Job(new File(["%PDF-1.7"], "sample.pdf", { type: "application/pdf" }), "PDF_MARKDOWN_V2", "eng", "AUTO", "idem-3", "request-3"), (error: unknown) => error instanceof StructuredOcrV2ApiError && error.code === "BILLING_UNAVAILABLE" && error.status === 503);
        globalThis.fetch = async (): Promise<Response> => new Response("{}", { status: 429 });
        await assert.rejects(() => getStructuredOcrV2Job("PDF_MARKDOWN_V2", created.job_id), (error: unknown) => error instanceof StructuredOcrV2ApiError && error.code === "SERVER_BUSY");
        globalThis.fetch = async (): Promise<Response> => new Response(JSON.stringify({ code: "STRUCTURED_OUTPUT_INVALID", message: "safe" }), { status: 422 });
        await assert.rejects(() => getStructuredOcrV2Job("DOCUMENT_EXTRACTION_V2", created.job_id), (error: unknown) => error instanceof StructuredOcrV2ApiError && error.code === "STRUCTURED_OUTPUT_INVALID");
    } finally {
        globalThis.fetch = originalFetch;
    }
}

void run().then(() => console.log("Structured OCR V2 contract tests passed."));
