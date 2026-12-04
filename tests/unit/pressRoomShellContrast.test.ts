import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Colour pairs introduced by the stage 3 shell restyle (home, tools directory, tool shell, Roller, Receipt, toasts), both themes.
// Token values are read from app/globals.css. Text 4.5:1 (large text and UI/non-text 3:1). Extends pressRoomPrimitivesContrast.test.ts.

const css = readFileSync(join(__dirname, "..", "..", "app/globals.css"), "utf8");

type Rgb = [number, number, number];
const hex = (h: string): Rgb => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as Rgb;
const lum = ([r, g, b]: Rgb) => {
    const f = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const ratio = (a: Rgb, b: Rgb) => {
    const [x, y] = [lum(a), lum(b)];
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
const over = (fg: Rgb, a: number, bg: Rgb): Rgb => fg.map((c, i) => c * a + bg[i] * (1 - a)) as Rgb;

function tokens(theme: "light" | "dark"): Record<string, string> {
    const block = css.match(new RegExp(`\\[data-theme="${theme}"\\]\\s*\\{([^}]*)\\}`));
    assert.ok(block, `${theme} token block exists`);
    const out: Record<string, string> = {};
    for (const m of block[1].matchAll(/--([\w-]+):\s*([^;]+);/g)) out[m[1]] = m[2].trim();
    return out;
}
const flat = (value: string, backdrop: Rgb): Rgb => {
    if (!value.startsWith("rgba")) return hex(value);
    const m = value.match(/rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/)!;
    return over([Number(m[1]), Number(m[2]), Number(m[3])], Number(m[4]), backdrop);
};

for (const theme of ["light", "dark"] as const) {
    const t = tokens(theme);
    const c = (name: string) => hex(t[name]);
    const bg = c("background");
    const surface = c("surface");
    const container = c("container");
    const check = (name: string, fg: Rgb, back: Rgb, min = 4.5) =>
        assert.ok(ratio(fg, back) >= min, `${theme}: ${name} is ${ratio(fg, back).toFixed(2)}:1, needs ${min}:1`);

    // Home: ledger stats (numbers are large text: 44px), mono labels, FREE stamp, hero on surface
    check("stat number (foreground) on background", c("foreground"), bg);
    check("stat number $0 (primary, large) on background", c("primary"), bg, 3);
    check("stat number $0 (primary) on background at body contrast", c("primary"), bg);
    check("stat number limit (secondary, large) on background", c("secondary"), bg, 3);
    check("stat / mono label (muted) on background", c("muted"), bg);
    check("mono label (muted) on surface", c("muted"), surface);
    check("hero headline accent (primary) on surface", c("primary"), surface);
    check("hero lede (muted) on surface", c("muted"), surface);
    check("FREE stamp text (primary) on background", c("primary"), bg);
    check("FREE stamp border (3:1) on surface", c("primary"), surface, 3);
    check("section link 'VIEW ALL N' (primary) on background", c("primary"), bg);
    check("card footer 'OPEN' (primary) on surface", c("primary"), surface);
    check("card code / category (muted) on surface", c("muted"), surface);
    check("card title (foreground) on surface", c("foreground"), surface);
    check("category count (muted) on surface", c("muted"), surface);
    check("WORKSPACE badge (muted) on container", c("muted"), container);
    check("NEW badge (primary) on surface", c("primary"), surface);

    // ONE category icon rule: every --cat-* as an icon (3:1) on surface; tab rule 3:1 on container and background
    for (const cat of ["organize", "edit", "convert", "create", "security", "optimize", "studio"]) {
        check(`category icon --cat-${cat} on surface`, c(`cat-${cat}`), surface, 3);
        check(`index tab rule --cat-${cat} on container`, c(`cat-${cat}`), container, 3);
        check(`index tab rule --cat-${cat} on background`, c(`cat-${cat}`), bg, 3);
    }
    check("active tab label (foreground) on surface", c("foreground"), surface);
    check("inactive tab label (muted) on container", c("muted"), container);
    check("active tab ink rule (3:1) on background", c("ink"), bg, 3);
    check("directory eyebrow (secondary) on background", c("secondary"), bg);
    check("directory search border (outline-strong at hover is ink) 3:1", c("ink"), surface, 3);
    check("empty state dashed border (outline-strong, 3:1) on surface", c("outline-strong"), surface, 3);
    check("results line (muted) on background", c("muted"), bg);

    // Platen bed
    check("bed frame and crop marks (ink, 3:1) on surface", c("ink"), surface, 3);
    check("bed corner label left (secondary) on surface", c("secondary"), surface);
    check("bed corner label right (muted) on surface", c("muted"), surface);
    check("registration target (primary, 3:1) on surface", c("primary"), surface, 3);
    check("bed inner idle dashed border (outline-strong, 3:1) on background", c("outline-strong"), bg, 3);
    check("bed drag-over border (primary, 3:1) on container", c("primary"), container, 3);
    check("bed error border (error, 3:1) on background", c("error"), bg, 3);
    check("bed prompt (foreground) on background", c("foreground"), bg);
    check("bed hint (muted) on background", c("muted"), bg);
    check("bed icon (primary, 3:1) on surface", c("primary"), surface, 3);
    check("select stamp label (on-primary) on primary", c("on-primary"), c("primary"));
    check("error line (foreground) on surface", c("foreground"), surface);
    check("error icon (error, 3:1) on surface", c("error"), surface, 3);
    check("warning note (foreground) on surface", c("foreground"), surface);
    check("warning note rule (warning, 3:1) on surface", c("warning"), surface, 3);

    // File row, mode selector, margin notes
    check("file name (foreground) on surface", c("foreground"), surface);
    check("file size (muted) on surface", c("muted"), surface);
    check("PDF code cell (foreground) on container", c("foreground"), container);
    check("mode segment selected (background on foreground)", bg, c("foreground"));
    check("mode segment idle (muted) on background", c("muted"), bg);
    check("mode segment hover (foreground) on container", c("foreground"), container);
    check("mode track border (outline-strong, 3:1) on surface", c("outline-strong"), surface, 3);
    check("mode status chip (foreground) on container", c("foreground"), container);
    check("note title (foreground) on surface", c("foreground"), surface);
    check("note body (muted) on surface", c("muted"), surface);
    check("note link (primary) on surface", c("primary"), surface);
    check("note rule (primary, 3:1) on surface", c("primary"), surface, 3);

    // Roller
    check("roller fill (primary, 3:1) on container track", c("primary"), container, 3);
    check("roller track border (ink, 3:1) on background", c("ink"), bg, 3);
    // The 2px ink leading edge and the 15% hatch are decoration (ink on the Darkroom primary is only 2.3:1); the fill edge is
    // already defined by primary vs container (above) and the ink track border.
    check("roller label (foreground) on surface", c("foreground"), surface);
    check("roller detail (muted) on surface", c("muted"), surface);
    check("progress status line (foreground) on surface", c("foreground"), surface);

    // Receipt
    check("receipt value (foreground) on surface", c("foreground"), surface);
    check("receipt label (muted) on surface", c("muted"), surface);
    check("receipt done stamp text (success) on background", c("success"), bg);
    check("receipt done stamp border (success, 3:1) on surface", c("success"), surface, 3);
    // Perforation, dotted leaders and the fold are decoration (outline, ~1.4:1) and carry no information.
    check("receipt Download (on-primary) on primary", c("on-primary"), c("primary"));

    // Toasts: text on surface, status colour only as icon / rule (3:1)
    check("toast message (foreground) on surface", c("foreground"), surface);
    check("toast detail and countdown (muted) on surface", c("muted"), surface);
    check("toast border (ink, 3:1) on background", c("ink"), bg, 3);
    for (const status of ["success", "warning", "error", "info"]) {
        check(`toast ${status} icon and rule (3:1) on surface`, c(status), surface, 3);
        check(`toast ${status} label (foreground) on surface`, c("foreground"), flat(t[`${status}-subtle`], surface));
    }
    check("toast dismiss (muted) on surface", c("muted"), surface);
    check("toast dismiss hover (foreground) on container", c("foreground"), container);

    // Stamp shadow floor (owner decision, stage 3): derived #5A5348 in Darkroom
    check("stamp shadow on background", c("shadow-ink"), bg, theme === "light" ? 3 : 2.2);
}

console.log("press room shell colour pairs pass in both themes");
