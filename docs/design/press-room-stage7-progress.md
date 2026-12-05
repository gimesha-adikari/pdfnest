# Press Room stage 7 progress

Stage 7 is the final sweep before review: carry-overs from stages 5 and 6, the portaled-element stacking rule, deleting the temporary palette bridge and dead tokens, repo-wide guards, a production build, the full e2e suite compared with main, and a review checklist. Nothing is pushed.

Base for comparisons: `main` at `b23922e` (merge base of this branch).

## 7.1 Repo-wide counts before stage 7

Script `inv7.py` (scratch) walks `app`, `components`, `context`, `lib`, `hooks`, `utils`, `types`, `styles`, `scripts` (`.ts`, `.tsx`, `.mts`, `.css`, `.js`, `.mjs`; no tests or docs). "bridge" = legacy variable names and Tailwind bridge aliases (`bg-card`, `border-border`, `text-muted-foreground`, ...). "hex/rgb" includes the token definitions in `app/globals.css` and content colours in `lib/` (PDF, Markdown and code renderers), which are allowed.

```
| Pattern | Total |
|---|---|
| bridge | 140 |
| indigo/violet/purple/fuchsia | 113 |
| other palette | 31 |
| hex/rgb | 358 |
| gradient | 15 |
| <11px | 2 |
| dark: | 5 |
| --studio-/--dr- | 0 |

Per top-level directory:
app {'bridge': 52, 'hex/rgb': 146, 'dark:': 2, 'other palette': 10}
components {'bridge': 88, '<11px': 2, 'hex/rgb': 86, 'other palette': 21, 'indigo/violet/purple/fuchsia': 20, 'gradient': 6, 'dark:': 3}
lib {'hex/rgb': 95}
styles {'indigo/violet/purple/fuchsia': 93, 'hex/rgb': 31, 'gradient': 9}

Top files per pattern:
bridge [(47, 'app/globals.css'), (14, 'components/CommandSystem.tsx'), (5, 'app/(site)/[toolId]/workspace/page.tsx'), (4, 'components/studio/tools/AddTextTool.tsx'), (4, 'components/pdf/BackendUnavailableNotice.tsx'), (3, 'components/tools/ImagesToPdfWorkspace.tsx')]
indigo/violet/purple/fuchsia [(93, 'styles/press-room-bridge.css'), (4, 'components/pdf/PdfDropzone.tsx'), (3, 'components/ui/checkbox.tsx'), (3, 'components/tools/ImagesToPdfWorkspace.tsx'), (3, 'components/pdf/PdfPageThumbnail.tsx'), (3, 'components/pdf/PageSelector.tsx')]
other palette [(12, 'components/ui/BackendStatusBanner.tsx'), (10, 'app/(site)/[toolId]/workspace/page.tsx'), (5, 'components/pdf/BackendUnavailableNotice.tsx'), (2, 'components/tools/MarkdownToPdfWorkspace.tsx'), (1, 'components/tools/ResizePagesWorkspace.tsx'), (1, 'components/tools/RedactPdfWorkspace.tsx')]
hex/rgb [(142, 'app/globals.css'), (38, 'lib/execution/document/markdownClient.ts'), (31, 'styles/press-room-bridge.css'), (30, 'lib/execution/document/codeClient.ts'), (11, 'components/studio-v2/StudioV2ColorPicker.tsx'), (10, 'lib/execution/document/pdfLayoutEngine.ts')]
gradient [(9, 'styles/press-room-bridge.css'), (2, 'components/ui/Roller.tsx'), (1, 'components/ui/Radio.tsx'), (1, 'components/ui/Button.tsx'), (1, 'components/tools/ImagesToPdfWorkspace.tsx'), (1, 'components/pdf/PdfActionButton.tsx')]
<11px [(2, 'components/CommandSystem.tsx')]
dark: [(3, 'components/ui/BackendStatusBanner.tsx'), (1, 'app/globals.css'), (1, 'app/(site)/[toolId]/workspace/page.tsx')]
--studio-/--dr- []
```

