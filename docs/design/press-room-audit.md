# Press Room — code audit and stage plan (discussion draft)

Read-only audit of `pdfnest` at `main` (b23922e, clean tree). No source, CSS, config, test or dependency was changed.
**Method.** `rg` over `app components lib context hooks` (`*.ts`, `*.tsx`, `*.css`; 425 tracked files; tests, `scripts/`, `scratch/`, reports excluded). Numbers are match counts ("m") and file counts ("f"), not unique values. Patterns are in the appendix; counts can be re-run. Import counts use a path regex (`from '…/Name'`), so treat 0 as "check with the graph before deleting".
Companion: `press-room-spec.md` (tokens, patterns, rules).

---

## 1. Where things live today

| Concern | Current state |
|---|---|
| Tokens | `app/globals.css` (680 lines): `:root`, `[data-theme="light"]`, `[data-theme="dark"]` blocks (duplicated `:root`/light), then `@theme inline` mapping 23 `--color-*` + fonts. No `tailwind.config.*` (Tailwind v4, `@tailwindcss/postcss`). |
| Token names (defined) | `--background --foreground --surface --surface-card --surface-elevated --surface-hover --surface-secondary --card --card-foreground --muted --muted-foreground --border --border-subtle --primary --primary-foreground --primary-container --primary-tint --secondary --secondary-foreground --accent --accent-hover --accent-foreground --accent-muted --accent-subtle --header-bg --header-border --terminal-* --ring --md-tok-*` (6 syntax tokens). |
| Used `var(--…)` (top) | `--border` 1072, `--muted` 669, `--foreground` 663, `--background` 441, `--muted-foreground` 367, `--card` 340, `--primary` 169, `--accent` 107, `--surface-secondary` 40, `--surface-hover` 39, `--accent-subtle` 38, `--surface-card` 37. Rarely/never: `--header-bg` 2, `--primary-tint` 0, `--secondary` 1. Used but undefined: `--font-geist-sans/-mono` (set by next/font), `--font-height`, `--rotate`, `--scale-x` (component-local). Arbitrary-value `-[var(--x)]` classes: **1484 m / 145 f** (the app is already mostly token-driven; the violet is the token *values* plus hard-coded palette classes). |
| Studio tokens | `components/studio-v2/studioV2Tokens.css` (505 lines, imported by `globals.css`): `--studio-*` set (surface, border, cta `#705ca8`, accent `#9f91c2`, focus `#b6a5e6`, violet…) and `.studio-v2-*` rules. **Dark only** (no `data-theme`). |
| Analyzer tokens | No separate set. Analyzer uses base tokens + `--md-tok-*` + `--primary-container` (6 uses, `#7c3aed` in both themes) + Tailwind palette chips (emerald/amber/rose/red/blue). |
| Fonts | `app/layout.tsx`: `next/font/google` `Geist` for sans and (**bug**) `Geist` again for mono (`Geist_Mono` is imported but unused), so `--font-geist-mono` is Geist sans and `font-mono` renders sans (194 `font-mono` uses). `body` uses `var(--font-geist-sans)`; `@theme` maps `--font-sans/--font-mono`; `studioV2Tokens.css` has 6 `--font-geist-*` refs; `opengraph-image.tsx` assumes Geist. |
| Theme switching | `next-themes` (`ThemeProvider`: `attribute="data-theme"`, `defaultTheme="dark"`, `enableSystem`, `disableTransitionOnChange`); `<html data-theme="dark">` hard-coded; `ThemeToggle` flips light/dark (no "system" state). `@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *))`. **The app does not follow the OS by default** (defaultTheme dark). One file mentioning `prefers-color-scheme`. |
| Anchor rule | `a { color: inherit; text-decoration: none }` unlayered (`globals.css`): beats Tailwind colour utilities (v4 utilities live in a layer). Workaround today: `text-[color:var(--accent-foreground)]!` on Header "Create Account", and `analyzerContrast.test.ts` asserts that string. |
| Global decoration | Violet radial gradients on `body`, dot-grid `body::before` (24px), violet `::selection` (`rgba(124,58,237,.35)`), violet focus outline, blur/glow helpers (`.glass`, `.glow-*`, `.hover-border-glow`, `.text-gradient-platen`, `.platen-panel*`, `.platen-input`, `.btn-*-platen`, `.platen-chip`): 31 m, **all inside `globals.css`; no TSX uses them** (dead after earlier refactors). |
| Motion | `floatSlow`/`pulseSoft` keyframes; `animate-*` utilities 221 m / 103 f (mostly Tailwind `animate-spin/pulse`); `prefers-reduced-motion`/`motion-reduce`: **2 m in 1 f** (`MobileNav.tsx`). No global reduced-motion rule. |
| Mobile input rule | Unlayered rule forces 16px text on inputs below `md` (iOS zoom); `mobile-nav-a11y.spec.ts` asserts it. Keep. |
| Icons | `lucide-react`, 167 files; no Material Symbols. |
| Logo | `components/ui/Logo.tsx` swaps `public/platen-logo.svg` / `platen-logo-dark.svg` (out of scope). |

