import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join, relative } from "node:path";

// Stage 7: repo-wide guards. The temporary palette bridge is gone, so nothing in the application source may use the legacy
// bridge names, the indigo / violet / purple / fuchsia scales (or any other Tailwind palette scale), gradient colour
// utilities, `dark:` classes or the retired Studio token namespaces. Allow-lists are explicit and short.
// Existing page and Analyzer guards stay in pressRoomPagesContrast / pressRoomAnalyzerContrast; nothing is weakened here.

const root = join(__dirname, "..", "..");
const SRC_DIRS = ["app", "components", "context", "lib", "hooks", "types", "scripts"];
const EXT = /\.(?:tsx?|mts|css|mjs|js)$/;

function walk(dir: string, out: string[] = []): string[] {
    if (!existsSync(dir)) return out;
    for (const name of readdirSync(dir)) {
        if (name === "node_modules" || name === ".next") continue;
        const full = join(dir, name);
        if (statSync(full).isDirectory()) walk(full, out);
        else if (EXT.test(name)) out.push(full);
    }
    return out;
}

const files = SRC_DIRS.flatMap((d) => walk(join(root, d)));
assert.ok(files.length > 300, `scanned ${files.length} source files`);
assert.ok(!existsSync(join(root, "styles", "press-room-bridge.css")), "the temporary palette bridge file is deleted");

const stripComments = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/\{\/\*[\s\S]*?\*\/\}/g, "");

// Files where a rule is allowed to appear, with the reason. Everything else must be clean.
const ALLOW: Record<string, string[]> = {
    // The token definitions themselves (variables, the `dark` custom variant, the aliases).
    "bridge name": ["app/globals.css"],
    "dark: class": ["app/globals.css"],
    "retired Studio token": [],
    "palette scale": [],
    "gradient colour utility": [],
};

const PAL_BRIDGE = "(?:indigo|violet|purple|fuchsia)";
const PAL_ALL = "(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)";
const rules: Array<[string, RegExp]> = [
    [
        "bridge name",
        /\b(?:bg|text|border|ring|divide|from|to|via)-(?:card|border|muted-foreground|accent|accent-foreground|primary-foreground|card-foreground|surface-card|surface-elevated|surface-hover|surface-secondary|border-subtle)(?:\/\d+)?(?![\w-])|var\(--(?:accent-subtle|accent-hover|accent-foreground|accent-muted|accent|surface-secondary|surface-card|surface-elevated|surface-hover|border-subtle|border|muted-foreground|primary-container|primary-foreground|card|card-foreground|secondary-foreground)\)|\[color:var\(--(?:border|card|muted-foreground)\)\]/,
    ],
    ["palette scale", new RegExp(`(?<![\\w-])(?:[a-z-]+:)*(?:bg|text|border|ring|fill|stroke|divide|outline|decoration|shadow|from|to|via|accent|caret)-${PAL_ALL}-\\d{2,3}(?![\\w-])`)],
    ["palette scale (bridge scales)", new RegExp(`${PAL_BRIDGE}-\\d{2,3}(?![\\w-])`)],
    ["gradient colour utility", /\bbg-gradient-to-|\b(?:from|via|to)-(?:\[var|[a-z]+-\d{2,3})|\bbg-clip-text\b|\btext-transparent\b/],
    ["dark: class", /(?<![\w-])dark:[a-z\[]/],
    ["retired Studio token", /--(?:studio|dr)-[\w-]+/],
];

for (const file of files) {
    const rel = relative(root, file);
    const src = stripComments(readFileSync(file, "utf8"));
    for (const [name, pattern] of rules) {
        const key = name.startsWith("palette scale") ? "palette scale" : name;
        if (ALLOW[key]?.includes(rel)) continue;
        const hit = src.split("\n").find((line) => pattern.test(line));
        assert.ok(!hit, `${rel}: ${name}: ${hit?.trim().slice(0, 160)}`);
    }
}

// The dev-only style guide stays, but never in production.
const design = readFileSync(join(root, "app", "(dev)", "design", "page.tsx"), "utf8");
assert.match(design, /process\.env\.NODE_ENV === "production"\) notFound\(\)/, "/design 404s in production builds");
assert.match(design, /robots:\s*\{\s*index:\s*false/, "/design is noindex");
for (const f of ["app/sitemap.ts", "app/robots.ts", "components/Header.tsx", "components/Footer.tsx", "components/ui/MobileNav.tsx"]) {
    const p = join(root, f);
    if (existsSync(p)) assert.ok(!/["'`]\/design["'`]/.test(readFileSync(p, "utf8")), `${f} does not link or list /design`);
}

// The body-level stacking rule is gone (it forced every portal to z-index 1); the grain sits behind content instead.
const css = readFileSync(join(root, "app", "globals.css"), "utf8");
assert.ok(!/body\s*>\s*\*\s*\{/.test(stripComments(css)), "no `body > *` stacking rule");
assert.match(css, /body::before\s*\{[^}]*z-index:\s*-1/, "grain is z-index -1, behind content");
assert.match(css, /--scrim:\s*rgba\(21, 19, 15, 0\.75\)/, "Darkroom veil token exists");

console.log("pressRoomRepoGuards: ok");
