/**
 * Local page analysis for the v1 Highlight, Underline and Strikeout tools.
 *
 * Reads the text layer with pdf.js in the browser, so choosing a markup mode
 * never needs a server round trip. A page with no selectable text is reported
 * as "scanned": smart (text-snapping) markup cannot work there, so the UI steers
 * the user to manual markup or to cloud text recognition, which uploads the file.
 */
export type MarkupPageKind = "text" | "scanned" | "mixed" | "blank" | "unknown";

export interface MarkupPageAnalysis {
    page: number;
    kind: MarkupPageKind;
    hasSelectableText: boolean;
    wordCount: number;
}

interface TextContentItemLike {
    str?: string;
}

export interface PdfPageTextSource {
    getPage: (pageNumber: number) => Promise<{
        getTextContent: () => Promise<{ items: TextContentItemLike[] }>;
    }>;
}

export function countWords(items: readonly TextContentItemLike[]): number {
    let count = 0;
    for (const item of items) {
        if (typeof item.str !== "string") continue;
        const trimmed = item.str.trim();
        if (trimmed) count += trimmed.split(/\s+/).length;
    }
    return count;
}

export function classifyTextLayer(page: number, wordCount: number): MarkupPageAnalysis {
    return {
        page,
        kind: wordCount > 0 ? "text" : "scanned",
        hasSelectableText: wordCount > 0,
        wordCount,
    };
}

export async function analyzePageTextLayer(source: PdfPageTextSource, page: number): Promise<MarkupPageAnalysis> {
    const pdfPage = await source.getPage(page);
    const content = await pdfPage.getTextContent();
    return classifyTextLayer(page, countWords(content.items));
}
