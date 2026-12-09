import assert from "node:assert/strict";

// A Worker readiness probe in flight must not clear the last known
// capabilities: consumers that gate on them would otherwise unmount UI (and
// stop job polling) for the duration of every probe.
const originalWindow = (globalThis as { window?: unknown }).window;
const originalFetch = globalThis.fetch;
const originalNow = Date.now;
(globalThis as { window?: unknown }).window = { addEventListener: () => {} };

const capabilities = { document_processing: true, ocr: true, office_to_pdf: true, pdf_to_office: true };

async function run() {
    let clock = 500_000;
    Date.now = () => clock;
    const { backendHealth } = await import("@/lib/health/backendHealth");

    globalThis.fetch = async () => new Response(JSON.stringify({ status: "ready", capabilities }), { status: 200 });
    await backendHealth.checkWorkerHealth(true);
    assert.deepEqual(backendHealth.getState().workerCapabilities, capabilities);

    // Second probe: hold the response so the probe stays in flight.
    let release!: (response: Response) => void;
    globalThis.fetch = () => new Promise<Response>((resolve) => { release = resolve; });
    const seen: Array<{ readiness: string; ocr: boolean | undefined }> = [];
    const unsubscribe = backendHealth.subscribe((state) => seen.push({ readiness: state.workerReadiness, ocr: state.workerCapabilities?.ocr }));
    clock += 60_001;
    const probe = backendHealth.checkWorkerHealth();
    assert.equal(backendHealth.getState().workerReadiness, "checking");
    assert.equal(backendHealth.getState().workerCapabilities?.ocr, true, "capabilities stay at the last known value while the probe runs");
    assert.ok(seen.every((entry) => entry.ocr === true), "no listener ever observes cleared capabilities mid-probe");

    release(new Response(JSON.stringify({ status: "ready", capabilities: { ...capabilities, ocr: false } }), { status: 200 }));
    await probe;
    assert.equal(backendHealth.getState().workerReadiness, "ready");
    assert.equal(backendHealth.getState().workerCapabilities?.ocr, false, "a settled probe replaces the capabilities");

    // A failed probe still settles to unknown (fail closed for new work).
    clock += 60_001;
    globalThis.fetch = async () => { throw new TypeError("network down"); };
    await backendHealth.checkWorkerHealth();
    assert.equal(backendHealth.getState().workerReadiness, "unknown");
    assert.equal(backendHealth.getState().workerCapabilities, null);
    unsubscribe();

    globalThis.fetch = originalFetch;
    Date.now = originalNow;
    (globalThis as { window?: unknown }).window = originalWindow;
    console.log("Worker probe keeps last known capabilities until it settles. ✓");
}

void run().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