Reading: the remaining bridge-name hits outside `globals.css` are a handful of older components (`CommandSystem`, the workspace page, `BackendUnavailableNotice`, `BackendStatusBanner`, a few tool components); the palette bridge file `styles/press-room-bridge.css` accounts for 93 of the 113 indigo/violet/purple/fuchsia hits and 9 of the 15 gradients.

## 7.2 Counts after the stage 7 migration

Same script and scope as 7.1.

| Pattern | Total |
|---|---|
| bridge | 25 |
| indigo/violet/purple/fuchsia | 1 |
| other palette | 0 |
| hex/rgb | 317 |
| gradient | 6 |
| <11px | 0 |
| dark: | 1 |
| --studio-/--dr- | 0 |

| Pattern | Before | After | What is left |
|---|---|---|---|
| bridge names | 140 | 25 | variable definitions in `app/globals.css` only (kept because older contrast tests read `--card`, `--border`, `--accent-subtle`, `--primary-container` and friends by name) |
| indigo/violet/purple/fuchsia | 113 | 1 | one mention inside a comment in `PdfActionButton.tsx` |
| other palette scales | 31 | 0 | |
| hex/rgb | 358 | 317 | token definitions in `app/globals.css` and content colours in `lib/` (PDF, Markdown and code renderers, colour picker) |
| gradients | 15 | 6 | repeating hatch and dot patterns in `Roller`, `Button`, `Radio` and the images-to-PDF canvas grid (patterns, not colour gradients) |
| text under 11px | 2 | 0 | |
| `dark:` | 5 | 1 | the `@custom-variant dark` line in `globals.css` |
| `--studio-*` / `--dr-*` | 0 | 0 | |

Deleted:

- `styles/press-room-bridge.css` (the temporary palette bridge) and its import; the `styles/` directory is gone.
- `body > * { position: relative; z-index: 1 }` (see 7.3).
- Tailwind `--color-*` aliases with zero utility uses (kept: `background`, `foreground`, `ink`, `muted`), the tokens `--primary-tint`, `--card-foreground`, `--border-subtle`, `--on-secondary`, `--header-border`, `--font-geist-sans`, `--font-geist-mono`, `--radius-press-md`, and the unused helper classes `.border-subtle` and `.bg-surface-card`.

Stragglers moved onto tokens (82 files touched by a mechanical mapping, then by hand): legacy Studio tools (`components/studio/**`), `CommandSystem`, Studio V2 entry and header, tool workspace gate dialogs (`app/(site)/[toolId]/workspace/page.tsx`), `BackendStatusBanner`, `BackendUnavailableNotice`, `PageSelector`, `PdfDropzone`, `PdfPageThumbnail`, `checkbox`, `SkipToContent`, and a handful of tool workspaces. Mapping: `--primary-container` / `--accent` to `--primary`, `--accent-foreground` to `--on-primary`, `--accent-subtle` / `--surface-secondary` / `--surface-hover` to `--container`, `--border*` to `--outline`, indigo fills to `--primary`, indigo tints to `--container`, amber and rose notes to a status-rule margin-note (icon in `--warning` or `--primary`, text in ink).

Kept on purpose, with the reason:

- Legacy token names whose values older tests read (`--card`, `--border`, `--muted-foreground`, `--surface-*`, `--primary-container`, `--accent-*`, `--primary-foreground`, `--secondary-foreground`, `--ring`, `--focus-ring`, `--shadow-ink`, `--grain`). Deleting them means editing those tests, so they stay until the owner decides.
- `--radius-press` and `--radius-press-lg`: 1,452 uses in 178 files plus string assertions in 5 tests; the name matches the design system and renaming it is not worth the churn.
- `tests/helpers/pdf-tool.ts` still lists `button.from-indigo-500` as a fallback selector next to `button[data-primary-action]`; nothing renders that class any more.

