import { test, expect } from "@playwright/test";
import { inspectSanitizable, loadForSanitize } from "../lib/execution/pdftools/sanitize";
import { SANITIZE_MARKERS, buildSanitizeFixture } from "./helpers/sanitizeFixture";
import { downloadResult, expectNoApiRequests, pageTexts, tempDir, watchApiRequests, writeFile } from "./helpers/browserTools";

test("Sanitize PDF: before/after counts, removed items gone from the file, text kept, zero /api requests", async ({ page }) => {
    const dir = tempDir();
    const pdf = writeFile(dir, "report.pdf", await buildSanitizeFixture());
    await page.goto("/sanitize-pdf");
    await page.waitForLoadState("networkidle");
    const apiHits = watchApiRequests(page);
    await page.locator("input[type='file']").first().setInputFiles(pdf);
    await page.waitForURL("**/sanitize-pdf/workspace**");

    await expect(page.getByTestId("found-annotations")).toHaveText("1");
    await expect(page.getByTestId("found-javascript")).toHaveText("3");
    await expect(page.getByTestId("found-attachments")).toHaveText("2");
    await expect(page.getByTestId("found-bookmarks")).toHaveText("2");

    // keep the bookmarks, remove everything else
    await page.getByLabel("Bookmarks", { exact: false }).uncheck();
    await page.getByRole("button", { name: "Sanitize PDF", exact: true }).click();
    await expect(page.getByTestId("sanitize-done")).toBeVisible();
    await expect(page.getByTestId("after-annotations")).toHaveText("0");
    await expect(page.getByTestId("after-javascript")).toHaveText("0");
    await expect(page.getByTestId("after-attachments")).toHaveText("0");
    await expect(page.getByTestId("after-metadata")).toHaveText("0");
    await expect(page.getByTestId("after-bookmarks")).toHaveText("2");

    await page.getByRole("button", { name: "Continue to download" }).click();
    const { buffer, fileName } = await downloadResult(page, "sanitize-pdf");
    expect(fileName).toBe("report-sanitized.pdf");

    const raw = buffer.toString("latin1");
    for (const marker of [SANITIZE_MARKERS.comment, SANITIZE_MARKERS.openAction, SANITIZE_MARKERS.attachment, SANITIZE_MARKERS.xmp]) {
        expect(raw).not.toContain(marker);
    }
    for (const token of ["/OpenAction", "/EmbeddedFiles", "/JavaScript", "/Info", "/Metadata"]) expect(raw).not.toContain(token);
    expect(raw).toContain(SANITIZE_MARKERS.bookmark);
    const inventory = inspectSanitizable(await loadForSanitize(buffer));
    expect(inventory).toMatchObject({ annotations: 0, javascript: 0, attachments: 0, xmpStreams: 0, infoFields: 0, bookmarks: 2, linksAndWidgets: 1 });
    expect(await pageTexts(buffer)).toEqual(["Visible body text stays", "Second page text"]);
    expectNoApiRequests(apiHits);
});
