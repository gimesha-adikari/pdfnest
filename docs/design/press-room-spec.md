# Press Room — design spec (discussion draft)

Scope: visual redesign only (no routes, SEO, functionality or copy-meaning changes). English only. No logo/favicon/social-image work.
Sources: six Stitch mockups (`home`, `tools_directory`, `merge_pdf` × Paper/Darkroom) and six screenshots of them, read as text. Nothing was rendered or fetched.

**Traceability key.** `TC` = Tailwind config embedded in every mockup (identical in all six: `diff` of the heads shows only the `<title>` and a `.free-stamp` rule on home). `CSS` = inline `<style>`. `HTML` = classes/inline styles in the body. **(D)** = derived, not in the mockups; the rule used is stated. Anything without a tag or (D) is a mockup value.

Light and dark files are structurally identical: `<html class="dark">` plus theme-dependent copy are the only differences (see §7), so one component set serves both themes.

---

## 1. Colour tokens

Mockup names are `light-*`/`dark-*` pairs (TC). Proposed app mapping keeps existing token NAMES where one fits (audit §2).

| Role (mockup name) | Paper (light) | Darkroom (dark) | Existing app token (keep name) |
|---|---|---|---|
| background / on-background base | `#F3EFE6` | `#15130F` | `--background` |
| surface | `#FBF9F4` | `#1F1C17` | `--surface`, `--card`, `--surface-card`, `--surface-elevated` (all alias `surface`) |
| surface-container (extra shade, not in brief) | `#EAE4D7` | `#28241E` | `--surface-secondary`, `--surface-hover` |
| ink (on-background = on-surface = `*-ink`) | `#1C1A16` | `#EDE6D6` | `--foreground`, `--card-foreground` |
| muted (on-surface-variant) | `#6B6458` | `#9C9384` | `--muted`, `--muted-foreground` (merge to one value) |
| outline | `#D9D2C3` | `#3A352C` | `--border`, `--border-subtle` |
| primary (vermilion) | `#C8361D` | `#FF6A4D` | `--primary`, `--accent` (alias), `--primary-container` |
| on-primary | `#FBF9F4` | `#15130F` | `--primary-foreground`, `--accent-foreground` |
| secondary (cyan) | `#1F6F8B` | `#4BA3C3` | new `--secondary-accent` (`--secondary` is currently a neutral surface; rename needed) |
| on-secondary (defined, never used) | `#FBF9F4` | `#15130F` | new, optional |
| stamp shadow ink (CSS literal) | `#1C1A16` | `#0A0907` | new `--shadow-ink` |

Index-tab category colours (HTML inline `border-top-color`, per-theme):

| Category | Paper | Darkroom | Note |
|---|---|---|---|
| Organize | `#C8361D` (=primary) | `#FF6A4D` | |
| Edit | `#1F6F8B` (=secondary) | `#4BA3C3` | |
| Convert | `#B57A1F` amber | `#D99B38` | light fails 3:1 on container (2.87) |
| Create | `#3B6E4C` green | `#5BA373` | |
| Security | `#7C3F2C` brown | `#C97A63` | close to Studio |
| Optimize | `#4A5568` slate | `#8FA0B8` | |
| Studio | `#8C4A27` ochre | `#D18258` | close to Security (see §8) |
| "All" (active) | ink | ink | |

Opacities used: halftone SVG `opacity-15` (muted); fold flap `fill-opacity .35` (outline colour, plus 1px stroke in outline colour). No other alpha, gradient or rgba appears in the mockups.
Inactive tab bg = container; active tab bg = surface. Dropzone inner bg = background (inverted against the surface frame).
Hover colours (HTML): nav/links → ink; card border → ink; card `h3` → primary; "Sign In" → primary; secondary button bg → container.

## 2. Typography

