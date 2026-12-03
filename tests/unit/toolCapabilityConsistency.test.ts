import assert from "node:assert/strict";
import {
    CLIENT_CAPABLE_TOOL_COUNT,
    NAV_TOOLS_FALLBACK,
    OFFLINE_TOOL_COUNT,
    isToolAvailableOffline,
} from "@/lib/toolsData";
import { ClientExecutor } from "@/lib/execution/ClientExecutor";
import { getToolPolicy } from "@/lib/execution/toolPolicy";
import { ExecutionManager } from "@/lib/execution/ExecutionManager";

/**
 * Cross-checks capability flags, toolPolicy, processingDisclosure and the
 * ExecutionManager policy lookup for every catalog tool. Failures list each
 * drifting tool with the rule it broke.
 *
 * CLIENT_ENGINE_KEYS is the one test-only list: the execution key each
 * client-capable route passes to ExecutionManager. Adding a client-capable tool
 * without an entry (or a client engine without a catalog flag) fails below.
 */
const CLIENT_ENGINE_KEYS: Record<string, string> = {
    "/merge-pdf": "merge",
    "/split-pdf": "split",
    "/rotate-pdf": "rotate",
    "/delete-pages": "delete",
    "/reorder-pages": "reorder",
    "/watermark-pdf": "watermark",
    "/compress-pdf": "compress",
    "/add-page-numbers": "add_page_numbers",
    "/edit-metadata": "update_metadata",
    "/lock-pdf": "lock",
    "/unlock-pdf": "unlock",
    "/images-to-pdf": "images_to_pdf",
    "/pdf-to-images": "pdf_to_images",
    "/pdf-to-text": "pdf_to_text",
    "/markdown-to-pdf": "markdown_to_pdf",
    "/code-to-pdf": "code_to_pdf",
    "/repair-pdf": "repair",
    "/sign-pdf": "sign",
    "/crop-pdf": "crop",
    "/duplicate-pages": "duplicate",
    "/insert-blank-pages": "insert_blank",
    "/add-text": "add_text",
    "/highlight-pdf": "highlight",
    "/underline-pdf": "underline",
    "/strikeout-pdf": "strikeout",
    "/extract-pages": "extract_pages",
    "/flatten-pdf": "flatten",
    "/compare-pdf": "compare_pdf",
    "/sanitize-pdf": "sanitize_pdf",
    "/add-header-footer": "add_header_footer",
    "/resize-pdf": "resize_pdf",
    "/remove-blank-pages": "remove_blank_pages",
    "/extract-pdf-images": "extract_images",
};

const BACKEND_POLICIES = new Set(["BACKEND_ONLY", "SECURITY_CRITICAL_BACKEND"]);
const problems: string[] = [];
const fail = (href: string, message: string) => problems.push(`${href}: ${message}`);

for (const tool of NAV_TOOLS_FALLBACK) {
    const href = tool.href;
    const cap = tool.capability;
    const disclosure = tool.processingDisclosure;
    const policy = tool.toolPolicy;

    if (!cap || !disclosure || !policy) {
        fail(href, `needs capability, processingDisclosure and toolPolicy (has capability=${Boolean(cap)}, disclosure=${disclosure}, policy=${policy})`);
        continue;
    }

    const policyRequiresBackend = BACKEND_POLICIES.has(policy);

    if (cap.requiresBackend !== policyRequiresBackend) {
        fail(href, `requiresBackend=${cap.requiresBackend} but toolPolicy=${policy}; backend-only policies must match requiresBackend`);
    }
    if (!cap.clientExecutable && !cap.requiresBackend) {
        fail(href, "clientExecutable=false must imply requiresBackend=true (no client path and no backend requirement)");
    }
    if (cap.requiresBackend && (cap.clientExecutable || cap.workspaceOffline)) {
        fail(href, `requiresBackend=true cannot also have clientExecutable=${cap.clientExecutable} / workspaceOffline=${cap.workspaceOffline}`);
    }
    if (cap.workspaceOffline && !cap.clientExecutable) {
        fail(href, "workspaceOffline=true requires clientExecutable=true");
    }
    if (cap.clientExecutable && !cap.requiresBackend && !cap.workspaceOffline) {
        fail(href, "clientExecutable=true without requiresBackend should be workspaceOffline=true (or set requiresBackend)");
    }
    if (tool.clientCapable !== cap.clientExecutable) {
        fail(href, `clientCapable=${tool.clientCapable} must equal capability.clientExecutable=${cap.clientExecutable}`);
    }
    if (cap.requiresBackend && !cap.offlineReason) {
        fail(href, "requiresBackend=true needs an offlineReason explaining why it cannot work offline");
    }
    if (cap.requiresBackend && disclosure === "browser-default") {
        fail(href, 'requiresBackend=true cannot be processingDisclosure "browser-default"; use "server" or "partial-server"');
    }
    if (disclosure === "server" && !cap.requiresBackend) {
        fail(href, 'processingDisclosure "server" means processing is on our servers, so requiresBackend must be true');
    }
    if (disclosure === "browser-default") {
        if (!cap.clientExecutable || !cap.workspaceOffline) {
            fail(href, 'processingDisclosure "browser-default" needs a working client path (clientExecutable and workspaceOffline true)');
        }
        if (cap.offlineReason) {
            fail(href, 'processingDisclosure "browser-default" should not carry an offlineReason; use "partial-server" if part of it needs the cloud');
        }
    }
    if (disclosure === "browser-only") {
        if (!cap.clientExecutable || !cap.workspaceOffline || cap.requiresBackend || cap.offlineReason) {
            fail(href, 'processingDisclosure "browser-only" needs clientExecutable and workspaceOffline, no requiresBackend and no offlineReason');
        }
        if (BACKEND_POLICIES.has(policy)) {
            fail(href, `processingDisclosure "browser-only" cannot have backend toolPolicy ${policy}`);
        }
    }
    if (disclosure === "partial-server" && !cap.requiresBackend && !cap.offlineReason) {
        fail(href, 'processingDisclosure "partial-server" with a client path needs an offlineReason naming the part that uses the server');
    }
    if (tool.protectedPdfPolicy === "studio-session-consent" && !cap.requiresBackend) {
        fail(href, 'protectedPdfPolicy "studio-session-consent" uploads into a server session, so requiresBackend must be true');
    }

    // Client engine presence must match the flags.
    const engineKey = CLIENT_ENGINE_KEYS[href];
    if (cap.clientExecutable && !engineKey) {
        fail(href, "clientExecutable=true but no client engine key is registered in this test (add it to CLIENT_ENGINE_KEYS if an engine exists, otherwise fix the flags)");
    }
    if (cap.clientExecutable && engineKey && !ClientExecutor.isSupported(engineKey)) {
        fail(href, `clientExecutable=true but ClientExecutor does not support "${engineKey}"`);
    }
    if (!cap.clientExecutable && engineKey) {
        fail(href, `clientExecutable=false but a client engine "${engineKey}" is registered`);
    }

    // ExecutionManager's lookup must read the same policy as the catalog.
    const executionKey = engineKey ?? href.slice(1).replace(/-/g, "_");
    const resolved = getToolPolicy(executionKey);
    if (resolved !== policy) {
        fail(href, `ExecutionManager policy for "${executionKey}" is ${resolved} but the catalog says ${policy}`);
    }
}

