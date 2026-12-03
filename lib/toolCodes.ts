import { NAV_TOOLS_FALLBACK, type ToolCategory } from "@/lib/toolsData";

/**
 * Derived tool codes for the Press Room chrome (spec §5.2): `<CATEGORY PREFIX>-<NN>`, e.g. ORG-01.
 *
 * Rule: walk the canonical catalog (NAV_TOOLS_FALLBACK, in catalog order) and number the tools of each category
 * 1, 2, 3 ... in the order they appear, zero-padded to two digits. The code of a tool therefore depends only on
 * the relative order of the tools in its own category. It changes only when a tool is inserted before it in that
 * category (append new tools at the end of their category to keep existing codes stable). Tools that are not part
 * of the canonical catalog (for example CMS-only entries) have no code. Nothing is stored; codes are computed.
 */
export const TOOL_CATEGORY_PREFIX: Record<ToolCategory, string> = {
    organize: "ORG",
    edit: "EDT",
    convert: "CNV",
    create: "CRT",
    security: "SEC",
    optimize: "OPT",
    studio: "STU",
};

export const TOOL_CATEGORY_LABEL: Record<ToolCategory, string> = {
    organize: "Organize",
    edit: "Edit",
    convert: "Convert",
    create: "Create",
    security: "Security",
    optimize: "Optimize",
    studio: "Studio",
};

export function formatToolCode(category: ToolCategory, position: number): string {
    return `${TOOL_CATEGORY_PREFIX[category]}-${String(position).padStart(2, "0")}`;
}

/** Map of tool href to code for the given ordered catalog. */
export function buildToolCodes(catalog: ReadonlyArray<{ href: string; category: ToolCategory }>): Map<string, string> {
    const counters = new Map<ToolCategory, number>();
    const codes = new Map<string, string>();
    for (const tool of catalog) {
        if (codes.has(tool.href)) continue;
        const next = (counters.get(tool.category) ?? 0) + 1;
        counters.set(tool.category, next);
        codes.set(tool.href, formatToolCode(tool.category, next));
    }
    return codes;
}

const CANONICAL_CODES = buildToolCodes(NAV_TOOLS_FALLBACK);

/** Code for a tool href in the canonical catalog, or undefined when the href is not a catalog tool. */
export function getToolCode(href: string): string | undefined {
    return CANONICAL_CODES.get(href);
}