`/design` stays as a dev-only style guide. In the production build it returns 404 with `noindex`, it is not in `sitemap.xml` or `robots.txt`, and no navigation links to it (checked with `next start`).

## 7.3 Stacking: the `body > *` rule and portaled elements

Audit of everything that sits at body level or above the page: the only `createPortal` in the app is `StudioV2Popover`; the rest are the site layout root, the skip link, the command palette, toasts, the mobile drawer, dialogs (`AuthModal`, `PolicyConsentDialog`, Studio and Analyzer dialogs), the header Tools menu, and third-party overlays (Google sign-in, Paddle checkout) that set inline styles and so were never affected.

Decision: fix the rule itself instead of keeping targeted workarounds. The rule existed to keep content above the grain veil (`body::before`, `z-index: 0`). The veil is now `z-index: -1` (it paints behind all in-flow content, so panels and text still cover it exactly as before), the `body > *` rule is deleted, and the Studio popover's inline `zIndex: 70` workaround is removed (its `z-[70]` class works again).

Evidence (probe in both themes, `document.elementFromPoint` at three points of each element): command palette on top of the header; toast on top of header and content; sticky header on top when scrolled; header Tools menu above content; mobile drawer overlay covers the header and the bottom bar and its veil is the theme `--scrim` (`rgba(28, 26, 22, 0.5)` in Paper, `rgba(21, 19, 15, 0.75)` in Darkroom); Studio "More document tools" popover on top of the inspector without any inline z-index (computed `z-index: 70`). Grain: `block`, opacity 0.04, `z-index: -1` on `/tools`; `none` on the Analyzer and with `prefers-reduced-motion`.

## 7.4 Studio carry-overs

- `RecoveryDialog`, `RestoreCloudPreviewDialog` and `ExportDialog` now use `DIALOG_BACKDROP` (`--scrim`) and `DIALOG_SURFACE`.
- The bordered "Page 1 of 10" chip (`.studio-v2-page-chip`, absolute, top 12 / 34 high) overlapped the canvas intro row from tablet width up. Layout-only fix in `studioV2Tokens.css`: from 768px the canvas starts 58px from the top and the sticky intro row pins at 46px, below the chip. No canvas, hit-testing, coordinate or render code changed. Measured at 390, 1024 and 1440 in both themes: chip and intro children no longer intersect (the chip is hidden below 768px).
- Seen in the 1024px screenshot but not investigated or changed: the Studio header's "SAVED" badge sits over "10 pages · Version 0", and the context inspector is open over the canvas on first load. Listed under known leftovers.
- Studio page-selection row (follow-up fix): the intro row ("N-page document", "Page X of N", previous/next, page dropdown) was `position:sticky` and drew over the page whenever the canvas was scrolled (it intersected the page at every width and in both themes at scroll 300 and 900 px; no overlap at scroll top), and the dropdown's fixed 154px (128px at 390) clipped its label ("Page 10 · 10 of 10" needs 148px of text). The row is now in normal flow (`position:relative`, wraps at narrow widths, above the crop dim at z-index 26) and the dropdown is `width:auto`. After: zero intersection and no clipping at 390, 1024, 1440 and 1600 in both themes, at top, scrolled and at the bottom. Layout CSS only (`studioV2Tokens.css`).

## 7.5 Global sweep (local stack, free billing mode)

Routes were taken from the app router: home, tools directory, all tool landing pages (every category), Analyzer, legacy Studio, Studio v2 entry, auth, pricing and subscribe, legal and info, signed-in account pages, admin, 404, and `/design` (dev server only). Each at 390, 1024 and 1440 in Paper and Darkroom: 498 view combinations, signed out, as a real local user, and as a promoted local admin (test users deleted afterwards).

