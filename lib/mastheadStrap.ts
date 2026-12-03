import { TOOL_CATEGORY_LABEL, getToolCode } from "@/lib/toolCodes";
import type { ToolCategory } from "@/lib/toolsData";

/**
 * Text of the Press Room masthead metadata strip (spec §4 "Masthead header", issue 1: one copy per page, no
 * theme-dependent wording, no invented "Press Edition No.").
 *
 * Left:  "<N> TOOLS" plus " · FREE CLOUD PROCESSING" only while the billing policy is in free mode.
 * Right: varies by route.
 *   /                      PRESS ROOM
 *   /tools                 CATALOGUE · ALL PRESS ROOM UTILITIES
 *   /<tool>                STATION · <CODE> · <CATEGORY>   (tools from the canonical catalog)
 *   anything else          PRESS ROOM
 */
export function mastheadLeft(toolCount: number, billingMode: "free" | "normal" | undefined | null): string {
    return billingMode === "free" ? `${toolCount} TOOLS · FREE CLOUD PROCESSING` : `${toolCount} TOOLS`;
}

export function mastheadRight(pathname: string, tools: ReadonlyArray<{ href: string; category: ToolCategory }>): string {
    const path = pathname.replace(/\/+$/, "") || "/";
    if (path === "/") return "PRESS ROOM";
    if (path === "/tools" || path.startsWith("/tools/")) return "CATALOGUE · ALL PRESS ROOM UTILITIES";

    const toolHref = `/${path.split("/")[1]}`;
    const tool = tools.find((candidate) => candidate.href === toolHref);
    if (tool) {
        const code = getToolCode(tool.href);
        const category = TOOL_CATEGORY_LABEL[tool.category].toUpperCase();
        return code ? `STATION · ${code} · ${category}` : `STATION · ${category}`;
    }
    return "PRESS ROOM";
}
