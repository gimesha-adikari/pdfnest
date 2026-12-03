import { ExecutionError } from "../types";
import { joinTextItems, MAX_COMPARE_CHARS, MAX_COMPARE_PAGES } from "./textDiff";

export interface ExtractedText {
    pages: string[];
}

/**
 * Extracts the text layer of every page with pdf.js, in the browser.
 * Throws ExecutionError with a user-facing message for password-protected
 * files and for documents over the page or text limits.
 */
export async function extractPdfPageTexts(
    file: File,
    options: { signal?: AbortSignal; onProgress?: (page: number, total: number) => void } = {},
): Promise<ExtractedText> {
    const pdfjsLib = await import("pdfjs-dist");
    pdfjsLib.GlobalWorkerOptions.workerSrc = window.location.origin + "/pdf.worker.mjs";
    const task = pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
    try {
        let doc;
        try {
            doc = await task.promise;
        } catch (error) {
            if ((error as { name?: string })?.name === "PasswordException") {
                throw new ExecutionError("INVALID_INPUT", `${file.name} is password-protected. Unlock it first, then compare.`);
            }
            throw new ExecutionError("INVALID_INPUT", `${file.name} could not be read as a PDF.`);
        }
        if (doc.numPages > MAX_COMPARE_PAGES) {
            throw new ExecutionError(
                "INVALID_INPUT",
                `${file.name} has ${doc.numPages} pages. Compare PDF handles up to ${MAX_COMPARE_PAGES} pages per file.`,
            );
        }
        const pages: string[] = [];
        let chars = 0;
        for (let i = 1; i <= doc.numPages; i++) {
            if (options.signal?.aborted) throw new ExecutionError("USER_CANCELLATION", "Comparison cancelled.");
            const page = await doc.getPage(i);
            const content = await page.getTextContent();
            const text = joinTextItems(content.items as never[]);
            chars += text.length;
            if (chars > MAX_COMPARE_CHARS) {
                throw new ExecutionError(
                    "INVALID_INPUT",
                    `${file.name} contains more than ${MAX_COMPARE_CHARS.toLocaleString("en-US")} characters of text, which is too much to compare in the browser.`,
                );
            }
            pages.push(text);
            page.cleanup();
            options.onProgress?.(i, doc.numPages);
        }
        return { pages };
    } finally {
        try { await task.destroy(); } catch {}
    }
}