Fonts (HTML `<link>`): Fraunces opsz 9..144, weights 400/500/600; IBM Plex Sans 400/500/600; IBM Plex Mono 400/500. Icons: Material Symbols Outlined (FILL 0, wght 300).
**Weights actually used:** Fraunces 500 only; Plex Sans 400 + 600; Plex Mono 500 only. Load only those (D: drops 4 of the 8 requested weight instances; the `opsz` axis stays).

| Role (TC name) | Family | Size/line | Letter-spacing | Weight | Used for |
|---|---|---|---|---|---|
| display-xl | Fraunces | 64/68 | -1.5px | 500 | home h1 |
| display-xl-mobile | Fraunces | 32/36 | -0.5px | 500 | **defined, never applied** |
| display-lg | Fraunces | 44/48 | -0.75px | 500 | page h1 (directory, tool), home ledger numbers |
| display-lg-mobile | Fraunces | 30/34 | -0.5px | 500 | **defined, never applied** |
| headline-lg | Fraunces | 32/38 | -0.5px | 500 | section h2, directory ledger numbers |
| headline-md | Fraunces | 22/28 | -0.25px | 500 | card titles, wordmark, dropzone title, card icons (size) |
| title-sm | Fraunces | 18/24 | 0 | 500 | **defined, never used** |
| body-lg | Plex Sans | 17/26 | 0 | 400 | hero/page lede |
| body-md | Plex Sans | 15/22 | 0 | 400 | directory search input; search icon size |
| body-sm | Plex Sans | 13/19 | 0 | 400 | card text, header search input, notes |
| label-lg | Plex Sans | 14/18 | 0.2px | 600 | nav, buttons, links |
| mono-md | Plex Mono | 13/18 | 0.4px | 500 | FREE stamp, "VIEW ALL 54 →" |
| mono-sm | Plex Mono | 11/15 | 0.8px | 500 | codes (ORG-01), categories, ledger labels, strap, footer, tabs, note headings |

Per-element overrides (HTML): `tracking-tight` (-0.025em) on wordmark; `tracking-widest` (0.1em) on FREE stamp and directory eyebrow; `tracking-wider` (0.05em) on note headings; `uppercase` on every mono; `tabular-nums` on ledger numbers; `text-balance` on h1 and first note, `text-pretty` on ledes. Body: `antialiased`, Plex Sans. Smallest text anywhere: 11px (no text under 11px). **(D)** responsive rule: apply `-mobile` sizes below `md`.

## 3. Spacing, radii, borders, shadows, motion

**Spacing scale** (TC `spacing`): `gutter-xs` 4, `-sm` 8, `-md` 16, `-lg` 24, `-xl` 32, `section` 56, `page-margin` 32. Container `max-w-6xl` (1152px) + `px-page-margin`. Other fixed sizes: search 240px (`w-60`), icon button 36px, wordmark glyph 28px, fold flap 24px, crop marks 16px at 8px inset, registration targets 16px, upload icon tile 48px, halftone 256px (pattern cell 10, dot r 1.2). Grids: cards `md:grid-cols-3 gap-24`; home ledger 2/4 cols; directory ledger 2/4/7 cols; notes 1/3 cols.
Page rhythm differs: home `py-section gap-section` (56); directory/tool `py-gutter-xl gap-gutter-xl` (32).

**Radii** (TC): none 0, sm/DEFAULT 2, md 3, lg 4. Mockups use `rounded-sm` (2px) only; `rounded-t-sm` for tabs. md/lg unused. **(D)** lg (4px) reserved for dialogs/menus.

**Borders:** 1px `outline` default; hover → ink; focus-within on search → ink. Rules: masthead **double rule** = 1px ink, 4px gap, 1px outline (nested `border-t`); section bar = `border-b` outline under h2; ledger = `border-y` outline + `divide-x` outline; footer `border-t` outline. Dropzone frame 1px ink, inner dashed 1px outline. Margin-note card: 1px outline + `border-l-2` primary. Tab: `border-t-4` category colour + 1px sides; active uses ink for all; tablist `border-b` ink.

