"use client";

import { degrees, PDFDocument, PDFName } from "pdf-lib";
import { ExecutionError, ExecutionOptions } from "./types";
import {
    buildPageNumbersDescription,
    executePdfcpuWasmAddText,
    executePdfcpuWasmLock,
    executePdfcpuWasmOptimize,
    executePdfcpuWasmUnlock,
    executePdfcpuWasmWatermark,
} from "./pdfcpu/pdfcpuClient";
import { executeImagesToPdf } from "./images/imageToPdfClient";
import { executePdfToImages } from "./images/pdfToImageClient";
import { executePdfToText } from "./text/pdfToTextClient";
import { executeCompressPdf } from "./optimize/compressClient";
import { executeMarkup } from "./markup/markupClient";
import { executeSignPdf } from "./sign/signClient";
import { executeExtractPages } from "./pdftools/extractPages";
import { executeFlatten } from "./pdftools/flatten";
import { executeRemoveListedPages } from "./pdftools/removePages";
import { executeExtractImages } from "./pdftools/extractImagesClient";
import { executeCompare } from "./pdftools/compareClient";
import { executeSanitizePdf } from "./pdftools/sanitizeClient";
import { runHeaderFooter } from "./pdftools/headerFooter";
import { executeResize, type ResizeParams } from "./pdftools/resizePages";
import { executeCodeToPdf } from "./document/codeClient";
import { executeMarkdownToPdf } from "./document/markdownClient";
import { verifyProtectedPdfBlob } from "@/lib/security/verifyProtectedPdf";
import { getPdfInputPreparation, getPdfOutputRestorationPassword } from "@/lib/security/pdfInputPreparation";

export class ClientExecutor {
    static isSupported(tool: string): boolean {
        const normalized = normalizeTool(tool);
        return [
            "rotate",
            "split",
            "delete",
            "reorder",
            "insert_blank",
            "duplicate",
            "update_metadata",
            "merge",
            "watermark",
            "add_page_numbers",
            "add_text",
            "images_to_pdf",
            "crop",
            "pdf_to_images",
            "unlock",
            "lock",
            "pdf_to_text",
            "compress",
            "highlight",
            "underline",
            "strikeout",
            "sign",
            "repair",
            "code_to_pdf",
            "markdown_to_pdf",
            "extract_pages",
            "flatten",
            "remove_blank_pages",
            "extract_images",
            "compare_pdf",
            "sanitize_pdf",
            "add_header_footer",
            "resize_pdf",
        ].includes(normalized);
    }

    static async execute(options: ExecutionOptions): Promise<Blob> {
        // Capture the expectation before any asynchronous work or mutable input metadata.
        const tool = normalizeTool(options.tool);
        const independentOutput = ["merge", "unlock", "lock", "pdf_to_images", "pdf_to_text", "images_to_pdf", "code_to_pdf", "markdown_to_pdf", "extract_images", "compare_pdf", "sanitize_pdf"].includes(tool);
        let password: string | undefined;
        try {
            password = independentOutput ? undefined : options.password || (options.files?.[0] ? getPdfOutputRestorationPassword(options.files[0]) : undefined);
        } catch {
            throw new ExecutionError("PDF_PROTECTION_RESTORE_FAILED", "The source password is no longer available. Reopen the original PDF before processing.");
        }
        const blob = await this.executeOperation(options);
        if (options.signal?.aborted) throw new ExecutionError("USER_CANCELLATION", "Execution was cancelled.");
        // These operations have explicit independent output contracts.
        if (!password) return blob;
        try {
            // Some engines preserve encryption already. Never double-lock such output.
            try { await verifyProtectedPdfBlob(blob, password, options.signal); return blob; }
            catch { if (options.signal?.aborted) throw new Error("cancelled"); }
            const protectedBlob = await executePdfcpuWasmLock(new File([blob], "result.pdf", { type: "application/pdf" }), password, 128);
            await verifyProtectedPdfBlob(protectedBlob, password, options.signal);
            return protectedBlob;
        } catch {
            if (options.signal?.aborted) throw new ExecutionError("USER_CANCELLATION", "Execution was cancelled.");
            throw new ExecutionError("PDF_PROTECTION_RESTORE_FAILED", "PDF password protection could not be restored and verified. No result is available.");
        }
    }

