import assert from "node:assert/strict";
import { NAV_TOOLS_FALLBACK, TOTAL_TOOL_COUNT, type ToolCategory } from "../../lib/toolsData";
import { TOOL_CATEGORY_PREFIX, buildToolCodes, formatToolCode, getToolCode } from "../../lib/toolCodes";

// Tool codes (ORG-01 ...) are derived from catalog order: stable, unique and well formed for every catalog tool.

const prefixes = Object.values(TOOL_CATEGORY_PREFIX);
assert.deepEqual([...prefixes].sort(), ["CNV", "CRT", "EDT", "ORG", "OPT", "SEC", "STU"].sort(), "spec prefixes");
assert.equal(new Set(prefixes).size, prefixes.length, "prefixes are unique");

const codes = NAV_TOOLS_FALLBACK.map((tool) => getToolCode(tool.href));
assert.equal(codes.length, TOTAL_TOOL_COUNT);
assert.ok(codes.every((code) => typeof code === "string"), "every catalog tool has a code");
assert.equal(new Set(codes).size, TOTAL_TOOL_COUNT, `all ${TOTAL_TOOL_COUNT} codes are unique`);
for (const tool of NAV_TOOLS_FALLBACK) {
    assert.match(getToolCode(tool.href)!, new RegExp(`^${TOOL_CATEGORY_PREFIX[tool.category]}-\\d{2}$`), `${tool.href} prefix matches its category`);
}

// Numbers run 01..N inside each category in catalog order, with no gaps.
const byCategory = new Map<ToolCategory, string[]>();
for (const tool of NAV_TOOLS_FALLBACK) byCategory.set(tool.category, [...(byCategory.get(tool.category) ?? []), getToolCode(tool.href)!]);
for (const [category, list] of byCategory) {
    assert.deepEqual(list, list.map((_, index) => formatToolCode(category, index + 1)), `${category} is numbered 01..${list.length} in catalog order`);
}

// Stability: the same catalog yields the same codes on every call, and unrelated tools do not renumber a category.
assert.deepEqual([...buildToolCodes(NAV_TOOLS_FALLBACK)], [...buildToolCodes(NAV_TOOLS_FALLBACK)]);
const withoutFirstOrganize = NAV_TOOLS_FALLBACK.filter((tool) => tool.category !== "organize" || tool.href !== NAV_TOOLS_FALLBACK.find((t) => t.category === "organize")!.href);
const afterRemoval = buildToolCodes(withoutFirstOrganize);
for (const tool of NAV_TOOLS_FALLBACK.filter((t) => t.category !== "organize")) {
    assert.equal(afterRemoval.get(tool.href), getToolCode(tool.href), `${tool.href} keeps its code when another category changes`);
}

assert.equal(getToolCode("/not-a-catalog-tool"), undefined, "unknown hrefs have no code");
assert.equal(formatToolCode("organize", 1), "ORG-01");
assert.equal(formatToolCode("studio", 12), "STU-12");
console.log(`tool codes: ${TOTAL_TOOL_COUNT} codes, unique and stable`);
