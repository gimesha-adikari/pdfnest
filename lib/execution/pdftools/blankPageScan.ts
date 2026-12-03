"use client";

import { measureInkCoverage, RENDER_LONG_SIDE_PX } from "./blankPages";

/** Renders every page at low resolution and returns its ink coverage (index 0 = page 1). */
export async function scanInkCoverage(
    file: File,
    onProgress?: (done: number, total: number) => void,
    signal?: AbortSignal,
): Promise<number[]> {
    const pdfjsLib = await import("pdfjs-dist");
    pdfjsLib.GlobalWorkerOptions.workerSrc = window.location.origin + "/pdf.worker.mjs";
    const task = pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
    const pdf = await task.promise;
    const coverage: number[] = [];
    try {
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d", { willReadFrequently: true });
        if (!context) throw new Error("Canvas is not available in this browser.");
        for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
            if (signal?.aborted) throw new DOMException("Scan cancelled", "AbortError");
            const page = await pdf.getPage(pageNumber);
            const base = page.getViewport({ scale: 1 });
            const viewport = page.getViewport({ scale: RENDER_LONG_SIDE_PX / Math.max(base.width, base.height) });
            canvas.width = Math.max(1, Math.round(viewport.width));
            canvas.height = Math.max(1, Math.round(viewport.height));
            context.fillStyle = "#ffffff";
            context.fillRect(0, 0, canvas.width, canvas.height);
            await page.render({ canvas, canvasContext: context, viewport }).promise;
            const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
            coverage.push(measureInkCoverage(pixels.data, pixels.width, pixels.height));
            page.cleanup();
            onProgress?.(pageNumber, pdf.numPages);
        }
        return coverage;
    } finally {
        try { await task.destroy(); } catch {}
    }
}