    private static async executeOperation(options: ExecutionOptions): Promise<Blob> {
        const { tool, files } = options;
        const params = options.params || {};

        if (!files || files.length === 0) {
            throw new ExecutionError("INVALID_INPUT", "No files provided for client execution.");
        }

        const normalizedTool = normalizeTool(tool);

        if (normalizedTool === "merge") {
            return await executeMerge(files, options);
        }

        if (normalizedTool === "compare_pdf") {
            return await executeCompare(files, params, options.signal, options.onProgress);
        }

        if (normalizedTool === "images_to_pdf") {
            return await executeImagesToPdf(files, params);
        }

        const file = files[0];
        const originalPassword = options.password || (file as any).originalPassword;

        if (normalizedTool === "lock") {
            const lockPassword = options.password || params.password || (file as any).originalPassword;
            const keyLength = Number(params.keyLength) || 128;
            return await executePdfcpuWasmLock(file, lockPassword, keyLength);
        }

        if (normalizedTool === "unlock") {
            const unlockPassword = options.password || params.password || (file as any).originalPassword;
            return await executePdfcpuWasmUnlock(file, unlockPassword, options.signal);
        }

        if (normalizedTool === "pdf_to_images") {
            return await executePdfToImages(file, params, originalPassword);
        }

        if (normalizedTool === "extract_images") {
            return await executeExtractImages(file, params, originalPassword);
        }

        if (normalizedTool === "sanitize_pdf") {
            return await executeSanitizePdf(file, params, originalPassword);
        }

        if (normalizedTool === "pdf_to_text") {
            return await executePdfToText(
                file,
                params,
                originalPassword,
                options.mode,
                options.signal,
                options.onProgress
            );
        }

        if (normalizedTool === "compress") {
            return await executeCompressPdf(
                file,
                params,
                originalPassword,
                options.mode,
                options.signal,
                options.onProgress
            );
        }

        if (normalizedTool === "watermark") {
            return await executePdfcpuWasmWatermark(file, params, originalPassword);
        }

        if (normalizedTool === "add_page_numbers") {
            return await executeAddPageNumbers(file, params, originalPassword);
        }

        if (normalizedTool === "add_text") {
            return await executeAddText(file, params, originalPassword);
        }

        if (normalizedTool === "highlight" || normalizedTool === "underline" || normalizedTool === "strikeout") {
            const rawBoxes = params.boxes;
            let parsedBoxes = [];
            if (typeof rawBoxes === "string") {
                try {
                    parsedBoxes = JSON.parse(rawBoxes);
                } catch {
                    parsedBoxes = [];
                }
            } else if (Array.isArray(rawBoxes)) {
                parsedBoxes = rawBoxes;
            }
            const mode = params.mode || "smart";
            return await executeMarkup(file, { action: normalizedTool as any, boxes: parsedBoxes, mode }, originalPassword);
        }

        if (normalizedTool === "sign") {
            return await executeSignPdf(file, params, originalPassword);
        }

        if (normalizedTool === "repair") {
            return await executePdfcpuWasmOptimize(file, originalPassword);
        }

        if (normalizedTool === "code_to_pdf") {
            return await executeCodeToPdf(file, {
                paperSize: params.paperSize,
                marginTop: params.marginTop,
                marginBottom: params.marginBottom,
                marginLeft: params.marginLeft,
                marginRight: params.marginRight,
                fontSize: params.fontSize,
                lineHeight: params.lineHeight,
                tabSize: params.tabSize,
                language: params.language,
                fileName: file.name,
            });
        }

        if (normalizedTool === "markdown_to_pdf") {
            return await executeMarkdownToPdf(file, {
                paperSize: params.paperSize,
                marginTop: params.marginTop,
                marginBottom: params.marginBottom,
                marginLeft: params.marginLeft,
                marginRight: params.marginRight,
                fontSize: params.fontSize,
                lineHeight: params.lineHeight,
                fileName: file.name,
            }, options.signal);
        }

        // Password-protected files route to Cloud to preserve existing relock pipeline
        if (originalPassword) {
            throw new ExecutionError(
                "UNSUPPORTED_CLIENT_OP",
                "Password-protected files require server-side encryption relocking pipeline."
            );
        }

        try {
            // 1. Perform 5-byte %PDF- header check before WASM parsing
            const fileBuffer = await file.arrayBuffer();
            const headerBytes = new Uint8Array(fileBuffer.slice(0, 5));
            const headerString = String.fromCharCode(...headerBytes);

            if (!headerString.startsWith("%PDF-")) {
                throw new ExecutionError(
                    "INVALID_INPUT",
                    "Invalid PDF file format. Missing %PDF- header signature."
                );
            }

            // 2. Load source PDF document
            let pdfDoc: PDFDocument;
            try {
                pdfDoc = await PDFDocument.load(fileBuffer, { ignoreEncryption: false });
            } catch (err: unknown) {
                const message = err instanceof Error ? err.message : String(err);
                if (message.toLowerCase().includes("password") || message.toLowerCase().includes("encrypt")) {
                    throw new ExecutionError(
                        "UNSUPPORTED_CLIENT_OP",
                        "Password-protected file encountered during client execution.",
                        err
                    );
                }
                throw err;
            }

            // 3. Dispatch tool execution logic
            let outputDoc: PDFDocument = pdfDoc;

            switch (normalizedTool) {
                case "rotate":
                    outputDoc = await executeRotate(pdfDoc, params);
                    break;
                case "split":
                    outputDoc = await executeSplit(pdfDoc, params);
                    break;
                case "delete":
                    outputDoc = await executeDelete(pdfDoc, params);
                    break;
                case "reorder":
                    outputDoc = await executeReorder(pdfDoc, params);
                    break;
                case "insert_blank":
                    outputDoc = await executeInsertBlank(pdfDoc, params);
                    break;
                case "duplicate":
                    outputDoc = await executeDuplicate(pdfDoc, params);
                    break;
                case "update_metadata":
                    outputDoc = await executeUpdateMetadata(pdfDoc, params);
                    break;
                case "crop":
                    outputDoc = await executeCrop(pdfDoc, params);
                    break;
                case "extract_pages":
                    outputDoc = await executeExtractPages(pdfDoc, params);
                    break;
                case "flatten":
                    outputDoc = await executeFlatten(pdfDoc);
                    break;
                case "resize_pdf":
                    outputDoc = await executeResize(pdfDoc, params as unknown as ResizeParams);
                    break;
                case "add_header_footer":
                    outputDoc = await runHeaderFooter(pdfDoc, params);
                    break;
                case "remove_blank_pages":
                    outputDoc = await executeRemoveListedPages(pdfDoc, params);
                    break;
                default:
                    throw new ExecutionError(
                        "UNSUPPORTED_CLIENT_OP",
                        `Tool '${tool}' is not currently enabled for client-side execution.`
                    );
            }

            // 4. Save PDF bytes exactly once
            const pdfBytes = await outputDoc.save();
            return new Blob([pdfBytes.buffer as ArrayBuffer], { type: "application/pdf" });
        } catch (err: unknown) {
            if (err instanceof ExecutionError) {
                throw err;
            }
            const msg = err instanceof Error ? err.message : "Client-side processing failed.";
            throw new ExecutionError("CLIENT_FAILURE", msg, err);
        }
    }
}