**Shadows (CSS):** stamp = `2px 2px 0 #1C1A16`; hover `1px 1px 0`; active `none`. Dark (`.dark` selector → must become `[data-theme=dark]`): same offsets, colour `#0A0907`. No blur shadows anywhere. Cards, hero and notes have no shadow.

**Motion (TC):** `stamp-press` 100ms ease-out (buttons, nav/link colour, icon-button border); `sheet-lift` 150ms `cubic-bezier(.2,0,0,1)` (cards; the easing class is defined but never applied). Defined delays 0. No keyframes. Buttons carry `transition-transform` but only box-shadow changes, so the press is instant; no translate exists. No `prefers-reduced-motion` handling in the mockups. **(D)** press = shadow step + `translate(1px,1px)` on hover/`2px` on active so the offset reads as a press.

## 4. Component patterns (both themes)

| Pattern | Anatomy (mockup) | Light vs dark |
|---|---|---|
| Masthead header | Row: wordmark (28px glyph in primary + "PLATEN" headline-md/tracking-tight) · nav (Home/Tools/About, label-lg, active = primary + 2px primary underline, inactive muted → ink) · search (240px, surface, outline, 2px radius, mono "⌘K") · "Sign In" text · primary stamp "Create Account" · 36px icon button (theme). Below: double rule, then mono-sm strip: left muted, right secondary | identical; icon `dark_mode`/`light_mode`; right strap copy differs (§7) |
| Hero | Surface panel, outline, 32/56 padding, halftone corner at 15% muted, centred max-w-3xl: tilted FREE stamp (rotate -4deg, 2px primary border, primary mono-md, bg = background), display-xl h1, body-lg muted lede, primary + secondary buttons | identical |
| Ledger stats | `border-y` outline, divide-x outline; number in display-lg ink (accent: `$0` primary, `50 MB` secondary), mono-sm muted label below | identical |
| Section bar | headline-lg h2 left, mono-md primary link right ("VIEW ALL 54 →"), border-b outline | identical |
| Folded-corner card | Surface, outline, 2px radius, p-24, flex column: top row = mono-sm muted code (ORG-01) + 22px icon (primary or secondary) with `pr-24` clearance; headline-md title (hover → primary); body-sm muted; footer row with `border-t` outline: category mono-sm muted · "OPEN →" mono-sm primary. Fold: 24px SVG top-right, outline colour. Hover: border → ink, 150ms | identical; fold = outline token per theme |
| Index tabs | `role=tablist`, `border-b` ink, centred, 4px gap; tab = mono-sm uppercase, `px-16 py-8`, container bg, muted text, top rule 4px category colour; active = surface bg, ink text and borders. Below: mono-sm count ("Showing 54 tools") | tab colours per §1 |
| Dropzone (platen bed) | Frame: surface, 1px ink, p-32, four 16px ink crop marks (1.2px stroke) at 8px inset. Header row: left registration target + "PLATEN BED · 8.5×11 / A4" (secondary), right "MAX 50 MB · PDF ONLY" (muted) + target (primary). Inner: dashed outline, background fill, py-56, 48px icon tile (primary), headline-md title, body-sm muted hint, primary stamp button with icon | identical |
| Margin-note card | Surface, outline, `border-l-2` primary, p-24; heading mono-sm ink tracking-wider; body-sm muted | identical |
| Buttons | Primary: primary bg, on-primary text, 1px ink border, 2px radius, stamp shadow, label-lg; sizes `px16/py8` (header), `px24/py8` (with icon), `px32/py16` (hero). Secondary: transparent, ink text + 1px ink border, hover container. Icon: 36px, surface, outline → ink on hover | primary text flips (`#FBF9F4` / `#15130F`); border stays ink token |
| Footer strip | `border-t` outline, `py-24`, two mono-sm muted spans, justified | identical (no links; colophon not designed) |

