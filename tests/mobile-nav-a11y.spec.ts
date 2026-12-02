import { test, expect, type Page } from "@playwright/test";

/**
 * Mobile navigation accessibility and mobile input sizing.
 * No login and no backend required: pages fall back to the bundled catalog.
 */

const MOBILE = { width: 375, height: 812 };
const INPUT_PAGES = ["/", "/tools", "/merge-pdf", "/login", "/register", "/contact", "/about"];

async function openMobilePage(page: Page, url: string) {
    await page.goto(url, { waitUntil: "networkidle" });
}

const primaryNav = (page: Page) => page.getByRole("navigation", { name: "Primary" });
const menuButton = (page: Page) => primaryNav(page).getByRole("button", { name: "Menu" });

test.describe("mobile drawer (375x812)", () => {
    test.use({ viewport: MOBILE });

    test("bottom bar is a labelled nav with aria-current on the active link", async ({ page }) => {
        await openMobilePage(page, "/");
        const nav = primaryNav(page);
        await expect(nav).toBeVisible();
        await expect(nav.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
        await expect(nav.getByRole("link", { name: "Tools" })).not.toHaveAttribute("aria-current", "page");

        await openMobilePage(page, "/tools");
        await expect(primaryNav(page).getByRole("link", { name: "Tools" })).toHaveAttribute("aria-current", "page");
        await expect(primaryNav(page).getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current", "page");
    });

    test("drawer opens and closes with the Menu button; focus returns to it", async ({ page }) => {
        await openMobilePage(page, "/");
        await menuButton(page).click();

        const dialog = page.getByRole("dialog", { name: "PLATEN" });
        await expect(dialog).toBeVisible();
        await expect(dialog).toHaveAttribute("aria-modal", "true");
        const labelledBy = await dialog.getAttribute("aria-labelledby");
        expect(labelledBy).toBeTruthy();
        await expect(page.locator(`#${labelledBy}`)).toHaveText("PLATEN");

        const close = dialog.getByRole("button", { name: "Close menu" });
        await expect(close).toBeFocused();
        await close.click();

        await expect(dialog).toBeHidden();
        await expect(menuButton(page)).toBeFocused();
    });

    test("Escape closes the drawer and returns focus to the Menu button", async ({ page }) => {
        await openMobilePage(page, "/");
        await menuButton(page).click();
        const dialog = page.getByRole("dialog", { name: "PLATEN" });
        await expect(dialog).toBeVisible();

        await page.keyboard.press("Escape");
        await expect(dialog).toBeHidden();
        await expect(menuButton(page)).toBeFocused();
    });

    test("Escape with the drawer closed does not move focus", async ({ page }) => {
        await openMobilePage(page, "/");
        await page.getByRole("link", { name: "Skip to content" }).focus();
        await page.keyboard.press("Escape");
        await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
    });

    test("Tab and Shift+Tab stay inside the open drawer", async ({ page }) => {
        await openMobilePage(page, "/");
        await menuButton(page).click();
        const dialog = page.getByRole("dialog", { name: "PLATEN" });
        await expect(dialog).toBeVisible();

        const insideDialog = () => page.evaluate(() => {
            const dialogEl = document.querySelector('[role="dialog"]');
            return !!dialogEl && !!document.activeElement && dialogEl.contains(document.activeElement);
        });

        for (let i = 0; i < 12; i += 1) {
            await page.keyboard.press("Tab");
            expect(await insideDialog()).toBe(true);
        }
        for (let i = 0; i < 6; i += 1) {
            await page.keyboard.press("Shift+Tab");
            expect(await insideDialog()).toBe(true);
        }
    });

    test("drawer transitions are disabled under prefers-reduced-motion", async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await openMobilePage(page, "/");
        await menuButton(page).click();
        const dialog = page.getByRole("dialog", { name: "PLATEN" });
        await expect(dialog).toBeVisible();
        // motion-reduce:transition-none sets transition-property to none.
        const properties = await dialog.evaluate((el) => [
            getComputedStyle(el).transitionProperty,
            getComputedStyle(el.parentElement as HTMLElement).transitionProperty,
        ]);
        expect(properties).toEqual(["none", "none"]);
    });

    test("with motion allowed the drawer still animates", async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "no-preference" });
        await openMobilePage(page, "/");
        await menuButton(page).click();
        const dialog = page.getByRole("dialog", { name: "PLATEN" });
        await expect(dialog).toBeVisible();
        expect(await dialog.evaluate((el) => getComputedStyle(el).transitionProperty)).not.toBe("none");
    });

    test("no edge-swipe capture zones sit at the screen edges", async ({ page }) => {
        await openMobilePage(page, "/");
        const hit = await page.evaluate(() => {
            const left = document.elementFromPoint(4, 400);
            const right = document.elementFromPoint(window.innerWidth - 4, 400);
            const isZone = (el: Element | null) => {
                if (!el) return false;
                const cs = getComputedStyle(el);
                return cs.position === "fixed" && el.getBoundingClientRect().width <= 24 && el.getBoundingClientRect().height >= window.innerHeight - 1;
            };
            return { left: isZone(left), right: isZone(right) };
        });
        expect(hit).toEqual({ left: false, right: false });
    });

    for (const url of ["/tools", "/merge-pdf", "/about", "/login"]) {
        test(`bottom bar does not cover the last content on ${url}`, async ({ page }) => {
            await openMobilePage(page, url);
            await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
            await page.waitForTimeout(300);
            const { navTop, lowest } = await page.evaluate(() => {
                const nav = document.querySelector('nav[aria-label="Primary"]') as HTMLElement;
                const footer = document.querySelector("footer") as HTMLElement;
                const items = Array.from(footer.querySelectorAll("a, p, span, li, button"));
                let lowestBottom = 0;
                for (const el of items) {
                    const rect = el.getBoundingClientRect();
                    if (rect.width && rect.height && rect.bottom <= window.innerHeight + 1) {
                        lowestBottom = Math.max(lowestBottom, rect.bottom);
                    }
                }
                return { navTop: nav.getBoundingClientRect().top, lowest: lowestBottom };
            });
            expect(lowest).toBeGreaterThan(0);
            expect(lowest).toBeLessThanOrEqual(navTop);
        });
    }
});