| Group | Routes | Combos | Horizontal scroll | Console errors | Text pairs below 4.5 / 3 | Under 11px |
|---|---|---|---|---|---|---|
| Home and tools directory | 2 | 12 | 0 | 0 | 0 | 0 |
| Legal and info pages | 9 | 54 | 0 | 0 | 0 | 0 |
| Auth pages | 5 | 30 | 0 | 0 | 0 | 0 |
| Pricing and billing complete (signed out) | 3 | 18 | 0 | 0 | 0 | 0 |
| 404 page | 1 | 6 | 0 | 0 | 0 | 0 |
| Studio legacy (/studio) | 1 | 6 | 0 | 0 | 0 | 0 |
| /design (dev guide) | 1 | 6 | 0 | 0 | 0 | 0 |
| Tool pages (all 53, every category) | 52 | 312 | 0 | 19 | 0 | 0 |
| Analyzer | 1 | 6 | 0 | 1 | 0 | 0 |
| Signed-in pages (dashboard, settings, studio sessions, Studio v2, billing complete) | 5 | 30 | 0 | 0 | 0 | 0 |
| Admin pages (admin, content, contact) | 3 | 18 | 0 | 0 | 0 | 0 |
| **Total** | 83 | 498 | 0 | 20 | 0 | 0 |

Console errors: all 20 came from the very first pass at 390 / light, every one a Next dev "tree hydrated but some attributes of the server rendered HTML didn't match" warning on tool pages while the dev server compiled them for the first time. A second pass of the same 83 routes at 390 / light, with the server warm, had 0 console errors, so these are dev compile-warm-up noise, not page errors. Text pairs use the computed foreground against the composited background (4.5, or 3 for 24px+ and 18.66px bold); resource-load 401 and 404 lines are not counted.

What the sweep did not cover: tool workspaces after a file upload and the Studio editor canvas (checked in stages 4 and 5, and the Studio editor again here for the chip), and the Analyzer results (stage 5b).

Other checks (same stack, scripted; results in the scratch folder, summarised here):

| Check | Result |
|---|---|
| Theme follow, no flash | OS light and OS dark with nothing stored, and stored `light` with OS dark and stored `dark` with OS light: the `data-theme` attribute and the html background are already correct at `DOMContentLoaded` on first load and on reload (Paper `#F3EFE6`, Darkroom `#15130F`) |
| Toggle override | Click on the header toggle (OS light) sets `dark` and stores `theme=dark`; it survives a reload and a route change |
| Reduced motion | grain pseudo-element `display: none`; transition and animation durations 0.01ms |
| Grain | on for `/tools` (0.04, z-index -1); off on the Analyzer |
| Keyboard, header | the first 14 tab stops (skip link, wordmark, Home, Tools, tool links) all show a 2px ring |
| Keyboard, mobile drawer | opens from Menu with Enter; tab stops are the drawer links with rings; Escape returns focus to Menu |
| Keyboard, dialog | the policy consent dialog keeps focus inside (Close, checkbox, links, Cancel), every stop has a ring, Escape closes it |
| Mobile drawer scrim | `rgba(28, 26, 22, 0.5)` in Paper, `rgba(21, 19, 15, 0.75)` in Darkroom; covers the header and the bottom bar |
| Signed-in `/billing/complete` | rendered at three widths and both themes with the real local user, 0 issues |
| Error and loading states | verified in stage 6 on temporary routes; the only change since is the grain z-index, which they do not touch |
| Normal billing mode (mocked policy) | header strap has no "free cloud processing", the Pricing link is present, `/pricing` stays on `/pricing` with one h1 |
| Free billing mode | header strap "FREE CLOUD PROCESSING", no Pricing link, `/pricing` redirects to `/tools` (first paint has the h1 and the Free stamp) |

## 7.6 Production build

`npm run build` (Next.js 16.4.6, Turbopack) succeeded in about 30 seconds. 43 routes (static unless marked: `/[toolId]`, `/[toolId]/download`, `/[toolId]/workspace`, `/api/lock`, `/llms.txt` are dynamic), no build errors and no warnings of its own. The only noise is the build-time fetch of the tool catalog failing because the backend is not running (it falls back to the bundled catalog, as before).

