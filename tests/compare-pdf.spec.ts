import { test, expect } from "@playwright/test";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { downloadResult, expectNoApiRequests, tempDir, watchApiRequests, writeFile } from "./helpers/browserTools";

async function textPdf(pages: string[]): Promise<Uint8Array> {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    for (const text of pages) {
        const page = doc.addPage([400, 500]);
        if (text) page.drawText(text, { x: 30, y: 440, size: 14, font });
    }
    return doc.save();
}

test("Compare PDF: counts added/removed words, page difference, report, zero /api requests", async ({ page }) => {
    const dir = tempDir();
    const a = writeFile(dir, "a.pdf", await textPdf(["The quick brown fox jumps", "Second page stays same"]));
    const b = writeFile(dir, "b.pdf", await textPdf(["The slow brown fox jumps over", "Second page stays same", "Third page is new"]));

    await page.goto("/compare-pdf");
    await page.waitForLoadState("networkidle");
    const apiHits = watchApiRequests(page);
    await page.locator("input[type='file']").first().setInputFiles([a, b]);
    await page.waitForURL("**/compare-pdf/workspace**");

    await page.getByRole("button", { name: "Compare text", exact: true }).click();
    // quick->slow (1 removed, 1 added), +over (1 added), page 3: 4 added
    await expect(page.getByTestId("compare-added")).toHaveText("6");
    await expect(page.getByTestId("compare-removed")).toHaveText("1");
    await expect(page.getByTestId("compare-summary")).toContainText("File A has 2 pages and file B has 3 (+1)");
    await expect(page.getByTestId("compare-pages")).toContainText("Page 3");
    await expect(page.getByTestId("compare-pages")).not.toContainText("Page 2:");

    await page.getByRole("button", { name: "Download HTML report" }).click();
    const { buffer, fileName } = await downloadResult(page, "compare-pdf");
    expect(fileName).toBe("a-comparison.html");
    const html = buffer.toString("utf8");
    expect(html).toContain("<del>quick</del>");
    expect(html).toContain("<ins>slow</ins>");
    expect(html).toContain("extracted text only");
    expectNoApiRequests(apiHits);
});

test("Compare PDF: a scan without text layer gets a clear message", async ({ page }) => {
    const dir = tempDir();
    const a = writeFile(dir, "text.pdf", await textPdf(["Some words here"]));
    const scan = writeFile(dir, "scan.pdf", await textPdf([""]));
    await page.goto("/compare-pdf");
    await page.waitForLoadState("networkidle");
    const apiHits = watchApiRequests(page);
    await page.locator("input[type='file']").first().setInputFiles([a, scan]);
    await page.waitForURL("**/compare-pdf/workspace**");
    await page.getByRole("button", { name: "Compare text", exact: true }).click();
    await expect(page.getByTestId("compare-error")).toContainText("scan.pdf has no text layer");
    await expect(page.getByTestId("compare-error")).toContainText("Image to Searchable PDF");
    expectNoApiRequests(apiHits);
});
