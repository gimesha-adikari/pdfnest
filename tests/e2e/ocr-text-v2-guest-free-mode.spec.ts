import { test, expect } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import { execFileSync } from "child_process";
import fs from "fs";
import os from "os";
import path from "path";

/**
 * A signed-out visitor can run OCR Text. Requires the local stack in free mode
 * (BILLING_MODE=free on the backend): the quota text must be absent and the
 * guest job must be accepted.
 */

function scannedPng(): Buffer {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "pdfnest-guest-ocr-text-"));
  const imagePath = path.join(directory, "scan.png");
  try {
    execFileSync("python3", ["-c", [
      "from PIL import Image, ImageDraw, ImageFont",
      "import sys",
      "im=Image.new('RGB', (1200, 1600), 'white')",
      "d=ImageDraw.Draw(im)",
      "font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 54)",
      "d.text((120, 220), 'Guest OCR Text', font=font, fill='black')",
      "im.save(sys.argv[1])",
    ].join(";"), imagePath]);
    return fs.readFileSync(imagePath);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
}

async function scannedPdf(): Promise<Buffer> {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([600, 800]);
  const image = await pdf.embedPng(scannedPng());
  page.drawImage(image, { x: 0, y: 0, width: 600, height: 800 });
  return Buffer.from(await pdf.save());
}

test("a guest can submit an OCR Text job and sees limits without quota text in free mode", async ({ page }) => {
  await page.goto("/ocr-text-v2");
  await expect(page.getByRole("heading", { name: "Extract Text from PDF" })).toBeVisible();

  await page.locator('input[type="file"]').first().setInputFiles({ name: "guest-ocr-text.pdf", mimeType: "application/pdf", buffer: await scannedPdf() });
  const notice = page.getByTestId("ocr-limits-notice");
  await expect(notice).toContainText("100 MB");
  await expect(notice).toContainText("150 pages");
  await expect(notice).toContainText("uploaded to our servers");
  await expect(notice).toContainText("24 hours");
  await expect(notice).not.toContainText("processing units");

  await expect(page.getByText("Sign in required")).toHaveCount(0);
  await expect(page.getByText("Sign in to process this document.")).toHaveCount(0);

  const picker = page.getByRole("combobox", { name: "OCR language" });
  await picker.click();
  await page.getByRole("option", { name: "English", exact: true }).click();
  await picker.click();

  const postResponsePromise = page.waitForResponse((response) => response.request().method() === "POST" && response.url().endsWith("/api/v2/ocr/text/jobs"));
  await page.getByRole("button", { name: "Start OCR" }).click();
  expect((await postResponsePromise).status()).toBe(202);
  await expect(page.getByRole("heading", { name: "Your extracted text" })).toBeVisible({ timeout: 120_000 });
});