function normalizeTool(tool: string): string {
    switch (tool) {
        case "rotate_pdf":
            return "rotate";
        case "split_pdf":
            return "split";
        case "delete_pages":
            return "delete";
        case "reorder_pages":
            return "reorder";
        case "insert_blank":
            return "insert_blank";
        case "update_metadata":
            return "update_metadata";
        case "watermark_pdf":
            return "watermark";
        case "add_page_numbers":
        case "add-page-numbers":
        case "page_numbers":
            return "add_page_numbers";
        case "add_text":
        case "add-text":
        case "addtext":
            return "add_text";
        case "images_to_pdf":
        case "images-to-pdf":
        case "img_to_pdf":
        case "jpg_to_pdf":
        case "jpg-to-pdf":
        case "to_pdf":
        case "to-pdf":
            return "images_to_pdf";
        case "crop":
        case "crop_pdf":
        case "crop-pdf":
            return "crop";
        case "pdf_to_images":
        case "pdf-to-images":
        case "pdf_to_image":
        case "pdf-to-image":
        case "pdf_to_img":
        case "pdf-to-img":
        case "pdf_to_jpg":
        case "pdf-to-jpg":
        case "pdf_to_png":
        case "pdf-to-png":
            return "pdf_to_images";
        case "unlock":
        case "unlock_pdf":
        case "unlock-pdf":
        case "security_unlock":
        case "decrypt":
            return "unlock";
        case "lock":
        case "lock_pdf":
        case "lock-pdf":
        case "protect":
        case "protect_pdf":
        case "protect-pdf":
        case "security_lock":
        case "encrypt":
            return "lock";
        case "pdf_to_text":
        case "pdf-to-text":
        case "to_text":
        case "to-text":
        case "extract_text":
        case "extract-text":
        case "ocr_extract_text":
            return "pdf_to_text";
        case "compress":
        case "compress_pdf":
        case "compress-pdf":
        case "optimize":
        case "optimize_pdf":
        case "optimize-pdf":
        case "optimize_compress":
            return "compress";
        case "highlight":
        case "highlight_pdf":
        case "highlight-pdf":
            return "highlight";
        case "underline":
        case "underline_pdf":
        case "underline-pdf":
            return "underline";
        case "strikeout":
        case "strikeout_pdf":
        case "strikeout-pdf":
        case "strike_pdf":
        case "strike-pdf":
        case "strikethrough":
        case "strikethrough_pdf":
        case "strikethrough-pdf":
            return "strikeout";
        case "sign":
        case "sign_pdf":
        case "sign-pdf":
            return "sign";
        case "repair":
        case "repair_pdf":
        case "repair-pdf":
        case "structure_repair":
            return "repair";
        case "code_to_pdf":
        case "code-to-pdf":
        case "code":
            return "code_to_pdf";
        case "markdown_to_pdf":
        case "markdown-to-pdf":
        case "md_to_pdf":
        case "md-to-pdf":
        case "markdown":
            return "markdown_to_pdf";
        default:
            return tool;
    }
}