## 2. Colour usage outside the tokens

| Category | Count | Top files |
|---|---|---|
| Tailwind violet/purple/indigo/fuchsia utilities (bg/text/border/ring/from/to/via/fill/stroke…) | **1104 m / 115 f** (indigo 1013 / 110; purple 39 / 15; violet 52 / 8; fuchsia 0; the three sum to the total) | `admin/ContactCenter.tsx` 28, `admin/page.tsx` 26, `ImagesToPdfWorkspace` 21, `studio/tools/CropTool` 20, Underline/Strikeout/Highlight workspaces 19 each |
| pink/rose utilities (not requested, same family) | 141 m / 30 f | `RepositoryAnalyzerWorkspace` 9, `HotspotExplorer` 7 |
| Other Tailwind palette (slate/gray/zinc/neutral/stone/red/orange/amber/yellow/lime/green/emerald/teal/cyan/sky/blue) | 1500 m / 145 f | `studio/tools/RedactTool` 23, `GlobalNotifications` 20, `PageNumbersWorkspace` 19, `PdfToMarkdownWorkspace` 18 |
| `bg|text|border-white/black` (+ `/opacity`) | 420 m / 117 f | `StudioV2Header` 25, `StudioV2Inspector` 14 |
| Hex literals (`#rgb/#rrggbb/#rrggbbaa`) | 724 m / 32 f (425 in TSX, 299 in the two CSS files) | `studioV2Tokens.css` 198, `globals.css` 101, `StudioV2Inspector` 78, `StudioV2Header` 38, `StudioV2MarkupPanel` 21 |
| Arbitrary hex in class (`bg-[#…]`) | 273 m / 13 f | `StudioV2Inspector` 74, `StudioV2Header` 38, `StudioV2MarkupPanel` 18 |
| `rgb()/rgba()` literals | 206 m / 11 f | `studioV2Tokens.css` 95, `globals.css` 43; TSX: `GlobalNotifications` 3, `MarkupPdfPreview` 3 |
| `hsl()/oklch` / `color-mix` | 0 / 1 (`studioV2Tokens.css`) | |
| Gradient backgrounds (`bg-gradient-to-*`, `linear/radial/conic-gradient`) | 50 m / 16 f | `studioV2Tokens.css` 11, `globals.css` 9, `subscribe/page` 9, `dashboard/page` 3, `admin/page` 3 |
| **Gradient text** (`bg-clip-text`, `background-clip:text`, `.text-gradient-platen`) | 7 m / 5 f | `globals.css` 3 (one class, unused), `subscribe/page`, `about/page`, `terms/page`, `studio/StudioHeader` |
| `bg-[var(--accent)]`-style (accent used as bg/text/border/ring/fill/stroke) | 160 m / 24 f; **bg only 70 m / 20 f** | `Home.tsx` 45 (12 bg), `Header.tsx` 23 (7 bg), `ToolsDirectory` 9, `StudioSessions` 8, `RepositoryAnalyzerDownload` 7 (all bg), `PdfUploader` 7 |
| `--studio-*` refs | 215 m / 12 f (65 inside the token file) | `StudioV2Inspector` 29, `StudioV2Header` 12, `StudioV2CompressPanel` 10 |
| `.studio-v2-*` classes | 702 m / 19 f (390 in the token file) | `StudioV2Header` 54, `StudioV2Inspector` 50, `StudioV2EditWorkspace` 20 |
| `dark:` variant | 328 m / 84 f | `CompressPdfWorkspace` 18, `ImagesToPdfWorkspace` 16, `RepositoryAnalyzerWorkspace` 13 |
| Inline `style={{…}}` colour props (narrow regex) | 14 m / 12 f | `StudioV2ColorPicker` 2, `opengraph-image` 2, Underline/Strikeout/Highlight/CandidateWordSelection 1 each |
| SVG `fill=/stroke=` literal colours | 8 m / 1 f (`admin/page.tsx`); 0 elsewhere | |
| `rounded-full` (pill badges, dots, avatars) | 167 m / 74 f | `ContactCenter` 10, `StudioV2Canvas` 8, `ImagesToPdfWorkspace` 7, `Home` 6 |
| Shadows (`shadow-*` / `box-shadow`) | 385 m / 140 f | `studioV2Tokens.css` 22, `privacy/page` 18, `Home` 17 |
| Text below 11px (`text-[Npx]`, N ≤ 10) | 273 m / 75 f; `text-[11px]` 194 m | (inventory for the 11px floor in the spec) |

