import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import ts from "typescript";
import React, { act } from "react";

// Renders the real V2 workspace page and StructuredDocumentV2Workspace in
// jsdom with mocked fetch, a fake clock and stubbed framework/visual wrappers.
// Nothing here reaches the network: every request is answered by `server`.
const require = createRequire(import.meta.url);
type Mocks = Record<string, unknown>;
type Fallback = (name: string) => unknown;
type LoadedModule = { default: React.ComponentType } & Record<string, unknown>;
type SharedValue = { toolId: string; toolConfig: { name: string }; file: File | null; setFile: (file: File | null) => void; isLoadingConfig: boolean };
type AvailabilityValue = { isBackendOnly: boolean; isExecutable: boolean; unavailableService: string | null };

function loadModule(relative: string, mocks: Mocks, fallback?: Fallback) {
    const source = fs.readFileSync(path.resolve(relative), "utf8");
    const { outputText } = ts.transpileModule(source, { compilerOptions: {
        module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
    } });
    const loaded = { exports: {} as Record<string, unknown> };
    new Function("require", "module", "exports", outputText)((name: string) => {
        if (name in mocks) {
            const mock = mocks[name];
            return mock && typeof mock === "object" && Object.hasOwn(mock, "default") ? { ...mock, __esModule: true } : mock;
        }
        const fromFallback = fallback?.(name);
        if (fromFallback !== undefined) return fromFallback;
        return require(name);
    }, loaded, loaded.exports);
    return loaded.exports as LoadedModule;
}

async function flush(turns = 6) {
    for (let index = 0; index < turns; index += 1) await new Promise<void>((resolve) => setImmediate(resolve));
}

class FakeClock {
    now = 1_765_000_000_000;
    private seq = 0;
    private timers = new Map<number, { at: number; fn: () => void; interval?: number }>();
    setTimeout = (fn: () => void, ms = 0) => { const id = ++this.seq; this.timers.set(id, { at: this.now + Math.max(0, ms), fn }); return id; };
    clearTimeout = (id?: number) => { if (id !== undefined) this.timers.delete(id); };
    setInterval = (fn: () => void, ms = 0) => { const id = ++this.seq; this.timers.set(id, { at: this.now + ms, fn, interval: Math.max(1, ms) }); return id; };
    clearInterval = (id?: number) => { if (id !== undefined) this.timers.delete(id); };
    reset() { this.timers.clear(); }
    async advance(ms: number) {
        const end = this.now + ms;
        for (;;) {
            const next = [...this.timers.entries()].filter(([, timer]) => timer.at <= end).sort((a, b) => a[1].at - b[1].at || a[0] - b[0])[0];
            if (!next) break;
            const [id, timer] = next;
            this.now = timer.at;
            if (timer.interval) timer.at += timer.interval; else this.timers.delete(id);
            await act(async () => { timer.fn(); await flush(); });
        }
        this.now = end;
        await act(async () => { await flush(); });
    }
}

const JOB_ID = "123e4567-e89b-12d3-a456-426614174000";
const STORAGE_KEY = "pdfnest:ocr-v2:pdf_markdown_v2:active-job";
type Handler = (url: string, init?: RequestInit) => Response | Promise<Response>;
const server = { calls: [] as Array<{ url: string; method: string; body: FormData | null }>, handle: null as Handler | null };

function json(body: unknown, status = 200) { return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }); }
function job(status: string, completed = 0, total = 13, percent = 0) {
    return { job_id: JOB_ID, status, created_at: "2026-12-09T00:00:00Z", updated_at: "2026-12-09T00:00:00Z", profile: "PDF_MARKDOWN_V2", language: "eng", routing_policy: "AUTO",
        progress: { completed_pages: completed, total_pages: total, failed_pages: [], page_statuses: {}, percent }, warnings: [], result_available: status === "SUCCEEDED" };
}
const capabilities = {
    schema_version: "ocr_v2_structured_capabilities.v1", service_ready: true,
    languages: [{ code: "eng", name: "English" }, { code: "sin", name: "Sinhala" }, { code: "tam", name: "Tamil" }],
    routing_modes: [{ id: "AUTO", label: "Automatic", description: "Automatic", available: true }],
    language_policy: { modes: ["EXPLICIT", "AUTO"], default_mode: "EXPLICIT", max_languages: 3, auto_statuses: ["DETECTED"] },
};
const result = { schema_version: "ocr_v2_structured_document.v1", result_id: "r1", source: {}, elements: [], pages: [{}], capabilities: [], available_capabilities: [], warnings: [], validation: {}, markdown: "# Done" };

