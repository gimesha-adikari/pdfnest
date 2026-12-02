import { test, expect, type Page } from "@playwright/test";
import { authenticateProUser } from "./helpers/auth";

/**
 * Exactly one <main> per route, the skip link targets it, and the command palette
 * is mounted once. Public routes need no login; dashboard and /studio-v2 do.
 */

const PUBLIC_ROUTES = [
    "/",
    "/tools",
    "/merge-pdf",
    "/compress-pdf",
    "/pdf-to-text",
    "/repository-analyzer",
    "/about",
    "/login",
    "/register",
    "/forgot-password",
    "/reset-password",
    "/contact",
    "/privacy",
    "/terms",
];

const AUTH_ROUTES = ["/dashboard", "/studio-v2"];

async function mainCounts(page: Page) {
    return page.evaluate(() => ({
        main: document.querySelectorAll("main").length,
        nestedMain: document.querySelectorAll("main main").length,
    }));
}

test.describe("one <main> per route (public)", () => {
    for (const route of PUBLIC_ROUTES) {
        test(route, async ({ page }) => {
            await page.goto(route, { waitUntil: "networkidle" });
            expect(await mainCounts(page)).toEqual({ main: 1, nestedMain: 0 });
        });
    }

    test("tool workspace page (after upload) has one <main>", async ({ page }) => {
        await page.goto("/compress-pdf", { waitUntil: "networkidle" });
        await page.locator('input[type="file"]').first().setInputFiles("tests/fixtures/sample.pdf");
        await expect(page).toHaveURL(/\/compress-pdf\/workspace/, { timeout: 20_000 });
        await expect(page.locator("main")).toHaveCount(1);
        expect(await mainCounts(page)).toEqual({ main: 1, nestedMain: 0 });
    });
});

test.describe("one <main> per route (signed in)", () => {
    test.beforeEach(async ({ page }) => {
        await authenticateProUser(page);
    });

    for (const route of AUTH_ROUTES) {
        test(route, async ({ page }) => {
            await page.goto(route, { waitUntil: "networkidle" });
            await expect(page).toHaveURL(new RegExp(route));
            await expect(page.locator("main").first()).toBeVisible({ timeout: 15_000 });
            expect(await mainCounts(page)).toEqual({ main: 1, nestedMain: 0 });
        });
    }
});

test.describe("skip link targets the single <main>", () => {
    for (const route of ["/tools", "/merge-pdf", "/login"]) {
        test(route, async ({ page }) => {
            await page.goto(route, { waitUntil: "networkidle" });
            await page.keyboard.press("Tab");
            await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
            await page.keyboard.press("Enter");
            await expect(page.locator("main")).toBeFocused();
        });
    }
});

const paletteInput = (page: Page) => page.getByPlaceholder("Search commands, tools, actions...");
const paletteDialog = (page: Page) => page.getByRole("dialog", { name: "Command palette" });

test.describe("command palette is a single instance", () => {
    test("desktop: Ctrl+K opens one palette, Escape closes it and returns focus", async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 800 });
        await page.goto("/tools", { waitUntil: "networkidle" });

        // Focus something so there is an element to return to.
        const skip = page.getByRole("link", { name: "Skip to content" });
        await page.keyboard.press("Tab");
        await expect(skip).toBeFocused();

        await page.keyboard.press("Control+k");
        await expect(paletteDialog(page)).toHaveCount(1);
        await expect(paletteInput(page)).toHaveCount(1);
        await expect(paletteInput(page)).toBeFocused();

        await page.keyboard.press("Escape");
        await expect(paletteDialog(page)).toHaveCount(0);
        await expect(skip).toBeFocused();

        // Toggle again to make sure a second open still yields one instance.
        await page.keyboard.press("Control+k");
        await expect(paletteDialog(page)).toHaveCount(1);
        await page.keyboard.press("Control+k");
        await expect(paletteDialog(page)).toHaveCount(0);
    });

    test("mobile: Search button opens one palette; Escape closes it and focus returns", async ({ page }) => {
        await page.setViewportSize({ width: 375, height: 812 });
        await page.goto("/tools", { waitUntil: "networkidle" });

        const search = page.getByRole("navigation", { name: "Primary" }).getByRole("button", { name: "Search" });
        await search.focus();
        await search.click();
        await expect(paletteDialog(page)).toHaveCount(1);
        await expect(paletteInput(page)).toHaveCount(1);
        await expect(paletteInput(page)).toBeFocused();

        await page.keyboard.press("Escape");
        await expect(paletteDialog(page)).toHaveCount(0);
        await expect(search).toBeFocused();

        // Ctrl+K also works on mobile viewports with a keyboard and stays single.
        await page.keyboard.press("Control+k");
        await expect(paletteDialog(page)).toHaveCount(1);
        await page.keyboard.press("Escape");
        await expect(paletteDialog(page)).toHaveCount(0);
    });

    test("only one CommandSystem listener: a tap on Search never creates two palettes", async ({ page }) => {
        await page.setViewportSize({ width: 375, height: 812 });
        await page.goto("/", { waitUntil: "networkidle" });
        const search = page.getByRole("navigation", { name: "Primary" }).getByRole("button", { name: "Search" });
        await search.click();
        await expect(paletteInput(page)).toHaveCount(1);
    });
});