- Bundle size: Turbopack prints no first-load table. The previous `.next` build (3 December) had 4,784 KB of static chunks; this one has 4,940 KB (+156 KB, about 3%, for the new auth, state and account code and the Press Room primitives that were not in that build).
- `next start` check: `/design` returns 404 with `noindex`, an unknown URL returns 404 with `noindex`, `/login` and `/pricing` return 200 with `noindex, follow`; `sitemap.xml` and `robots.txt` contain no `/design`.
- Fonts: exactly one font is preloaded (IBM Plex Sans, woff2); Fraunces and IBM Plex Mono are not preloaded, as designed. Next generates size-adjusted fallbacks (Fraunces Fallback on Times New Roman at 115.45%, IBM Plex Sans Fallback on Arial at 101.17%, IBM Plex Mono Fallback on Arial at 134.59%), so the swap from fallback to web font causes little layout shift.

## 7.7 Full e2e suite

Scope: the default Playwright config collects every `*.spec.ts` under `tests/` and also the `*.test.ts` unit tests, and the opt-in suites under `tests/security/milestone-1` throw at load without environment variables, so a bare `npx playwright test` aborts at load time (this is true on any commit). The run therefore used the 122 spec files that belong to the default config (excluding `tests/security/milestone-1` opt-in suites, `tests/studio-compatibility`, `*.dom.spec.ts` and `tests/qualification`, which have their own configs): 513 tests, one worker, local stack in free mode, 3.5 hours.

Result on this branch: 339 passed, 154 failed (88 failed, 66 timed out), 20 did not run (skipped by their own earlier failures or conditions).

Every failing test was then run on main (`b23922e`, temporary worktree under /tmp, dev server with `--webpack` because Turbopack refuses a symlinked `node_modules`, same backend and database, 75 second test timeout instead of 120). All 154 fail on main too (126 failed, 28 timed out): 0 pass on main, so there is no regression. In 114 of them the failure kind matches (same status or same first line of the error); the other 40 are timed out at 120 seconds here and failed or timed out earlier at 75 seconds on main.

