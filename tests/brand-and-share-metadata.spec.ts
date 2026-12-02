import { test, expect, type Page } from "@playwright/test";

/**
 * Share metadata and brand text. No login: these pages render from the
 * bundled catalog, so the head is checked as the browser receives it.
 */

const PAGES = ["/", "/merge-pdf", "/pdf-to-word"];

async function meta(page: Page, selector: string) {
    return page.locator(`head meta[${selector}]`).first().getAttribute("content");
}

for (const path of PAGES) {
    test(`share metadata is complete on ${path}`, async ({ page, request, baseURL }) => {
        await page.goto(path, { waitUntil: "domcontentloaded" });

        await expect(page).toHaveTitle(/Platen PDF/);
        expect(await meta(page, 'property="og:title"')).toBeTruthy();
        expect((await meta(page, 'property="og:description"')) ?? "").not.toHaveLength(0);
        expect(await meta(page, 'property="og:site_name"')).toBe("Platen PDF");
        expect(await meta(page, 'property="og:type"')).toBe("website");
        expect(await meta(page, 'name="twitter:card"')).toBe("summary_large_image");
        expect(await meta(page, 'name="twitter:title"')).toBeTruthy();

        const canonical = await page.locator('head link[rel="canonical"]').first().getAttribute("href");
        expect(canonical).toMatch(/^https?:\/\//);
        expect(new URL(canonical!).pathname.replace(/\/$/, "")).toBe(path === "/" ? "" : path);

        for (const selector of ['property="og:image"', 'name="twitter:image"']) {
            const image = await meta(page, selector);
            expect(image, selector).toMatch(/^https?:\/\//);
            // The image is served by the app under test; production hosts in
            // metadataBase must not make this depend on the live site.
            const local = new URL(new URL(image!).pathname + new URL(image!).search, baseURL);
            const response = await request.get(local.toString());
            expect(response.status(), image!).toBe(200);
            expect(response.headers()["content-type"]).toMatch(/^image\//);
        }
    });
}

test("tool share metadata does not claim browser-only processing for a server-side tool", async ({ page }) => {
    await page.goto("/pdf-to-word", { waitUntil: "domcontentloaded" });
    for (const selector of ['name="description"', 'property="og:description"', 'name="twitter:description"']) {
        expect((await meta(page, selector)) ?? "").not.toMatch(/in your browser/i);
    }
});

test("web app manifest uses the Platen PDF name", async ({ request }) => {
    const manifest = await (await request.get("/manifest.json")).json();
    expect(manifest.name).toBe("Platen PDF");
    expect(manifest.short_name).toBe("Platen PDF");
});

const OLD_LABELS = /CORE v2\.0|Platen Engine/i;

test.describe("old brand labels are gone", () => {
    test("desktop header and footer", async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 800 });
        await page.goto("/", { waitUntil: "networkidle" });
        expect(await page.locator("header").first().innerText()).not.toMatch(OLD_LABELS);
        const footer = page.locator("footer").first();
        await footer.scrollIntoViewIfNeeded();
        const text = await footer.innerText();
        expect(text).not.toMatch(OLD_LABELS);
        expect(text).toContain(`© ${new Date().getFullYear()} Platen PDF`);
    });

    test("mobile drawer", async ({ page }) => {
        await page.setViewportSize({ width: 375, height: 812 });
        await page.goto("/", { waitUntil: "networkidle" });
        await page.getByRole("navigation", { name: "Primary" }).getByRole("button", { name: "Menu" }).click();
        const dialog = page.getByRole("dialog");
        await expect(dialog).toBeVisible();
        expect(await dialog.innerText()).not.toMatch(OLD_LABELS);
        await expect(page.locator("body")).not.toContainText(/PLATEN_CORE/);
    });
});
