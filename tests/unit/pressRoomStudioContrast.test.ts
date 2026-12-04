import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

// Stage 5a (Studio): colour pairs used by the Studio shell, panels, dialogs, legacy /studio tools and on-page overlays,
// checked in both themes, plus grep guards for the retired --studio-* / --dr-* tokens and unlayered colour rules.
// Token values are read from app/globals.css. Text 4.5:1; borders, icons, focus rings and other UI parts 3:1.

const root = join(__dirname, "..", "..");
const read = (path: string) => readFileSync(join(root, path), "utf8");
const css = read("app/globals.css");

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

function tokens(theme: "light" | "dark"): Record<string, string> {
    const block = css.match(new RegExp(`\\[data-theme="${theme}"\\]\\s*\\{([^}]*)\\}`));
    assert.ok(block, `${theme} token block exists`);
    const out: Record<string, string> = {};
    for (const m of block[1].matchAll(/--([\w-]+):\s*([^;]+);/g)) out[m[1]] = m[2].trim();
    return out;
}

const rootTokens: Record<string, string> = {};
for (const m of css.matchAll(/^\s*--([\w-]+):\s*(#[0-9A-Fa-f]{6});/gm)) rootTokens[m[1]] = m[2];
const paper = hex(rootTokens["page-paper"]);
const overlay = hex(rootTokens["page-overlay"]);
const overlayInk = hex(rootTokens["page-overlay-ink"]);

for (const theme of ["light", "dark"] as const) {
    const t = tokens(theme);
    const c = (name: string) => {
        assert.ok(t[name], `${theme}: --${name} is defined`);
        return hex(t[name]);
    };
    const check = (name: string, fg: Rgb, back: Rgb, min = 4.5) =>
        assert.ok(ratio(fg, back) >= min, `${theme}: ${name} is ${ratio(fg, back).toFixed(2)}:1, needs ${min}:1`);

    const bg = c("background");
    const surface = c("surface");
    const container = c("container");

    // Text on every Studio surface (app bar, rail, inspector, panels, dialogs, sessions ledger)
    for (const [label, back] of [["background", bg], ["surface", surface], ["container", container]] as const) {
        check(`foreground text on ${label}`, c("foreground"), back);
        check(`muted text (mono labels, counts, sizes) on ${label}`, c("muted"), back);
        check(`ink border (selected rail item, dialog edge) on ${label}`, c("ink"), back, 3);
        check(`outline-strong border (inputs, IconButton hover) on ${label}`, c("outline-strong"), back, 3);
        check(`focus ring (ink) on ${label}`, c("ink"), back, 3);
        check(`error icon on ${label}`, c("error"), back, 3);
    }
    check("eyebrow label (secondary) on background", c("secondary"), bg);
    check("warning text (expired chip) on surface", c("warning-text"), surface);
    check("rail active bar (primary) on surface", c("primary"), surface, 3);
    check("inspector tab active underline (primary) on surface", c("primary"), surface, 3);
    check("inspector tab active label (primary) on surface", c("primary"), surface);

    // Solid buttons
    check("studio-v2-primary label (on-primary) on primary", c("on-primary"), c("primary"));
    check("solid CTA label (accent-foreground) on primary-container", c("accent-foreground"), c("primary-container"));
    check("destructive tile label (accent-foreground) on primary-container", c("accent-foreground"), c("primary-container"));
    check("selected pressed tool (background) on foreground fill", bg, c("foreground"));

    // Disabled controls keep their label readable as UI text (3:1)
    check("disabled label (muted) on container", c("muted"), container, 3);
}

// On-page overlays and canvases are theme independent (the page stays white in both themes)
const pageCheck = (name: string, fg: Rgb, back: Rgb, min = 4.5) =>
    assert.ok(ratio(fg, back) >= min, `${name} is ${ratio(fg, back).toFixed(2)}:1, needs ${min}:1`);
pageCheck("overlay edge / crop handles (page-overlay) on page-paper", overlay, paper, 3);
pageCheck("overlay ink (loading/error text on the page) on page-paper", overlayInk, paper);
pageCheck("page badge (page-paper on page-overlay-ink)", paper, overlayInk);
pageCheck("crop handle fill (page-paper) against overlay edge", paper, overlay, 3);
assert.match(css, /--page-paper:\s*#FFFFFF/i, "page canvas stays white");

// ---------------------------------------------------------------------------------------------------------------------
// Grep guards
// ---------------------------------------------------------------------------------------------------------------------
function walk(dir: string, out: string[] = []): string[] {
    for (const name of readdirSync(dir)) {
        if (name === "node_modules" || name.startsWith(".")) continue;
        const full = join(dir, name);
        if (statSync(full).isDirectory()) walk(full, out);
        else if (/\.(tsx?|css|mts)$/.test(name)) out.push(full);
    }
    return out;
}
const sources = ["app", "components", "lib", "styles", "context", "hooks"]
    .filter((d) => {
        try {
            return statSync(join(root, d)).isDirectory();
        } catch {
            return false;
        }
    })
    .flatMap((d) => walk(join(root, d)));
assert.ok(sources.length > 100, "source files found");

const retired = /--(studio|dr)-[\w-]+/;
for (const file of sources) {
    const text = readFileSync(file, "utf8");
    const m = text.match(retired);
    assert.ok(!m, `${relative(root, file)} still uses the retired token ${m?.[0]}`);
}

// studioV2Tokens.css: every rule lives inside @layer components (unlayered rules beat Tailwind utilities and IconButton),
// and colours come only from tokens.
const studioCss = read("components/studio-v2/studioV2Tokens.css").replace(/\/\*[\s\S]*?\*\//g, "");
let outside = "";
let i = 0;
while (i < studioCss.length) {
    const at = studioCss.indexOf("@layer", i);
    if (at === -1) {
        outside += studioCss.slice(i);
        break;
    }
    outside += studioCss.slice(i, at);
    const open = studioCss.indexOf("{", at);
    let depth = 0;
    let j = open;
    for (; j < studioCss.length; j++) {
        if (studioCss[j] === "{") depth++;
        if (studioCss[j] === "}" && --depth === 0) break;
    }
    i = j + 1;
}
assert.ok(!/\{/.test(outside.replace(/@import[^;]*;/g, "")), "no rule in studioV2Tokens.css sits outside an @layer block");
assert.ok(!/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/.test(studioCss), "studioV2Tokens.css has no hard-coded colours");
assert.ok(!/gradient\(/.test(studioCss), "studioV2Tokens.css has no gradients");
assert.ok(!/blur\(/.test(studioCss), "studioV2Tokens.css has no blur");

// Studio components: no dark: variants (the tokens follow the theme) and no essential text under 11px
const studioFiles = sources.filter((f) => /components\/(studio|studio-v2)\/|app\/studio/.test(relative(root, f)) || f.endsWith("StudioSessions.tsx"));
assert.ok(studioFiles.length > 40, "studio files found");
for (const file of studioFiles) {
    const text = readFileSync(file, "utf8");
    const rel = relative(root, file);
    assert.ok(!/(^|[\s"'`])dark:/.test(text), `${rel} has a dark: variant`);
    const small = text.match(/text-\[(?:[0-9]|10)(?:\.\d+)?px\]|font-size:\s*(?:[0-9]|10)(?:\.\d+)?px/);
    assert.ok(!small, `${rel} has text under 11px: ${small?.[0]}`);
}

console.log("pressRoomStudioContrast: ok");
