import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Colour pairs used by the stage 4 batch C workspaces (Edit): overlays on white paper, swatch rings, IconButton, editor chrome, both themes.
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

// Theme-independent tokens (:root block): --page-overlay, --page-paper, --dr-*.
const rootTokens: Record<string, string> = {};
for (const m of css.matchAll(/^\s*--([\w-]+):\s*(#[0-9A-Fa-f]{6});/gm)) rootTokens[m[1]] = m[2];
for (const theme of ["light", "dark"] as const) {
    const t = tokens(theme);
    const c = (name: string) => hex(t[name]);
    const bg = c("background");
    const surface = c("surface");
    const container = c("container");
    const check = (name: string, fg: Rgb, back: Rgb, min = 4.5) =>
        assert.ok(ratio(fg, back) >= min, `${theme}: ${name} is ${ratio(fg, back).toFixed(2)}:1, needs ${min}:1`);

    // Page tiles (PageThumbGrid and the Split/Delete/Rotate tiles): selection ring and state, page badges
    check("selected tile ring (primary, 3:1) on surface", c("primary"), surface, 3);
    check("idle tile border (outline-strong, 3:1) on surface", c("outline-strong"), surface, 3);
    check("tile hover border (ink, 3:1) on surface", c("ink"), surface, 3);
    check("delete tile ring (error, 3:1) on surface", c("error"), surface, 3);
    check("page badge idle (foreground) on container", c("foreground"), container);
    check("page badge selected (on-primary) on primary", c("on-primary"), c("primary"));
    check("page badge on delete tile (foreground) on error tint over surface", c("foreground"), flat(t["error-subtle"], surface));
    check("page number mono (foreground) on surface", c("foreground"), surface);
    check("thumbnail placeholder (muted) on container", c("muted"), container);
    check("focus outline (ink, 3:1) on surface", c("ink"), surface, 3);

    // In-workspace toggles and segmented controls (Crop/Redact/Compress): selected = ink fill, idle = muted on background
    check("segment selected (background on foreground)", bg, c("foreground"));
    check("segment idle (muted) on background", c("muted"), bg);
    check("segment border (outline-strong, 3:1) on background", c("outline-strong"), bg, 3);
    check("compress level selected ring (primary, 3:1) on container", c("primary"), container, 3);
    check("compress level title (foreground) on container", c("foreground"), container);
    check("compress level hint (muted) on container", c("muted"), container);

    // Status boxes: foreground text on semantic tints over surface; icon and rule at 3:1
    for (const s of ["success", "warning", "error", "info"]) {
        check(`${s} box text (foreground) on tint over surface`, c("foreground"), flat(t[`${s}-subtle`], surface));
        check(`${s} box text (foreground) on tint over background`, c("foreground"), flat(t[`${s}-subtle`], bg));
        check(`${s} box rule (3:1) on surface`, c(s), surface, 3);
    }

    // File rows and options
    check("file row name (foreground) on surface", c("foreground"), surface);
    check("file row size (muted) on surface", c("muted"), surface);
    check("clear/remove (destructive: primary) on background", c("primary"), bg);
    check("field label (muted) on surface", c("muted"), surface);
    check("field text (foreground) on surface", c("foreground"), surface);
    check("field border (outline-strong, 3:1) on surface", c("outline-strong"), surface, 3);
    check("native checkbox/radio/range accent (primary, 3:1) on surface", c("primary"), surface, 3);

    // Batch B additions: RollerBar (fill/track/edge), OCR language chips, Markdown rendered/raw tabs, receipts
    check("roller bar fill (primary, 3:1) on container track", c("primary"), container, 3);
    check("roller bar border (ink, 3:1) on surface", c("ink"), surface, 3);
    check("language chip selected (background on foreground)", bg, c("foreground"));
    check("language chip idle (muted) on surface", c("muted"), surface);
    check("active tab (background on foreground)", bg, c("foreground"));
    check("limit notice (muted) on container", c("muted"), container);
    check("limit notice icon (primary, 3:1) on container", c("primary"), container, 3);
    check("receipt text (foreground) on surface", c("foreground"), surface);
    check("code/markdown surface text (foreground) on surface", c("foreground"), surface);

    // Batch C: overlay UI that sits on the white page must read on white in BOTH themes (theme-independent tokens)
    check("page overlay edge (--page-overlay) on white paper, 3:1", hex(rootTokens["page-overlay"]), hex("#FFFFFF"), 3);
    check("page overlay ink on white paper", hex(rootTokens["page-overlay-ink"]), hex("#FFFFFF"));
    check("overlay label (page-paper on page-overlay)", hex("#FFFFFF"), hex(rootTokens["page-overlay"]));
    // Selected swatch / option rings and idle borders on UI surfaces
    check("selected swatch ring (primary, 3:1) on surface", c("primary"), surface, 3);
    check("selected swatch ink border (3:1) on surface", c("ink"), surface, 3);
    check("idle toggle border (outline-strong, 3:1) on surface", c("outline-strong"), surface, 3);
    check("position grid selected (on-primary) on primary", c("on-primary"), c("primary"));
    // Error line with icon + label
    check("error icon (error, 3:1) on surface", c("error"), surface, 3);
    check("error label (foreground) on surface", c("foreground"), surface);
    // Editor chrome keeps the Studio Darkroom surface in both themes: Darkroom ink must read on it
    check("editor toolbar text (dr-ink) on Studio dark toolbar #151920", hex(rootTokens["dr-ink"]), hex("#151920"));
    check("editor toolbar text (dr-ink) on Studio dark panel #1F1C17 (dr-surface)", hex(rootTokens["dr-ink"]), hex(rootTokens["dr-surface"]));
    check("IconButton pressed (background on foreground)", bg, c("foreground"), 3);

    // Preview frames keep a theme-independent white page (the document, not UI): edge must read against the container
    assert.ok(t["page-paper"] === undefined, "page-paper is theme independent (defined in :root, not per theme)");
}
assert.match(css, /--page-paper:\s*#FFFFFF/);

console.log("press room batch C colour pairs pass in both themes");