**Area view** (violet/purple/indigo + hex + rgb literals): `components/studio-v2` 688, `components/tools` 488, `components/studio` (legacy) 278, `app/(site)` 253, `components/admin` 55, `components/pdf` 32, `components/contact` 20, `components/ui` 17, `components/editor-v2` 13, `components/auth` 12.
**Analyzer** (15 files in `components/tools/RepositoryAnalyzer*.tsx` + `explorers/`): 279 palette/white/black utility m, 26 `accent-subtle`, 65 `dark:`, 6 `primary-container`, 0 hex.
Violet-named utilities concentrate in `RepositoryAnalyzerArchitectureSummary` (10), `editor-v2/SharedEditor` (5), `RepositoryAnalyzerWorkspace` and `StudioV2Entry` (4 each).

**Reading:** because indigo is hard-coded (1013 m), changing only the CSS tokens recolours most chrome but leaves ~110 files visibly violet. See stage 1b.

## 3. Routes (every `page.tsx`: 31)

| Area | Pages | Count |
|---|---|---|
| Home | `(site)/` | 1 |
| Tools | `(site)/tools`, `(site)/[toolId]`, `[toolId]/workspace`, `[toolId]/download` (dynamic: serve all 54 tools; `[toolId]` has 7 files, `ClientToolLayout`) | 4 |
| Auth | `login`, `register`, `forgot-password`, `reset-password`, `verify-email` | 5 |
| Account | `dashboard`, `dashboard/settings`, `dashboard/studio-sessions` | 3 |
| Billing | `pricing`, `subscribe`, `billing`, `billing/complete` | 4 |
| Info / legal | `about`, `contact`, `developing-tools`, `privacy`, `terms`, `cookies`, `refund`, `acceptable-use`, `security` | 9 |
| Admin | `admin`, `admin/contact`, `admin/content` | 3 |
| Studio | `studio` (legacy, `components/studio`, 37 files), `studio-v2` (21 files) | 2 |

Layouts: 17 (`(site)/layout` mounts Header/Footer; studio routes carry their own headers). **No `error.tsx`, `not-found.tsx`, `loading.tsx` or `global-error.tsx` exist**: 404 is Next's default (`ClientToolLayout` calls `notFound()`). Stage 6 would add these (a UI addition, so an owner decision).