export async function executeCrop(
    pdfDoc: PDFDocument,
    params: Record<string, any>
): Promise<PDFDocument> {
    const boxParam = params.box;
    if (!boxParam && params.xmin === undefined) {
        throw new ExecutionError("INVALID_INPUT", "Target crop box boundary dimension map is required.");
    }

    let xmin = 0;
    let ymin = 0;
    let xmax = 0;
    let ymax = 0;

    if (typeof boxParam === "string") {
        // String format "[xmin ymin xmax ymax]" or "xmin ymin xmax ymax" (e.g. "[50 100 450 700]")
        const match = boxParam.match(/\[?\s*(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s*\]?/);
        if (!match) {
            throw new ExecutionError("INVALID_INPUT", "Invalid crop box parameter format. Expected [xmin ymin xmax ymax].");
        }
        xmin = parseFloat(match[1]);
        ymin = parseFloat(match[2]);
        xmax = parseFloat(match[3]);
        ymax = parseFloat(match[4]);
    } else if (Array.isArray(boxParam) && boxParam.length === 4) {
        xmin = Number(boxParam[0]);
        ymin = Number(boxParam[1]);
        xmax = Number(boxParam[2]);
        ymax = Number(boxParam[3]);
    } else if (
        params.xmin !== undefined &&
        params.ymin !== undefined &&
        params.xmax !== undefined &&
        params.ymax !== undefined
    ) {
        xmin = Number(params.xmin);
        ymin = Number(params.ymin);
        xmax = Number(params.xmax);
        ymax = Number(params.ymax);
    } else {
        throw new ExecutionError("INVALID_INPUT", "Invalid crop box parameters.");
    }

    const width = xmax - xmin;
    const height = ymax - ymin;

    if (width <= 0 || height <= 0) {
        throw new ExecutionError(
            "INVALID_INPUT",
            "Invalid crop box dimensions. Width and height must be positive numbers."
        );
    }

    const totalPages = pdfDoc.getPageCount();
    if (totalPages === 0) {
        throw new ExecutionError("INVALID_INPUT", "Document contains 0 pages.");
    }

    const targetPageIndices = new Set<number>();
    const pagesParam = params.pages;

    if (!pagesParam || (Array.isArray(pagesParam) && pagesParam.length === 0)) {
        for (let i = 0; i < totalPages; i++) {
            targetPageIndices.add(i);
        }
    } else {
        const rawTokens = Array.isArray(pagesParam)
            ? pagesParam
            : String(pagesParam).split(",").map((p) => p.trim()).filter(Boolean);

        const pageTokens = rawTokens
            .flatMap((t) => String(t).split(","))
            .map((p) => p.trim())
            .filter(Boolean);

        for (const token of pageTokens) {
            const str = String(token).trim();
            if (str.includes("-")) {
                const [startStr, endStr] = str.split("-");
                const start = parseInt(startStr, 10);
                const end = parseInt(endStr, 10);
                if (!isNaN(start) && !isNaN(end)) {
                    for (let p = Math.min(start, end); p <= Math.max(start, end); p++) {
                        if (p >= 1 && p <= totalPages) {
                            targetPageIndices.add(p - 1);
                        }
                    }
                }
            } else {
                const p = parseInt(str, 10);
                if (!isNaN(p) && p >= 1 && p <= totalPages) {
                    targetPageIndices.add(p - 1);
                }
            }
        }
    }

    if (targetPageIndices.size === 0) {
        for (let i = 0; i < totalPages; i++) {
            targetPageIndices.add(i);
        }
    }

    const pages = pdfDoc.getPages();
    for (const idx of targetPageIndices) {
        if (idx >= 0 && idx < pages.length) {
            const page = pages[idx];
            page.setCropBox(xmin, ymin, width, height);
        }
    }

    return pdfDoc;
}

async function executeAddPageNumbers(
    file: File,
    params: Record<string, any>,
    originalPassword?: string
): Promise<Blob> {
    const description = buildPageNumbersDescription(params);
    const pageNumberParams = {
        ...params,
        watermarkType: "text",
        text: "%p",
        description,
    };
    return await executePdfcpuWasmWatermark(file, pageNumberParams, originalPassword);
}

async function executeAddText(
    file: File,
    params: Record<string, any>,
    originalPassword?: string
): Promise<Blob> {
    const rawElements = params.elements;
    let elements = [];
    if (typeof rawElements === "string") {
        try {
            elements = JSON.parse(rawElements);
        } catch {
            elements = [];
        }
    } else if (Array.isArray(rawElements)) {
        elements = rawElements;
    }
    return await executePdfcpuWasmAddText(file, elements, originalPassword);
}

// --- TOOL ENGINES ---

async function executeRotate(pdfDoc: PDFDocument, params: Record<string, any>): Promise<PDFDocument> {
    const rotations: Record<string, number> = params.rotations || {};
    const pages = pdfDoc.getPages();

    Object.entries(rotations).forEach(([pageStr, addedAngle]) => {
        const pageNum = parseInt(pageStr, 10);
        if (pageNum >= 1 && pageNum <= pages.length && addedAngle > 0) {
            const page = pages[pageNum - 1];
            const existingAngle = page.getRotation().angle;
            const finalAngle = (existingAngle + addedAngle) % 360;
            page.setRotation(degrees(finalAngle));
        }
    });

    return pdfDoc;
}

function hasComplexCatalogStructures(pdfDoc: PDFDocument): boolean {
    const catalog = pdfDoc.catalog;
    return (
        catalog.has(PDFName.of("AcroForm")) ||
        catalog.has(PDFName.of("Outlines")) ||
        catalog.has(PDFName.of("Names")) ||
        catalog.has(PDFName.of("PageLabels")) ||
        catalog.has(PDFName.of("Dests")) ||
        catalog.has(PDFName.of("StructTreeRoot")) ||
        catalog.has(PDFName.of("OCProperties"))
    );
}

async function copyPagesToFreshDoc(
    srcDoc: PDFDocument,
    pageIndices: number[]
): Promise<PDFDocument> {
    const newDoc = await PDFDocument.create();
    const copiedPages = await newDoc.copyPages(srcDoc, pageIndices);
    copiedPages.forEach((page) => newDoc.addPage(page));

    if (srcDoc.getTitle()) newDoc.setTitle(srcDoc.getTitle()!);
    if (srcDoc.getAuthor()) newDoc.setAuthor(srcDoc.getAuthor()!);
    if (srcDoc.getSubject()) newDoc.setSubject(srcDoc.getSubject()!);
    if (srcDoc.getKeywords()) {
        const kw = srcDoc.getKeywords();
        if (Array.isArray(kw)) newDoc.setKeywords(kw);
        else if (typeof kw === "string") newDoc.setKeywords(kw.split(",").map((s) => s.trim()));
    }
    if (srcDoc.getCreator()) newDoc.setCreator(srcDoc.getCreator()!);
    if (srcDoc.getProducer()) newDoc.setProducer(srcDoc.getProducer()!);

    return newDoc;
}

async function executeSplit(pdfDoc: PDFDocument, params: Record<string, any>): Promise<PDFDocument> {
    const pagesStr = String(params.pages || "").trim();
    if (!pagesStr) {
        throw new ExecutionError("INVALID_INPUT", "Page selection parameters are required for extraction.");
    }

    const totalPages = pdfDoc.getPageCount();
    const pageIndices = parsePageRangeString(pagesStr, totalPages);

    if (pageIndices.length === 0) {
        throw new ExecutionError("INVALID_INPUT", "No valid pages selected for extraction.");
    }

    if (hasComplexCatalogStructures(pdfDoc)) {
        throw new ExecutionError(
            "UNSUPPORTED_CLIENT_OP",
            "Document contains complex catalog structures (bookmarks, forms, attachments) requiring server-side pdfcpu engine."
        );
    }

    return await copyPagesToFreshDoc(pdfDoc, pageIndices);
}

async function executeDelete(pdfDoc: PDFDocument, params: Record<string, any>): Promise<PDFDocument> {
    const pagesStr = String(params.pages || "").trim();
    if (!pagesStr) {
        throw new ExecutionError("INVALID_INPUT", "Page parameters are required for deletion.");
    }

    const totalPages = pdfDoc.getPageCount();
    const pageIndices = parsePageRangeString(pagesStr, totalPages);

    const uniqueDescending = Array.from(new Set(pageIndices)).sort((a, b) => b - a);

    if (uniqueDescending.length >= totalPages) {
        throw new ExecutionError("INVALID_INPUT", "Cannot remove every single page from the document.");
    }

    if (hasComplexCatalogStructures(pdfDoc)) {
        throw new ExecutionError(
            "UNSUPPORTED_CLIENT_OP",
            "Document contains complex catalog structures (bookmarks, forms, attachments) requiring server-side pdfcpu engine."
        );
    }

    const deleteSet = new Set(uniqueDescending);
    const keepIndices = Array.from({ length: totalPages }, (_, i) => i).filter((i) => !deleteSet.has(i));

    return await copyPagesToFreshDoc(pdfDoc, keepIndices);
}

async function executeReorder(pdfDoc: PDFDocument, params: Record<string, any>): Promise<PDFDocument> {
    const orderRaw = params.sequence || params.order || params.pages;
    const totalPages = pdfDoc.getPageCount();
    let pageIndices: number[] = [];

    if (Array.isArray(orderRaw)) {
        pageIndices = orderRaw.map((p) => Number(p) - 1).filter((idx) => idx >= 0 && idx < totalPages);
    } else if (typeof orderRaw === "string") {
        pageIndices = parsePageRangeString(orderRaw, totalPages);
    }

    if (pageIndices.length === 0) {
        throw new ExecutionError("INVALID_INPUT", "Invalid page ordering parameters.");
    }

    if (hasComplexCatalogStructures(pdfDoc)) {
        throw new ExecutionError(
            "UNSUPPORTED_CLIENT_OP",
            "Document contains complex catalog structures (bookmarks, forms, attachments) requiring server-side pdfcpu engine."
        );
    }

    return await copyPagesToFreshDoc(pdfDoc, pageIndices);
}

async function executeInsertBlank(pdfDoc: PDFDocument, params: Record<string, any>): Promise<PDFDocument> {
    const totalPages = pdfDoc.getPageCount();
    const pageNum = parseInt(String(params.page || params.index || "1"), 10);
    
    // 0-based insertion index (clamped between 0 and totalPages)
    const targetIdx = Math.max(0, Math.min(totalPages, pageNum - 1));

    // Determine dimensions from adjacent page (or default A4)
    const refPage = pdfDoc.getPages()[Math.min(targetIdx, totalPages - 1)];
    const width = refPage ? refPage.getWidth() : 595.28;
    const height = refPage ? refPage.getHeight() : 841.89;

    pdfDoc.insertPage(targetIdx, [width, height]);
    return pdfDoc;
}

async function executeDuplicate(pdfDoc: PDFDocument, params: Record<string, any>): Promise<PDFDocument> {
    const totalPages = pdfDoc.getPageCount();
    const pageNum = parseInt(String(params.page || params.index || "1"), 10);
    const targetIdx = Math.max(0, Math.min(totalPages - 1, pageNum - 1));

    const [clonedPage] = await pdfDoc.copyPages(pdfDoc, [targetIdx]);
    pdfDoc.insertPage(targetIdx + 1, clonedPage);

    return pdfDoc;
}

async function executeUpdateMetadata(pdfDoc: PDFDocument, params: Record<string, any>): Promise<PDFDocument> {
    const meta = params.metadata || params;

    if (meta.title !== undefined) pdfDoc.setTitle(String(meta.title));
    if (meta.author !== undefined) pdfDoc.setAuthor(String(meta.author));
    if (meta.subject !== undefined) pdfDoc.setSubject(String(meta.subject));
    if (meta.keywords !== undefined) {
        const kwArray = Array.isArray(meta.keywords)
            ? meta.keywords
            : String(meta.keywords).split(",").map((k) => k.trim());
        pdfDoc.setKeywords(kwArray);
    }
    if (meta.creator !== undefined) pdfDoc.setCreator(String(meta.creator));
    if (meta.producer !== undefined) pdfDoc.setProducer(String(meta.producer));

    return pdfDoc;
}

// Helper: Parses CSV range string like "1-3, 5, 8-10" into zero-based page indices
function parsePageRangeString(rangeStr: string, maxPages: number): number[] {
    const indices: number[] = [];
    const parts = rangeStr.split(",");

    for (const part of parts) {
        const trimmed = part.trim();
        if (!trimmed) continue;

        if (trimmed.includes("-")) {
            const [startStr, endStr] = trimmed.split("-");
            const start = parseInt(startStr, 10);
            const end = parseInt(endStr, 10);
            if (!isNaN(start) && !isNaN(end)) {
                const min = Math.max(1, Math.min(start, end));
                const max = Math.min(maxPages, Math.max(start, end));
                for (let i = min; i <= max; i++) {
                    indices.push(i - 1);
                }
            }
        } else {
            const pageNum = parseInt(trimmed, 10);
            if (!isNaN(pageNum) && pageNum >= 1 && pageNum <= maxPages) {
                indices.push(pageNum - 1);
            }
        }
    }

    return indices;
}

async function executeMerge(files: File[], options: ExecutionOptions): Promise<Blob> {
    if (files.length < 2) {
        throw new ExecutionError("INVALID_INPUT", "At least two files are required for merging.");
    }

    const mergedDoc = await PDFDocument.create();
    let isFirst = true;

    for (const [index, file] of files.entries()) {
        const password = options.passwords?.[index] || options.password || (file as any).originalPassword;
        const preparation = getPdfInputPreparation(file);
        if (password && preparation?.bytesState !== "decrypted") {
            throw new ExecutionError(
                "UNSUPPORTED_CLIENT_OP",
                `Password-protected file '${file.name}' requires server-side encryption pipeline.`
            );
        }

        const fileBuffer = await file.arrayBuffer();
        const headerBytes = new Uint8Array(fileBuffer.slice(0, 5));
        const headerString = String.fromCharCode(...headerBytes);
        if (!headerString.startsWith("%PDF-")) {
            throw new ExecutionError(
                "INVALID_INPUT",
                `File '${file.name}' is not a valid PDF document (missing %PDF- header).`
            );
        }

        let srcDoc: PDFDocument;
        try {
            srcDoc = await PDFDocument.load(fileBuffer, { ignoreEncryption: false });
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : String(err);
            if (message.toLowerCase().includes("password") || message.toLowerCase().includes("encrypt")) {
                throw new ExecutionError(
                    "UNSUPPORTED_CLIENT_OP",
                    `Password-protected file '${file.name}' encountered during merge.`,
                    err
                );
            }
            throw err;
        }

        // Structural check: If file contains AcroForms, Outlines/Bookmarks, or EmbeddedFiles, route to Cloud for full pdfcpu merge
        if (
            srcDoc.catalog.has(PDFName.of("AcroForm")) ||
            srcDoc.catalog.has(PDFName.of("Outlines")) ||
            srcDoc.catalog.has(PDFName.of("EmbeddedFiles"))
        ) {
            throw new ExecutionError(
                "UNSUPPORTED_CLIENT_OP",
                `File '${file.name}' contains complex catalog structures requiring server-side pdfcpu merge.`
            );
        }

        const pageIndices = srcDoc.getPageIndices();
        const copiedPages = await mergedDoc.copyPages(srcDoc, pageIndices);
        copiedPages.forEach((page) => mergedDoc.addPage(page));

        if (isFirst) {
            if (srcDoc.getTitle()) mergedDoc.setTitle(srcDoc.getTitle()!);
            if (srcDoc.getAuthor()) mergedDoc.setAuthor(srcDoc.getAuthor()!);
            if (srcDoc.getSubject()) mergedDoc.setSubject(srcDoc.getSubject()!);
            if (srcDoc.getKeywords()) mergedDoc.setKeywords(srcDoc.getKeywords()! as any);
            isFirst = false;
        }
    }

    const pdfBytes = await mergedDoc.save();
    return new Blob([pdfBytes.buffer as ArrayBuffer], { type: "application/pdf" });
}
