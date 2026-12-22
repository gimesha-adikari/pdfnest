/**
 * fetchJson talks to the API on another origin. A JSON Content-Type makes a
 * request "non-simple", so the browser sends a CORS preflight (an extra round
 * trip) before it. Body-less reads must stay simple; requests with a method
 * that changes state keep the header and therefore keep their preflight.
 *
 * Run: npx tsx tests/unit/fetchJsonPreflight.test.ts
 */
import assert from "node:assert/strict";
import { fetchJson } from "../../lib/api";

type Sent = { url: string; init: RequestInit };

async function send(endpoint: string, init?: RequestInit): Promise<Sent> {
    const sent: Sent[] = [];
    globalThis.fetch = (async (url: RequestInfo | URL, requestInit?: RequestInit) => {
        sent.push({ url: String(url), init: requestInit ?? {} });
        return new Response("{}", { status: 200, headers: { "content-type": "application/json" } });
    }) as typeof fetch;
    await fetchJson(endpoint, init);
    assert.equal(sent.length, 1, "fetchJson sends exactly one request");
    return sent[0];
}

function contentType(sent: Sent): string | null {
    return new Headers(sent.init.headers).get("content-type");
}

async function main() {
    const originalFetch = globalThis.fetch;
    let passed = 0;
    try {
        const plainRead = await send("/auth/session");
        assert.equal(contentType(plainRead), null, "a body-less GET must not declare a JSON body");
        assert.equal(plainRead.init.credentials, "include", "reads still carry the session cookie");
        passed++;

        const explicitRead = await send("/tasks/example", { method: "get" });
        assert.equal(contentType(explicitRead), null, "method names are case-insensitive");
        passed++;

        const jsonWrite = await send("/user/settings", { method: "PATCH", body: JSON.stringify({ theme: "dark" }) });
        assert.equal(contentType(jsonWrite), "application/json", "JSON bodies keep their media type");
        passed++;

        const emptyWrite = await send("/auth/logout", { method: "POST" });
        assert.equal(contentType(emptyWrite), "application/json", "state-changing calls keep their preflight");
        passed++;

        const callerChoice = await send("/site-content/tools", { headers: { "Content-Type": "text/plain" } });
        assert.equal(contentType(callerChoice), "text/plain", "an explicit caller header still wins");
        passed++;
    } finally {
        globalThis.fetch = originalFetch;
    }
    console.log(`fetchJsonPreflight: ${passed} passed`);
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
