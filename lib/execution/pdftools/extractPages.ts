import { PDFDocument } from "pdf-lib";
import { ExecutionError } from "../types";
import { parsePageSelection } from "./pageRange";

/**
 * Builds a new PDF holding only the requested pages, in original page order.
 * Page content is copied as-is. Document-level data (bookmarks, the form
 * field tree, attachments) is not carried over, which the tool page says.
 */
export async function executeExtractPages(
    source: PDFDocument,
    params: Record<string, unknown>,
): Promise<PDFDocument> {
    const selection = parsePageSelection(String(params.pages ?? ""), source.getPageCount());
    if (!selection.ok) throw new ExecutionError("INVALID_INPUT", selection.error);

    const output = await PDFDocument.create();
    const pages = await output.copyPages(source, selection.pages.map((page) => page - 1));
    pages.forEach((page) => output.addPage(page));

    const title = source.getTitle();
    if (title) output.setTitle(title);
    const author = source.getAuthor();
    if (author) output.setAuthor(author);
    return output;
}
