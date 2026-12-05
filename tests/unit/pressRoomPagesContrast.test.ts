import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Stage 6 (auth, pricing, legal / info, account, billing, admin, state pages, ToolFAQ, dialog backdrop): every colour pair these
// pages use, checked in BOTH themes, plus grep guards that keep the page files on Press Room tokens.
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

    // --- Text on every page surface -------------------------------------------------------------------------------------
    for (const [label, back] of surfaces) {
        check(`foreground (titles, body, table cells, prices) on ${label}`, c("foreground"), back);
        check(`muted (descriptions, hints, mono labels, FAQ answers) on ${label}`, c("muted"), back);
    }

    // --- Form fields (login, register, reset, contact, settings, admin) ---------------------------------------------------
    check("field border (outline-strong) on surface", c("outline-strong"), surface, UI);
    check("field border (outline-strong) on background", c("outline-strong"), bg, UI);
    check("field hover / focus border (ink) on surface", c("ink"), surface, UI);
    check("field focus ring (ink) on surface", c("ink"), surface, UI);
    check("field focus ring (ink) on container", c("ink"), container, UI);
    check("field label (foreground) on surface", c("foreground"), surface);
    check("field placeholder (muted) on surface", c("muted"), surface);
    check("field value (foreground) on surface", c("foreground"), surface);
    check("disabled / read-only field text (muted) on container", c("muted"), container);
    check("field error border (primary) on surface", c("primary"), surface, UI);
    check("field error message and icon (primary) on surface", c("primary"), surface);
    check("password toggle icon (muted) on surface", c("muted"), surface);

    // --- Notices: AuthNotice, status notes -- ink text on surface, status colour only as the left rule and icon ------------
    check("notice text (foreground) on surface", c("foreground"), surface);
    check("error notice rule and icon (primary) on surface", c("primary"), surface, UI);
    check("success notice rule and icon (success) on surface", c("success"), surface, UI);
    check("warning note rule (warning) on surface", c("warning"), surface, UI);
    check("verify-email icons (success / primary) on surface", c("success"), surface, UI);

    // --- Buttons and links -------------------------------------------------------------------------------------------------
    check("Button primary: on-primary on primary (Sign In, Create Account, plan CTAs)", c("on-primary"), c("primary"));
    check("Button secondary (Continue with Google): foreground on surface", c("foreground"), surface);
    check("Button secondary hover: foreground on container", c("foreground"), container);
    check("Button destructive (Delete account): primary on surface", c("primary"), surface);
    check("Button destructive border (primary) on surface", c("primary"), surface, UI);
    check("Button disabled (Free Plan Included): muted on container", c("muted"), container);
    check("text link (Sign up, Forgot password, resend): primary on surface", c("primary"), surface);
    check("text link: primary on background", c("primary"), bg);
    check("quiet link (muted) on surface", c("muted"), surface);
    check("Roller fill (primary) on its track", c("primary"), container, UI);
    check("Roller track border (ink) on surface", c("ink"), surface, UI);

    // --- Pricing: plan cards, interval buttons, security tiles, FAQ, CTA panel ---------------------------------------------
    check("plan card border (outline) is a rule, not a control: ink border of the recommended plan on background", c("ink"), bg, UI);
    check("price numerals (foreground, mono) on surface", c("foreground"), surface);
    check("plan bullet icons (success) on surface", c("success"), surface, UI);
    check("interval button border (outline-strong) on surface", c("outline-strong"), surface, UI);
    check("interval button hover border (ink) on container", c("ink"), container, UI);
    check("interval button label (foreground) on container (hover)", c("foreground"), container);
    check("interval button trial text (muted) on surface", c("muted"), surface);
    check("RECOMMENDED Badge accent: primary on surface", c("primary"), surface);
    check("RECOMMENDED Badge accent border (primary) on surface", c("primary"), surface, UI);
    check("MOST POWERFUL Badge neutral: muted on container", c("muted"), container);
    check("security tile (foreground) on surface", c("foreground"), surface);
    check("FAQ question (foreground) on surface", c("foreground"), surface);
    check("FAQ question hover (foreground) on container", c("foreground"), container);
    check("FAQ open answer (muted) on background", c("muted"), bg);
    check("FAQ chevron (muted) on surface", c("muted"), surface);
    check("FAQ list border / rules (outline-strong) used as the outer frame stays visible", c("outline-strong"), surface, UI);

    // --- Badge states (transactions, tickets, roles, tiers) --------------------------------------------------------------------
    for (const status of ["success", "warning", "error", "info"]) {
        for (const [label, back] of surfaces) check(`Badge ${status}: foreground on --${status}-subtle over ${label}`, c("foreground"), tint(status, back));
        for (const [label, back] of [["surface", surface], ["background", bg]] as const) check(`Badge ${status}: border and icon on ${label}`, c(status), back, UI);
    }

    // --- Ledger tables (payment history, admin users, subscriptions, tickets) ---------------------------------------------------
    check("table header (muted mono) on container", c("muted"), container);
    check("table cell (foreground) on surface", c("foreground"), surface);
    check("table cell hover (foreground) on container", c("foreground"), container);
    check("table secondary cell / transaction id (muted) on surface", c("muted"), surface);
    check("table wrapper border (outline-strong) on surface", c("outline-strong"), surface, UI);
    check("table header rule (ink) on container", c("ink"), container, UI);

    // --- Long-form reading (legal pages): body, headings, table-of-contents, contact cards -----------------------------------
    check("legal heading (foreground, Fraunces) on surface", c("foreground"), surface);
    check("legal body (muted) on surface", c("muted"), surface);
    check("legal callout (foreground) on container", c("foreground"), container);
    check("legal TOC link (muted) on background", c("muted"), bg);
    check("legal TOC link hover (foreground) on container", c("foreground"), container);
    check("legal link (primary) on surface", c("primary"), surface);
    check("ContactCard email link (primary) on background", c("primary"), bg);

    // --- State pages (404, error, loading) ---------------------------------------------------------------------------------------
    check("state page title (foreground) on background", c("foreground"), bg);
    check("state page code and description (muted) on background", c("muted"), bg);
    check("state page rule (outline) is decoration; actions use Button primary and secondary", c("ink"), bg, UI);

    // --- Dialog backdrop (derived --scrim) vs dialog surface ------------------------------------------------------------------
    const scrim = rgbaOf(t["scrim"] ?? rootTokens["scrim"] ?? "");
    const pageBehind = [bg, surface, container];
    for (const behind of pageBehind) {
        const veiled = over(scrim.rgb, scrim.a, behind);
        check("dialog 1px ink border against the veiled page", c("ink"), veiled, UI);
        check("dialog title (foreground) on dialog surface", c("foreground"), surface);
    }
    if (theme === "dark") {
        assert.equal(t["scrim"], "rgba(21, 19, 15, 0.75)", "Darkroom veil is the page colour #15130F at 75%");
        // The old cream veil (ink at 50%) is lighter than the dark dialog surface, which is why it looked washed out.
        const cream = over(hex(t["ink"]), 0.5, bg);
        assert.ok(lum(cream) > lum(surface), "dark: ink at 50% would be lighter than the dialog surface (the problem the derived veil fixes)");
        assert.ok(lum(over(scrim.rgb, scrim.a, bg)) < lum(surface), "dark: the derived veil is darker than the dialog surface");
    } else {
        assert.equal(t["scrim"] ?? rootTokens["scrim"], "rgba(28, 26, 22, 0.5)", "Paper veil stays ink at 50%");
        check("dialog surface against the Paper veil over the page", surface, over(scrim.rgb, scrim.a, bg), UI);
    }
}

