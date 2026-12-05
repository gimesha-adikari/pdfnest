import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// AA for every colour pair the Press Room primitives and chrome actually use (components/ui/*, Header, Footer, MobileNav),
// in both themes. Token values are read from app/globals.css, so a token change that breaks a primitive fails here.
// Text: 4.5:1. Non-text UI (borders of controls, focus ring, status icons): 3:1. See also analyzerContrast.test.ts.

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
const flat = (v: string, backdrop: Rgb): Rgb => {
    if (!v.startsWith("rgba")) return hex(v);
    const m = v.match(/rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/)!;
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

    // Button
    check("primary button label (on-primary on primary)", c("on-primary"), c("primary"));
    check("primary button ink border on background (edge, 3:1)", c("ink"), bg, 3);
    check("secondary button label on background", c("foreground"), bg);
    check("secondary button label on surface", c("foreground"), surface);
    check("secondary hover (foreground on container)", c("foreground"), container);
    check("ghost button (muted on background)", c("muted"), bg);
    check("ghost hover (foreground on container)", c("foreground"), container);
    check("destructive (primary on background)", c("primary"), bg);
    check("destructive hover (primary on surface)", c("primary"), surface);
    check("link button (primary on background)", c("primary"), bg);
    check("link button (primary on surface)", c("primary"), surface);
    check("disabled button (muted on container)", c("muted"), container);
    check("loading label (on-primary on primary)", c("on-primary"), c("primary"));

    // Badge
    for (const status of ["success", "warning", "error", "info"]) {
        for (const [name, back] of [["surface", surface], ["background", bg]] as const) {
            check(`${status} badge text (foreground) on its tint over ${name}`, c("foreground"), flat(t[`${status}-subtle`], back));
            check(`${status} badge border/icon (3:1) on ${name}`, c(status), back, 3);
        }
    }
    check("neutral badge (muted on container)", c("muted"), container);
    check("code badge (muted on surface)", c("muted"), surface);
    check("accent badge (primary on surface)", c("primary"), surface);
    check("NEW marker (on-primary on primary)", c("on-primary"), c("primary"));
    for (const tone of ["primary", "success", "info"]) check(`stamp ${tone} text on background`, c(tone), bg);
    check("stamp warning text (foreground) on background", c("foreground"), bg);
    check("stamp warning border (3:1) on background", c("warning"), bg, 3);

    // Card, margin note, tool card
    for (const name of ["foreground", "muted", "primary"]) check(`card ${name} on surface`, c(name), surface);
    check("margin-note rule (primary, 3:1) on surface", c("primary"), surface, 3);

    // Tabs
    check("inactive tab label (muted on container)", c("muted"), container);
    check("inactive tab hover (foreground on container)", c("foreground"), container);
    check("active tab label (foreground on surface)", c("foreground"), surface);
    check("active tab ink border (3:1) on background", c("ink"), bg, 3);

    // Fields
    check("field text (foreground on surface)", c("foreground"), surface);
    check("field placeholder (muted on surface)", c("muted"), surface);
    check("field label / hint on background", c("muted"), bg);
    check("field border at rest (--outline-strong, 3:1) on surface", c("outline-strong"), surface, 3);
    check("field border at rest (--outline-strong, 3:1) on background", c("outline-strong"), bg, 3);
    check("field focus/hover border (ink, 3:1) on surface", c("ink"), surface, 3);
    check("field focus ring (3:1) on background", c("focus-ring"), bg, 3);
    check("field focus ring (3:1) on surface", c("focus-ring"), surface, 3);
    check("field error text (primary) on background", c("primary"), bg);
    check("field error text (primary) on surface", c("primary"), surface);
    check("field error border (primary, 3:1) on surface", c("primary"), surface, 3);
    check("disabled field text (muted on container)", c("muted"), container);
    check("checkbox tick (on-primary on primary)", c("on-primary"), c("primary"));
    check("checkbox border (3:1) on surface", c("outline-strong"), surface, 3);
    check("switch off border (3:1) on background", c("outline-strong"), bg, 3);
    check("switch on track (primary, 3:1) on background", c("primary"), bg, 3);
    check("switch knob border (ink, 3:1) on surface", c("ink"), surface, 3);
    check("radio dot (primary, 3:1) on surface", c("primary"), surface, 3);

    // Masthead and colophon
    check("nav idle (muted on header background)", c("muted"), bg);
    check("nav active / underline (primary on header background)", c("primary"), bg);
    check("masthead strap left (muted)", c("muted"), bg);
    check("masthead strap right (secondary)", c("secondary"), bg);
    check("mega menu link (foreground on surface)", c("foreground"), surface);
    check("account chip avatar (on-primary on primary)", c("on-primary"), c("primary"));
    check("footer link (muted on background)", c("muted"), bg);
    check("footer hover (foreground on background)", c("foreground"), bg);
    check("footer 'Browse all tools' (primary on background)", c("primary"), bg);
    check("mobile bar item (muted on surface)", c("muted"), surface);
    check("mobile bar active item (primary on surface)", c("primary"), surface);

    // Stamp shadow: the ink border carries the edge in both themes; the offset shadow is strong in Paper (3:1) and
    // the derived lighter #5A5348 in Darkroom (owner decision, stage 3; the spec's #0A0907 was 1.07:1, 2.2:1 floor).
    check("stamp shadow on background", c("shadow-ink") ?? hex("#000000"), bg, theme === "light" ? 3 : 2.2);
}

console.log("press room primitive colour pairs pass in both themes");