## 4. Shared layout and primitives (files importing each)

| Component | Users | Notes |
|---|---|---|
| `Header` / `Footer` | 1 each (`(site)/layout`) | Header 75 var uses, 23 accent; Footer 41 var uses, ~17 links, uses `billingPolicy` |
| `ClientToolLayout` (context + shell) | 54 (46 `components/tools`, 3 `components/pdf`, 1 shared, 4 under `[toolId]`) | the real tool shell |
| `PdfToolHero` | 43 | has unit test asserting default class `text-[var(--primary)]` |
| `PdfActionButton` | 41 | the main CTA |
| `PdfFileInfo` | 37 | file name/size row |
| `ProcessingModeSelector` | 22 | Device/Cloud choice |
| `PdfUploader` (the live dropzone; `type="file"` in 9 files) | 10 | `PdfDropzone` (the `react-dropzone` wrapper) has **0 importers** |
| `PdfToolLayout` | 3 | |
| `PdfProgressTracker` | 4 | the progress/roller target; most workspaces render their own progress |
| Result/receipt | `[toolId]/download/page.tsx` + per-workspace result blocks | no shared receipt component |
| `ToolsDirectory`, `ToolSearch`, `Stat`, `MobileNav`, `BackendStatusBanner`, `SkipToContent` | 1 each | |
| `CommandSystem` (Ctrl/⌘K palette) | 2 | dialog; asserted by tests |
| Toasts | `lib/notify` (57 importers) → `GlobalNotifications` (custom; 20 palette uses, 3 rgba); `sonner` is imported only by `EmailButton` | |
| `BackendUnavailableNotice` / `BackendOnlyToolGuard` | 5 / 3 | |
| `PasswordField` | 8 | auth + settings |
| `Logo` | 4 | |
| `ThemeToggle` | 2 | |
| `OcrLanguagePicker` / `OcrLimitsNotice` / `PageThumbGrid` / `SignaturePad` | 4 / 2 / 2 / 3 | |
| Dead candidates (0 importers by regex) | `PdfDropzone`, `ui/checkbox`, `ui/IconResolver`, `pdf/PageSelector` | verify before touching |
| **No shared primitive** | Button, Badge, Card, Tabs, Modal, Input, Select | ad hoc per file: **648** `<button`, 13 dialog files (`role=dialog`/`aria-modal`), 2 tab implementations (`MarkdownPreview`, `StudioV2Header`), 6 `<table`, 34 `<select`, 14 checkboxes, 6 range inputs |

Tool workspaces: 50 `*Workspace.tsx` + 5 helpers in `components/tools` (+10 analyzer explorers) and 21 `components/studio/tools`. The 54 tools by category: organize 11, edit 14, convert 10, create 9, security 5, optimize 3, studio 2.

## 5. Tests a restyle can break

Totals: 310 spec/unit files (181 `tests/unit`, 59 `tests/e2e`, 17 `tests/tools`, rest top-level). **No screenshot, `toHaveScreenshot` or snapshot tests exist**; no visual-regression baseline (`edit-pdf-visual-regression.spec.ts` compares computed styles before/after selection, not images). Playwright projects: chromium only.

