import { test, expect, type Page, type Request } from "@playwright/test";
import path from "path";
import fs from "fs";
import { PDFDocument } from "pdf-lib";

/**
 * v1 Highlight / Underline / Strikeout network contract:
 * - loading a PDF makes no /api/structure/* or /api/markup/* request
 * - manual and smart markup work with every /api/* call blocked
 * - the OCR (cloud) path requests the server only after the user chooses to upload
 * - a Cloud route from ExecutionManager produces exactly one job submission
 */
const tools = [
    { slug: "highlight-pdf", save: /Save Highlight Markers/i, upload: /Upload & Save Highlight Markers/i, post: "/api/markup/highlight" },
    { slug: "underline-pdf", save: /Save Underline Markers/i, upload: /Upload & Save Underline Markers/i, post: "/api/markup/underline" },
    { slug: "strikeout-pdf", save: /Save Strikeouts/i, upload: /Upload & Save Strikeouts/i, post: "/api/markup/strikeout" },
];
const fixturesDir = path.resolve(__dirname, "fixtures");
const textPdf = path.join(fixturesDir, "tmp_markup_v1_text.pdf");
const scannedPdf = path.join(fixturesDir, "scanned_page.pdf");
const SERVER_MARKUP = /^\/api\/(structure|markup|conversion\/preview)\//;

test.beforeAll(async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([600, 800]);
    page.drawText("Markup v1 network contract header", { x: 50, y: 720, size: 16 });
    page.drawText("This text is tested for client side markup annotations.", { x: 50, y: 680, size: 12 });
    fs.writeFileSync(textPdf, Buffer.from(await doc.save()));
});
test.afterAll(() => fs.rmSync(textPdf, { force: true }));

function watchServerMarkup(page: Page) {
    const requests: Request[] = [];
    page.on("request", (req) => {
        if (SERVER_MARKUP.test(new URL(req.url()).pathname)) requests.push(req);
    });
    return requests;
}

async function openWorkspace(page: Page, slug: string, file: string) {
    await page.goto(`/${slug}`);
    await page.waitForLoadState("networkidle");
    await page.locator("input[type='file']").first().setInputFiles(file);
    await page.waitForURL(`**/${slug}/workspace**`);
    const container = page.locator(".cursor-crosshair");
    await expect(container).toBeVisible({ timeout: 30000 });
    await expect(page.locator("text=Synchronizing view matrix framework...")).not.toBeVisible({ timeout: 20000 });
    return container;
}

async function drawBox(page: Page, container: ReturnType<Page["locator"]>) {
    const box = await container.boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.move(box!.x + 50, box!.y + 80);
    await page.mouse.down();
    await page.mouse.move(box!.x + 350, box!.y + 130, { steps: 10 });
    await page.mouse.up();
}

for (const tool of tools) {
    test.describe(`${tool.slug} network contract`, () => {
        test("loading a text PDF makes no structure or markup request", async ({ page }) => {
            const requests = watchServerMarkup(page);
            const container = await openWorkspace(page, tool.slug, textPdf);
            await expect(container).toBeVisible();
            await page.waitForTimeout(2500); // any deferred analysis would have fired by now
            expect(requests.map((r) => r.url())).toEqual([]);
            await expect(page.getByText(/Selectable text detected/i)).toBeVisible();
        });

        for (const mode of ["smart", "manual"] as const) {
            test(`${mode} markup works with every /api request blocked`, async ({ page }) => {
                const attempted: string[] = [];
                await page.route("**/api/**", (route) => {
                    attempted.push(new URL(route.request().url()).pathname);
                    return route.abort("connectionrefused");
                });
                const container = await openWorkspace(page, tool.slug, textPdf);
                if (mode === "manual") await page.locator("select").first().selectOption("manual");
                await drawBox(page, container);
                await page.getByRole("button", { name: tool.save }).click();
                await page.waitForURL(`**/${tool.slug}/download**`, { timeout: 25000 });
                await expect(page.getByRole("button", { name: /Download/i })).toBeVisible();
                expect(attempted.filter((p) => SERVER_MARKUP.test(p))).toEqual([]);
            });
        }

        test("scanned PDF: no request until the user chooses cloud OCR, then exactly one submission", async ({ page }) => {
            const requests = watchServerMarkup(page);
            const container = await openWorkspace(page, tool.slug, scannedPdf);
            await page.waitForTimeout(2500);

            // The page is classified locally and the upload is disclosed before it happens.
            await expect(page.getByText(/no selectable text/i)).toBeVisible();
            await expect(page.getByText(/uploads this file to Platen Cloud/i).first()).toBeVisible();
            expect(requests.map((r) => r.url())).toEqual([]);

            // The scanned page still renders from the local canvas.
            const hasInk = await page.locator("canvas").first().evaluate((canvas: HTMLCanvasElement) => {
                const data = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data;
                for (let i = 0; i < data.length; i += 4) if (data[i] < 240 || data[i + 1] < 240 || data[i + 2] < 240) return true;
                return false;
            });
            expect(hasInk, "scanned page must render locally without a server preview").toBe(true);

            await page.getByRole("button", { name: /Recognize Text/i }).click();
            await drawBox(page, container);
            expect(requests.map((r) => r.url()), "choosing OCR and drawing must not upload").toEqual([]);

            await page.getByRole("button", { name: tool.upload }).click();
            await expect.poll(() => requests.filter((r) => r.method() === "POST").length, { timeout: 20000 }).toBeGreaterThan(0);
            await page.waitForTimeout(2000);
            const posts = requests.filter((r) => r.method() === "POST");
            expect(posts.map((r) => new URL(r.url()).pathname)).toEqual([tool.post]);
        });

        test("a Cloud route submits exactly one markup job", async ({ page }) => {
            // Low device memory makes the safety gate send the work to Cloud.
            await page.addInitScript(() => Object.defineProperty(navigator, "deviceMemory", { value: 1, configurable: true }));
            const requests = watchServerMarkup(page);
            const container = await openWorkspace(page, tool.slug, textPdf);
            await drawBox(page, container);
            await page.getByRole("button", { name: tool.save }).click();
            await expect.poll(() => requests.filter((r) => r.method() === "POST").length, { timeout: 20000 }).toBeGreaterThan(0);
            await page.waitForTimeout(3000);
            const posts = requests.filter((r) => r.method() === "POST");
            expect(posts.map((r) => new URL(r.url()).pathname)).toEqual([tool.post]);
        });
    });
}
