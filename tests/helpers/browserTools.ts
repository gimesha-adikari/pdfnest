import { expect, type Page, type Request } from "@playwright/test";
import fs from "fs";
import os from "os";
import path from "path";
import { PDFDocument, StandardFonts } from "pdf-lib";

/** Shared helpers for the browser-only tool specs (extract, flatten, blank pages, images). */

export function tempDir(): string {
    return fs.mkdtempSync(path.join(os.tmpdir(), "platen-browser-tool-"));
}

export function writeFile(dir: string, name: string, bytes: Uint8Array | Buffer): string {
    const full = path.join(dir, name);
    fs.writeFileSync(full, bytes);
    return full;
}

/** A PDF whose page N carries the text "Fixture page N" (so output order is checkable). */
export async function numberedPdf(pageCount: number): Promise<Uint8Array> {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    for (let i = 1; i <= pageCount; i++) {
        const page = doc.addPage([400, 500]);
        page.drawText(`Fixture page ${i}`, { x: 40, y: 440, size: 22, font });
        for (let line = 0; line < 12; line++) {
            page.drawText("Body text line for ink coverage on this page.", { x: 40, y: 400 - line * 22, size: 12, font });
        }
    }
    return doc.save();
}

/** Records requests whose path is under /api/ (any origin) from now on. */
export function watchApiRequests(page: Page): Request[] {
    const hits: Request[] = [];
    page.on("request", (request) => {
        if (new URL(request.url()).pathname.startsWith("/api/")) hits.push(request);
    });
    return hits;
}

/** Opens a tool page, uploads the file and waits for its workspace. */
export async function openWorkspace(page: Page, slug: string, file: string): Promise<void> {
    await page.goto(`/${slug}`);
    await page.waitForLoadState("networkidle");
    await page.locator("input[type='file']").first().setInputFiles(file);
    await page.waitForURL(`**/${slug}/workspace**`);
}

/** From the download page, saves the file the tool produced. */
export async function downloadResult(page: Page, slug: string): Promise<{ buffer: Buffer; fileName: string }> {
    await page.waitForURL(`**/${slug}/download**`, { timeout: 60_000 });
    const [download] = await Promise.all([
        page.waitForEvent("download"),
        page.getByRole("button", { name: /download file/i }).click(),
    ]);
    const stream = await download.createReadStream();
    const chunks: Buffer[] = [];
    for await (const chunk of stream) chunks.push(chunk as Buffer);
    return { buffer: Buffer.concat(chunks), fileName: download.suggestedFilename() };
}

export async function pageTexts(bytes: Uint8Array): Promise<string[]> {
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const task = pdfjs.getDocument({ data: new Uint8Array(bytes), useSystemFonts: true });
    const doc = await task.promise;
    const texts: string[] = [];
    for (let i = 1; i <= doc.numPages; i++) {
        const content = await (await doc.getPage(i)).getTextContent();
        texts.push(content.items.map((item) => ("str" in item ? item.str : "")).join(" "));
    }
    await task.destroy();
    return texts;
}

export function expectNoApiRequests(hits: Request[]): void {
    expect(hits.map((r) => r.url()), "no request to /api/** while processing").toEqual([]);
}
