import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Guards the Press Room colour tokens (WCAG 2.x: 4.5:1 for text, 3:1 for non-text UI) in both themes, plus the colour
// pairs used by the Repository Analyzer result UI. Token values are read from app/globals.css, so a token change that
// breaks an allowed pair fails here. The allowed / forbidden pair list lives in the comment block at the top of globals.css.

const root = join(__dirname, "..", "..");
const css = readFileSync(join(root, "app/globals.css"), "utf8");
const read = (f: string) => readFileSync(join(root, f), "utf8");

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
const alphaOf = (v: string) => Number(v.match(/rgba\([^)]*,\s*([\d.]+)\)/)![1]);
const rgbOf = (v: string): Rgb => (v.startsWith("#") ? hex(v) : (v.match(/rgba\((\d+),\s*(\d+),\s*(\d+)/)!.slice(1, 4).map(Number) as Rgb));
/** Resolve a colour token (hex or rgba) over a backdrop colour. */
const flat = (v: string, backdrop: Rgb): Rgb => (v.startsWith("rgba") ? over(rgbOf(v), alphaOf(v), backdrop) : hex(v));

// Spec values (docs/design/press-room-spec.md §2): Paper (light) and Darkroom (dark).
const palette = {
    light: { background: "#F3EFE6", surface: "#FBF9F4", container: "#EAE4D7", foreground: "#1C1A16", muted: "#6B6458", outline: "#D9D2C3", primary: "#C8361D", secondary: "#1F6F8B" },
    dark: { background: "#15130F", surface: "#1F1C17", container: "#28241E", foreground: "#EDE6D6", muted: "#9C9384", outline: "#3A352C", primary: "#FF6A4D", secondary: "#4BA3C3" },
} as const;

// Tailwind palette values for the analyzer's semantic chips: [text light, text dark, tint base].
const chips: Record<string, [string, string, string]> = {
    emerald: ["#047857", "#6ee7b7", "#10b981"],
    amber: ["#92400e", "#fcd34d", "#f59e0b"],
    rose: ["#be123c", "#fda4af", "#f43f5e"],
    red: ["#b91c1c", "#fca5a5", "#ef4444"],
    blue: ["#1d4ed8", "#93c5fd", "#3b82f6"],
};

const WHITE: Rgb = [255, 255, 255];
const TEXT = 4.5;
const NON_TEXT = 3;

for (const theme of ["light", "dark"] as const) {
    const t = tokens(theme);
    const tok = (name: string) => {
        assert.ok(t[name], `${theme}: --${name} is defined`);
        return t[name];
    };
    const c = (name: string) => hex(tok(name));
    const check = (name: string, fg: Rgb, bg: Rgb, min = TEXT) =>
        assert.ok(ratio(fg, bg) >= min, `${theme}: ${name} is ${ratio(fg, bg).toFixed(2)}:1, needs ${min}:1`);

    const bg = c("background");
    const surface = c("surface");
    const container = c("container");
    const tintOnSurface = flat(tok("accent-subtle"), surface);
    const tintOnBg = flat(tok("accent-subtle"), bg);

    // --- Paper / Darkroom values come from the spec --------------------------------------------------------------
    const p = palette[theme];
    for (const [name, value] of Object.entries(p)) {
        assert.equal(tok(name).toLowerCase(), value.toLowerCase(), `${theme}: --${name} matches the spec`);
    }
    // Legacy names stay defined and keep resolving to the new values.
    assert.equal(tok("surface-card"), tok("surface"));
    assert.equal(tok("surface-elevated"), tok("surface"));
    assert.equal(tok("card"), tok("surface"));
    assert.equal(tok("surface-hover"), tok("container"));
    assert.equal(tok("surface-secondary"), tok("container"));
    assert.equal(tok("muted-foreground"), tok("muted"));
    assert.equal(tok("border"), tok("outline"));
    assert.equal(tok("primary-foreground"), tok("on-primary"));
    for (const legacy of ["accent", "accent-hover", "accent-foreground", "accent-muted", "accent-subtle", "primary-container", "terminal-bg", "terminal-foreground", "terminal-border", "ring", "header-bg"]) tok(legacy);

    // --- Allowed text pairs (4.5:1) ------------------------------------------------------------------------------
    for (const name of ["background", "surface", "container"]) check(`--foreground on --${name}`, c("foreground"), c(name));
    for (const name of ["background", "surface", "container"]) check(`--muted on --${name}`, c("muted"), c(name));
    check("--foreground on --accent-subtle (over surface)", c("foreground"), tintOnSurface);
    check("--foreground on --accent-subtle (over background)", c("foreground"), tintOnBg);
    check("--muted on --accent-subtle (over surface)", c("muted"), tintOnSurface);
    check("--muted on --accent-subtle (over background)", c("muted"), tintOnBg);
    check("--primary on --background", c("primary"), bg);
    check("--primary on --surface", c("primary"), surface);
    check("--primary on --accent-subtle (over surface)", c("primary"), tintOnSurface);
    check("--secondary on --background", c("secondary"), bg);
    check("--secondary on --surface", c("secondary"), surface);
    check("--on-primary on --primary", c("on-primary"), c("primary"));
    check("--secondary-foreground on --secondary", c("secondary-foreground"), c("secondary"));
    check("--accent-foreground on --accent", c("accent-foreground"), c("accent"));
    check("--accent-foreground on --accent-hover", c("accent-foreground"), c("accent-hover"));
    check("white on --accent (components hard-code text-white)", WHITE, c("accent"));
    check("white on --accent-hover", WHITE, c("accent-hover"));
    check("white on --primary-container", WHITE, c("primary-container"));
    check("--terminal-foreground on --terminal-bg", c("terminal-foreground"), c("terminal-bg"));
    for (const name of ["muted-foreground"]) {
        assert.ok(ratio(c(name), c("foreground")) >= 1.5, `${theme}: --${name} stays visibly softer than --foreground`);
    }

    // --- Forbidden pairs: documented in globals.css as failing, so keep the documentation honest -----------------
    if (theme === "light") {
        assert.ok(ratio(c("primary"), container) < TEXT, "light: --primary on --container is documented as forbidden (4.14:1)");
        assert.ok(ratio(c("secondary"), container) < TEXT, "light: --secondary on --container is documented as forbidden (4.47:1)");
    }
    assert.ok(ratio(c("primary"), c("accent")) < 2, `${theme}: --primary on --accent is not a text pair`);

    // --- Non-text (3:1) ------------------------------------------------------------------------------------------
    for (const name of ["background", "surface"]) check(`--outline-strong (field border) on --${name}`, c("outline-strong"), c(name), NON_TEXT);
    check("--outline-strong on --container", c("outline-strong"), container, NON_TEXT);
    assert.ok(ratio(c("outline"), surface) < NON_TEXT, `${theme}: --outline is decoration only (below 3:1)`);
    for (const name of ["background", "surface"]) check(`focus ring on --${name}`, c("focus-ring"), c(name), NON_TEXT);
    assert.equal(tok("ring"), tok("focus-ring"));

    // --- Semantic status colours ---------------------------------------------------------------------------------
    for (const status of ["success", "warning", "error", "info"]) {
        for (const name of ["background", "surface"]) check(`--${status} (icon, border) on --${name}`, c(status), c(name), NON_TEXT);
        const tint = flat(tok(`${status}-subtle`), surface);
        // Status text on its own tint is --foreground (the status colour itself is not guaranteed 4.5 on the tint).
        check(`--foreground on --${status}-subtle`, c("foreground"), tint);
    }
    check("--warning-text on --warning-subtle (over surface)", c("warning-text"), flat(tok("warning-subtle"), surface));
    check("--warning-text on --surface", c("warning-text"), surface);
    assert.equal(tok("error"), theme === "light" ? tok("accent") : tok("primary"), `${theme}: error is the vermilion role (CTA = error colour, icon + label required)`);
    assert.equal(tok("info"), tok("secondary"));

    // --- Index-tab top rules (3:1 against the surfaces the tabs sit on) ------------------------------------------
    for (const cat of ["organize", "edit", "convert", "create", "security", "optimize", "studio"]) {
        for (const name of ["background", "surface", "container"]) check(`--cat-${cat} rule on --${name}`, c(`cat-${cat}`), c(name), NON_TEXT);
    }

    // --- Stamp shadows -------------------------------------------------------------------------------------------
    // The offsets are theme-independent (declared once in the light/:root block); only --shadow-ink changes per theme.
    const shared = tokens("light");
    assert.match(shared["shadow-stamp"], /^2px 2px 0 var\(--shadow-ink\)$/, "stamp shadow is a hard 2px offset");
    assert.match(shared["shadow-stamp-hover"], /^1px 1px 0 var\(--shadow-ink\)$/);
    assert.equal(shared["shadow-stamp-active"], "none");
    assert.match(shared["shadow-dialog"], /^4px 4px 0 var\(--shadow-ink\)$/);
    // The shadow must be visible against the page: strong in Paper, outline-derived (>= 1.4:1, not the spec's invisible 1.07:1) in Darkroom.
    check("stamp shadow visible on --background", c("shadow-ink"), bg, theme === "light" ? 10 : 1.4);
    check("stamp shadow visible on --surface", c("shadow-ink"), surface, theme === "light" ? 10 : 1.2);

    // --- Markdown (.md-view): every text pair on the surfaces it can sit on ---------------------------------------
    const codeSurface = c("surface-secondary");
    for (const [surfName, surfColor] of [["surface", surface], ["background", bg]] as const) {
        const tintOn = flat(tok("accent-subtle"), surfColor);
        check(`md body text on --${surfName}`, c("foreground"), surfColor);
        check(`md link (--primary) on --${surfName}`, c("primary"), surfColor);
        check(`md blockquote (--muted-foreground) on --${surfName}`, c("muted-foreground"), surfColor);
        check(`md table header text on brand tint over --${surfName}`, c("foreground"), tintOn);
        check(`md inline code on brand tint over --${surfName}`, c("foreground"), tintOn);
    }
    check("md code block text on --surface-secondary", c("foreground"), codeSurface);
    for (const name of ["comment", "keyword", "string", "number", "function", "punct"]) {
        for (const [surfName, surfColor] of [["container (code block)", codeSurface], ["surface", surface], ["background", bg]] as const) {
            check(`md syntax token ${name} on ${surfName}`, c(`md-tok-${name}`), surfColor);
        }
    }
    check("md toggle inactive (--muted) on --background", c("muted"), bg);

    // --- Repository Analyzer result UI ----------------------------------------------------------------------------
    check("text on brand tint (headers, unknown badge, version pills)", c("muted"), tintOnSurface);
    check("body text on brand tint (brief panel)", c("foreground"), tintOnSurface);
    check("body text on --background (diagram cards)", c("foreground"), bg);
    check("amber copy-blocked note on --background", hex(theme === "light" ? chips.amber[0] : chips.amber[1]), bg);
    check("active tab / primary button", c("primary-foreground"), c("primary"));
    check("inactive tab chip", c("muted"), surface);
    // Language / technology chips (`bg-[var(--primary)]/10` + primary text, 15 usages in the analyzer UI).
    // Known gap: Paper primary on its own 10% tint is 4.31:1 (spec primary #C8361D is fixed; the 10% alpha lives in the
    // components). Stage 3 moves these chips to --accent-subtle (6%, 4.56:1), after which this branch must pass 4.5.
    const chipRatio = ratio(c("primary"), over(c("primary"), 0.1, surface));
    if (theme === "light") assert.ok(chipRatio >= 4.2 && chipRatio < TEXT, `light: primary chip known gap is 4.2-4.5 (got ${chipRatio.toFixed(2)}); if >= 4.5 remove the gap and assert it`);
    else check("primary chip", c("primary"), over(c("primary"), 0.1, surface));
    check("primary chip on --accent-subtle (the token the chips move to)", c("primary"), tintOnSurface);
    for (const [name, [light, dark, base]] of Object.entries(chips)) {
        check(`${name} chip`, hex(theme === "light" ? light : dark), over(hex(base), 0.1, surface));
    }
}

// The dark: variant must follow the theme (data-theme set by next-themes to the resolved value), not the OS preference alone.
assert.match(css, /@custom-variant dark \([^)]*data-theme="dark"/, "dark: variant is wired to data-theme");

// Theme follows the OS by default; the toggle override persists (next-themes), and the html element no longer hard-codes a theme.
const provider = read("components/ThemeProvider.tsx");
assert.match(provider, /defaultTheme="system"/, "ThemeProvider defaults to the OS theme");
assert.match(provider, /enableSystem/, "ThemeProvider resolves the system theme");
assert.match(provider, /attribute="data-theme"/, "ThemeProvider writes data-theme");
assert.ok(!/<html[^>]*data-theme=/.test(read("app/layout.tsx")), "root layout does not hard-code data-theme");

// Radii, motion, fonts (tokens that components adopt in later stages).
assert.match(css, /--radius-press:\s*2px/, "default radius is 2px");
assert.match(css, /--duration-stamp:\s*100ms/, "stamp motion is 100ms");
assert.match(css, /--duration-sheet:\s*150ms/, "sheet motion is 150ms");
for (const f of ["--font-display", "--font-sans", "--font-mono"]) assert.match(css, new RegExp(`${f}:`), `${f} is exposed`);

// Global base rules: tokenised links (no `a { color: inherit }`, which beat Tailwind colour utilities), focus ring, reduced motion.
// The anchor reset may exist only inside @layer base: unlayered CSS beats layered utilities.
{
    const layerStart = css.indexOf("@layer base {");
    assert.ok(layerStart >= 0, "@layer base exists");
    let depth = 0;
    let layerEnd = -1;
    for (let i = css.indexOf("{", layerStart); i < css.length; i++) {
        if (css[i] === "{") depth++;
        if (css[i] === "}" && --depth === 0) {
            layerEnd = i;
            break;
        }
    }
    assert.ok(layerEnd > layerStart, "@layer base is closed");
    const unlayered = css.slice(0, layerStart) + css.slice(layerEnd);
    assert.ok(!/(^|\n)\s*a\s*\{/.test(unlayered), "no unlayered `a { ... }` rule (it would beat Tailwind colour utilities on links)");
    assert.match(css.slice(layerStart, layerEnd), /(^|\n)\s*a\s*\{[^}]*color:\s*inherit/, "base-layer anchor rule keeps classed links inheriting colour");
}
assert.match(css, /:focus-visible/, "global focus-visible ring");
assert.match(css, /prefers-reduced-motion:\s*reduce/, "global reduced-motion rule");
assert.match(css, /data-grain="off"/, "grain can be switched off per route");

// Studio keeps working through aliases: every --studio-* value points at a theme-independent --dr-* token (no hard-coded colours).
const studioCss = read("components/studio-v2/studioV2Tokens.css");
const studioDecls = [...studioCss.matchAll(/--studio-[\w-]+:\s*([^;]+);/g)].map((m) => m[1].trim());
assert.ok(studioDecls.length > 0, "studio tokens exist");
for (const v of studioDecls) assert.match(v, /^var\(--dr-[\w-]+\)$/, `studio alias points at a --dr-* token: ${v}`);

// Solid brand colour must not be used as a "subtle" surface in the result UI, and --primary (light text role in
// Darkroom: #FF6A4D) must not carry white text.
const files = [
    "components/tools/RepositoryAnalyzerDownload.tsx",
    "components/tools/RepositoryAnalyzerArchitectureSummary.tsx",
    "components/markdown/MarkdownView.tsx",
    "components/markdown/MarkdownPreview.tsx",
    ...["ArchitectureExplorer", "EnvironmentTable", "EvidenceExplorer", "FlowExplorer", "HotspotExplorer", "ImpactExplorer", "RepoBriefPanel", "DiagramsPanel", "DocsPanel", "RepositoryMapExplorer"].map(
        (n) => `components/tools/explorers/${n}.tsx`,
    ),
];
for (const f of files) {
    const src = read(f);
    assert.ok(!/bg-\[var\(--accent\)\]/.test(src), `${f}: solid --accent used as a surface`);
    for (const line of src.split("\n")) {
        if (/(?<![:\w-])bg-\[var\(--primary\)\](?!\/)/.test(line)) assert.ok(!line.includes("text-white"), `${f}: text-white on --primary (white on #FF6A4D is 2.7:1 in Darkroom): ${line.trim()}`);
    }
}

// The analyzer landing page must not hard-code dark-theme colours (unreadable in light theme).
const landing = read("components/tools/RepositoryAnalyzerSourceSelector.tsx");
assert.ok(!/(?:bg|text|border)-\[#[0-9a-fA-F]{3,6}\]|border-white\/|text-white(?! shadow| hover)/.test(landing.replace(/bg-\[var\(--primary-container\)\][^"]*?text-white/g, "")), "landing page uses theme tokens, not hard-coded dark colours");