## 5. Mockup issues

### 5.1 Inconsistencies

| # | Issue | Where |
|---|---|---|
| 1 | Right masthead strap **changes with the theme**: "PRESS EDITION NO. 04 · IN-BROWSER & CLOUD" vs "DARKROOM EDITION · SAFELIGHT VERMILION"; "CATALOGUE INDEX…" vs "DARKROOM CATALOGUE…"; "PRESS STATION…" vs "DARKROOM STATION…". Same page must carry one copy. **Drop "Press Edition No. 04"** (invented) | all 3 pages |
| 2 | Card icon colour has no rule: ORG-02 is secondary on home, primary on directory; Edit/Convert secondary, Security primary, none match the tab colours (Convert amber, Security brown) | home vs directory |
| 3 | Same strings, different casing: "Create Account" (header) vs "Create an account" (hero); "Sign In" Title Case vs sentence case elsewhere | home |
| 4 | Count repeated 3× on the directory (strap, eyebrow "54 DOCUMENT UTILITIES", "Showing 54 tools"); live tests assert both "N PDF Tools Available" and "N Document Utilities" (audit §5) | directory |
| 5 | Vertical rhythm and ledger style differ per page (56 vs 32; display-lg vs headline-lg numbers; left-aligned vs centred) | home vs directory |
| 6 | `display-xl-mobile`/`display-lg-mobile` defined, never applied; hero h1 is 64px at all widths | TC |
| 7 | Header shows 3 nav items and the logged-out state only; no logged-in/account menu, no mobile nav; the app header also has Studio, Repository Analyzer, Dashboard/Admin and a policy-gated Pricing link (`Header.tsx`); at 390px the row only wraps (`flex-wrap`, search hidden below `md`) | all |
| 8 | Tabs are `role=tab` with no `tabpanel`, `aria-controls` or arrow-key spec; they act as filters | directory |
| 9 | Press = `transition-transform` with only a box-shadow change (no transform) → no animation; `ease-sheet-lift` never applied | CSS/TC |
| 10 | Dark stamp shadow selector is `.dark` (class); app uses `data-theme` | CSS |
| 11 | `min-h-[1024px]` (Stitch artefact, `data-stitch-vh`) should be `min-h-screen` | body |
| 12 | Icon set is Material Symbols; app uses lucide-react (167 files). No new dependency planned → map to lucide equivalents | all |
| 13 | Search input removes the focus ring (`focus:ring-0`); no `:focus-visible` style on any link, button, card or tab | all |
| 14 | Margin-note left rule renders unevenly in the screenshots (cards 1–2 pale, card 3 solid) with identical code; likely a render artefact of 2px over 1px border, verify in the build | merge |
| 15 | Screenshot cross-check: all six match the code (layout, copy, colours, theme icon). Screenshots show the dark shadow is not visible | all |
| 16 | Footer says "NO ACCOUNT REQUIRED…" and the note card repeats it; the footer carries no legal links (current app footer has about 17 links) | all |
| 17 | Tab colours Security `#7C3F2C` and Studio `#8C4A27` are close hues (light); five extra hues sit outside the brief's palette | directory |
| 18 | Dropzone has no drag-over, error, disabled or uploading state; `PLATEN BED · 8.5×11 / A4` is decorative invented metadata | merge |

### 5.2 Hard-coded content that must become dynamic

