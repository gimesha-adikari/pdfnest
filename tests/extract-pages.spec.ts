import { test, expect } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import {
    downloadResult, expectNoApiRequests, numberedPdf, pageTexts, tempDir, watchApiRequests, writeFile,
} from "./helpers/browserTools";

test("Extract Pages: 1,3-5 gives those pages in order, with zero /api requests", async ({ page }) => {
    const dir = tempDir();
    const pdf = writeFile(dir, "ten-pages.pdf", await numberedPdf(10));

    await page.goto("/extract-pages");
    await page.waitForLoadState("networkidle");
    const apiHits = watchApiRequests(page);
    await page.locator("input[type='file']").first().setInputFiles(pdf);
    await page.waitForURL("**/extract-pages/workspace**");

    const input = page.getByLabel("Page numbers or ranges");
    await input.fill("5,1,3-4");
    await expect(page.getByText("4 of 10 pages selected: 1, 3-5")).toBeVisible();
    await expect(page.getByRole("button", { name: "Extract page 3" })).toHaveAttribute("aria-pressed", "true");

    // Invalid input is reported and blocks the action.
    await input.fill("4-12");
    await expect(page.getByRole("alert").filter({ hasText: "outside this document" })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Extract/ }).last()).toBeDisabled();

    await input.fill("5,1,3-4");
    await page.getByRole("button", { name: /^Extract 4 Pages$/ }).click();
    const { buffer, fileName } = await downloadResult(page, "extract-pages");

    expect(fileName).toBe("ten-pages-extracted-pages.pdf");
    const out = await PDFDocument.load(buffer);
    expect(out.getPageCount()).toBe(4);
    const texts = await pageTexts(buffer);
    expect(texts.map((t) => /Fixture page (\d+)/.exec(t)?.[1])).toEqual(["1", "3", "4", "5"]);
    expectNoApiRequests(apiHits);
});
