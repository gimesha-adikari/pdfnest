"use client";

import React, { useMemo } from "react";
import { renderMarkdownSafe } from "@/lib/markdown/renderMarkdown";

/**
 * Renders Markdown as decorated, sanitized HTML. The HTML only ever comes from renderMarkdownSafe,
 * which escapes raw HTML and runs an allow-list sanitizer. Empty content renders nothing.
 */
export default function MarkdownView({ source, className = "" }: { source?: string | null; className?: string }) {
    const html = useMemo(() => renderMarkdownSafe(source), [source]);
    if (!html) return null;
    return <div className={`md-view ${className}`} data-testid="markdown-view" dangerouslySetInnerHTML={{ __html: html }} />;
}