| Mockup string | Source to use | Why |
|---|---|---|
| "54 tools", "54 PRESS UTILITIES", "VIEW ALL 54", "Showing 54 tools", "54 DOCUMENT UTILITIES" | `TOTAL_TOOL_COUNT` / live tool list (`lib/toolsData.ts`, `ToolContext`) | count changes with tools |
| Category counts 11/14/10/9/5/3/2, "7 INDEX CATEGORIES" | derive from tool list by category (current data: 11/14/10/9/5/3/2 = 54) | |
| "FREE" stamp, "free cloud processing", "$0 CLOUD PROCESSING", hero "currently free for everyone" | `billingPolicy.mode === "free"` (`context/AuthContext`); hide or reword otherwise | claim is only true in free mode |
| "50 MB PER SHEET LIMIT", "MAX 50 MB · PDF ONLY" | per-tool accept/limits (not a global constant; limits vary by plan/tool) | |
| "NO ACCOUNT REQUIRED…" (footer, note card) | per-tool/plan policy | |
| Three note cards on merge | `PROCESSING_CARD_COPY`, retention copy in `lib/processingCopy.ts`, `lib/fileRetentionCopy.ts` (legal-sensitive, per-tool disclosure) | |
| Tool codes ORG-01… | derive `<CAT3>-<index>` from category + order (stable ids needed) | not stored today |
| "Edition", "Darkroom Edition · Safelight Vermilion", "Press Station" | drop | invented |
| Header nav/CTA | auth state (`Sign In`/`Create Account` vs account menu) | |

## 6. Contrast (WCAG 2.x, computed from the hex values)

Text pairs used in the mockups (all clear 4.5:1; primary on background is the tightest):

| Pair | Paper | Darkroom |
|---|---|---|
| ink on bg / surface / container | 15.14 / 16.51 / 13.71 | 14.92 / 13.66 / 12.41 |
| muted on bg / surface / container | 5.10 / 5.56 / **4.62** | 6.11 / 5.60 / 5.08 |
| primary on bg / surface | **4.57** / 4.99 | 6.56 / 6.00 |
| secondary on bg / surface | 4.94 / 5.39 | 6.47 / 5.92 |
| on-primary on primary (buttons) | 4.99 | 6.56 |

**Flags:**

| Flag | Value | Verdict |
|---|---|---|
| Text pairs below 4.5:1 in the mockups | none | OK; but **primary on container 4.14** and **secondary on container 4.47** fail if used there (e.g. active link in a tab strip, chips on container) |
| Large text (≥24px) | `$0` primary 4.57 / 6.56; `50 MB` secondary 4.94 / 6.47 | pass 3:1 |
| Text under 11px | none (min 11px mono-sm) | OK; but mono-sm (11px, uppercase, muted) carries essential info (counts, codes): treat 11px as the floor |
| Outline as UI boundary (3:1 non-text) | Paper 1.31 bg / 1.43 surface; Darkroom 1.52 / 1.40 | **fails** for input/search borders (1.4.11). Cards/panels are decorative and exempt |
| Convert tab rule, Paper `#B57A1F` | 2.87 on container (3.17 on bg) | **fails** 3:1 (colour is identity only; label text carries meaning) |
| Dark stamp shadow `#0A0907` | 1.07 on bg, 1.17 on surface | invisible |
| Halftone / fold flap | 1.2:1 | decorative |
| Other tab rules (vs container) | 4.14–6.37 (Paper), 4.74–6.39 (Darkroom) | pass 3:1 |

## 7. Light vs dark differences (complete list)

`<html class="dark">`; tab rule colours (§1); stamp-shadow colour; theme-icon glyph and aria-label ("Switch to Darkroom theme" / "Switch to Paper theme"); halftone pattern id; masthead right strap and `<title>` suffix copy (issue 1). Nothing else differs.

---

## 8. Rules for pieces the mockups do not show

All **(D)**: built only from the tokens/patterns above; no new hue. Numbers are from the spacing/radius/motion scales unless a value is stated.

