import { NAV_TOOLS_FALLBACK } from "@/lib/toolsData";
import type { ToolPolicy } from "./types";

/**
 * Execution tool keys (as passed to ExecutionManager.run, plus legacy aliases)
 * mapped to the catalog route that owns their policy. The policy itself lives
 * only in lib/toolsData.ts; this map is just the key -> route lookup.
 *
 * Keys are matched after normalisation (lower-case, "-" and spaces to "_").
 * Keys not listed here fall back to `/<key with "_" as "-">`, so
 * "pdf_to_markdown" resolves to "/pdf-to-markdown" without an entry.
 */
const TOOL_KEY_HREFS: Readonly<Record<string, string>> = {
    merge: "/merge-pdf",
    rotate: "/rotate-pdf",
    rotate_pdf: "/rotate-pdf",
    split: "/split-pdf",
    split_pdf: "/split-pdf",
    delete: "/delete-pages",
    reorder: "/reorder-pages",
    crop: "/crop-pdf",
    duplicate: "/duplicate-pages",
    insert_blank: "/insert-blank-pages",
    update_metadata: "/edit-metadata",
    compress: "/compress-pdf",
    optimize: "/compress-pdf",
    optimize_pdf: "/compress-pdf",
    highlight: "/highlight-pdf",
    underline: "/underline-pdf",
    strikeout: "/strikeout-pdf",
    strikeout_pdf: "/strikeout-pdf",
    strike_pdf: "/strikeout-pdf",
    strikethrough: "/strikeout-pdf",
    strikethrough_pdf: "/strikeout-pdf",
    sign: "/sign-pdf",
    sign_pdf: "/sign-pdf",
    repair: "/repair-pdf",
    repair_pdf: "/repair-pdf",
    structure_repair: "/repair-pdf",
    code: "/code-to-pdf",
    markdown: "/markdown-to-pdf",
    md_to_pdf: "/markdown-to-pdf",
    watermark: "/watermark-pdf",
    add_text: "/add-text",
    add_page_numbers: "/add-page-numbers",
    images_to_pdf: "/images-to-pdf",
    img_to_pdf: "/images-to-pdf",
    jpg_to_pdf: "/images-to-pdf",
    to_pdf: "/images-to-pdf",
    lock: "/lock-pdf",
    unlock: "/unlock-pdf",
    pdf_to_images: "/pdf-to-images",
    pdf_to_text: "/pdf-to-text",
    grayscale: "/grayscale-pdf",
    html_to_pdf: "/url-to-pdf",
    ocr_extract: "/image-to-searchable-pdf",
    image_to_text: "/image-to-searchable-pdf",
    redact: "/redact-pdf",
    redact_text: "/redact-pdf",
    extract_images: "/extract-pdf-images",
    flatten: "/flatten-pdf",
};

function normalizeKey(tool: string): string {
    return tool.trim().toLowerCase().replace(/[-\s]+/g, "_");
}

/** Route that owns the policy for an execution tool key, if the key is known. */
export function getToolHrefForKey(tool: string): string | undefined {
    const key = normalizeKey(tool);
    const href = TOOL_KEY_HREFS[key] ?? `/${key.replace(/_/g, "-")}`;
    return NAV_TOOLS_FALLBACK.some((entry) => entry.href === href) ? href : undefined;
}

/**
 * Policy for an execution tool key, read from the catalog in lib/toolsData.ts.
 * Unknown keys default to CLIENT_PREFERRED (client-first, cloud fallback).
 */
export function getToolPolicy(tool: string): ToolPolicy {
    const href = getToolHrefForKey(tool);
    const entry = href ? NAV_TOOLS_FALLBACK.find((candidate) => candidate.href === href) : undefined;
    return entry?.toolPolicy ?? "CLIENT_PREFERRED";
}