| Test | What it asserts | Risk |
|---|---|---|
| `tests/unit/analyzerContrast.test.ts` | Reads `globals.css` `[data-theme="light|dark"]` blocks by regex; AA pairs for `--muted-foreground` on 6 surfaces, md/analyzer pairs, `--primary-foreground` on `--primary`; requires `accent-subtle` as `rgba()`; **asserts `--primary-container` is `#7c3aed` in both themes**; white on container; Tailwind chip hexes (emerald/amber/rose/red/blue); no `bg-[var(--accent)]` or `text-white` on `--primary` in 15 analyzer/markdown files; **Header must contain `text-[color:var(--accent-foreground)]!`**; `@custom-variant dark` wired to `data-theme` | **will fail on stage 1** by design; rewrite alongside tokens (stage 1) and again for analyzer (stage 5) |
| `images-to-pdf-custom-layout.spec.ts` | `toHaveClass(/ring-2 ring-indigo-500/)` (2×), `not.toHaveClass(/opacity-75/)` | breaks if indigo classes are renamed (stage 4) |
| `tests/helpers/pdf-tool.ts` (used by 19 specs) | primary button = `button.from-indigo-500` (falls back to verb regex); diagnostics `.font-mono, [class*="progress"]` | selector drift; fallback hides it |
| `pdfToolHero.test.ts` | default icon class `text-[var(--primary)]`; custom `text-blue-500`/`text-indigo-500` preserved | stage 3 if default class changes |
| `workspace-hero.spec.ts` | `.text-center svg.lucide-hash`, `svg.lucide-pen-tool`, h1 text | hero wrapper class `text-center` |
| `tools-category.spec.ts` | `span.font-mono` code labels in cards, "Showing N tools", absence of "Search & Filter All Utilities" | **mono codes must stay `span.font-mono`** |
| `full-site-audit.spec.ts` | `main section div` containing "N PDF Tools Available" (home/tools) and "N Document Utilities" (second test, same page) | **text contract on `/tools`**; two tests assert different strings, so one is stale or conditional: resolve before stage 3 |
| `wave7-final-acceptance.spec.ts` | `.border-dashed` (a dashed target box, likely the dropzone), `.cursor-crosshair`, `.cursor-move` in markup/crop specs | platen-bed dashed inner must keep `border-dashed`; keep cursor classes |
| `mobile-nav-a11y.spec.ts` | `aria-current`, skip link, dialog `transitionProperty`, 16px input font on mobile, search placeholder "Search tools..." | stage 2 |
| `landmarks-and-palette.spec.ts`, `a11y-001/002` | one `<main>` per route, command palette dialog name/placeholder, contact labels | stage 2/6 |
| `edit-pdf-*` (5 specs) | computed `backgroundColor`/`color` of text inputs, relative active vs inactive | low (relative) |
| `studio-v2-*` e2e (33 specs, 59 e2e total) | `toHaveClass(/ring-2/)` on `[data-page-id]` tiles and overlays, `.studio-v2-document-copy`, `header { overflow-x: visible }` | stage 5: **keep class names**, change values |
| Source-reading unit tests | `markupActivity`, `candidateWordSelection`, `analyzerFolderUpload`, `sourceAccurateClaimsUi`, `searchableWorkspaceInput`, `dashboardAuthGuard` read component source; none assert colour classes (checked) | low; re-run |
| Hex in `tests/**` (91 m / 25 f) | PDF content colours (markup, redact, fixtures), not UI | none |

Run before/after each stage: `npm run test:unit`, `npx tsc --noEmit`, `npm run lint`, `npx playwright test smoke.spec.ts landmarks-and-palette.spec.ts mobile-nav-a11y.spec.ts tools-category.spec.ts`.

## 6. Assets with baked-in colours (note only, out of scope)

| Asset | Baked colours |
|---|---|
| `public/platen-logo.svg` (23 KB), `platen-logo-dark.svg` (30 KB) | greys (`#585959`, `#F4F3F4`…); not violet |
| `public/pdfnest-logo.svg` | `#6366f1`, `#d946ef`, `#1e1b4b` (legacy brand; check if referenced) |
| `app/icon0.svg`, `icon1.png`, `apple-icon.png`, `favicon.ico`, `public/web-app-manifest-*.png` | icon art |
| `app/opengraph-image.tsx`, `twitter-image.tsx` | `#0B0C0F`, `#F5F7FA`, `#7c3aed`, `#d2bbff` hard-coded (ImageResponse cannot read CSS vars) |
| `app/manifest.json` | `theme_color`/`background_color` `#ffffff` |
| Backend-generated diagram SVGs (Analyzer) | palette owned by the generator; shown via `<img>` data URI |