// --- Backdrop contract ----------------------------------------------------------------------------------------------------------
const surfacesSrc = read("components/ui/surfaces.ts");
assert.match(surfacesSrc, /DIALOG_BACKDROP\s*=\s*"fixed inset-0 bg-\[var\(--scrim\)\]"/, "the shared backdrop reads --scrim");
for (const file of ["components/ui/MobileNav.tsx", "components/CommandSystem.tsx", "components/auth/AuthModal.tsx", "components/auth/PolicyConsentDialog.tsx"]) {
    const src = read(file);
    assert.ok(/--scrim|DIALOG_BACKDROP/.test(src), `${file} uses the shared veil`);
    assert.ok(!/bg-black\/|bg-\[var\(--ink\)\]\/50/.test(src), `${file} has no hard-coded veil`);
}

// --- Grep guards over the page files ---------------------------------------------------------------------------------------------
const pageFiles = [
    ...["login", "register", "forgot-password", "reset-password", "verify-email", "subscribe", "about", "privacy", "terms", "cookies", "refund", "security", "acceptable-use", "developing-tools", "dashboard", "dashboard/settings", "admin", "admin/content", "admin/contact"].map(
        (r) => `app/(site)/${r}/page.tsx`,
    ),
    "app/billing/complete/page.tsx",
    "app/not-found.tsx",
    "app/(site)/error.tsx",
    "app/(site)/dashboard/loading.tsx",
    "components/site/StatePage.tsx",
    "components/auth/AuthShell.tsx",
    "components/auth/AuthModal.tsx",
    "components/auth/PolicyConsentDialog.tsx",
    "components/contact/ContactForm.tsx",
    "components/dashboard/StudioSessions.tsx",
    "components/legal/ContactCard.tsx",
    "components/subscription/PlanButtons.tsx",
    "components/SEO/ToolFAQ.tsx",
    ...["AboutPageContexts", "ContactCenter", "LandingPageContexts", "PricingSubscriptionMatrices", "WorkspaceConfigurations"].map((n) => `components/admin/${n}.tsx`),
];

