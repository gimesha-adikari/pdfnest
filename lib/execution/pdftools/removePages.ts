import { PDFDocument } from "pdf-lib";
import { ExecutionError } from "../types";
import { parsePageSelection } from "./pageRange";

/**
 * Removes the listed pages in place, leaving everything else in the file
 * (form data, bookmarks, metadata) as it was. Refuses to empty the document.
 */
export async function executeRemoveListedPages(
    doc: PDFDocument,
    params: Record<string, unknown>,
): Promise<PDFDocument> {
    const selection = parsePageSelection(String(params.pages ?? ""), doc.getPageCount());
    if (!selection.ok) throw new ExecutionError("INVALID_INPUT", selection.error);
    if (selection.pages.length >= doc.getPageCount()) {
        throw new ExecutionError("INVALID_INPUT", "Every page is marked for removal. Keep at least one page.");
    }
    [...selection.pages].reverse().forEach((page) => doc.removePage(page - 1));
    return doc;
}
