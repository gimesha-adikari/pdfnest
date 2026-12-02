import { test, expect } from "@playwright/test";

/** /tools?category= selects a pill, falls back to "all", and keeps one canonical URL. */

const pill = (page: import("@playwright/test").Page, name: string) =>
    page.getByRole("button", { name, exact: true });

test.describe("/tools category query", () => {
    test("valid category pre-selects the pill and filters the grid", async ({ page }) => {
        await page.goto("/tools?category=convert", { waitUntil: "networkidle" });
        await expect(pill(page, "Convert")).toHaveAttribute("aria-pressed", "true");
        await expect(pill(page, "All")).toHaveAttribute("aria-pressed", "false");
        const cards = page.locator("main a[href^='/']").filter({ has: page.locator("h3") });
        const total = await cards.count();
        expect(total).toBeGreaterThan(0);
        await expect(page.getByText(/^Showing \d+ tools$/)).toContainText(String(total));
        for (const label of await cards.locator("span.font-mono").allInnerTexts()) {
            if (["convert", "create", "edit", "organize", "security", "optimize", "studio"].includes(label.trim().toLowerCase())) {
                expect(label.trim().toLowerCase()).toBe("convert");
            }
        }
    });

    for (const bad of ["nope", "", "CONVERT ", "convert&category=edit", "__proto__"]) {
        test(`invalid value ${JSON.stringify(bad)} falls back to All`, async ({ page }) => {
            await page.goto(`/tools?category=${encodeURIComponent(bad)}`, { waitUntil: "networkidle" });
            // "convert&category=edit" is encoded, so the whole string is one unknown value.
            await expect(pill(page, "All")).toHaveAttribute("aria-pressed", "true");
        });
    }

    test("clicking a pill updates the URL without scrolling; All clears it", async ({ page }) => {
        await page.goto("/tools", { waitUntil: "networkidle" });
        await expect(pill(page, "All")).toHaveAttribute("aria-pressed", "true");
        await page.evaluate(() => window.scrollTo(0, 300));
        const before = await page.evaluate(() => window.scrollY);
        await pill(page, "Security").click();
        await expect(page).toHaveURL(/\/tools\?category=security$/);
        await expect(pill(page, "Security")).toHaveAttribute("aria-pressed", "true");
        expect(Math.abs((await page.evaluate(() => window.scrollY)) - before)).toBeLessThan(40);
        await pill(page, "All").click();
        await expect(page).toHaveURL(/\/tools$/);
    });

    test("every category variant keeps /tools as its canonical URL and server HTML lists all tools", async ({ request }) => {
        for (const query of ["", "?category=convert", "?category=nope"]) {
            const response = await request.get(`/tools${query}`);
            expect(response.status()).toBe(200);
            const html = await response.text();
            expect(html).toMatch(/<link[^>]+rel="canonical"[^>]+href="https?:\/\/[^"]+\/tools"/);
            expect(html).not.toMatch(/rel="canonical"[^>]+category=/);
            expect(html).not.toMatch(/<meta[^>]+name="robots"[^>]+noindex/);
            expect(html).toContain('href="/merge-pdf"');
        }
    });

    test("sitemap lists /tools once and no category URLs", async ({ request }) => {
        const xml = await (await request.get("/sitemap.xml")).text();
        expect(xml).not.toContain("category=");
        expect((xml.match(/<loc>[^<]*\/tools<\/loc>/g) ?? []).length).toBe(1);
    });
});

test.describe("homepage links into categories", () => {
    test("each category card links to /tools?category=<slug> and the grid is gone", async ({ page }) => {
        await page.goto("/", { waitUntil: "networkidle" });
        for (const slug of ["organize", "edit", "convert", "create", "security", "optimize", "studio"]) {
            await expect(page.locator(`main a[href="/tools?category=${slug}"]`).first()).toBeVisible();
        }
        await expect(page.getByText("Search & Filter All Utilities")).toHaveCount(0);
        await expect(page.getByRole("link", { name: /Browse all \d+ tools/ })).toBeVisible();
        await expect(page.locator('main a[href="/merge-pdf"]').first()).toBeVisible();
    });
});
