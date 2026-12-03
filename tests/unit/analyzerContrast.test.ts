import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Guards the colour pairs used by the Repository Analyzer result UI (WCAG AA, 4.5:1 for text).
// Token values are read from app/globals.css so a token change that breaks a pair fails here.

const root = join(__dirname, "..", "..");
const css = readFileSync(join(root, "app/globals.css"), "utf8");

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

// Tailwind palette values for the semantic chips: [text light, text dark, tint base].
const chips: Record<string, [string, string, string]> = {
    emerald: ["#047857", "#6ee7b7", "#10b981"],
    amber: ["#92400e", "#fcd34d", "#f59e0b"],
    rose: ["#be123c", "#fda4af", "#f43f5e"],
    red: ["#b91c1c", "#fca5a5", "#ef4444"],
    blue: ["#1d4ed8", "#93c5fd", "#3b82f6"],
};

for (const theme of ["light", "dark"] as const) {
    const t = tokens(theme);
    const card = hex(t["card"]);
    const tint = over(rgbOf(t["accent-subtle"]), alphaOf(t["accent-subtle"]), card);
    const min = 4.5;
    const check = (name: string, fg: Rgb, bg: Rgb) =>
        assert.ok(ratio(fg, bg) >= min, `${theme}: ${name} is ${ratio(fg, bg).toFixed(2)}:1, needs ${min}:1`);

    // --muted-foreground is the default secondary text colour; it must read on every surface token.
    const surfaces = ["background", "card", "surface", "surface-elevated", "surface-hover", "surface-secondary"];
    for (const name of surfaces) check(`--muted-foreground on --${name}`, hex(t["muted-foreground"]), hex(t[name]));
    check("--muted-foreground on brand tint", hex(t["muted-foreground"]), tint);
    assert.ok(ratio(hex(t["muted-foreground"]), hex(t["foreground"])) >= 1.5, `${theme}: --muted-foreground stays visibly softer than --foreground`);

    // Table headers, "unknown" status badge and version pills sit on the brand tint.
    check("text on brand tint (headers, unknown badge, version pills)", hex(t["muted"]), tint);
    check("body text on brand tint (brief panel)", hex(t["foreground"]), tint);
    // Diagrams and Docs panels: titles and notes on the --background card, warning text on it.
    check("body text on --background (diagram cards)", hex(t["foreground"]), hex(t["background"]));
    check("amber copy-blocked note on --background", hex(theme === "light" ? chips.amber[0] : chips.amber[1]), hex(t["background"]));
    // Rendered Markdown (.md-view): every text pair on the surfaces it can sit on (card, background).
    const codeSurface = hex(t["surface-secondary"]);
    for (const surf of ["card", "background"] as const) {
        const bg = hex(t[surf]);
        const tintOn = over(rgbOf(t["accent-subtle"]), alphaOf(t["accent-subtle"]), bg);
        check(`md body text on --${surf}`, hex(t["foreground"]), bg);
        check(`md link (--primary) on --${surf}`, hex(t["primary"]), bg);
        check(`md blockquote (--muted-foreground) on --${surf}`, hex(t["muted-foreground"]), bg);
        check(`md table header text on brand tint over --${surf}`, hex(t["foreground"]), tintOn);
        check(`md inline code on brand tint over --${surf}`, hex(t["foreground"]), tintOn);
    }
    check("md code block text on --surface-secondary", hex(t["foreground"]), codeSurface);
    for (const tok of ["comment", "keyword", "string", "number", "function", "punct"]) {
        assert.ok(t[`md-tok-${tok}`], `${theme}: --md-tok-${tok} defined`);
        check(`md syntax token ${tok} on code surface`, hex(t[`md-tok-${tok}`]), codeSurface);
    }
    // Rendered / Raw toggle: inactive text on the --background segmented control.
    check("md toggle inactive (--muted) on --background", hex(t["muted"]), hex(t["background"]));
    // Active tab chips and primary buttons: solid primary with its foreground token.
    check("active tab / primary button", hex(t["primary-foreground"]), hex(t["primary"]));
    // Inactive tab chips on the card surface.
    check("inactive tab chip", hex(t["muted"]), card);
    // primary-on-primary/10 chips (language, technology tags).
    check("primary chip", hex(t["primary"]), over(hex(t["primary"]), 0.1, card));
    // Semantic chips (status, grade, priority).
    for (const [name, [light, dark, base]] of Object.entries(chips)) {
        check(`${name} chip`, hex(theme === "light" ? light : dark), over(hex(base), 0.1, card));
    }
}

// The dark: variant must follow the theme toggle (data-theme), not the OS preference.
assert.match(css, /@custom-variant dark \([^)]*data-theme="dark"/, "dark: variant is wired to data-theme");

// Solid brand colour must not be used as a "subtle" surface in the result UI.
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
    const src = readFileSync(join(root, f), "utf8");
    assert.ok(!/bg-\[var\(--accent\)\]/.test(src), `${f}: solid --accent used as a surface`);
    for (const line of src.split("\n")) {
        if (/(?<![:\w-])bg-\[var\(--primary\)\](?!\/)/.test(line)) assert.ok(!line.includes("text-white"), `${f}: text-white on --primary (unreadable in dark theme): ${line.trim()}`);
    }
}

// The analyzer landing page must not hard-code dark-theme colours (unreadable in light theme).
const landing = readFileSync(join(root, "components/tools/RepositoryAnalyzerSourceSelector.tsx"), "utf8");
assert.ok(!/(?:bg|text|border)-\[#[0-9a-fA-F]{3,6}\]|border-white\/|text-white(?! shadow| hover)/.test(landing.replace(/bg-\[var\(--primary-container\)\][^"]*?text-white/g, "")), "landing page uses theme tokens, not hard-coded dark colours");
// Active chips/buttons pair solid --primary-container (#7c3aed in both themes) with white text.
assert.equal(tokens("light")["primary-container"], "#7c3aed");
assert.equal(tokens("dark")["primary-container"], "#7c3aed");
check_white_on_container();
function check_white_on_container() {
    assert.ok(ratio([255, 255, 255], hex("#7c3aed")) >= 4.5, "white on --primary-container");
}

// Anchors: the unlayered `a { color: inherit }` beats Tailwind text utilities, so the header's
// "Create Account" link must force its text colour with the important modifier.
const header = readFileSync(join(root, "components/Header.tsx"), "utf8");
assert.match(header, /text-\[color:var\(--accent-foreground\)\]!/, "Create Account link forces its text colour");
