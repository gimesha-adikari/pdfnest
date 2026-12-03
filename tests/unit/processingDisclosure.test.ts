import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import PdfFeatures from "../../components/pdf/PdfFeatures";
import { FILE_RETENTION_COPY, OCR_RETENTION_COPY, REPOSITORY_ANALYZER_RETENTION_COPY, getRetentionSummaryForHref } from "../../lib/fileRetentionCopy";
import {
    getToolFeatureCards,
    isProcessingDisclosure,
    NO_ACCOUNT_VERIFIED_HREFS,
    STUDIO_SESSION_STORAGE_COPY,
    SITE_LLMS_SUMMARY,
    SITE_META_DESCRIPTION,
    PROCESSING_CARD_COPY,
} from "../../lib/processingCopy";
import { NAV_TOOLS_FALLBACK } from "../../lib/toolsData";

// Wording that claims or implies the file stays in the browser / on the device.
const BROWSER_CLAIM = /in[- ]browser|in your browser|in the browser|locally|client-side|on your device|stays on your device|local-first/i;
const SERVER_HEDGE = /server|cloud/i;

function textOf(html: string): string {
    return html.replace(/<[^>]+>/g, " ").replace(/&#x27;|&#39;/g, "'").replace(/\s+/g, " ");
}

function toolStrings(tool: (typeof NAV_TOOLS_FALLBACK)[number]): string[] {
    return [
        tool.title,
        tool.description,
        tool.seoTitle ?? "",
        tool.seoDescription ?? "",
        tool.intent ?? "",
        ...(tool.features ?? []),
        ...(tool.faq ?? []).flatMap((item) => [item.question, item.answer]),
    ].filter(Boolean);
}

function run() {
    assert.ok(NAV_TOOLS_FALLBACK.length > 0, "tool registry must not be empty");

    const counts = { server: 0, "browser-default": 0, "browser-only": 0, "partial-server": 0 };

    for (const tool of NAV_TOOLS_FALLBACK) {
        // 1. Every tool declares a valid disclosure.
        assert.ok(
            isProcessingDisclosure(tool.processingDisclosure),
            `${tool.href} must declare processingDisclosure ("server" | "browser-default" | "browser-only" | "partial-server")`,
        );
        const disclosure = tool.processingDisclosure!;
        counts[disclosure] += 1;

        // 2. Rendered feature cards (the real PdfFeatures component).
        const html = textOf(renderToStaticMarkup(React.createElement(PdfFeatures, { toolId: tool.href.slice(1) })));
        const cards = getToolFeatureCards(disclosure, { href: tool.href, retentionSummary: getRetentionSummaryForHref(tool.href) });

        if (disclosure === "server" || disclosure === "partial-server") {
            assert.ok(!BROWSER_CLAIM.test(html), `${tool.href} (${disclosure}) renders browser/local copy: ${html}`);
            const cardText = cards.map((card) => card.description).join(" ");
            assert.ok(!BROWSER_CLAIM.test(cardText), `${tool.href} (${disclosure}) card copy claims browser/local processing`);
            assert.ok(html.includes(getRetentionSummaryForHref(tool.href)), `${tool.href} must show its retention summary`);
        } else if (disclosure === "browser-only") {
            assert.ok(html.includes(PROCESSING_CARD_COPY["browser-only"]), `${tool.href} must show the browser-only processing copy`);
            assert.ok(!/may be sent|Cloud mode/i.test(html), `${tool.href} (browser-only) must not mention a cloud path`);
        } else {
            assert.ok(html.includes("Runs in your browser by default"), `${tool.href} must use the hedged browser-default wording`);
            assert.ok(!/stays on your device/i.test(html), `${tool.href} must not promise the file always stays on the device`);
        }

        // 3. Per-tool strings. Server tools must not claim browser/local processing at all;
        //    partial-server tools may mention it only when the same string also mentions server/cloud.
        for (const text of toolStrings(tool)) {
            if (!BROWSER_CLAIM.test(text)) continue;
            if (disclosure === "server") {
                assert.fail(`${tool.href} (server) per-tool copy claims browser/local processing: "${text}"`);
            }
            if (disclosure === "partial-server") {
                assert.ok(SERVER_HEDGE.test(text), `${tool.href} (partial-server) mentions browser/local without a server/cloud caveat: "${text}"`);
            }
        }
    }

    // 4. Only browser-default tools may be marked as verified signed-out.
    for (const href of NO_ACCOUNT_VERIFIED_HREFS) {
        const tool = NAV_TOOLS_FALLBACK.find((item) => item.href === href);
        assert.ok(tool, `${href} in NO_ACCOUNT_VERIFIED_HREFS must exist in the registry`);
        assert.ok(
            tool!.processingDisclosure === "browser-default" || tool!.processingDisclosure === "browser-only",
            `${href} must be browser-default or browser-only to claim no account is required`,
        );
    }

    // Studio stores session files on our servers, so it must never be "browser-default"
    // and must carry its own storage line.
    const studio = NAV_TOOLS_FALLBACK.find((item) => item.href === "/studio-v2");
    assert.equal(studio?.processingDisclosure, "partial-server", "/studio-v2 must be partial-server");
    assert.ok(/stored on our servers/i.test(STUDIO_SESSION_STORAGE_COPY), "Studio copy must disclose server-side storage");
    assert.ok(!NO_ACCOUNT_VERIFIED_HREFS.includes("/studio-v2"), "/studio-v2 requires login, so it cannot be listed as no-account");

    // 5. Unknown disclosure falls back to conservative wording, never a browser claim.
    const fallbackCards = getToolFeatureCards(undefined, { href: "/unknown", retentionSummary: FILE_RETENTION_COPY.summary });
    assert.ok(fallbackCards.every((card) => !BROWSER_CLAIM.test(card.description)), "fallback cards must not claim browser processing");

    // 6. Site-wide strings must not imply browser-only processing for the whole site.
    for (const text of [SITE_META_DESCRIPTION, SITE_LLMS_SUMMARY]) {
        assert.ok(!/directly in (your|the) browser/i.test(text), `site copy implies browser-only processing: ${text}`);
        assert.ok(/server/i.test(text), `site copy must say some tools use servers: ${text}`);
    }

    for (const href of ["/ocr-text-v2", "/searchable-pdf-v2"]) {
    assert.equal(getRetentionSummaryForHref(href), OCR_RETENTION_COPY, `${href} must use the OCR retention statement`);
}
assert.ok(!/studio/i.test(OCR_RETENTION_COPY), "OCR retention statement must not mention Studio");
assert.ok(/24 hours/.test(OCR_RETENTION_COPY), "OCR retention statement must state the verified 24-hour window");
assert.equal(getRetentionSummaryForHref("/merge-pdf"), FILE_RETENTION_COPY.summary, "other tools keep the general summary");

console.log(
        `Processing disclosure copy verified for ${NAV_TOOLS_FALLBACK.length} tools ` +
        `(server ${counts.server}, browser-default ${counts["browser-default"]}, browser-only ${counts["browser-only"]}, partial-server ${counts["partial-server"]}). ✓`,
    );
}

run();

assert.equal(
    getRetentionSummaryForHref("/repository-analyzer"),
    REPOSITORY_ANALYZER_RETENTION_COPY,
    "Repository Analyzer must use its own retention statement",
);
assert.ok(/24 hours/.test(REPOSITORY_ANALYZER_RETENTION_COPY) && /7 days/.test(REPOSITORY_ANALYZER_RETENTION_COPY));
assert.ok(!/studio/i.test(REPOSITORY_ANALYZER_RETENTION_COPY), "Analyzer retention statement must not mention Studio");