| Piece | Rule |
|---|---|
| **Processing roller (progress)** | Track 16px high, container fill, 1px ink border, 2px radius. Fill = primary (4.14 / 5.45:1 vs container, ≥3:1). Leading edge = 2px ink "roller" line. Fill carries a 45° hatch of ink at 15% (same budget as the halftone). Label mono-sm uppercase above ("PRESSING · 42%", `tabular-nums`), elapsed/size on the right in muted. Determinate width animates 150ms linear; indeterminate scrolls the hatch at 1s linear. `role=progressbar` + `aria-valuenow`. Reduced motion: no scrolling, static hatch, width jumps. Failed: fill primary + hatch removed + error note (§ below). |
| **Receipt result card** | Surface, 1px outline, 2px radius, `max-w-xl`, folded corner as card. Header: mono-sm "RECEIPT · <tool code>" + tilted done-stamp (like FREE: 2px border, -4deg; success colour, text ink if contrast needs it). Rows: mono-sm muted label left, mono-md ink value right, dotted outline leader between; sizes/page counts `tabular-nums`. Perforation = 1px dashed outline rule (same as the platen bed). Total/summary row under a double rule (1px ink, 4px gap, 1px outline). Primary stamp "Download" + secondary actions below. |
| **Colophon footer** | `border-t` double rule (ink, 4px, outline). Columns = today's footer link groups (tools, studio, company, legal) as mono-sm uppercase muted headings and body-sm links (hover ink + underline). Bottom strip = the mockup footer strip (two mono-sm muted spans) with brand wordmark and ©. Copy comes from current `Footer.tsx`; no invented lines. |
| **Grain** | CSS-only: `body::before` fixed, `pointer-events:none`, behind content (z -1), tiny SVG `feTurbulence` as a data-URI in the stylesheet (no asset). Proposed opacity 0.04 (Paper) / 0.05 (Darkroom), tune in QA. Panels, tables, code, previews, Studio canvas and Analyzer are opaque `surface`, so grain shows only on the page background. `@media (prefers-reduced-motion: reduce)` and `print`: `display:none`. Per-route kill switch `data-grain="off"` on Studio/Analyzer roots. |
| **Button states** | Primary: rest = stamp shadow (§3). Hover: shadow `1px 1px`, translate 1px. Active: shadow none, translate 2px. Focus-visible: 2px ink outline, 2px offset (ink vs bg 15.1 / 14.9). Disabled: container bg, muted text (4.62 / 5.08), outline border, no shadow, `not-allowed`. Loading: label → mono-sm "PRESSING…", 2px indeterminate roller strip at the bottom edge, `aria-busy`, disabled; no spinner. Secondary: hover container; active container + 1px translate; destructive = secondary with primary border and text (4.57 / 6.56 on bg). **Dark shadow:** mockup `#0A0907` is 1.07:1 (invisible); proposed dark offset = `--outline` (visible 1.52:1), the cream ink border keeps the edge either way. Owner decision. |
| **Inputs, selects** | Surface bg, 2px radius, body-md/body-sm, placeholder muted. Fields in tools/auth/settings: border `muted` at rest (5.56 / 5.60 vs surface, meets 1.4.11), ink on hover, ink + 2px ink outline on focus-visible. Header/directory search keeps the mockup `outline` border (has icon + label). Select = same + lucide chevron. Error: primary border + mono-sm message with icon; success: success border. |
| **Checkbox / toggle / slider** | Checkbox 16px, 2px radius, 1px muted border; checked = primary fill + on-primary tick. Toggle 36×20 track: off = container + muted border, on = primary; knob surface with 1px ink border, 100ms (none under reduced motion). Slider: 4px track container + outline border, fill primary, 16px surface thumb with 1px ink border and `1px 1px 0` shadow. |
| **Tabs** | Page-level filters = index tabs (§4), plus `tabpanel`, `aria-controls`, arrow keys. In-panel tabs (Rendered/Raw, Analyzer, settings) = nav pattern: label-lg, active primary + 2px primary underline (4.57 / 6.56 on bg), inactive muted → ink. Inside a container-fill strip use ink for the active label (primary on container fails). |
| **Tables** | Wrapper `overflow-x:auto`, 1px outline, 2px radius. Header: container bg, mono-sm uppercase muted, `border-b` ink, sticky. Rows `border-b` outline, hover container, no zebra. Numbers `tabular-nums` mono-md; padding gutter-sm/md. |
| **Semantic badges / chips** | No pills: 2px radius, mono-sm uppercase, 1px border in status colour, bg = status colour at 10% over surface, **text = ink** (≥11.5:1 everywhere), icon 14px in status colour. Mapping (all from the tab palette): success = green `#3B6E4C`/`#5BA373`; warning = amber `#B57A1F`/`#D99B38`; error = primary; info = secondary. Status-coloured **text** only where ≥4.5 on surface: green 5.67/5.60, error 4.99/6.00, info 5.39/5.92; **amber Paper 3.46 fails → never text**. Tilted stamp variant = 2px status border, -4deg, mono-md. Vermilion is both brand CTA and error: errors always carry icon + label, never hue alone (owner decision). |
| **Modals, toasts, tooltips** | Dialog: surface, 1px ink, 4px radius, hard shadow `4px 4px 0` shadow-ink, backdrop `--scrim`: Paper = ink at 50% (D); Darkroom = page colour `#15130F` at 75% (D, stage 6: ink at 50% is a cream veil that is lighter than the dark dialog surface), headline-md title with 1px outline rule, icon-button close, 150ms fade + 4px rise (none under reduced motion). Toast: surface, 1px ink, `border-l-4` status colour, mono-sm label + body-sm text, `2px 2px 0` shadow, 150ms. Tooltip: ink bg, background-coloured text (15:1), mono-sm, 2px radius, 100ms, no shadow. |
| **Empty / error states** | Panel with dashed outline border (platen bed) and a registration-target glyph; headline-md title, body-sm muted, one primary stamp. Error: `border-l-2` primary (margin-note), mono-sm status label, body-sm detail, secondary "Try again". Copy stays as today. |
| **Pagination** | Row under a `border-t` outline: mono-sm "‹ PREV · 1 2 3 … · NEXT ›"; current = surface bg + ink border; others muted → ink; disabled muted. Only where lists paginate; the directory has none. |
| **Code and Markdown** | Fraunces 500 for h1-h6 (headline sizes), body Plex Sans body-md, code Plex Mono 13/18. `pre`: surface bg (not container: primary 4.14 fails there), 1px outline, 2px radius. Inline `code`: container bg, ink. Links primary underlined 2px offset. Blockquote = margin-note (`border-l-2` primary, muted). Syntax tokens on surface (all ≥4.5): comment muted italic; keyword primary; string success green; number ochre `#8C4A27` / `#D18258`; function secondary; punctuation ink. |
| **Data viz / analyzer SVG** | Series order = tab palette: primary, secondary, amber, green, ochre, slate (brown last; avoid brown+ochre together). Max 5 series; never colour alone: direct labels, markers or patterns. Axes/gridlines outline, labels mono-sm muted, values ink. Non-text ≥3:1 on surface for all but amber Paper (3.46 passes vs surface, 3.17 vs bg, so keep marks on surface). Backend-generated diagram SVGs are shown as `<img>` data URIs, so CSS variables cannot reach them: show them on a fixed Paper-surface "proof sheet" (`#FBF9F4`, outline) in both themes unless the generator is changed (palette not inspected; out of scope). |
| **Focus ring** | Global `:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px }`. Replaces the violet ring; remove `focus:ring-0` patterns. Dense UIs (Studio) may use offset 0 on ink-filled controls. |
| **Selection** | `rgba(200,54,29,.25)` Paper → `#E8C1B4`; `rgba(255,106,77,.25)` Darkroom → `#50291E`; text ink (10.5 / 10.1:1). |
| **Scrollbars** | 8px, `scrollbar-width: thin`; thumb outline → muted on hover, track transparent, 2px radius (replaces 999px pill); Firefox `scrollbar-color: outline transparent`. |
