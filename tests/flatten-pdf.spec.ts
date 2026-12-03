import { test, expect } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import { inspectInteractivity } from "../lib/execution/pdftools/flatten";
import { buildFlattenFixture } from "./helpers/flattenFixture";
import { downloadResult, expectNoApiRequests, pageTexts, tempDir, watchApiRequests, writeFile } from "./helpers/browserTools";

test("Flatten PDF: lists what changes, leaves no fields, keeps text, zero /api requests", async ({ page }) => {
    const dir = tempDir();
    const pdf = writeFile(dir, "form-and-notes.pdf", await buildFlattenFixture());

    await page.goto("/flatten-pdf");
    await page.waitForLoadState("networkidle");
    const apiHits = watchApiRequests(page);
    await page.locator("input[type='file']").first().setInputFiles(pdf);
    await page.waitForURL("**/flatten-pdf/workspace**");

    const will = page.getByTestId("flatten-will");
    await expect(will).toContainText("2 form fields");
    await expect(will).toContainText("1 Highlight annotation");
    await expect(will).toContainText("1 Square annotation");
    const kept = page.getByTestId("flatten-kept");
    await expect(kept).toContainText("1 Link (links stay clickable)");
    await expect(kept).toContainText("1 Text (no stored appearance to bake in)");

    await page.getByRole("button", { name: "Flatten PDF", exact: true }).click();
    const { buffer, fileName } = await downloadResult(page, "flatten-pdf");
    expect(fileName).toBe("form-and-notes-flattened.pdf");

    const summary = inspectInteractivity(await PDFDocument.load(buffer));
    expect(summary.formFields).toBe(0);
    expect(summary.flattenable).toEqual({});
    expect(summary.kept.map((k) => k.subtype).sort()).toEqual(["Link", "Text"]);
    const [text] = await pageTexts(buffer);
    expect(text).toContain("Fixture text stays");
    expect(text).toContain("Hello field");
    expectNoApiRequests(apiHits);
});
