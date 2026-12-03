import { test, expect } from "@playwright/test";
import fs from "fs";
import path from "path";
import { unzipSync } from "fflate";
import { PDFDocument } from "pdf-lib";
import { encodePng } from "../lib/execution/pdftools/png";
import { expectNoApiRequests, downloadResult, tempDir, watchApiRequests, writeFile } from "./helpers/browserTools";

const jpegPath = path.resolve(__dirname, "fixtures/extract-images/photo.jpg");

/** Page 1: a JPEG (64x48) and a 4x4 PNG; page 2: nothing. */
async function buildFixture(): Promise<Uint8Array> {
    const doc = await PDFDocument.create();
    const jpg = await doc.embedJpg(new Uint8Array(fs.readFileSync(jpegPath)));
    const png = await doc.embedPng(
        encodePng({ width: 4, height: 4, bitDepth: 8, colorType: 2, data: new Uint8Array(4 * 4 * 3).fill(120) }),
    );
    const page = doc.addPage([300, 300]);
    page.drawImage(jpg, { x: 10, y: 10, width: 64, height: 48 });
    page.drawImage(png, { x: 100, y: 10, width: 8, height: 8 });
    doc.addPage([300, 300]);
    return doc.save();
}

test("Extract Images: count, size filter, ZIP contents, empty message, zero /api requests", async ({ page }) => {
    const dir = tempDir();
    const pdf = writeFile(dir, "photos.pdf", await buildFixture());

    await page.goto("/extract-pdf-images");
    await page.waitForLoadState("networkidle");
    const apiHits = watchApiRequests(page);
    await page.locator("input[type='file']").first().setInputFiles(pdf);
    await page.waitForURL("**/extract-pdf-images/workspace**");

    const count = page.getByTestId("image-count");
    await expect(count).toHaveText("2 images found.");
    await expect(page.getByTestId("image-item")).toHaveCount(2);
    await expect(page.getByAltText(/Image 1 from page 1, 64 by 48 pixels/)).toBeVisible();

    // The tiny decorative image is hidden only when the visible option is on.
    await page.getByLabel("Skip small images").check();
    await page.getByLabel("Minimum image size in pixels").fill("10");
    await expect(count).toHaveText("1 image found (1 hidden by the size filter).");
    await page.getByLabel("Skip small images").uncheck();
    await expect(count).toHaveText("2 images found.");

    await page.getByRole("button", { name: /^Download 2 Images as ZIP$/ }).click();
    const { buffer, fileName } = await downloadResult(page, "extract-pdf-images");
    expect(fileName).toBe("photos-images.zip");
    const files = unzipSync(new Uint8Array(buffer));
    expect(Object.keys(files).sort()).toEqual(["page-001-image-01.jpg", "page-001-image-02.png"]);
    expect(Buffer.from(files["page-001-image-01.jpg"]).equals(fs.readFileSync(jpegPath))).toBe(true);
    expect(Array.from(files["page-001-image-02.png"].subarray(1, 4))).toEqual([0x50, 0x4e, 0x47]);
    expectNoApiRequests(apiHits);
});

test("Extract Images: a PDF without images shows a clear message", async ({ page }) => {
    const dir = tempDir();
    const doc = await PDFDocument.create();
    doc.addPage([200, 200]);
    const pdf = writeFile(dir, "text-only.pdf", await doc.save());

    await page.goto("/extract-pdf-images");
    await page.waitForLoadState("networkidle");
    await page.locator("input[type='file']").first().setInputFiles(pdf);
    await page.waitForURL("**/extract-pdf-images/workspace**");
    await expect(page.getByTestId("image-count")).toHaveText("No embedded images found.");
    await expect(page.getByRole("link", { name: "PDF to Images" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Download.*ZIP/ })).toBeDisabled();
});