| Spec | Failing (of total in file) | Class |
|---|---|---|
| `tests/authManual.spec.ts` | 1 of 1 | fails on main |
| `tests/e2e/auth-browser-state.local.spec.ts` | 1 of 1 | fails on main |
| `tests/e2e/markup-v2-backend-preview-replacement.spec.ts` | 1 of 5 | fails on main |
| `tests/e2e/markup-v2-download-navigation.spec.ts` | 3 of 6 | fails on main |
| `tests/e2e/markup-v2-product-ux.spec.ts` | 1 of 5 | fails on main |
| `tests/e2e/markup-v2-real-pointer.spec.ts` | 4 of 4 | fails on main |
| `tests/e2e/markup-v2-scanned-selection.spec.ts` | 1 of 5 | fails on main |
| `tests/e2e/multilingual-language-routing-v1-local.spec.ts` | 1 of 5 | fails on main |
| `tests/e2e/p2-wave1-artifact-acceptance.spec.ts` | 1 of 5 | fails on main |
| `tests/e2e/pdf-to-markdown-scanned-structure-closure.spec.ts` | 1 of 2 | fails on main |
| `tests/e2e/phase7-ocr-aware-markup-local.spec.ts` | 1 of 1 | fails on main |
| `tests/e2e/phase8-editor-studio-ocr-v2-local.spec.ts` | 1 of 3 | fails on main |
| `tests/e2e/searchable-pdf-v2-full-stack.spec.ts` | 1 of 1 | fails on main |
| `tests/e2e/standalone-editor-v2-default.spec.ts` | 1 of 1 | fails on main |
| `tests/e2e/studio-v2-batch-u1-toolbar.spec.ts` | 2 of 2 | fails on main |
| `tests/e2e/studio-v2-batch-u2-shared-color.spec.ts` | 1 of 1 | fails on main |
| `tests/e2e/studio-v2-batch-u3a-crop-geometry.spec.ts` | 5 of 5 | fails on main |
| `tests/e2e/studio-v2-batch-u3b-sign-text-direct-manipulation.spec.ts` | 3 of 3 | fails on main |
| `tests/e2e/studio-v2-batch-u4-markup-modes.spec.ts` | 8 of 8 | fails on main |
| `tests/e2e/studio-v2-batch-u5-manual-permanent-redaction.spec.ts` | 5 of 5 | fails on main |
| `tests/e2e/studio-v2-batch-u6-metadata.spec.ts` | 6 of 6 | fails on main |
| `tests/e2e/studio-v2-batch-u7-merge-order.spec.ts` | 7 of 7 | fails on main |
| `tests/e2e/studio-v2-batch-u8a-split-visual.spec.ts` | 6 of 6 | fails on main |
| `tests/e2e/studio-v2-batch-u8b-compress.spec.ts` | 5 of 5 | fails on main |
| `tests/e2e/studio-v2-batch2a-rotate-delete.spec.ts` | 2 of 2 | fails on main |
| `tests/e2e/studio-v2-batch2b-page-operations.spec.ts` | 3 of 3 | fails on main |
| `tests/e2e/studio-v2-batch2c-crop.spec.ts` | 1 of 1 | fails on main |
| `tests/e2e/studio-v2-batch2d-metadata.spec.ts` | 1 of 1 | fails on main |
| `tests/e2e/studio-v2-batch3a-finalizer.spec.ts` | 1 of 1 | fails on main |
| `tests/e2e/studio-v2-batch3b-materialization.spec.ts` | 1 of 1 | fails on main |
| `tests/e2e/studio-v2-batch3c1-compress-grayscale.spec.ts` | 2 of 2 | fails on main |
| `tests/e2e/studio-v2-batch3c2-repair-redact.spec.ts` | 2 of 2 | fails on main |
| `tests/e2e/studio-v2-batch3c3-merge-split.spec.ts` | 2 of 2 | fails on main |
| `tests/e2e/studio-v2-batch4a2-watermark.spec.ts` | 2 of 2 | fails on main |
| `tests/e2e/studio-v2-batch4a3-page-numbers.spec.ts` | 3 of 3 | fails on main |
| `tests/e2e/studio-v2-batch4a4-add-text.spec.ts` | 2 of 2 | fails on main |
| `tests/e2e/studio-v2-batch4a5-sign.spec.ts` | 2 of 2 | fails on main |
| `tests/e2e/studio-v2-batch5a2-markup.spec.ts` | 3 of 3 | fails on main |
| `tests/e2e/studio-v2-batch5b2-edit-pdf.spec.ts` | 2 of 2 | fails on main |
| `tests/e2e/studio-v2-batch6a-privacy-scan.spec.ts` | 1 of 1 | fails on main |
| `tests/e2e/studio-v2-f2-u4-regression-closure.spec.ts` | 3 of 3 | fails on main |
| `tests/e2e/studio-v2-f3-finalization.spec.ts` | 3 of 4 | fails on main |
| `tests/e2e/studio-v2-finalization-popover-submit-lock.spec.ts` | 6 of 6 | fails on main |
| `tests/e2e/studio-v2-real-pdf.spec.ts` | 1 of 1 | fails on main |
| `tests/e2e/studio-v2-session-upload-lifecycle.spec.ts` | 5 of 5 | fails on main |
| `tests/pdf-to-markdown-e2e.spec.ts` | 11 of 13 | fails on main |
| `tests/repository-analyzer-errors.spec.ts` | 1 of 3 | fails on main |
| `tests/tools/edit/edit-pdf-active-editing-surface.spec.ts` | 1 of 1 | fails on main |
| `tests/tools/edit/edit-pdf-active-text-rendering.spec.ts` | 1 of 1 | fails on main |
| `tests/tools/edit/edit-pdf-canvas-compositing.spec.ts` | 1 of 1 | fails on main |
| `tests/tools/edit/edit-pdf-compositing-audit.spec.ts` | 1 of 1 | fails on main |
| `tests/tools/edit/edit-pdf-source-recovery.spec.ts` | 2 of 2 | fails on main |
| `tests/tools/edit/edit-pdf-visual-regression.spec.ts` | 1 of 1 | fails on main |
| `tests/tools/edit/edit-pdf-workspace-e2e.spec.ts` | 1 of 1 | fails on main |
| `tests/tools/edit/edit-tools.spec.ts` | 1 of 9 | fails on main |
| `tests/tools/edit/pdfjs-text-separation-prototype.spec.ts` | 1 of 1 | fails on main |
| `tests/uploader-privacy.spec.ts` | 15 of 27 | fails on main |
| `tests/wave8-acceptance.spec.ts` | 2 of 3 | fails on main |

