import assert from "node:assert/strict";

import { isKnownIconName } from "../../lib/iconResolver";
import { OCR_V2_DEDICATED_TOOL_IDS } from "../../lib/ocrV2DevelopmentTools";
import { NAV_TOOLS_FALLBACK } from "../../lib/toolsData";

/**
 * Content guard for the merged bundled catalog (production serves it directly,
 * because the database has no tool rows). Fails on unreadable card text, missing
 * icons, banned claims and V2 titles without a badge.
 */

const MAX_CARD_DESCRIPTION = 110;

const BANNED_PHRASES = [
    "directly in your browser",
    "entirely editable",
    "never stored",
    "100%",
    "completely",
    "automatically removed",
    "drop server weights",
    "explicit text components",
    "dictionary tree layouts",
    "layout topologies",
    "orientations layout grids",
    "sorting grid sequence layout",
    "durable",
];

function allStrings(tool: (typeof NAV_TOOLS_FALLBACK)[number]): Array<[string, string]> {
    const out: Array<[string, string]> = [
        ["title", tool.title],
        ["description", tool.description],
        ["seoTitle", tool.seoTitle ?? ""],
        ["seoDescription", tool.seoDescription ?? ""],
        ["intent", tool.intent ?? ""],
        ["badge", tool.badge ?? ""],
    ];
    for (const item of tool.faq ?? []) {
        out.push(["faq.question", item.question], ["faq.answer", item.answer]);
    }
    for (const feature of tool.features ?? []) out.push(["feature", feature]);
    return out;
}

assert.ok(NAV_TOOLS_FALLBACK.length >= 46, "merged bundled catalog should list every tool");

const problems: string[] = [];

for (const tool of NAV_TOOLS_FALLBACK) {
    if (tool.description.length > MAX_CARD_DESCRIPTION) {
        problems.push(`${tool.href}: description is ${tool.description.length} chars (max ${MAX_CARD_DESCRIPTION})`);
    }

    if (!tool.iconName) problems.push(`${tool.href}: iconName is missing`);
    else if (!isKnownIconName(tool.iconName)) problems.push(`${tool.href}: iconName "${tool.iconName}" is not in ICON_MAP`);
    else if (tool.iconName === "FileText") problems.push(`${tool.href}: iconName is the generic FileText`);

    for (const [field, value] of allStrings(tool)) {
        const lower = value.toLowerCase();
        for (const phrase of BANNED_PHRASES) {
            if (lower.includes(phrase)) problems.push(`${tool.href}: ${field} contains banned phrase "${phrase}"`);
        }
    }

    if (/\bV2\b/i.test(tool.title) && !(tool.badge ?? "").trim()) {
        problems.push(`${tool.href}: title "${tool.title}" mentions V2 but has no badge`);
    }

    if (tool.badge !== undefined && (tool.badge.trim() !== tool.badge || tool.badge.length === 0 || tool.badge.length > 24)) {
        problems.push(`${tool.href}: badge "${tool.badge}" must be trimmed, non-empty and at most 24 characters`);
    }
}

const v2Tools = NAV_TOOLS_FALLBACK.filter((tool) =>
    (OCR_V2_DEDICATED_TOOL_IDS as readonly string[]).includes(tool.href.replace(/^\//, "")),
);
assert.equal(v2Tools.length, 7, "all seven promoted V2 tools should be in the merged catalog");
for (const tool of v2Tools) {
    if (!tool.badge) problems.push(`${tool.href}: promoted V2 tool has no badge`);
    if (/\bV2\b/i.test(tool.title)) problems.push(`${tool.href}: title should not contain V2`);
}

assert.deepEqual(problems, [], `Tool catalog content problems:\n${problems.join("\n")}`);

console.log("Tool catalog content guard passed.");
