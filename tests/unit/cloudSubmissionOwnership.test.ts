import assert from "node:assert/strict";
import { PDFDocument } from "pdf-lib";
import { ClientExecutor } from "../../lib/execution/ClientExecutor";
import { CloudExecutor } from "../../lib/execution/CloudExecutor";
import { ExecutionManager } from "../../lib/execution/ExecutionManager";
import { telemetry } from "../../lib/execution/telemetry";

/**
 * When a tool owns its own Cloud job flow (markup v1), ExecutionManager must
 * only decide the route: one user action may produce one Cloud submission.
 */
async function main() {
    const pdf = await PDFDocument.create();
    pdf.addPage([100, 100]);
    const file = new File([new Uint8Array(await pdf.save())], "synthetic.pdf", { type: "application/pdf" });
    const originalClient = ClientExecutor.execute;
    const originalCloud = CloudExecutor.execute;
    let cloudCalls = 0;
    CloudExecutor.execute = async () => { cloudCalls++; return new Blob(["cloud"]); };
    let passed = 0;

    async function test(name: string, run: () => Promise<void>) {
        cloudCalls = 0;
        telemetry.clearEvents();
        ClientExecutor.execute = originalClient;
        await run();
        passed++;
        console.log(`PASS ${name}`);
    }

    try {
        const base = { tool: "highlight", files: [file], params: { boxes: [{ page: 1, x: 1, y: 1, width: 5, height: 5 }], mode: "ocr" }, mode: "auto" as const };

        await test("default: a Cloud route is submitted by ExecutionManager (unchanged behavior)", async () => {
            const result = await ExecutionManager.run(base);
            assert.equal(cloudCalls, 1);
            assert.equal(result.executionMode, "cloud");
            assert.equal(result.cloudSubmissionDeferred, undefined);
        });

        await test("caller-owned: safety-gate Cloud route is deferred, not submitted", async () => {
            const result = await ExecutionManager.run({ ...base, cloudSubmission: "caller" });
            assert.equal(cloudCalls, 0, "ExecutionManager must not submit when the caller owns the Cloud request");
            assert.equal(result.executionMode, "cloud");
            assert.equal(result.cloudSubmissionDeferred, true);
            assert.equal(result.blob.size, 0);
        });

        await test("caller-owned: client failure in Auto defers the fallback instead of submitting", async () => {
            ClientExecutor.execute = async () => { throw new Error("synthetic client failure"); };
            const result = await ExecutionManager.run({ ...base, params: { boxes: [], mode: "smart" }, cloudSubmission: "caller" });
            assert.equal(cloudCalls, 0);
            assert.equal(result.fallbackOccurred, true);
            assert.equal(result.cloudSubmissionDeferred, true);
        });

        await test("default: the same client failure falls back through CloudExecutor once", async () => {
            ClientExecutor.execute = async () => { throw new Error("synthetic client failure"); };
            const result = await ExecutionManager.run({ ...base, params: { boxes: [], mode: "smart" } });
            assert.equal(cloudCalls, 1);
            assert.equal(result.cloudSubmissionDeferred, undefined);
        });

        await test("caller-owned: a successful client run is not deferred", async () => {
            ClientExecutor.execute = async () => new Blob(["client"]);
            const result = await ExecutionManager.run({ ...base, params: { boxes: [], mode: "smart" }, cloudSubmission: "caller" });
            assert.equal(result.executionMode, "client");
            assert.equal(result.cloudSubmissionDeferred, undefined);
            assert.equal(cloudCalls, 0);
        });
    } finally {
        ClientExecutor.execute = originalClient;
        CloudExecutor.execute = originalCloud;
    }
    console.log(`Cloud submission ownership: ${passed}/5 passed`);
}

main().catch((error) => { console.error(error); process.exit(1); });