test.describe("skip link", () => {
    test.use({ viewport: MOBILE });

    test("is the first focusable element, becomes visible on focus and moves focus to main content", async ({ page }) => {
        await openMobilePage(page, "/about");
        const skip = page.getByRole("link", { name: "Skip to content" });

        await page.keyboard.press("Tab");
        await expect(skip).toBeFocused();
        const box = await skip.boundingBox();
        expect(box?.width ?? 0).toBeGreaterThan(20);
        expect(box?.height ?? 0).toBeGreaterThan(10);

        await page.keyboard.press("Enter");
        await expect(page.locator("main")).toBeFocused();
    });
});

test.describe("text inputs are at least 16px below md (375x812)", () => {
    test.use({ viewport: MOBILE });

    for (const url of INPUT_PAGES) {
        test(`${url}`, async ({ page }) => {
            await openMobilePage(page, url);
            // Open the command palette so its input is measured too.
            await primaryNav(page).getByRole("button", { name: "Search" }).click();
            await expect(page.getByPlaceholder("Search commands, tools, actions...").first()).toBeVisible();

            const small = await page.evaluate(() => {
                const skipTypes = new Set(["checkbox", "radio", "range", "color", "file", "hidden", "button", "submit", "reset", "image"]);
                return Array.from(document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>("input, textarea, select"))
                    .filter((el) => !(el instanceof HTMLInputElement && skipTypes.has(el.type)))
                    .map((el) => ({ desc: `${el.tagName.toLowerCase()} ph="${(el as HTMLInputElement).placeholder ?? ""}" id=${el.id}`, size: parseFloat(getComputedStyle(el).fontSize) }))
                    .filter((item) => item.size < 16);
            });
            expect(small).toEqual([]);
        });
    }
});

test.describe("desktop inputs keep their size from md up (1280x800)", () => {
    test.use({ viewport: { width: 1280, height: 800 } });

    test("header search stays at its original 12px", async ({ page }) => {
        await openMobilePage(page, "/tools");
        const size = await page.getByPlaceholder("Search tools...").first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
        expect(size).toBe(12);
    });
});
