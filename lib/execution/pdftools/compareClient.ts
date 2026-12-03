"use client";

import { ExecutionError } from "../types";
import { extractPdfPageTexts } from "./pdfTextExtract";
import {
    buildReportHtml,
    buildReportText,
    comparePages,
    hasNoTextLayer,
    summarize,
    type CompareSummary,
    type PageDiff,
} from "./textDiff";

export interface ComparisonResult {
    nameA: string;
    nameB: string;
    diffs: PageDiff[];
    summary: CompareSummary;
}

export const NO_TEXT_MESSAGE =
    "has no text layer (it looks like a scan or image-only PDF), so there is no text to compare. Run it through Image to Searchable PDF or OCR Text first.";

/** Extracts both files' text in the browser and diffs it. */
export async function runComparison(
    fileA: File,
    fileB: File,
    options: { signal?: AbortSignal; onProgress?: (percent: number) => void } = {},
): Promise<ComparisonResult> {
    const report = (done: number, offset: number) => options.onProgress?.(Math.round(offset + done * 50));
    const a = await extractPdfPageTexts(fileA, { signal: options.signal, onProgress: (p, t) => report(p / t, 0) });
    const b = await extractPdfPageTexts(fileB, { signal: options.signal, onProgress: (p, t) => report(p / t, 50) });
    if (hasNoTextLayer(a.pages)) throw new ExecutionError("INVALID_INPUT", `${fileA.name} ${NO_TEXT_MESSAGE}`);
    if (hasNoTextLayer(b.pages)) throw new ExecutionError("INVALID_INPUT", `${fileB.name} ${NO_TEXT_MESSAGE}`);
    const diffs = comparePages(a.pages, b.pages);
    return { nameA: fileA.name, nameB: fileB.name, diffs, summary: summarize(diffs, a.pages.length, b.pages.length) };
}

/** Execution entry for "compare_pdf": a downloadable report ("html" default or "text"). */
export async function executeCompare(
    files: File[],
    params: Record<string, unknown>,
    signal?: AbortSignal,
    onProgress?: (percent: number) => void,
): Promise<Blob> {
    if (files.length !== 2) throw new ExecutionError("INVALID_INPUT", "Choose exactly two PDF files to compare.");
    const result = (params.comparison as ComparisonResult | undefined) ?? (await runComparison(files[0], files[1], { signal, onProgress }));
    if (params.format === "text") {
        return new Blob([buildReportText(result.nameA, result.nameB, result.diffs, result.summary)], { type: "text/plain;charset=utf-8" });
    }
    return new Blob([buildReportHtml(result.nameA, result.nameB, result.diffs, result.summary)], { type: "text/html;charset=utf-8" });
}
