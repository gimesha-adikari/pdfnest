import { test, expect } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import { downloadResult, expectNoApiRequests, numberedPdf, pageTexts, tempDir, watchApiRequests, writeFile } from "./helpers/browserTools";

test("Resize Pages: A4 pages for selected pages, text kept, others untouched, zero /api requests", async ({ page }) => {
    const dir = tempDir();
    const pdf = writeFile(dir, "doc.pdf", await numberedPdf(3));
    await page.goto("/resize-pdf");
    await page.waitForLoadState("networkidle");
    const apiHits = watchApiRequests(page);
    await page.locator("input[type='file']").first().setInputFiles(pdf);
    await page.waitForURL("**/resize-pdf/workspace**");

    await page.getByLabel("Page size").selectOption("a4");
    await page.getByLabel("Pages (blank for all)").fill("1-2");
    await expect(page.getByTestId("rs-interactive")).toContainText("no annotations, links or form fields");
    await expect(page.getByTestId("rs-preview")).toBeVisible();
    await expect.poll(() => page.getByTestId("rs-preview").evaluate((c: HTMLCanvasElement) => c.height / c.width)).toBeCloseTo(841.89 / 595.28, 1);

    await page.getByRole("button", { name: "Resize pages", exact: true }).click();
    const { buffer, fileName } = await downloadResult(page, "resize-pdf");
    expect(fileName).toBe("doc-resized.pdf");

    const out = await PDFDocument.load(buffer);
    const sizes = out.getPages().map((p) => p.getSize());
    expect(sizes[0].width).toBeCloseTo(595.28, 1);
    expect(sizes[0].height).toBeCloseTo(841.89, 1);
    expect(sizes[1].width).toBeCloseTo(595.28, 1);
    expect(sizes[2]).toEqual({ width: 400, height: 500 });
    const texts = await pageTexts(buffer);
    texts.forEach((text, i) => expect(text).toContain(`Fixture page ${i + 1}`));
    expectNoApiRequests(apiHits);
});

test("Resize Pages: invalid custom size is explained", async ({ page }) => {
    const dir = tempDir();
    const pdf = writeFile(dir, "doc.pdf", await numberedPdf(1));
    await page.goto("/resize-pdf");
    await page.waitForLoadState("networkidle");
    await page.locator("input[type='file']").first().setInputFiles(pdf);
    await page.waitForURL("**/resize-pdf/workspace**");
    await page.getByLabel("Page size").selectOption("custom");
    await page.getByLabel("Width").fill("5000");
    await page.getByLabel("Unit").selectOption("in");
    await expect(page.getByTestId("rs-problem")).toContainText("larger than 200 inches");
    await expect(page.getByRole("button", { name: "Resize pages", exact: true })).toBeDisabled();
});