/** Default backend: capabilities, create -> QUEUED, status from `statusQueue` (last one repeats), result. */
function backend(statusQueue: Array<Response | (() => Response | Promise<Response>)>, create: () => Response = () => json(job("QUEUED"), 202)): Handler {
    return async (url, init) => {
        const method = init?.method || "GET";
        if (url.endsWith("/structured/capabilities")) return json(capabilities);
        if (method === "POST") return create();
        if (url.endsWith("/result")) return json(result);
        const next = statusQueue.length > 1 ? statusQueue.shift()! : statusQueue[0];
        return typeof next === "function" ? next() : next.clone();
    };
}
const statusCalls = () => server.calls.filter((call) => call.method === "GET" && call.url.endsWith(`/jobs/${JOB_ID}`)).length;
const networkDown = () => { throw new TypeError("Failed to fetch"); };

async function main() {
    const name = "jsdom";
    const { JSDOM } = await import(name);
    const dom = new JSDOM('<div id="root"></div>', { url: "http://localhost/pdf-to-markdown-v2/workspace" });
    const clock = new FakeClock();
    Object.assign(dom.window, { setTimeout: clock.setTimeout, clearTimeout: clock.clearTimeout, setInterval: clock.setInterval, clearInterval: clock.clearInterval });
    Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });
    const originalNow = Date.now;
    Date.now = () => clock.now;
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        assert.ok(url.startsWith("http://127.0.0.1:9/"), `unexpected request target ${url}`);
        server.calls.push({ url, method: init?.method || "GET", body: init?.body instanceof FormData ? init.body : null });
        assert.ok(server.handle, "no backend handler installed");
        return server.handle(url, init);
    }) as typeof fetch;
    const { createRoot } = await import("react-dom/client");

    const empty = () => null;
    const passthrough = ({ children }: React.PropsWithChildren) => React.createElement(React.Fragment, null, children);
    const SharedCtx = React.createContext<SharedValue | null>(null);
    const AvailabilityCtx = React.createContext<AvailabilityValue | null>(null);
    const controls: { setFile?: (file: File | null) => void; setAvailability?: (value: { isExecutable: boolean; unavailableService: string | null }) => void } = {};
    function Harness({ initialFile, initialAvailable, children }: React.PropsWithChildren<{ initialFile: File | null; initialAvailable: boolean }>) {
        const [file, setFile] = React.useState<File | null>(initialFile);
        const [availability, setAvailability] = React.useState<AvailabilityValue>({ isBackendOnly: true, isExecutable: initialAvailable, unavailableService: initialAvailable ? null : "worker" });
        controls.setFile = setFile;
        controls.setAvailability = (value) => setAvailability({ isBackendOnly: true, ...value });
        const shared = { toolId: "pdf-to-markdown-v2", toolConfig: { name: "PDF to Markdown" }, file, setFile, isLoadingConfig: false };
        return React.createElement(SharedCtx.Provider, { value: shared }, React.createElement(AvailabilityCtx.Provider, { value: availability }, children));
    }

    const navigation: string[] = [];
    const router = { push: (url: string) => navigation.push(url), replace: (url: string) => navigation.push(url) };
    const button = loadModule("components/ui/Button.tsx", { "next/link": { default: passthrough } });
    const field = loadModule("components/ui/Field.tsx", { "lucide-react": new Proxy({}, { get: () => empty }) });
    const input = loadModule("components/ui/Input.tsx", { "@/components/ui/Field": field });
    const languagePresentation = loadModule("lib/languagePresentation.ts", {});
    const picker = loadModule("components/tools/OcrLanguagePicker.tsx", {
        "lucide-react": new Proxy({}, { get: () => empty }), "@/lib/languagePresentation": languagePresentation,
        "@/components/ui/Input": input, "@/components/ui/Button": button,
    });
    const structuredLib = loadModule("lib/structuredOcrV2.ts", {
        "@/lib/api": { getBaseUrl: () => "http://127.0.0.1:9" },
        "@/lib/security/pdfInputPreparation": { markCloudSubmissionInitiated: () => {} },
    });
    const outage = () => React.createElement("div", { "data-outage": "true" }, "Service Temporarily Unavailable");
    const common = {
        "next/navigation": { useRouter: () => router, usePathname: () => "/pdf-to-markdown-v2/workspace", useParams: () => ({ toolId: "pdf-to-markdown-v2" }) },
        "next/link": { default: passthrough },
        "lucide-react": new Proxy({}, { get: () => empty }),
        "@/app/(site)/[toolId]/ClientToolLayout": { useSharedTool: () => React.useContext(SharedCtx) },
        "@/components/pdf/BackendOnlyToolGuard": { useBackendOnlyToolAvailability: () => React.useContext(AvailabilityCtx) },
        "@/components/pdf/BackendUnavailableNotice": { default: outage },
        "@/components/pdf/PdfToolLayout": { default: passthrough },
    };
    const workspace = loadModule("components/tools/StructuredDocumentV2Workspace.tsx", {
        ...common,
        "@/components/markdown/MarkdownPreview": { default: ({ source }: { source: string }) => React.createElement("pre", null, source) },
        "@/context/AuthContext": { useAuth: () => ({ openAuthModal: empty, requireAuth: (action: () => void) => action(), isAuthenticated: true, isGuest: false, isLoading: false }) },
        "@/components/pdf/PdfToolHero": { default: empty },
        "@/components/pdf/PdfUploader": { default: empty },
        "@/components/tools/OcrLanguagePicker": picker,
        "@/lib/security/pdfInputPreparation": { assertCloudProcessingAuthorized: () => {} },
        "@/lib/structuredOcrV2": structuredLib,
        "@/components/ui/Button": button,
        "@/components/ui/Roller": loadModule("components/ui/Roller.tsx", {}),
    });
    const page = loadModule("app/(site)/[toolId]/workspace/page.tsx", {
        ...common,
        "@/components/tools/StructuredDocumentV2Workspace": workspace,
        "@/lib/ocrV2DevelopmentTools": { isOcrV2DevelopmentToolId: (id: string) => id === "pdf-to-markdown-v2" || id === "document-extraction-v2" },
        "@/lib/security/protectedPdfRoutePolicy": { getProtectedPdfRoutePolicy: () => "cloud-consent" },
        "@/lib/security/pdfInputPreparation": {
            authorizeCloudProcessing: () => {}, hasCloudSubmissionInitiated: () => false, isCloudProcessingAuthorized: () => true,
            isSyntheticRepositoryPlaceholder: () => false, isSyntheticUrlPlaceholder: () => false, requiresCloudProcessingAuthorization: () => false,
        },
    }, (moduleName) => moduleName.startsWith("@/components/tools/") ? { __esModule: true, default: empty } : undefined);

    const container = dom.window.document.getElementById("root")!;
    let root: ReturnType<typeof createRoot> | null = null;
    const text = () => container.textContent || "";
    async function mount(file: File | null, available = true) {
        root = createRoot(container);
        await act(async () => { root!.render(React.createElement(Harness, { initialFile: file, initialAvailable: available }, React.createElement(page.default))); await flush(); });
        await clock.advance(0);
    }
    async function unmount() { await act(async () => { root?.unmount(); await flush(); }); root = null; clock.reset(); }
    function findButton(label: string) { return [...container.querySelectorAll("button")].find((element) => (element.textContent || "").includes(label)) as HTMLButtonElement | undefined; }
    async function click(label: string) {
        const element = findButton(label);
        assert.ok(element, `button "${label}" not found in: ${text()}`);
        await act(async () => { element.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true })); await flush(); });
    }
    function reset() { server.calls = []; server.handle = null; dom.window.localStorage.clear(); navigation.length = 0; }
    const pdf = (name = "scan.pdf", lastModified = 1_700_000_000_000) => new File(["%PDF-1.7 scanned"], name, { type: "application/pdf", lastModified });
    const stored = () => JSON.parse(dom.window.localStorage.getItem(STORAGE_KEY) || "null");

    const tests: Array<[string, () => Promise<void>]> = [];
    const test = (title: string, body: () => Promise<void>) => tests.push([title, body]);

    test("(a) a worker probe during an active job keeps the workspace mounted and polling", async () => {
        server.handle = backend([json(job("RUNNING"))]);
        await mount(pdf());
        await click("Convert to Markdown");
        assert.equal(stored()?.jobId, JOB_ID);
        const before = statusCalls();
        assert.ok(before >= 1);
        await act(async () => { controls.setAvailability!({ isExecutable: false, unavailableService: "worker" }); await flush(); });
        assert.ok(!text().includes("Service Temporarily Unavailable"), "outage panel must not replace an active job");
        assert.ok(text().includes("Processing"), text());
        await clock.advance(1500);
        assert.ok(statusCalls() > before, "polling continues while the probe is unsettled");
        assert.equal(stored()?.jobId, JOB_ID, "job id kept");
    });

    test("(a) with no job, an unavailable worker still gates new submissions with the outage panel", async () => {
        server.handle = backend([json(job("RUNNING"))]);
        await mount(pdf(), false);
        assert.ok(text().includes("Service Temporarily Unavailable"));
        assert.equal(server.calls.filter((call) => call.method === "POST").length, 0);
    });

    test("(a) 503 BILLING_UNAVAILABLE on create shows its message, not the outage panel", async () => {
        server.handle = backend([json(job("RUNNING"))], () => json({ code: "BILLING_UNAVAILABLE", message: "Unable to process request." }, 503));
        await mount(pdf());
        await click("Convert to Markdown");
        assert.ok(text().includes("Unable to process request."), text());
        assert.ok(!text().includes("Service Temporarily Unavailable"));
        await act(async () => { controls.setAvailability!({ isExecutable: false, unavailableService: "worker" }); await flush(); });
        assert.ok(text().includes("Unable to process request."), "error stays visible after a later probe");
    });

    test("(b) a single failed poll retries instead of failing the job", async () => {
        server.handle = backend([networkDown, json(job("RUNNING", 0))]);
        await mount(pdf());
        await click("Convert to Markdown");
        assert.ok(!text().includes("Processing could not finish"), text());
        const before = statusCalls();
        await clock.advance(2000);
        assert.ok(statusCalls() > before, "a retry was scheduled");
        assert.ok(text().includes("Processing"), text());
        assert.equal(stored()?.jobId, JOB_ID);
    });

    test("(b) ten failed polls show a lost-connection state that keeps the job and can resume", async () => {
        server.handle = backend([networkDown]);
        await mount(pdf());
        await click("Convert to Markdown");
        await clock.advance(30_000);
        assert.ok(!text().includes("Lost connection"), "still retrying after 30 s");
        await clock.advance(31_000);
        assert.equal(statusCalls(), 10, "ten attempts in about a minute");
        assert.ok(text().includes("Lost connection to the document service. Your job may still be running."), text());
        assert.ok(!text().includes("Processing could not finish"));
        assert.equal(stored()?.jobId, JOB_ID, "job id is never dropped on a transient error");
        await clock.advance(120_000);
        assert.equal(statusCalls(), 10, "no polling after giving up");
        server.handle = backend([json(job("SUCCEEDED", 13, 13, 100))]);
        await click("Retry");
        await clock.advance(0);
        assert.ok(text().includes("Your Markdown result"), text());
        assert.ok(text().includes("# Done"));
    });

    test("(b) a terminal NOT_FOUND poll fails at once and clears the saved job", async () => {
        server.handle = backend([json({ code: "NOT_FOUND", message: "OCR V2 job not found." }, 404)]);
        await mount(pdf());
        await click("Convert to Markdown");
        assert.equal(statusCalls(), 1);
        assert.ok(text().includes("Processing could not finish"), text());
        assert.equal(stored(), null);
    });

    test("(c) remount with the same file selected resumes the saved job", async () => {
        server.handle = backend([json(job("RUNNING"))]);
        await mount(pdf());
        await click("Convert to Markdown");
        await unmount();
        server.calls = [];
        await mount(pdf());
        assert.ok(statusCalls() >= 1, "saved job polled after remount");
        assert.ok(text().includes("Processing"), text());
        assert.ok(!findButton("Convert to Markdown"), "no fresh submission offered while the saved job runs");
    });

    test("(c) a different file does not resume someone else's saved job", async () => {
        server.handle = backend([json(job("RUNNING"))]);
        await mount(pdf());
        await click("Convert to Markdown");
        await unmount();
        server.calls = [];
        await mount(pdf("other.pdf", 1_700_000_999_000));
        assert.equal(statusCalls(), 0);
        assert.ok(findButton("Convert to Markdown"));
    });

    test("(c) with no file selected (tab reopened) the saved job resumes", async () => {
        server.handle = backend([json(job("RUNNING"))]);
        await mount(pdf());
        await click("Convert to Markdown");
        await unmount();
        server.calls = [];
        await mount(null);
        assert.ok(statusCalls() >= 1);
        assert.ok(text().includes("Processing"), text());
    });

    test("progress is honest: indeterminate while 0 pages are done, then X of N with a client percent", async () => {
        server.handle = backend([json(job("QUEUED", 0, 13, 0)), json(job("RUNNING", 0, 13, 0)), json(job("RUNNING", 12, 13, 83))]);
        await mount(pdf());
        await click("Convert to Markdown");
        assert.ok(text().includes("Queued"), text());
        assert.ok(!/\b0%/.test(text()), `no 0% shown: ${text()}`);
        assert.ok(!text().includes("0 of 13"), text());
        assert.ok(text().includes("Scanned documents can take a few minutes. You can leave this page and come back; your job keeps running."), text());
        await clock.advance(2000);
        assert.ok(text().includes("Processing"), text());
        assert.ok(text().includes("Elapsed 0:02"), text());
        await clock.advance(1500);
        assert.ok(text().includes("12 of 13 pages"), text());
        assert.ok(text().includes("92%"), text());
        assert.ok(!text().includes("83%"), "server percent is not trusted");
        assert.ok(findButton("Cancel"), "cancel stays available");
    });

    test("English is the default language and is sent as an explicit language", async () => {
        server.handle = backend([json(job("RUNNING"))]);
        await mount(pdf());
        assert.ok(text().includes("English"), text());
        await click("English");
        assert.ok(text().includes("Detect automatically"), text());
        assert.ok(!text().includes("Recommended Detect") && ![...container.querySelectorAll("[role=option]")].some((option) => (option.textContent || "").includes("Detect automatically") && (option.textContent || "").includes("Recommended")), "auto-detect is not marked Recommended");
        assert.ok(text().includes("Slower on long scanned documents."), text());
        assert.ok(text().includes("Sinhala") && text().includes("Tamil"));
        await click("Convert to Markdown");
        const post = server.calls.find((call) => call.method === "POST");
        assert.equal(post?.body?.get("language"), "eng");
        assert.equal(post?.body?.get("language_mode"), "EXPLICIT");
    });

    let failures = 0;
    for (const [title, body] of tests) {
        reset();
        try { await body(); console.log(`PASS ${title}`); }
        catch (error) { failures += 1; console.error(`FAIL ${title}\n  ${(error as Error).message.split("\n")[0].slice(0, 400)}`); }
        finally { await unmount(); }
    }
    globalThis.fetch = originalFetch;
    Date.now = originalNow;
    if (failures > 0) { console.error(`${failures}/${tests.length} structured V2 workspace resilience tests failed`); process.exit(1); }
    console.log(`Structured V2 workspace resilience: ${tests.length}/${tests.length} passed.`);
    process.exit(0);
}

void main().catch((error) => { console.error(error); process.exit(1); });
