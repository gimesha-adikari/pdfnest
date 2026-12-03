"use client";

import { zipSync } from "fflate";
import { PDFDocument } from "pdf-lib";
import { ExecutionError } from "../types";
import { extractEmbeddedImages, passesSizeFilter, type ExtractedImage } from "./imageExtract";

export function zipImages(images: readonly ExtractedImage[]): Blob {
    const files: Record<string, Uint8Array> = {};
    for (const image of images) files[image.fileName] = image.bytes;
    // JPEG and PNG data is already compressed, so the archive just stores it.
    const archive = zipSync(files, { level: 0 });
    return new Blob([archive.buffer as ArrayBuffer], { type: "application/zip" });
}

/** Execution entry for the "extract_images" tool key: every embedded image (optionally size-filtered) as a ZIP. */
export async function executeExtractImages(
    file: File,
    params: Record<string, unknown>,
    originalPassword?: string,
): Promise<Blob> {
    if (originalPassword) {
        throw new ExecutionError("UNSUPPORTED_CLIENT_OP", "Password-protected files must be unlocked before extracting images.");
    }
    let doc: PDFDocument;
    try {
        doc = await PDFDocument.load(await file.arrayBuffer());
    } catch (error) {
        throw new ExecutionError("CLIENT_FAILURE", "This PDF could not be read in your browser. If it is password-protected, unlock it first.", error);
    }
    const minSide = Number(params.minSide);
    const filter = Number.isFinite(minSide) && minSide > 0 ? minSide : null;
    const images = extractEmbeddedImages(doc).images.filter((image) => passesSizeFilter(image, filter));
    if (images.length === 0) {
        throw new ExecutionError("INVALID_INPUT", "No embedded images were found to extract.");
    }
    return zipImages(images);
}