---

## 7. Stage plan

Size: small ≤ 8 files, medium 9–25, large > 25 (files touched, not lines). Order is mostly strict; 4 and 5 can run in parallel once 3 lands.

| # | Stage | Files / areas | Size | Risks | Verification |
|---|---|---|---|---|---|
| 1 | **Foundation** | `app/layout.tsx` (`next/font`: Fraunces (opsz axis, weight 500), Plex Sans 400/600, Plex Mono 500; remove Geist; fix the mono bug; keep `--font-geist-*` as aliases until stage 5), `app/globals.css` (remap `:root`/`[data-theme]` to Paper/Darkroom keeping names; add `--ink`, `--outline`, `--secondary-accent`, `--surface-container`, `--shadow-ink`, radius/shadow/motion tokens; extend `@theme inline`; move `a{color:inherit}` into `@layer base`; delete dead helpers, violet backgrounds/grid, gradient text class; reduced-motion; grain; selection/focus/scrollbar), `ThemeProvider.tsx` (`defaultTheme="system"`), `Header.tsx` (drop the `!` workaround), `tests/unit/analyzerContrast.test.ts`, `manifest.json` (optional) | small (~6) | Whole site recolours but stays half-violet (1013 indigo utilities); `--accent` meaning changes (70 solid-bg uses); font swap shifts layout (mono was actually sans, so 194 `font-mono` places widen); `a` layering can change link colours elsewhere; analyzer test must be rewritten, not relaxed | `test:unit`, `tsc`, `lint`, `next build`; contrast script on both themes; smoke screenshots 390/1440 × 2 themes; check CLS and font weights actually loaded |
| 1b (proposal) | **Palette bridge** | `@theme`: remap `--color-indigo-*`, `--color-violet-*`, `--color-purple-*`, pink/rose to Press Room tints so existing class names (and the 3 tests that assert `indigo` classes) keep working | trivial (1 file) | Derived ramps would be new values; names lie ("indigo" = vermilion); must be deleted in stage 7 | screenshot diff; grep shows 0 `-indigo-` in stage-7 cleanup |
| 2 | **Chrome and primitives** | `Header`, `MobileNav`, `Footer` (colophon), `ThemeToggle`, `CommandSystem`, `GlobalNotifications`, `BackendStatusBanner`, `SkipToContent`, `ui/*` (12), `Logo` wrapper only; **new CSS component classes** in `globals.css` (`.btn*`, `.badge*`, `.tab*`, `.card-sheet`, `.field`, `.note`) so 50+ files adopt by class swap instead of 648 hand edits | medium (~20) | Header is the most-asserted component (aria-current, skip link, dialog names, 16px mobile inputs); account menu and admin links need states the mockup lacks; policy-gated Pricing link must survive | `mobile-nav-a11y`, `landmarks-and-palette`, `a11y-001/002`; keyboard walk; axe-style pass on header/footer |
| 3 | **Home, directory, tool shell** | `Home.tsx` (101 var uses), `ToolsDirectory`, `ToolSearch`, `Stat`, `(site)/tools/page`, `ClientToolLayout`, `PdfToolHero` (43 users), `PdfActionButton` (41), `PdfFileInfo` (37), `ProcessingModeSelector` (22), `PdfUploader` (10; platen bed), `PdfProgressTracker` (roller), `[toolId]/download` (receipt), processing/retention cards, `BackendUnavailableNotice`, `BackendOnlyToolGuard` | medium (~20) | Re-skins the top of all 54 tools at once; dynamic content (counts, free claim, limits) must be wired, not hard-coded; text contracts ("N PDF Tools Available", "Showing N tools", `span.font-mono`, `.border-dashed`, `.text-center svg.lucide-*`); "free" wording must follow `billingPolicy.mode` | `tools-category`, `full-site-audit`, `workspace-hero`, `uploader-privacy`, `smoke`, `pdfToolHero` unit; 3 representative tools end to end (merge, compress, edit) in cloud and device mode |
| 4 | **Workspace sweep** | 50 workspaces + 5 helpers in `components/tools`, remaining `components/pdf` (~15), `components/shared`, `editor-v2` (2). Mechanical replacement of palette/indigo/hex with tokens and the stage-2 classes; batch by category: 4a organize + security + optimize (19 tools), 4b edit + create (23), 4c convert (10) | large (~75) | Volume, not difficulty (488 literal colours in `components/tools`); class-asserting specs (`ring-indigo-500`, `from-indigo-500`); per-tool states (drag, processing, error) only visible by running each | per batch: tsc/lint, the batch's category specs, grep count of off-token colours must drop to 0 for the touched files, screenshot of each tool idle + result in both themes |
| 5 | **Studio and Analyzer** | 5a `studioV2Tokens.css` (505 lines; 198 hex, 95 rgba, 11 gradients) + 21 `studio-v2` files (688 literals) → retire `--studio-*` (alias, migrate, delete); 5b legacy `components/studio` (37) + `app/studio`; 5c Analyzer (15 files), `MarkdownView`/`MarkdownPreview`, `--md-tok-*`, diagram frame | large (~85) | Studio is **dark-only today**: Press Room needs a Paper Studio (new design); 33 Studio e2e specs depend on class names (702 `.studio-v2-*` uses: keep names); dense editor with canvas overlays needs tokens not grain; rewriting the analyzer contrast assertions; legacy `/studio` may be dead | `studio-v2-*` e2e + `studio-compatibility` project; `analyzerContrast` rewritten; repository-analyzer specs; contrast pass in both themes on Studio toolbar/inspector |
| 6 | **Auth, pricing, about, FAQ, legal, error/empty** | `login/register/forgot/reset/verify` (5 pages, `AuthModal`, `PolicyConsentDialog`, `PasswordField`), `pricing`, `subscribe`, `billing*`, `about`, `contact`, 6 legal pages, `dashboard*` (3), `admin*` (3 + `components/admin`), `ToolFAQ`; **new** `not-found`, `error`, `loading` if approved | medium (~35) | Gradient text on subscribe/about/terms; admin tables dense (indigo 54 m); billing copy must stay mode-correct; error/404 pages do not exist today | `a11y-002`, auth specs, billing policy unit tests (`billingPolicyUi`, `billingPolicyContext`), screenshots of each page |
| 7 | **QA sweep** | Playwright screenshots (390/1024/1440 × Paper/Darkroom × reduced-motion) on a local stack; in-page contrast script over every route; font weights and CLS; remove bridge, dead tokens (`--primary-tint`, `--primary-container`, `--accent-*` aliases, `--font-geist-*`, `.studio-v2` literals), dead helper components (`PdfDropzone`, …); `grep` budget = 0 off-token colours; add a visual regression baseline | medium | Findings can reopen earlier stages; no baseline exists to diff against | green unit + Playwright suite; zero axe/contrast failures; zero console errors; documented before/after screenshots |