const PALETTE = "(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)";
const guards: Array<[string, RegExp]> = [
    ["bridge utility", /\b(?:accent-subtle|surface-secondary|surface-card|surface-elevated|surface-hover|border-subtle|muted-foreground|primary-container)\b|var\(--(?:accent|border|card|card-foreground)\)/],
    ["bridge Tailwind name (bg-card, border-border, text-muted-foreground, bg-accent)", /\b(?:bg|text|border|ring|divide)-(?:card|border|muted-foreground|accent|accent-foreground|primary-foreground|card-foreground|secondary)\b/],
    ["palette colour utility", new RegExp(`\\b(?:bg|text|border|ring|from|to|via|fill|stroke|divide|outline|decoration|shadow)-${PALETTE}-\\d{2,3}\\b|\\b(?:bg|text|border)-(?:white|black)\\b`)],
    ["hard-coded colour literal", /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/],
    ["gradient", /gradient/],
    ["dark: class", /\bdark:/],
    ["opacity tint on a colour", /\b(?:bg|border|text|ring|from|to|via)-\[var\(--[a-z-]+\)\]\/\d+|\b(?:bg|border|text)-(?:background|foreground|card|muted|primary|surface|container)\/\d+|\b(?:bg|border|text)-(?:white|black|[a-z]+-\d{2,3})\/\d+/],
    ["text-white / text-black", /\btext-(?:white|black)\b/],
    ["text under 11px", /text-\[(?:[0-9]|10)(?:\.\d+)?px\]|text-\[0?\.[0-6]\d*rem\]/],
    ["rounded shape other than the radius tokens", /\brounded-(?:3xl|2xl|xl|lg|md|full)\b/],
    ["blur shadow or backdrop blur", /\bshadow-(?:sm|md|lg|xl|2xl)\b|\bbackdrop-blur/],
    ["weight 700+ (Plex Sans loads 400/600, Fraunces 500)", /\bfont-(?:bold|extrabold|black)\b/],
];
for (const file of pageFiles) {
    const src = read(file).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    for (const [name, pattern] of guards) {
        const hit = src.split("\n").find((line) => pattern.test(line));
        assert.ok(!hit, `${file}: ${name}: ${hit?.trim()}`);
    }
}

// --- Component contracts -----------------------------------------------------------------------------------------------------------
const shell = read("components/auth/AuthShell.tsx");
assert.match(shell, /AlertCircle[\s\S]*?CheckCircle2|CheckCircle2[\s\S]*?AlertCircle/, "AuthNotice always carries an icon (error and success)");
assert.match(shell, /<Roller/, "auth loading uses the Roller");
for (const route of ["login", "register", "forgot-password", "reset-password", "verify-email"]) {
    const src = read(`app/(site)/${route}/page.tsx`);
    assert.match(src, /AuthLoading|AuthCard/, `${route} uses the shared auth shell`);
    assert.ok(!/Loader2/.test(src), `${route} has no spinner (Roller or PRESSING state instead)`);
}
for (const route of ["login", "register", "forgot-password", "reset-password"]) assert.match(read(`app/(site)/${route}/page.tsx`), /<Button[^>]*loading=/, `${route} submit uses the PRESSING loading state`);

const pricing = read("app/(site)/subscribe/page.tsx");
assert.match(pricing, /<h1[^>]*>Pricing<\/h1>/, "the transient free / unknown state has a real h1");
assert.match(pricing, /isFreeOperatingMode && <Badge variant="stamp">Free<\/Badge>/, "the FREE stamp only renders in free billing mode");
assert.ok((pricing.match(/<h1\b/g) ?? []).length === 2, "one h1 per render branch (state and plans)");

const states = read("app/not-found.tsx") + read("app/(site)/error.tsx") + read("app/(site)/dashboard/loading.tsx");
assert.match(states, /code="404"/, "404 page shows the mono code");
assert.match(read("app/(site)/error.tsx"), /onClick=\{reset\}/, "the error page has a reset button");
assert.match(read("app/(site)/dashboard/loading.tsx"), /<Roller/, "the loading page uses the Roller");
const faq = read("components/SEO/ToolFAQ.tsx");
assert.ok(!/ld\+json|JSON\.stringify/.test(faq), "ToolFAQ restyle did not touch structured data");

console.log("pressRoomPagesContrast: ok");
