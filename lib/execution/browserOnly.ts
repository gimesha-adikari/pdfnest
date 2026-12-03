import { NAV_TOOLS_FALLBACK } from "@/lib/toolsData";

/** Execution keys whose route is not simply "/<key with dashes>". */
const KEY_ALIASES: Readonly<Record<string, string>> = {
    flatten: "/flatten-pdf",
    extract_images: "/extract-pdf-images",
};

/**
 * True for tools declared processingDisclosure "browser-only": they have no
 * cloud route, so ExecutionManager refuses any mode other than "device" for
 * them instead of falling through to CloudExecutor's generic endpoint.
 */
export function isBrowserOnlyTool(tool: string): boolean {
    const key = tool.trim().toLowerCase().replace(/[-\s]+/g, "_");
    const href = KEY_ALIASES[key] ?? `/${key.replace(/_/g, "-")}`;
    return NAV_TOOLS_FALLBACK.some((entry) => entry.href === href && entry.processingDisclosure === "browser-only");
}
