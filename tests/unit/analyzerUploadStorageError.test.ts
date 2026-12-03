import assert from "node:assert/strict";
import { ANALYZER_ERROR_MESSAGES, classifyAnalyzerError } from "../../lib/analyzer/errors";

const FRIENDLY = "We couldn't store your upload right now. Please try again in a few minutes.";
assert.equal(ANALYZER_ERROR_MESSAGES.STORAGE_UNAVAILABLE, FRIENDLY);

async function run() {
    const previousApiUrl = process.env.NEXT_PUBLIC_API_URL;
    const originalFetch = globalThis.fetch;
    process.env.NEXT_PUBLIC_API_URL = "http://127.0.0.1:8080";
    // The UI error path shows classifyAnalyzerError(err, generic); a 503 from the backend must never fall to the generic text.
    globalThis.fetch = (async () =>
        new Response(JSON.stringify({ code: "STORAGE_UNAVAILABLE", message: "internal: bucket secret-bucket unreachable" }), {
            status: 503,
            headers: { "Content-Type": "application/json" },
        })) as typeof fetch;
    try {
        const { uploadArchiveToStorage } = await import("../../lib/analyzerUploader");
        const file = new File([new Uint8Array([0x50, 0x4b, 0x03, 0x04])], "x.zip", { type: "application/zip" });
        await assert.rejects(
            () => uploadArchiveToStorage(file, "x.zip", "x", undefined, { skipPresign: true }),
            (error: unknown) => {
                const info = classifyAnalyzerError(error, "Could not prepare or upload the repository. Please try again.");
                assert.equal(info.code, "STORAGE_UNAVAILABLE");
                assert.equal(info.message, FRIENDLY);
                assert.ok(!info.message.includes("secret-bucket"));
                return true;
            },
        );
        // Unknown failures still use the last-resort text.
        assert.equal(
            classifyAnalyzerError(new Error("UPLOAD_FAILED: boom"), "Could not prepare or upload the repository. Please try again.").message,
            "Could not prepare or upload the repository. Please try again.",
        );
        console.log("Analyzer upload storage failure maps to the friendly message.");
    } finally {
        globalThis.fetch = originalFetch;
        if (previousApiUrl === undefined) delete process.env.NEXT_PUBLIC_API_URL;
        else process.env.NEXT_PUBLIC_API_URL = previousApiUrl;
    }
}

void run().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
