import { test, expect } from "@playwright/test";
import { downloadResult, expectNoApiRequests, numberedPdf, pageTexts, tempDir, watchApiRequests, writeFile } from "./helpers/browserTools";

test("Header & Footer: tokens, Bates on selected pages, Latin-only validation, zero /api requests", async ({ page }) => {
    const dir = tempDir();
    const pdf = writeFile(dir, "memo.pdf", await numberedPdf(3));
    await page.goto("/add-header-footer");
    await page.waitForLoadState("networkidle");
    const apiHits = watchApiRequests(page);
    await page.locator("input[type='file']").first().setInputFiles(pdf);
    await page.waitForURL("**/add-header-footer/workspace**");

    // A non-Latin string is refused with a clear message; nothing is stamped.
    await page.getByLabel("Top left").fill("ශ්‍රී ලංකා");
    await expect(page.getByTestId("hf-problems")).toContainText("only write Latin text");
    await expect(page.getByTestId("hf-problems")).toContainText("Sinhala, Tamil");
    await expect(page.getByRole("button", { name: "Add header & footer" })).toBeDisabled();

    await page.getByLabel("Top left").fill("CONFIDENTIAL {date}");
    await page.getByLabel("Bottom center").fill("Page {page} of {total}");
    await page.getByLabel("Pages (blank for all)").fill("2-3");
    await page.getByLabel("Number the stamped pages").check();
    await page.getByLabel("Prefix").fill("ACME-");
    await page.getByLabel("Start number").fill("7");
    await page.getByLabel("Digits").fill("4");
    await expect(page.getByTestId("hf-problems")).toHaveText("");
    await expect(page.getByTestId("hf-preview")).toBeVisible();
    await expect.poll(() => page.getByTestId("hf-preview").evaluate((c: HTMLCanvasElement) => c.width)).toBeGreaterThan(100);

    await page.getByRole("button", { name: "Add header & footer" }).click();
    const { buffer, fileName } = await downloadResult(page, "add-header-footer");
    expect(fileName).toBe("memo-header-footer.pdf");

    const [p1, p2, p3] = await pageTexts(buffer);
    const today = new Date();
    const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    expect(p1).not.toContain("CONFIDENTIAL");
    expect(p1).not.toContain("Page 1 of 3");
    expect(p2).toContain(`CONFIDENTIAL ${iso}`);
    expect(p2).toContain("Page 2 of 3");
    expect(p2).toContain("ACME-0007");
    expect(p3).toContain("Page 3 of 3");
    expect(p3).toContain("ACME-0008");
    expect(p2).toContain("Fixture page 2");
    expectNoApiRequests(apiHits);
});
