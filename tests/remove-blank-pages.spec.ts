import { test, expect } from "@playwright/test";
import { PDFDocument, StandardFonts, grayscale } from "pdf-lib";
import { downloadResult, expectNoApiRequests, pageTexts, tempDir, watchApiRequests, writeFile } from "./helpers/browserTools";

/**
 * Pages: 1 text, 2 blank, 3 scanner noise (specks + grey edge band), 4 tiny footer only,
 * 5 text, 6 blank.
 */
async function buildFixture(): Promise<Uint8Array> {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const text = (label: string) => {
        const page = doc.addPage([400, 500]);
        page.drawText(label, { x: 40, y: 440, size: 20, font });
        for (let line = 0; line < 14; line++) {
            page.drawText("Body text line that gives this page real ink coverage.", { x: 40, y: 400 - line * 20, size: 12, font });
        }
    };
    text("Fixture page 1");
    doc.addPage([400, 500]);
    const noisy = doc.addPage([400, 500]);
    let seed = 11;
    const next = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
    for (let i = 0; i < 400; i++) {
        noisy.drawRectangle({ x: 15 + next() * 370, y: 15 + next() * 470, width: 0.3, height: 0.3, color: grayscale(0.55) });
    }
    noisy.drawRectangle({ x: 0, y: 0, width: 400, height: 5, color: grayscale(0.3) });
    const footer = doc.addPage([400, 500]);
    footer.drawText("Fixture page 4 footer", { x: 140, y: 25, size: 10, font });
    text("Fixture page 5");
    doc.addPage([400, 500]);
    return doc.save();
}

test("Remove Blank Pages: detects blank and noisy pages, review step, adjustable sensitivity, zero /api requests", async ({ page }) => {
    const dir = tempDir();
    const pdf = writeFile(dir, "scan.pdf", await buildFixture());

    await page.goto("/remove-blank-pages");
    await page.waitForLoadState("networkidle");
    const apiHits = watchApiRequests(page);
    await page.locator("input[type='file']").first().setInputFiles(pdf);
    await page.waitForURL("**/remove-blank-pages/workspace**");

    const summary = page.getByTestId("blank-summary");
    // Default: blank + scanner-noise pages proposed; the footer page is kept.
    await expect(summary).toContainText("3 of 6 pages marked for removal: 2-3, 6");
    await expect(page.getByRole("button", { name: /^Remove page 4/ })).toHaveAttribute("aria-pressed", "false");

    // Highest sensitivity also proposes the footer-only page.
    await page.getByLabel("Sensitivity").fill("100");
    await expect(summary).toContainText("4 of 6 pages marked for removal: 2-4, 6");

    // The user can overrule detection: keep page 6, back at default sensitivity.
    await page.getByLabel("Sensitivity").fill("50");
    await page.getByRole("button", { name: /^Remove page 6/ }).click();
    await expect(summary).toContainText("2 of 6 pages marked for removal: 2-3");

    await page.getByRole("button", { name: /^Remove 2 Pages$/ }).click();
    const { buffer, fileName } = await downloadResult(page, "remove-blank-pages");
    expect(fileName).toBe("scan-no-blank-pages.pdf");
    const out = await PDFDocument.load(buffer);
    expect(out.getPageCount()).toBe(4);
    const texts = await pageTexts(buffer);
    expect(texts[0]).toContain("Fixture page 1");
    expect(texts[1]).toContain("footer");
    expect(texts[2]).toContain("Fixture page 5");
    expect(texts[3].trim()).toBe("");
    expectNoApiRequests(apiHits);
});