### Better split (proposed)

1. **Add 1b (palette bridge).** Without it the branch is visibly half-violet from stage 1 until stage 6, which blocks review. Cost: one block in `globals.css`, deleted in stage 7.
2. **Move the shared tool shell (the `PdfUploader`/`PdfToolHero`/`PdfActionButton` set) before the directory.** Those five files reach every tool; the directory and home reach two pages.
3. **Split stage 5.** Analyzer + Markdown (15 + 2 files, light-capable, already token-driven) can land with stage 4; Studio (dark-only, needs a new light design) is its own stage and the largest risk. If the owner chooses "Studio stays Darkroom-only", stage 5a shrinks to a token swap.
4. **Do a mid-point checkpoint after stage 3**: screenshot review with the owner before the 75-file sweep.
5. **Stage 4 as codemod + review**: a scripted palette→token map (`indigo-500`→`primary`, `slate-*`→`muted`…), run per batch, reviewed by diff and screenshots; keeps behaviour untouched.
6. Resolve the two conflicting `/tools` text assertions in `full-site-audit.spec.ts` as a test-only fix before stage 3.

### Owner decisions (short question, recommended default)

| # | Question | Recommended default |
|---|---|---|
| 1 | Follow the OS theme by default (`defaultTheme="system"`)? Today's default is dark, and `<html data-theme="dark">` is hard-coded | Yes; toggle overrides and persists |
| 2 | Studio: add a Paper (light) Studio, or keep Studio Darkroom-only? | Darkroom-only for the first release; Paper Studio as a follow-up |
| 3 | Legacy `/studio` (`components/studio`, 37 files): restyle or retire? | Check traffic/links; if unused, exclude from the redesign |
| 4 | Pills (`rounded-full`, 167 m): square them (2px) everywhere, or keep round for avatars/status dots? | 2px for badges/chips; keep round only for dots and avatars |
| 5 | Keep lucide icons (167 files) instead of Material Symbols? | Yes, no new dependency |
| 6 | Dark hard shadow `#0A0907` is invisible (1.07:1): use `--outline` for dark offsets? | Yes (visible 1.52:1) |
| 7 | Form-field resting border: `--muted` (passes 3:1) instead of the mockup's `--outline` (1.3–1.5:1)? | Yes for tool/auth/settings fields; keep outline on header search |
| 8 | Vermilion is both brand CTA and error colour: keep, with icon+label on every error? | Yes |
| 9 | Brown/ochre (Security/Studio tab hues) are near-identical in Paper; accept, or adjust one? | Accept; labels carry meaning; revisit in QA |
| 10 | Add `not-found`/`error`/`loading` pages (none exist)? | Yes, minimal, same shell; copy unchanged |
| 11 | Dynamic claims: show FREE stamp / `$0` / "free cloud processing" only when `billingPolicy.mode === "free"`; otherwise hide the stamp and show the tool count/limit? | Yes |
| 12 | Tool codes (ORG-01…): derive from category + order, or add a stable id to `toolsData`? | Add a stable `code` field only if ids must survive reordering; else derive |
| 13 | Directory stat row: 7 categories × counts derived from data; drop "Press Edition No. 04" and theme-specific straps | Yes; one strap per page |
| 14 | OG/Twitter image and `manifest.json` colours (out of scope) still show violet | Leave for a later brand task |
| 15 | Palette bridge (1b): accept a temporary shim? | Yes |
| 16 | Grain: ship on page background only, off for Studio/Analyzer, off under reduced motion? | Yes, opacity tuned in QA |

---

## Appendix: patterns used

`rg -o` / `rg -l` with `-g *.ts -g *.tsx -g *.css` over `app components lib context hooks`:
indigo/violet/purple/fuchsia `(?:bg|text|border|ring|from|to|via|fill|stroke|shadow|outline|divide|decoration|accent|caret)-(violet|purple|indigo|fuchsia)-[0-9]{2,3}`; hex `#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b`; `rgba?\(`, `hsla?\(`; gradients `bg-gradient-to-|bg-linear-to-|linear-gradient\(|radial-gradient\(|conic-gradient\(`; gradient text `bg-clip-text|text-gradient|background-clip:\s*text`; accent misuse `(bg|text|border|ring|from|to|via|fill|stroke)-\[var\(--accent[a-z-]*\)\]`; `--studio-`; `studio-v2-[a-z-]+`; `\bdark:`; `text-\[(?:[0-9]|10)(?:\.[0-9]+)?px\]`; page list `git ls-files 'app/**/page.tsx'`; import counts `from ['"][^'"]*/Name['"]`. Hex regex also matches the 6 hex digits of short anchors/IDs, so hex counts are upper bounds (`#rrggbb` inside URLs, test ids and CSS ids are rare in these files).