for (const href of Object.keys(CLIENT_ENGINE_KEYS)) {
    if (!NAV_TOOLS_FALLBACK.some((tool) => tool.href === href)) {
        problems.push(`${href}: listed in CLIENT_ENGINE_KEYS but not in the catalog`);
    }
}

const offlineCount = NAV_TOOLS_FALLBACK.filter(isToolAvailableOffline).length;
if (offlineCount !== OFFLINE_TOOL_COUNT) {
    problems.push(`OFFLINE_TOOL_COUNT is ${OFFLINE_TOOL_COUNT} but ${offlineCount} tools have workspaceOffline=true`);
}
const clientCapableCount = NAV_TOOLS_FALLBACK.filter((tool) => tool.clientCapable === true).length;
if (clientCapableCount !== CLIENT_CAPABLE_TOOL_COUNT) {
    problems.push(`CLIENT_CAPABLE_TOOL_COUNT is ${CLIENT_CAPABLE_TOOL_COUNT} but ${clientCapableCount} tools have clientCapable=true`);
}

assert.deepEqual(
    problems,
    [],
    `Tool capability metadata is inconsistent (${problems.length}):\n  - ${problems.join("\n  - ")}\n`,
);


// Keys that previously fell through to the default policy now resolve from the catalog.
assert.equal(getToolPolicy("merge"), "CLIENT_PREFERRED");
assert.equal(getToolPolicy("pdf_to_markdown"), "BACKEND_ONLY");
assert.equal(getToolPolicy("pdf-to-markdown"), "BACKEND_ONLY");
assert.equal(getToolPolicy("edit_pdf"), "BACKEND_ONLY");
assert.equal(getToolPolicy("redact_text"), "SECURITY_CRITICAL_BACKEND");
assert.equal(getToolPolicy("lock"), "HYBRID");
assert.equal(getToolPolicy("some_unknown_tool"), "CLIENT_PREFERRED");

// "browser-only" means no cloud route: Auto and Cloud modes must be refused before any network request.
async function assertBrowserOnlyToolsNeverSubmit() {
    const originalFetch = globalThis.fetch;
    const calls: string[] = [];
    globalThis.fetch = (async (input: unknown) => {
        calls.push(String(input));
        throw new Error("network must not be used");
    }) as typeof fetch;
    try {
        const browserOnly = NAV_TOOLS_FALLBACK.filter((tool) => tool.processingDisclosure === "browser-only");
        assert.ok(browserOnly.length >= 4, "the four page tools are declared browser-only");
        for (const tool of browserOnly) {
            const key = CLIENT_ENGINE_KEYS[tool.href];
            assert.ok(key, `${tool.href} has an engine key`);
            for (const mode of ["cloud", "auto"] as const) {
                await assert.rejects(
                    ExecutionManager.run({ tool: key, files: [new File(["%PDF-1.4"], "x.pdf")], mode }),
                    (error: { code?: string }) => error.code === "UNSUPPORTED_CLIENT_OP",
                    `${tool.href} must refuse ${mode} mode`,
                );
            }
        }
        assert.deepEqual(calls, [], "browser-only tools made no network request");
    } finally {
        globalThis.fetch = originalFetch;
    }
}

assertBrowserOnlyToolsNeverSubmit().then(
    () => console.log(`PASS: capability flags, toolPolicy and processingDisclosure are consistent for ${NAV_TOOLS_FALLBACK.length} tools`),
    (error) => { console.error(error); process.exit(1); },
);
