import assert from "node:assert/strict";
import { NAV_TOOLS_FALLBACK } from "../../lib/toolsData";
import { normalizeBadge, normalizeTool } from "../../lib/server/tools";
import { resolveToolIcon } from "../../lib/iconResolver";

const base = { href: "/merge-pdf", title: "Merge PDF", description: "Merge files.", category: "organize" };

// normalizeBadge: trim, max 24, plain text, empty ignored
assert.equal(normalizeBadge("  Scanned PDFs  "), "Scanned PDFs");
assert.equal(normalizeBadge(""), undefined);
assert.equal(normalizeBadge("   "), undefined);
assert.equal(normalizeBadge(undefined), undefined);
assert.equal(normalizeBadge(42), undefined);
assert.equal(normalizeBadge("<b>OCR</b>"), "OCR");
assert.equal(normalizeBadge("<script>alert(1)</script>"), "alert(1)");
assert.equal(normalizeBadge("x".repeat(40))?.length, 24);
assert.ok(!/[<>]/.test(normalizeBadge("a < b > c") ?? ""));

// normalizeTool: absent badge stays absent, present badge is carried through
assert.equal(normalizeTool({ ...base })?.badge, undefined);
assert.equal(normalizeTool({ ...base, badge: "" })?.badge, undefined);
assert.equal(normalizeTool({ ...base, badge: " OCR " })?.badge, "OCR");
assert.equal(normalizeTool({ ...base, Badge: "Scanned PDFs" })?.badge, "Scanned PDFs");
assert.ok(NAV_TOOLS_FALLBACK.every((tool) => tool.badge === undefined), "the bundle must not set badges");

// Icons: a generic CMS "FileText" does not hide a bundled icon, and the category icon is the fallback
assert.equal(normalizeTool({ ...base, href: "/pdf-to-markdown", iconName: "FileText" })?.iconName, "FileCode");
assert.equal(normalizeTool({ ...base, iconName: "Scissors" })?.iconName, "Scissors");
assert.notEqual(resolveToolIcon("FileText", "organize"), resolveToolIcon("FileText", "security"));
assert.equal(resolveToolIcon("Nope", "edit"), resolveToolIcon(undefined, "edit"));

console.log("Tool badge and icon contract passed.");