Reasons, by group (from the error messages): older Studio v2 batch and markup specs never sign in (the "Open a PDF in Studio" heading is not reached because `/studio-v2` redirects to login), the two `.env.local` account specs, OCR/markup specs that need models or documents not on this machine, `uploader-privacy` and `pdf-to-markdown-e2e` (UI text and selectors of older flows), the `edit-pdf` canvas specs (`canvas` never appears), `repository-analyzer-errors.spec.ts:53`, and `standalone-editor-v2-default` (reads `/home/gimesha/Downloads/doc.pdf`, which does not exist). All of them fail identically on main.

## 7.8 Test results

- `tsc --noEmit`: clean.
- Unit suite: 189/189 files (188 plus the new repo-wide guard).
- Lint on the 268 changed `.ts`, `.tsx` and `.mts` files: 263 errors and 221 warnings on the branch against 270 and 217 at main (net 7 fewer errors). Three unit-test files from earlier non-redesign commits (`queuedPdfPublication`, `wordEditCandidateParity`, `wordEditSelectionIntegration`) show more lint problems than at main; they are not part of the redesign.
- New guards: `tests/unit/pressRoomRepoGuards.test.ts` (bridge names, palette scales, gradient colour utilities, `dark:` classes, retired Studio tokens, bridge file deleted, `/design` production gate, `body > *` rule gone, grain behind content, `--scrim` token). An injected violation made it fail.

## 7.9 Review checklist

### What changed, by area

| Area | Change | Look at |
|---|---|---|
| Tokens and theme | Paper and Darkroom tokens, follow OS, toggle override, `--scrim` veil, grain behind content, palette bridge deleted | `app/globals.css`, `docs/design/press-room-spec.md` |
| Primitives | Button, Badge, Card, Tabs, fields, Roller, Receipt, surfaces | `components/ui/`, `/design` (dev server only) |
| Shell | Header, mobile drawer, footer, command palette | any page, 390 and 1440 |
| Home, tools directory, tool pages | Hero, tiles, workspaces, results | `/`, `/tools`, `/merge-pdf` and its workspace |
| Studio | Dark-only look replaced, dialogs on shared surfaces, chip overlap fixed | `/studio-v2` after upload |
| Analyzer | Page, explorers, Markdown view, diagrams on a paper sheet | `/repository-analyzer` with a small project |
| Auth, pricing, legal, account, admin | Form-on-paper auth, plan cards in both billing modes, long-form legal pages, ledger account and admin pages | `/login`, `/register`, `/pricing`, `/privacy`, `/dashboard`, `/dashboard/settings`, `/admin` |
| State pages | 404 (with site chrome), error (inside the site layout), loading (under `/dashboard`) | `/does-not-exist` |
| Tests | Contrast tests for every area in both themes, grep guards, repo-wide guards | `tests/unit/pressRoom*` |

