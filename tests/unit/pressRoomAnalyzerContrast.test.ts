import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Stage 5b (Repository Analyzer): every colour pair used by the Analyzer views, the Markdown view and the shared Analyzer
// class strings, checked in BOTH themes, plus grep guards that keep the Analyzer files on Press Room tokens.
// Token values are read from app/globals.css. Text 4.5:1; borders, icons, rules and focus rings 3:1.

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
const over = (fg: Rgb, a: number, back: Rgb): Rgb => fg.map((c, i) => c * a + back[i] * (1 - a)) as Rgb;
const rgbaOf = (v: string): { rgb: Rgb; a: number } => {
    const m = v.match(/rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/);
    assert.ok(m, `rgba value expected, got ${v}`);
    return { rgb: [Number(m[1]), Number(m[2]), Number(m[3])], a: Number(m[4]) };
};

function tokens(theme: "light" | "dark"): Record<string, string> {
    const block = css.match(new RegExp(`\\[data-theme="${theme}"\\]\\s*\\{([^}]*)\\}`));
    assert.ok(block, `${theme} token block exists`);
    const out: Record<string, string> = {};
    for (const m of block[1].matchAll(/--([\w-]+):\s*([^;]+);/g)) out[m[1]] = m[2].trim();
    return out;
}

// Theme-independent tokens (--page-paper) live in the :root block.
const rootTokens: Record<string, string> = {};
for (const m of css.matchAll(/^\s*--([\w-]+):\s*(#[0-9A-Fa-f]{6});/gm)) rootTokens[m[1]] = m[2];
const paper = hex(rootTokens["page-paper"]);

const TEXT = 4.5;
const UI = 3;

for (const theme of ["light", "dark"] as const) {
    const t = tokens(theme);
    const c = (name: string) => {
        assert.ok(t[name], `${theme}: --${name} is defined`);
        return hex(t[name]);
    };
    const check = (name: string, fg: Rgb, back: Rgb, min = TEXT) =>
        assert.ok(ratio(fg, back) >= min, `${theme}: ${name} is ${ratio(fg, back).toFixed(2)}:1, needs ${min}:1`);
    const tint = (status: string, back: Rgb): Rgb => {
        const { rgb, a } = rgbaOf(t[`${status}-subtle`]);
        return over(rgb, a, back);
    };

    const bg = c("background");
    const surface = c("surface");
    const container = c("container");
    const surfaces = [["background", bg], ["surface", surface], ["container", container]] as const;

    // --- Page text and the two known failing chips ---------------------------------------------------------------
    for (const [label, back] of surfaces) {
        check(`foreground (titles, body, table cells) on ${label}`, c("foreground"), back);
        check(`muted (mono labels, hints, counts, idle tab) on ${label}`, c("muted"), back);
    }
    // "DEVELOPER ARCHITECTURE ENGINE" chip: it used to be --primary on --container (4.14:1 in Paper); it is now the neutral Badge.
    check("neutral Badge / chip (muted on container): replaces primary on container", c("muted"), container);
    if (theme === "light") assert.ok(ratio(c("primary"), container) < TEXT, "light: primary on container is the documented 4.14:1 failure the chip left behind");
    // Chips on `bg-[var(--primary)]/10` (4.31:1 in Paper): replaced by Badge variants (foreground on the status tint) and TOKEN_CHIP (foreground on surface).
    if (theme === "light") assert.ok(ratio(c("primary"), over(c("primary"), 0.1, surface)) < TEXT, "light: primary text on its own 10% tint is the old 4.31:1 failure, kept out by the opacity-tint guard below");
    check("TOKEN_CHIP (paths, patterns): foreground on surface", c("foreground"), surface);
    check("Badge code (muted on surface)", c("muted"), surface);
    check("Badge neutral (muted on container)", c("muted"), container);

    // --- Badge states: text is ink on the status tint, icon and border carry the colour ----------------------------
    for (const status of ["success", "warning", "error", "info"]) {
        for (const [label, back] of [["surface", surface], ["background", bg], ["container", container]] as const) {
            check(`Badge ${status}: foreground on --${status}-subtle over ${label}`, c("foreground"), tint(status, back));
        }
        for (const [label, back] of [["surface", surface], ["background", bg]] as const) {
            check(`Badge ${status}: border and icon on ${label}`, c(status), back, UI);
        }
    }
    check("warning-text on warning tint over surface", c("warning-text"), tint("warning", surface));

    // --- Tabs (result tabs, explorer tabs, source tabs, Rendered/Raw): primary label + underline on surface ----------
    for (const [label, back] of [["surface", surface], ["background", bg]] as const) {
        check(`selected tab label (primary) on ${label}`, c("primary"), back);
        check(`selected tab underline (primary) on ${label}`, c("primary"), back, UI);
        check(`text action / link (primary) on ${label}`, c("primary"), back);
    }
    check("tab strip rule: outline-strong underline hover target on surface", c("outline-strong"), surface, UI);
    check("tab hover label (foreground) on surface", c("foreground"), surface);

    // --- Option cards and chips (presets, domains, topology cards, docs files): selected = container fill + ink border
    check("selected option text (foreground) on container", c("foreground"), container);
    check("selected option description (muted) on container", c("muted"), container);
    check("selected option border (ink) on surface", c("ink"), surface, UI);
    check("idle option border (outline-strong) on surface", c("outline-strong"), surface, UI);
    check("idle option border (outline-strong) on background", c("outline-strong"), bg, UI);

    // --- Fields, focus, buttons ---------------------------------------------------------------------------------------
    check("input border (outline-strong) on surface", c("outline-strong"), surface, UI);
    check("focus ring (ink) on surface", c("ink"), surface, UI);
    check("focus ring (ink) on background", c("ink"), bg, UI);
    check("focus ring (ink) on container", c("ink"), container, UI);
    check("Button primary: on-primary on primary", c("on-primary"), c("primary"));
    check("Button secondary: foreground on surface", c("foreground"), surface);
    check("Button secondary hover: foreground on container", c("foreground"), container);
    check("IconButton disabled: muted on container", c("muted"), container);
    check("IconButton secondary border (outline-strong) on surface", c("outline-strong"), surface, UI);
    check("input error border (primary) on surface", c("primary"), surface, UI);
    check("error text and icon (primary) on surface", c("primary"), surface);
    check("error text and icon (primary) on background", c("primary"), bg);
    check("error note left rule (primary) on surface", c("primary"), surface, UI);
    check("warning note left rule (warning) on surface", c("warning"), surface, UI);
    check("info chip border (info) on surface", c("info"), surface, UI);

    // --- Progress: Roller on the dialog surface -------------------------------------------------------------------------
    check("Roller label (foreground) on surface", c("foreground"), surface);
    check("Roller fill (primary) on its container track", c("primary"), container, UI);
    check("Roller track border (ink) on surface", c("ink"), surface, UI);

    // --- Ledger tables (routes, env inventory, Markdown): header container + muted mono, rules >= 3:1 --------------------
    check("table header (muted mono) on container", c("muted"), container);
    check("table cell (foreground) on surface", c("foreground"), surface);
    check("table cell hover (foreground) on container", c("foreground"), container);
    check("table cell secondary (muted) on surface", c("muted"), surface);
    check("table row rule (outline-strong) on surface", c("outline-strong"), surface, UI);
    check("table header rule (ink) on container", c("ink"), container, UI);
    check("table wrapper border (outline-strong) on surface", c("outline-strong"), surface, UI);

    // --- Rendered Markdown --------------------------------------------------------------------------------------------
    for (const [label, back] of [["surface", surface], ["background", bg]] as const) {
        check(`md link (primary) on ${label}`, c("primary"), back);
        check(`md body (foreground) on ${label}`, c("foreground"), back);
        check(`md blockquote (muted) on ${label}`, c("muted"), back);
    }
    check("md blockquote rule (primary) on surface", c("primary"), surface, UI);
    check("md inline code (foreground) on container", c("foreground"), container);
    check("md code block text (foreground) on surface", c("foreground"), surface);
    check("md code block border (outline-strong) on surface", c("outline-strong"), surface, UI);
    for (const name of ["comment", "keyword", "string", "number", "function", "punct"]) {
        check(`md syntax token ${name} on surface (code block)`, c(`md-tok-${name}`), surface);
        check(`md syntax token ${name} on background`, c(`md-tok-${name}`), bg);
    }

    // --- Diagram sheet: fixed-colour SVG on page-paper in BOTH themes, framed in ink --------------------------------------
    check("diagram frame (ink) on the page background", c("ink"), bg, UI);
    check("diagram frame (ink) on surface (frame sits inside a panel)", c("ink"), surface, UI);
    check("diagram sheet (page-paper) against the dark/light page: ink text on it", hex("#1C1A16"), paper);
    assert.equal(paper.join(","), "255,255,255", "page-paper is white in both themes");
}

// --- Markdown CSS lives in @layer components, on tokens only ----------------------------------------------------------
{
    const start = css.indexOf("Rendered Markdown (MarkdownView)");
    assert.ok(start >= 0, "Markdown CSS section exists");
    const layer = css.indexOf("@layer components {", start);
    assert.ok(layer > start && layer - start < 1200, "the .md-view rules sit inside @layer components");
    let depth = 0;
    let end = -1;
    for (let i = css.indexOf("{", layer); i < css.length; i++) {
        if (css[i] === "{") depth++;
        if (css[i] === "}" && --depth === 0) {
            end = i;
            break;
        }
    }
    assert.ok(end > layer, "@layer components is closed");
    const unlayered = css.slice(0, layer) + css.slice(end);
    assert.ok(!/\.md-view/.test(unlayered.replace(/\/\*[\s\S]*?\*\//g, "")), "no unlayered .md-view rule remains");
    const block = css.slice(layer, end);
    for (const legacy of ["--border)", "--accent-subtle", "--surface-secondary", "--muted-foreground", "--card)"]) assert.ok(!block.includes(legacy), `.md-view does not use ${legacy}`);
    assert.ok(!/#[0-9a-fA-F]{3,8}\b|rgba?\(|gradient|blur/.test(block), ".md-view has no literal colours, gradients or blur");
    assert.ok(!/border-radius:\s*0\.\d+rem/.test(block), ".md-view radii come from --radius-press");
    assert.match(block, /font-family:\s*var\(--font-display\)/, "headings are Fraunces");
    assert.match(block, /font-family:\s*var\(--font-mono\)/, "code is Plex Mono");
    assert.match(block, /\.md-view th\s*\{[^}]*text-transform:\s*uppercase/, "table header is mono-sm uppercase");
    assert.match(block, /\.md-view pre\s*\{[^}]*background:\s*var\(--surface\)/, "code block sits on --surface");
    assert.match(block, /\.md-view pre\s*\{[^}]*overflow-x:\s*auto/, "long code lines scroll inside the block");
    assert.match(block, /\.md-table-wrap\s*\{[^}]*overflow-x:\s*auto/, "wide tables scroll inside their wrapper");
}

// --- Grep guards over the Analyzer files ---------------------------------------------------------------------------------
const analyzerFiles = [
    "components/tools/analyzerStyles.ts",
    "components/tools/RepositoryAnalyzerArchitectureSummary.tsx",
    "components/tools/RepositoryAnalyzerDownload.tsx",
    "components/tools/RepositoryAnalyzerNotes.tsx",
    "components/tools/RepositoryAnalyzerSourceSelector.tsx",
    "components/tools/RepositoryAnalyzerWorkspace.tsx",
    "components/markdown/MarkdownPreview.tsx",
    "components/markdown/MarkdownView.tsx",
    ...["ArchitectureExplorer", "DiagramsPanel", "DocsPanel", "EnvironmentTable", "EvidenceExplorer", "FlowExplorer", "HotspotExplorer", "ImpactExplorer", "RepoBriefPanel", "RepositoryMapExplorer"].map(
        (n) => `components/tools/explorers/${n}.tsx`,
    ),
];

const PALETTE = "(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)";
const guards: Array<[string, RegExp]> = [
    ["bridge utility", /\b(?:accent-subtle|surface-secondary|surface-card|surface-elevated|surface-hover|border-subtle|muted-foreground|primary-container)\b|var\(--(?:accent|border|card|card-foreground)\)/],
    ["palette colour utility", new RegExp(`\\b(?:bg|text|border|ring|from|to|via|fill|stroke|divide|outline|decoration|shadow)-${PALETTE}-\\d{2,3}\\b|\\b(?:bg|text|border)-(?:white|black)\\b`)],
    ["hard-coded colour literal", /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/],
    ["gradient", /gradient/],
    ["dark: class", /\bdark:/],
    ["opacity tint on a colour (bg-[var(--x)]/N, border-.../N, text-[var(--x)]/N)", /\b(?:bg|border|text|ring|from|to|via)-\[var\(--[a-z-]+\)\]\/\d+|\b(?:bg|border|text)-(?:white|black|[a-z]+-\d{2,3})\/\d+/],
    ["text-white / text-black", /\btext-(?:white|black)\b/],
    ["solid vermilion fill outside Button (bg-[var(--primary)])", /\bbg-\[var\(--primary\)\]/],
    ["text under 11px", /text-\[(?:[0-9]|10)(?:\.\d+)?px\]|text-\[0?\.[0-6]\d*rem\]/],
    ["rounded shape other than the 2px/4px radius tokens", /\brounded-(?:3xl|2xl|xl|lg|md|full)\b/],
    ["blur shadow or backdrop blur", /\bshadow-(?:sm|md|lg|xl|2xl)\b|\bbackdrop-blur/],
    ["weight 700+ (Plex Sans loads 400/600, Fraunces 500)", /\bfont-(?:bold|extrabold|black)\b/],
];
for (const file of analyzerFiles) {
    const src = read(file).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    for (const [name, pattern] of guards) {
        const hit = src.split("\n").find((line) => pattern.test(line));
        assert.ok(!hit, `${file}: ${name}: ${hit?.trim()}`);
    }
}

// --- Component contracts --------------------------------------------------------------------------------------------------
const selector = read("components/tools/RepositoryAnalyzerSourceSelector.tsx");
assert.match(selector, /<Badge variant="neutral"[^>]*>\s*<Sparkles[^>]*\/>\s*DEVELOPER ARCHITECTURE ENGINE/, "the engine chip is a neutral Badge (muted on container, 4.62 / 5.08)");
assert.ok(!/primary-container|text-\[color:var\(--primary\)\]/.test(selector), "the landing chip no longer uses primary text on container");

const diagrams = read("components/tools/explorers/DiagramsPanel.tsx");
assert.match(diagrams, /bg-\[var\(--page-paper\)\]/, "diagram images sit on the page-paper sheet");
assert.match(diagrams, /border-\[var\(--ink\)\]/, "diagram sheet has a visible ink frame");
assert.match(diagrams, /aria-label="Mermaid text"/, "the Mermaid source stays in a labelled code block");
assert.match(diagrams, /CODE_BLOCK/, "the Mermaid source uses the shared code style");

const styles = read("components/tools/analyzerStyles.ts");
assert.match(styles, /CODE_BLOCK\s*=[\s\S]*?bg-\[var\(--surface\)\]/, "shared code block sits on --surface (primary fails on container)");
assert.match(styles, /TABLE_WRAP\s*=[\s\S]*?overflow-x-auto/, "wide tables scroll inside their own wrapper");
assert.match(styles, /TH\s*=[\s\S]*?text-\[var\(--muted\)\]/, "table headers are muted mono labels on container");

// Errors always carry an icon with the text.
const workspace = read("components/tools/RepositoryAnalyzerWorkspace.tsx");
assert.match(workspace, /data-testid="analyzer-workspace-error"[\s\S]*?<AlertCircle/, "workspace error banner has an icon");
assert.match(selector, /data-testid="analyzer-inline-error"[\s\S]*?<AlertCircle/, "inline submit error has an icon");
assert.match(selector, /gitUrlError \?[\s\S]*?<AlertCircle/, "git URL error has an icon");
assert.match(workspace, /<Roller/, "analysis progress uses the Roller");
assert.match(selector, /<Roller/, "upload and validation progress uses the Roller");

console.log("pressRoomAnalyzerContrast: ok");