### Run the local stack

From the `platen` folder: `./run_dev.sh` (dev server on 3000, API on 8080, worker on 8000, Redis and Postgres); `./run_dev.sh stop` to stop it. The billing mode comes from the backend (`BILLING_MODE`, free locally). Normal mode can be previewed without a payment provider by intercepting `**/auth/session` and returning `billing_policy.mode = "normal"` (see `tests/e2e/free-mode-ui.local.spec.ts`). Studio, the dashboard and admin need a signed-in local user (register in the UI, then set `status='active'`, `email_verified=true`, and `role='admin'` for admin in the local database).

### Where to look first

1. Home and the tools directory, in both themes and at phone width.
2. One tool workspace end to end (upload, run, result and download page).
3. Studio: open a PDF, rotate a page, open the "More" popover and Export.
4. Analyzer: run it on a small folder, check Markdown and diagrams.
5. Pricing in free mode (redirects to Tools) and, by the mocked-session trick, in normal mode.
6. Auth: register, login, forgot password.
7. Account settings and admin.
8. A 404.

### Known leftovers and intentionally untouched

- Older e2e specs that never sign in, `authManual.spec.ts:3`, `auth-browser-state.local.spec.ts:10`, `repository-analyzer-errors.spec.ts:53` and the other 154 failures listed in 7.7 (all fail on main too). `npx playwright test` with no arguments aborts at load because of the opt-in suites and unit tests it collects; use the spec list or a narrower command.
- Legacy token names kept because older tests read them: `--card`, `--border`, `--muted-foreground`, `--surface-*`, `--primary-container`, `--accent-*`, and others (7.2). Removing them means editing those tests.
- `--radius-press` and `--radius-press-lg` keep their names (1,452 uses).
- `tests/helpers/pdf-tool.ts` still lists a `button.from-indigo-500` fallback selector.
- `ToolFAQ` keeps its markup and structured-data behaviour; FAQ items on `/pricing` have no `aria-expanded` (aria must not change).
- Markdown task-list checkboxes are still stripped by the sanitizer.
- Analyzer result tabs are native buttons without tab roles.
- OG image, manifest and icon colours are not part of the theme work (`app/opengraph-image.tsx`, `manifest.json`).
- Sinhala and Tamil fonts are not loaded (Latin subsets only).
- The dev-only React warning "script tag while rendering" on the 404 page also appears with Next's default 404 page.
- Studio at 1024px: the "SAVED" badge sits over "Version 0" in the header and the inspector opens over the canvas on first load (seen, not investigated).
- `/design` stays as a dev-only style guide (404 in production).
- Not verified: normal billing mode against a real backend (mocked policy only); real payment flows; production deployment behaviour.

### Push plan (outline, not executed)

1. Review locally with the checklist above; run `npm run build` and the unit suite once more on the exact commit to push.
2. The work is on `redesign/press-room`; it is 83 commits ahead of `main` (`b23922e`) and also contains earlier non-redesign commits, so check `git log main..redesign/press-room` for anything that should not ship together.
3. Push the branch (not main) and let Vercel build the preview deployment. After the preview is up, check: the build log is clean and `/design` is 404; `/`, `/tools`, one tool, `/login`, `/pricing`, `/privacy`, `/dashboard` (signed in) in both themes; no flash of the wrong theme on first load; fonts (one preload); the mobile drawer; a 404.
4. Environment on Vercel: `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_APP_URL` and `NEXT_PUBLIC_GOOGLE_CLIENT_ID` must be set for a managed build (the build script validates them).
5. If the preview is good, merge to `main` through a pull request, watch the production deployment, and re-check the same pages plus `/sitemap.xml`, `/robots.txt` and the share image.
6. The `pdfnest` folder is a submodule of the root repository, so after merging the root repository's pointer needs updating in a separate commit (not done here).
