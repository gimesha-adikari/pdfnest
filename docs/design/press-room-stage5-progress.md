# Press Room stage 5 progress

Stage 5a moves Studio (`/studio-v2`, legacy `/studio` and the dashboard Studio sessions list) onto the Press Room design system. Stage 5b (Analyzer) is separate and not touched here except for shared components.

## 5a.1 How Studio was dark-only (before)

- No class or attribute forced dark. `components/studio-v2/studioV2Tokens.css` declared `--studio-*` aliases in `:root` and on `.studio-v2-theme`, each pointing at a theme-independent `--dr-*` constant that `app/globals.css` declared in `:root` (Darkroom values that never changed with `data-theme`).
- On top of that, Studio components hard-coded the dark palette in Tailwind arbitrary values (`bg-[#0B0C0F]`, `text-[#9AA1AD]`, `border-white/10` and similar), so even with the aliases removed the UI stayed dark.
- `studioV2Tokens.css` had 369 unlayered rules. Unlayered CSS beats every Tailwind layer, so these rules overrode `IconButton`, utilities and focus styles inside Studio (for example the editor toolbar and properties button and input overrides, and `!important` colour hacks).
- Grain was already off on Studio routes (`data-grain="off"`).

Removal plan (done in the token-retirement and layers commits): retire `--studio-*` and `--dr-*` onto Press Room tokens, delete both alias blocks, map every hard-coded colour to a token role, and move all of `studioV2Tokens.css` into `@layer components` so utilities and primitives win again. Studio then follows `data-theme` (OS preference, toggle overrides) like the rest of the site.

## 5a.2 Selectors the e2e specs depend on

| Selector / assertion | Where | Kept? |
|---|---|---|
| `toHaveClass(/ring-2/)` on `[data-page-id]` page frames (16 uses) and on `studio-interactive-overlay-*` (1 use) | StudioV2Canvas selected frame, StudioV2InteractiveOverlay | Kept: `ring-2` stays on both, only the ring colour token changes |
| `button.studio-v2-editor-compile` | studio-edit-persistence spec | Kept (class name unchanged) |
| `.studio-v2-document-copy` | protected-input-privacy spec (excluded from the default run) | Kept |
| `main .overflow-auto` | finalization-popover-submit-lock spec | Not in Studio components; unchanged |
| All `data-testid`, `aria-*`, `id`, role and text selectors | all Studio specs | Kept; no copy, aria or id changes |

No selector had to change, so no data attributes were added.

## 5a.3 Inventory before migration

Regex inventory over Studio files (`components/studio-v2/**`, `components/studio/**`, `app/studio*/**`, `app/(site)/dashboard/studio-sessions`, `components/dashboard/StudioSessions.tsx`, `components/editor-v2/SharedEditor.tsx`). Columns: `--studio-*`/`--dr-*` uses; bridge (indigo/violet/purple/fuchsia and other palette-family utilities); hard-coded colour utilities (palette, white, black, arbitrary hex); hex/rgb literals; gradients; text under 11px; raw `<button>`; native input/select/textarea; `dark:`; unlayered CSS rules. Native fields and raw buttons are counted for information: native checkbox/radio/range and aria-pressed toggles stay native by owner decision.

| File | studio/dr var | bridge | hard-coded colour | hex/rgb | gradient | <11px | raw button | native field | dark: | unlayered rules |
|---|---|---|---|---|---|---|---|---|---|---|
| app/(site)/dashboard/studio-sessions/page.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| app/studio-v2/layout.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| app/studio-v2/page.tsx | 0 | 0 | 2 | 2 | 0 | 0 | 0 | 0 | 0 | 0 |
| app/studio/layout.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| app/studio/page.tsx | 0 | 0 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| components/dashboard/StudioSessions.tsx | 0 | 0 | 11 | 0 | 0 | 1 | 8 | 3 | 0 | 0 |
| components/editor-v2/SharedEditor.tsx | 2 | 0 | 0 | 3 | 0 | 0 | 10 | 3 | 0 | 0 |
| components/studio-v2/StudioV2BottomSheet.tsx | 0 | 0 | 2 | 1 | 0 | 0 | 1 | 0 | 0 | 0 |
| components/studio-v2/StudioV2Canvas.tsx | 14 | 1 | 33 | 23 | 0 | 1 | 9 | 2 | 0 | 0 |
| components/studio-v2/StudioV2ColorPicker.tsx | 19 | 0 | 3 | 11 | 0 | 0 | 3 | 1 | 0 | 0 |
| components/studio-v2/StudioV2CommandPalette.tsx | 0 | 0 | 3 | 4 | 0 | 0 | 2 | 1 | 0 | 0 |
| components/studio-v2/StudioV2CompressPanel.tsx | 14 | 0 | 9 | 0 | 0 | 1 | 2 | 1 | 0 | 0 |
| components/studio-v2/StudioV2ContextToolbar.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 0 |
| components/studio-v2/StudioV2Dialog.tsx | 2 | 0 | 15 | 7 | 0 | 0 | 3 | 0 | 0 | 0 |
| components/studio-v2/StudioV2EditWorkspace.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 4 | 0 | 0 | 0 |
| components/studio-v2/StudioV2Entry.tsx | 0 | 7 | 13 | 6 | 0 | 0 | 0 | 0 | 0 | 0 |
| components/studio-v2/StudioV2Header.tsx | 26 | 0 | 104 | 55 | 0 | 3 | 49 | 13 | 0 | 0 |
| components/studio-v2/StudioV2Inspector.tsx | 52 | 0 | 153 | 129 | 0 | 26 | 36 | 11 | 0 | 0 |
| components/studio-v2/StudioV2InteractiveOverlay.tsx | 4 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| components/studio-v2/StudioV2MarkupPanel.tsx | 8 | 4 | 45 | 35 | 0 | 10 | 9 | 0 | 0 | 0 |
| components/studio-v2/StudioV2MobileNav.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 0 |
| components/studio-v2/StudioV2PageNavigator.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 5 | 1 | 0 | 0 |
| components/studio-v2/StudioV2Popover.tsx | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| components/studio-v2/StudioV2Shell.tsx | 1 | 0 | 36 | 25 | 0 | 0 | 4 | 0 | 0 | 0 |
| components/studio-v2/StudioV2Sidebar.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 5 | 0 | 0 | 0 |
| components/studio-v2/StudioV2SplitSelector.tsx | 7 | 0 | 4 | 1 | 0 | 1 | 1 | 0 | 0 | 0 |
| components/studio-v2/StudioV2Workspace.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 3 | 0 | 0 | 0 |
| components/studio-v2/studioV2Tokens.css | 66 | 0 | 2 | 361 | 11 | 51 | 0 | 0 | 0 | 369 |
| components/studio/Preview.tsx | 0 | 1 | 2 | 0 | 0 | 0 | 5 | 0 | 0 | 0 |
| components/studio/StudioBanner.tsx | 0 | 2 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 0 |
| components/studio/StudioHeader.tsx | 0 | 11 | 5 | 0 | 1 | 1 | 3 | 0 | 1 | 0 |
| components/studio/StudioMobileNotice.tsx | 0 | 0 | 5 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| components/studio/StudioSidebar.tsx | 0 | 4 | 0 | 0 | 0 | 1 | 3 | 0 | 0 | 0 |
| components/studio/StudioWelcome.tsx | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| components/studio/StudioWorkspace.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| components/studio/ToolBar.tsx | 0 | 4 | 6 | 0 | 0 | 2 | 3 | 0 | 1 | 0 |
| components/studio/export/ExportDialog.tsx | 0 | 1 | 1 | 0 | 0 | 0 | 1 | 1 | 0 | 0 |
| components/studio/export/PdfExport.tsx | 0 | 3 | 1 | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| components/studio/export/WordExport.tsx | 0 | 3 | 15 | 0 | 0 | 0 | 1 | 0 | 4 | 0 |
| components/studio/recovery/RecoveryDialog.tsx | 0 | 1 | 4 | 0 | 0 | 0 | 2 | 0 | 1 | 0 |
| components/studio/recovery/RestoreCloudPreviewDialog.tsx | 0 | 1 | 2 | 0 | 0 | 0 | 2 | 0 | 0 | 0 |
| components/studio/tools/AddTextTool.tsx | 0 | 11 | 22 | 1 | 0 | 3 | 5 | 4 | 5 | 0 |
| components/studio/tools/CompressTool.tsx | 0 | 10 | 10 | 0 | 0 | 0 | 2 | 0 | 4 | 0 |
| components/studio/tools/CropTool.tsx | 0 | 28 | 15 | 1 | 0 | 6 | 6 | 5 | 1 | 0 |
| components/studio/tools/DeletePagesTool.tsx | 0 | 1 | 26 | 0 | 0 | 2 | 5 | 0 | 2 | 0 |
| components/studio/tools/DuplicatePagesTool.tsx | 0 | 10 | 10 | 0 | 0 | 8 | 5 | 2 | 2 | 0 |
| components/studio/tools/EditMetadataTool.tsx | 0 | 9 | 8 | 0 | 0 | 0 | 1 | 4 | 2 | 0 |
| components/studio/tools/EditPdfTool.tsx | 0 | 4 | 21 | 2 | 0 | 1 | 2 | 1 | 4 | 0 |
| components/studio/tools/GrayscaleTool.tsx | 0 | 3 | 11 | 0 | 0 | 0 | 1 | 0 | 2 | 0 |
| components/studio/tools/HighlightTool.tsx | 0 | 15 | 34 | 6 | 0 | 4 | 9 | 1 | 6 | 0 |
| components/studio/tools/InsertBlankTool.tsx | 0 | 11 | 8 | 0 | 0 | 3 | 2 | 3 | 2 | 0 |
| components/studio/tools/MergeTool.tsx | 0 | 9 | 2 | 0 | 0 | 5 | 5 | 0 | 0 | 0 |
| components/studio/tools/PageNumbersStudioTool.tsx | 0 | 0 | 30 | 0 | 0 | 0 | 2 | 2 | 6 | 0 |
| components/studio/tools/RedactTool.tsx | 0 | 15 | 47 | 2 | 0 | 2 | 11 | 1 | 10 | 0 |
| components/studio/tools/ReorderPagesTool.tsx | 0 | 10 | 8 | 0 | 0 | 2 | 4 | 0 | 2 | 0 |
| components/studio/tools/RepairTool.tsx | 0 | 3 | 11 | 0 | 0 | 0 | 1 | 0 | 2 | 0 |
| components/studio/tools/RotateTool.tsx | 0 | 12 | 13 | 0 | 0 | 4 | 7 | 0 | 2 | 0 |
| components/studio/tools/SignPdfTool.tsx | 0 | 6 | 16 | 0 | 0 | 0 | 4 | 0 | 5 | 0 |
| components/studio/tools/SplitTool.tsx | 0 | 14 | 6 | 0 | 0 | 4 | 5 | 0 | 0 | 0 |
| components/studio/tools/StrikeoutTool.tsx | 0 | 15 | 34 | 5 | 0 | 4 | 9 | 1 | 6 | 0 |
| components/studio/tools/UnderlineTool.tsx | 0 | 16 | 34 | 6 | 0 | 4 | 9 | 1 | 6 | 0 |
| components/studio/tools/WatermarkTool.tsx | 0 | 21 | 16 | 0 | 0 | 4 | 5 | 6 | 3 | 0 |
| components/studio/ui/HeaderDropdown.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| components/studio/ui/JobProgressCard.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| components/studio/ui/StructureJobCard.tsx | 0 | 0 | 3 | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| components/ui/IconButton.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| **total** | 218 | 266 | 865 | 686 | 12 | 154 | 285 | 68 | 79 | |

## 5a.4 E2E baseline (before any change)

Run on the local stack (dev server, local backend, Postgres, Redis, local worker; billing mode free) with a local verified test user, `workers: 1`, no retries, against the untouched branch tip f1c326e. 41 spec files that visit /studio or /studio-v2 (the 33 Studio specs plus the other specs that open Studio). Excluded: `preview-backend.integration.spec.ts` (needs a special preview env) and `protected-input-privacy` (privacy suite, separate env).

**Totals:** 161 tests: 56 passed, 103 failed (36 by timeout), 2 skipped. Wall time 1.9 h.

Main baseline failure cause: many older specs open `/studio-v2` without signing in. Studio now requires an account, so they land on `/login` and wait for the "Open a PDF in Studio" heading until timeout. These failures are pre-existing and are not fixed here.

| Spec | Pass | Fail | Skipped |
|---|---|---|---|
| e2e/free-mode-ui.local.spec.ts | 11 | 0 | 0 |
| e2e/ocr-v2-developing-tools.spec.ts | 4 | 0 | 0 |
| e2e/phase8-editor-studio-ocr-v2-local.spec.ts | 0 | 1 | 2 |
| e2e/studio-edit-persistence-frontend-repro.spec.ts | 1 | 0 | 0 |
| e2e/studio-v2-batch-u1-toolbar.spec.ts | 0 | 2 | 0 |
| e2e/studio-v2-batch-u2-shared-color.spec.ts | 0 | 1 | 0 |
| e2e/studio-v2-batch-u3a-crop-geometry.spec.ts | 0 | 5 | 0 |
| e2e/studio-v2-batch-u3b-sign-text-direct-manipulation.spec.ts | 0 | 3 | 0 |
| e2e/studio-v2-batch-u4-markup-modes.spec.ts | 0 | 8 | 0 |
| e2e/studio-v2-batch-u5-manual-permanent-redaction.spec.ts | 0 | 5 | 0 |
| e2e/studio-v2-batch-u6-metadata.spec.ts | 0 | 6 | 0 |
| e2e/studio-v2-batch-u7-merge-order.spec.ts | 0 | 7 | 0 |
| e2e/studio-v2-batch-u8a-split-visual.spec.ts | 0 | 6 | 0 |
| e2e/studio-v2-batch-u8b-compress.spec.ts | 0 | 5 | 0 |
| e2e/studio-v2-batch2a-rotate-delete.spec.ts | 0 | 2 | 0 |
| e2e/studio-v2-batch2b-page-operations.spec.ts | 0 | 3 | 0 |
| e2e/studio-v2-batch2c-crop.spec.ts | 0 | 1 | 0 |
| e2e/studio-v2-batch2d-metadata.spec.ts | 0 | 1 | 0 |
| e2e/studio-v2-batch3a-finalizer.spec.ts | 0 | 1 | 0 |
| e2e/studio-v2-batch3b-materialization.spec.ts | 0 | 1 | 0 |
| e2e/studio-v2-batch3c1-compress-grayscale.spec.ts | 0 | 2 | 0 |
| e2e/studio-v2-batch3c2-repair-redact.spec.ts | 0 | 2 | 0 |
| e2e/studio-v2-batch3c3-merge-split.spec.ts | 0 | 2 | 0 |
| e2e/studio-v2-batch4a2-watermark.spec.ts | 0 | 2 | 0 |
| e2e/studio-v2-batch4a3-page-numbers.spec.ts | 0 | 3 | 0 |
| e2e/studio-v2-batch4a4-add-text.spec.ts | 0 | 2 | 0 |
| e2e/studio-v2-batch4a5-sign.spec.ts | 0 | 2 | 0 |
| e2e/studio-v2-batch5a2-markup.spec.ts | 0 | 3 | 0 |
| e2e/studio-v2-batch5b2-edit-pdf.spec.ts | 0 | 2 | 0 |
| e2e/studio-v2-batch6a-privacy-scan.spec.ts | 0 | 1 | 0 |
| e2e/studio-v2-f2-u4-regression-closure.spec.ts | 0 | 3 | 0 |
| e2e/studio-v2-f3-finalization.spec.ts | 1 | 3 | 0 |
| e2e/studio-v2-finalization-popover-submit-lock.spec.ts | 0 | 6 | 0 |
| e2e/studio-v2-real-pdf.spec.ts | 0 | 1 | 0 |
| e2e/studio-v2-session-upload-lifecycle.spec.ts | 0 | 5 | 0 |
| full-site-audit.spec.ts | 6 | 1 | 0 |
| landmarks-and-palette.spec.ts | 23 | 0 | 0 |
| offline-platform.spec.ts | 8 | 0 | 0 |
| studio-compatibility/studio-compatibility.spec.ts | 0 | 5 | 0 |
| studio-v2-page-selection.dom.spec.ts | 1 | 0 | 0 |
| tools/studio/studio-tools.spec.ts | 1 | 0 | 0 |

Per test:

| Spec:line | Test | Baseline |
|---|---|---|
| e2e/free-mode-ui.local.spec.ts:61 | free guest Home copy reflects policy without quota or upgrade prompts | pass |
| e2e/free-mode-ui.local.spec.ts:72 | free guest direct subscribe navigation opens free tools without showing prices | pass |
| e2e/free-mode-ui.local.spec.ts:86 | free guest direct pricing navigation opens free tools | pass |
| e2e/free-mode-ui.local.spec.ts:93 | unknown policy hides purchase prices and does not invent free mode | pass |
| e2e/free-mode-ui.local.spec.ts:110 | normal authenticated account retains an actionable subscription purchase path | pass |
| e2e/free-mode-ui.local.spec.ts:126 | PURCHASES_DISABLED refreshes normal policy to free and leaves pricing | pass |
| e2e/free-mode-ui.local.spec.ts:151 | normal authenticated dashboard keeps credit-pack checkout available | pass |
| e2e/free-mode-ui.local.spec.ts:173 | free-mode dashboard shows the free workspace, not stored plan or credit counters | pass |
| e2e/free-mode-ui.local.spec.ts:185 | free-mode Pro member retains management controls and truthful subscription data | pass |
| e2e/free-mode-ui.local.spec.ts:206 | free-mode account without a paid subscription sees no billing settings | pass |
| e2e/free-mode-ui.local.spec.ts:223 | normal mode restores pricing links and a plan comparison | pass |
| e2e/ocr-v2-developing-tools.spec.ts:29 | lists every current OCR V2 development surface | pass |
| e2e/ocr-v2-developing-tools.spec.ts:54 | promotes dedicated V2 entries into public directory, search, and sitemap | pass |
| e2e/ocr-v2-developing-tools.spec.ts:89 | keeps public development cards and promoted workspace routes functional | pass |
| e2e/ocr-v2-developing-tools.spec.ts:103 | keeps direct V2 routes, workspace routes, and shared development routes functional | pass |
| e2e/phase8-editor-studio-ocr-v2-local.spec.ts:79 | General Editor opt-in OCR V2 extracts, searches, edits, and downloads | fail |
| e2e/phase8-editor-studio-ocr-v2-local.spec.ts:110 | Studio V2 editor and OCR-aware markup use the V2 worker path | skipped |
| e2e/phase8-editor-studio-ocr-v2-local.spec.ts:165 | General Editor native text route remains usable in OCR V2 mode | skipped |
| e2e/studio-edit-persistence-frontend-repro.spec.ts:98 | word edit is visible and the appbar compile serializes the current layout | pass |
| e2e/studio-v2-batch-u1-toolbar.spec.ts:42 | switches and dismisses anchored tool popovers and preserves compression level | fail |
| e2e/studio-v2-batch-u1-toolbar.spec.ts:76 | keeps all document actions reachable from the narrow-width More menu | fail |
| e2e/studio-v2-batch-u2-shared-color.spec.ts:32 | supports presets, validated custom hex, keyboard close, and anchored positioning | fail |
| e2e/studio-v2-batch-u3a-crop-geometry.spec.ts:29 | keeps numeric and visual Crop drafts synchronized and supports move, edge, and corner handles | fail |
| e2e/studio-v2-batch-u3a-crop-geometry.spec.ts:71 | submits explicit current, all, and custom page targets through the typed command | fail |
| e2e/studio-v2-batch-u3a-crop-geometry.spec.ts:86 | maps the same visible crop intent to canonical CropBox coordinates at 0, 90, 180, and 270 degrees | fail |
| e2e/studio-v2-batch-u3a-crop-geometry.spec.ts:110 | keeps pointer deltas in PDF points when zoom changes | fail |
| e2e/studio-v2-batch-u3a-crop-geometry.spec.ts:140 | exports the committed CropBox after Apply | fail |
| e2e/studio-v2-batch-u3b-sign-text-direct-manipulation.spec.ts:129 | draws a colored signature, directly moves it, and preserves ink color in the final PDF | fail (timeout) |
| e2e/studio-v2-batch-u3b-sign-text-direct-manipulation.spec.ts:147 | drags and inline-edits text with one typed commit, synchronized fields, and final PDF content | fail (timeout) |
| e2e/studio-v2-batch-u3b-sign-text-direct-manipulation.spec.ts:195 | drags and aspect-resizes uploaded signatures independently across multiple overlays | fail (timeout) |
| e2e/studio-v2-batch-u4-markup-modes.spec.ts:125 | keeps Manual exact behavior and makes draft history local, reversible, and keyboard-safe | fail (timeout) |
| e2e/studio-v2-batch-u4-markup-modes.spec.ts:149 | runs highlight through Smart native-text mode and exports text-aware output | fail (timeout) |
| e2e/studio-v2-batch-u4-markup-modes.spec.ts:149 | runs underline through Smart native-text mode and exports text-aware output | fail (timeout) |
| e2e/studio-v2-batch-u4-markup-modes.spec.ts:149 | runs strikeout through Smart native-text mode and exports text-aware output | fail (timeout) |
| e2e/studio-v2-batch-u4-markup-modes.spec.ts:161 | wires explicit OCR mode for highlight and preserves final output | fail (timeout) |
| e2e/studio-v2-batch-u4-markup-modes.spec.ts:161 | wires explicit OCR mode for underline and preserves final output | fail (timeout) |
| e2e/studio-v2-batch-u4-markup-modes.spec.ts:161 | wires explicit OCR mode for strikeout and preserves final output | fail (timeout) |
| e2e/studio-v2-batch-u4-markup-modes.spec.ts:175 | uses OCR fallback from Smart on a scanned page through the Studio route | fail (timeout) |
| e2e/studio-v2-batch-u5-manual-permanent-redaction.spec.ts:65 | draws an Area region and permanently removes covered text after export | fail |
| e2e/studio-v2-batch-u5-manual-permanent-redaction.spec.ts:82 | supports multiple page-associated regions and removing one before Apply | fail |
| e2e/studio-v2-batch-u5-manual-permanent-redaction.spec.ts:96 | preserves the existing keyword Redact path and permanent text removal | fail |
| e2e/studio-v2-batch-u5-manual-permanent-redaction.spec.ts:108 | submits keyword and area redactions together through one Studio materialization | fail |
| e2e/studio-v2-batch-u5-manual-permanent-redaction.spec.ts:125 | retains visible selection mapping at non-zero rotation and records normalized geometry | fail |
| e2e/studio-v2-batch-u6-metadata.spec.ts:58 | hydrates the four visible fields from authoritative upload VDM | fail |
| e2e/studio-v2-batch-u6-metadata.spec.ts:68 | supports partial edit, clear, and authoritative reload | fail |
| e2e/studio-v2-batch-u6-metadata.spec.ts:82 | restores metadata through undo and redo | fail |
| e2e/studio-v2-batch-u6-metadata.spec.ts:92 | does not use a browser metadata parser or legacy metadata route | fail |
| e2e/studio-v2-batch-u6-metadata.spec.ts:99 | exports the final PDF with visible metadata and preserves unexposed metadata | fail |
| e2e/studio-v2-batch-u6-metadata.spec.ts:117 | opens a source with no metadata using empty visible fields | fail |
| e2e/studio-v2-batch-u7-merge-order.spec.ts:59 | supports append: Current document then A | fail (timeout) |
| e2e/studio-v2-batch-u7-merge-order.spec.ts:68 | supports prepend: A then Current document | fail (timeout) |
| e2e/studio-v2-batch-u7-merge-order.spec.ts:77 | submits exact multi-file order B, Current, A | fail (timeout) |
| e2e/studio-v2-batch-u7-merge-order.spec.ts:93 | removes uploaded items and clears back to Current document only | fail (timeout) |
| e2e/studio-v2-batch-u7-merge-order.spec.ts:103 | resets queue and native input after successful merge, allowing same-file reselect | fail (timeout) |
| e2e/studio-v2-batch-u7-merge-order.spec.ts:113 | retains queue after failed materialization for retry | fail (timeout) |
| e2e/studio-v2-batch-u7-merge-order.spec.ts:123 | keeps authoritative page state undoable and redoes the merged order | fail (timeout) |
| e2e/studio-v2-batch-u8a-split-visual.spec.ts:34 | selects and deselects pages with visual controls | fail (timeout) |
| e2e/studio-v2-batch-u8a-split-visual.spec.ts:43 | supports Shift range selection | fail (timeout) |
| e2e/studio-v2-batch-u8a-split-visual.spec.ts:51 | Select All and Clear All share one selection state | fail (timeout) |
| e2e/studio-v2-batch-u8a-split-visual.spec.ts:60 | typed range synchronizes to visual selection | fail (timeout) |
| e2e/studio-v2-batch-u8a-split-visual.spec.ts:67 | successful split resets visual and typed selection | fail (timeout) |
| e2e/studio-v2-batch-u8a-split-visual.spec.ts:81 | submits stable page IDs and does not call legacy or worker routes | fail (timeout) |
| e2e/studio-v2-batch-u8b-compress.spec.ts:34 | shows truthful lifecycle text and no fake percentage or cancel control while running | fail |
| e2e/studio-v2-batch-u8b-compress.spec.ts:47 | sends the selected low, medium, and high profiles through the typed materialization request | fail |
| e2e/studio-v2-batch-u8b-compress.spec.ts:67 | keeps the successful popover open and renders backend byte metrics | fail |
| e2e/studio-v2-batch-u8b-compress.spec.ts:90 | retains an honest failure state and offers retry without claiming success | fail |
| e2e/studio-v2-batch-u8b-compress.spec.ts:100 | does not call legacy optimize or worker mutation routes | fail |
| e2e/studio-v2-batch2a-rotate-delete.spec.ts:73 | rotates the selected page through the UI and preserves undo/redo | fail |
| e2e/studio-v2-batch2a-rotate-delete.spec.ts:118 | deletes the selected page, selects the next page, and rejects deleting the final page | fail |
| e2e/studio-v2-batch2b-page-operations.spec.ts:87 | reorders a selected page through the UI and preserves stable selection with undo/redo | fail |
| e2e/studio-v2-batch2b-page-operations.spec.ts:120 | duplicates the selected page with server-owned identity and undo/redo | fail |
| e2e/studio-v2-batch2b-page-operations.spec.ts:153 | adds a server-derived blank page after the selection with undo/redo | fail |
| e2e/studio-v2-batch2c-crop.spec.ts:79 | crops a real page through the UI, changes the preview, and supports undo/redo | fail |
| e2e/studio-v2-batch2d-metadata.spec.ts:79 | edits authoritative metadata, reloads it, and supports undo/redo | fail |
| e2e/studio-v2-batch3a-finalizer.spec.ts:103 | exports the authoritative VDM into a readable semantic PDF and honors undo/redo | fail |
| e2e/studio-v2-batch3b-materialization.spec.ts:89 | compresses the current Studio state, updates preview, and preserves export undo/redo | fail |
| e2e/studio-v2-batch3c1-compress-grayscale.spec.ts:153 | compresses the current rotated Studio state with a selected level | fail |
| e2e/studio-v2-batch3c1-compress-grayscale.spec.ts:194 | converts a color fixture to grayscale and restores it through undo/redo | fail |
| e2e/studio-v2-batch3c2-repair-redact.spec.ts:134 | repairs the current rotated Studio state and preserves export undo/redo | fail |
| e2e/studio-v2-batch3c2-repair-redact.spec.ts:173 | redacts searchable text into an immutable version and restores it through undo/redo | fail |
| e2e/studio-v2-batch3c3-merge-split.spec.ts:110 | merges an owned secondary PDF after current-state rotation and reuses the immutable result on redo | fail |
| e2e/studio-v2-batch3c3-merge-split.spec.ts:183 | splits current reordered and rotated pages using validated stable IDs and reuses the immutable result on redo | fail |
| e2e/studio-v2-batch4a2-watermark.spec.ts:64 | applies text watermark to every current page, previews it, supports DAG undo/redo, compresses, and exports final text | fail |
| e2e/studio-v2-batch4a2-watermark.spec.ts:96 | uploads an owned PNG asset, applies image watermark through typed command, previews, removes, and exports | fail |
| e2e/studio-v2-batch4a3-page-numbers.spec.ts:75 | applies document-level numbering, previews it, preserves selection, and follows reorder order | fail |
| e2e/studio-v2-batch4a3-page-numbers.spec.ts:116 | exports numbers once through Compress, reuses the materialized version on redo, and avoids double numbering | fail |
| e2e/studio-v2-batch4a3-page-numbers.spec.ts:151 | disables numbering explicitly, exports without generated labels, and restores it with undo | fail |
| e2e/studio-v2-batch4a4-add-text.spec.ts:74 | adds, previews, edits, removes, and restores a server-owned text overlay | fail |
| e2e/studio-v2-batch4a4-add-text.spec.ts:115 | exports Add Text through Compress once and supports blank-page finality | fail |
| e2e/studio-v2-batch4a5-sign.spec.ts:99 | creates an owned signature overlay, previews, updates, removes, and restores it | fail |
| e2e/studio-v2-batch4a5-sign.spec.ts:126 | signs a blank page, exports visibly, and preserves the signature through Compress exactly once | fail |
| e2e/studio-v2-batch5a2-markup.spec.ts:124 | applies Highlight through the UI, preserves rotated/cropped geometry, exports, and replays with Undo/Redo | fail |
| e2e/studio-v2-batch5a2-markup.spec.ts:162 | applies Underline as a real async Studio job and exports a visible native-PDF result | fail |
| e2e/studio-v2-batch5a2-markup.spec.ts:192 | applies Strikeout through the shared markup surface without legacy browser API calls | fail |
| e2e/studio-v2-batch5b2-edit-pdf.spec.ts:36 | extracts current Studio state, edits text, compiles, and returns to Studio | fail |
| e2e/studio-v2-batch5b2-edit-pdf.spec.ts:73 | discards an edited browser draft without creating a Studio version | fail |
| e2e/studio-v2-batch6a-privacy-scan.spec.ts:59 | Studio responses keep session, asset, job, editor-state, and export internals private | fail |
| e2e/studio-v2-f2-u4-regression-closure.spec.ts:45 | Smart Apply sends one first request and rejects an immediate duplicate | fail (timeout) |
| e2e/studio-v2-f2-u4-regression-closure.spec.ts:73 | Markup Apply releases after failure and permits one intentional retry | fail (timeout) |
| e2e/studio-v2-f2-u4-regression-closure.spec.ts:101 | keeps an explicit mode when the markup action changes | fail (timeout) |
| e2e/studio-v2-f3-finalization.spec.ts:21 | redirects unauthenticated visitors before mounting Studio | pass |
| e2e/studio-v2-f3-finalization.spec.ts:32 | keeps the inspector category-scoped and exposes one accessible search | fail (timeout) |
| e2e/studio-v2-f3-finalization.spec.ts:60 | uses shared leave/help dialogs and keeps failed session discard retryable | fail (timeout) |
| e2e/studio-v2-f3-finalization.spec.ts:98 | keeps Home cancellable and confirms navigation only after explicit approval | fail (timeout) |
| e2e/studio-v2-finalization-popover-submit-lock.spec.ts:56 | anchors Merge/Split and Watermark to their visible toolbar triggers and preserves attachment through zoom/scroll | fail (timeout) |
| e2e/studio-v2-finalization-popover-submit-lock.spec.ts:102 | keeps large panels inside the viewport and anchors mobile More surfaces to More | fail (timeout) |
| e2e/studio-v2-finalization-popover-submit-lock.spec.ts:129 | counts exactly one materialization request for synchronous duplicate Compress activation | fail (timeout) |
| e2e/studio-v2-finalization-popover-submit-lock.spec.ts:143 | counts exactly one command request for rapid keyboard Rotate activation | fail (timeout) |
| e2e/studio-v2-finalization-popover-submit-lock.spec.ts:164 | counts exactly one markup job request for synchronous duplicate Apply activation | fail (timeout) |
| e2e/studio-v2-finalization-popover-submit-lock.spec.ts:189 | releases the materialization guard after failure and permits one intentional retry | fail (timeout) |
| e2e/studio-v2-real-pdf.spec.ts:9 | executes whole-stack Studio V2 user journey with real PDF rendering, mutations, and undo/redo | fail |
| e2e/studio-v2-session-upload-lifecycle.spec.ts:85 | clean Studio entry does not load or create a session | fail |
| e2e/studio-v2-session-upload-lifecycle.spec.ts:101 | a real PDF upload creates an authoritative source asset, VDM, Version 0, and tile previews | fail |
| e2e/studio-v2-session-upload-lifecycle.spec.ts:147 | two clean contexts create isolated sessions for the same source PDF | fail |
| e2e/studio-v2-session-upload-lifecycle.spec.ts:179 | a valid session ID loads that exact session | fail |
| e2e/studio-v2-session-upload-lifecycle.spec.ts:197 | an invalid session ID gives recoverable not-found UI without creating a replacement | fail |
| full-site-audit.spec.ts:127 | ENV A: Online Full-Site Inventory & Route Availability | fail |
| full-site-audit.spec.ts:178 | ENV A: Online Discovery Surfaces contain full tool suite (37 tools) | pass |
| full-site-audit.spec.ts:199 | ENV C: Online Client Execution (Rotate in Device mode) emits 0 unexpected backend calls | pass |
| full-site-audit.spec.ts:241 | ENV B & D: Backend Offline Full Execution of Local Tools with Zero Backend Requests | pass |
| full-site-audit.spec.ts:264 | ENV B & F: Backend Offline Direct Access keeps SEO content and replaces execution only | pass |
| full-site-audit.spec.ts:286 | ENV B: Studio Standalone Workspace operates offline | pass |
| full-site-audit.spec.ts:297 | ENV B: Public tool counting is stable during an outage | pass |
| landmarks-and-palette.spec.ts:37 | / | pass |
| landmarks-and-palette.spec.ts:37 | /tools | pass |
| landmarks-and-palette.spec.ts:37 | /merge-pdf | pass |
| landmarks-and-palette.spec.ts:37 | /compress-pdf | pass |
| landmarks-and-palette.spec.ts:37 | /pdf-to-text | pass |
| landmarks-and-palette.spec.ts:37 | /repository-analyzer | pass |
| landmarks-and-palette.spec.ts:37 | /about | pass |
| landmarks-and-palette.spec.ts:37 | /login | pass |
| landmarks-and-palette.spec.ts:37 | /register | pass |
| landmarks-and-palette.spec.ts:37 | /forgot-password | pass |
| landmarks-and-palette.spec.ts:37 | /reset-password | pass |
| landmarks-and-palette.spec.ts:37 | /contact | pass |
| landmarks-and-palette.spec.ts:37 | /privacy | pass |
| landmarks-and-palette.spec.ts:37 | /terms | pass |
| landmarks-and-palette.spec.ts:43 | tool workspace page (after upload) has one <main> | pass |
| landmarks-and-palette.spec.ts:58 | /dashboard | pass |
| landmarks-and-palette.spec.ts:58 | /studio-v2 | pass |
| landmarks-and-palette.spec.ts:69 | /tools | pass |
| landmarks-and-palette.spec.ts:69 | /merge-pdf | pass |
| landmarks-and-palette.spec.ts:69 | /login | pass |
| landmarks-and-palette.spec.ts:83 | desktop: Ctrl+K opens one palette, Escape closes it and returns focus | pass |
| landmarks-and-palette.spec.ts:108 | mobile: Search button opens one palette; Escape closes it and focus returns | pass |
| landmarks-and-palette.spec.ts:130 | only one CommandSystem listener: a tap on Search never creates two palettes | pass |
| offline-platform.spec.ts:24 | 1. When backend is offline, discovery surfaces retain the complete public catalog | pass |
| offline-platform.spec.ts:74 | 2. Footer links remain unchanged during outage | pass |
| offline-platform.spec.ts:87 | 3. Direct backend-only routes retain SEO content while replacing only the execution surface | pass |
| offline-platform.spec.ts:106 | 4. Direct URLs to Excel to PDF and Word to PDF also show the offline guard | pass |
| offline-platform.spec.ts:122 | 5. About page retains its public catalog count when offline | pass |
| offline-platform.spec.ts:131 | 6. Local tools (Merge, Rotate, Split, Compress) load functional workspaces without backend | pass |
| offline-platform.spec.ts:151 | 7. Edit Metadata workspace loads and provides functional metadata fields | pass |
| offline-platform.spec.ts:161 | 8. Studio and Repository Analyzer are not offline-capable but stay discoverable | pass |
| studio-compatibility/studio-compatibility.spec.ts:279 | Studio V2 native unrotated layout edit, preview and download | fail |
| studio-compatibility/studio-compatibility.spec.ts:298 | Studio V2 native 90-degree rotation layout edit, preview and download | fail |
| studio-compatibility/studio-compatibility.spec.ts:317 | Studio V2 scanned image OCR layout edit, preview and download | fail |
| studio-compatibility/studio-compatibility.spec.ts:337 | Classic Studio existing layout editor and export remain compatible | fail |
| studio-compatibility/studio-compatibility.spec.ts:467 | General Editor source-bound precise word edit, verified preview and both actual downloads | fail |
| studio-v2-page-selection.dom.spec.ts:21 | downward reorder keeps Delete bound to the selected page through viewport observation | pass |
| tools/studio/studio-tools.spec.ts:5 | loads PDF Studio interface cleanly | pass |

## 5a.5 Inventory after migration

Same regex and scope as 5a.3. Remaining hex/rgb literals are user-chosen content colour defaults (highlight #FFFF00, text #000000, redaction and markup presets in the colour picker), kept by owner decision. Raw buttons and native fields are counted for information: aria-pressed toggles, segmented controls and native checkbox/radio/range/file inputs stay native with tokens by owner decision.

| File | studio/dr var | bridge | hard-coded colour | hex/rgb | gradient | <11px | raw button | native field | dark: | unlayered rules |
|---|---|---|---|---|---|---|---|---|---|---|
| app/(site)/dashboard/studio-sessions/page.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| app/studio-v2/layout.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| app/studio-v2/page.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| app/studio/layout.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| app/studio/page.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| components/dashboard/StudioSessions.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 5 | 3 | 0 | 0 |
| components/editor-v2/SharedEditor.tsx | 0 | 0 | 0 | 3 | 0 | 0 | 10 | 3 | 0 | 0 |
| components/studio-v2/StudioV2BottomSheet.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| components/studio-v2/StudioV2Canvas.tsx | 0 | 0 | 0 | 4 | 0 | 0 | 9 | 2 | 0 | 0 |
| components/studio-v2/StudioV2ColorPicker.tsx | 0 | 0 | 0 | 11 | 0 | 0 | 3 | 1 | 0 | 0 |
| components/studio-v2/StudioV2CommandPalette.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 1 | 0 | 0 |
| components/studio-v2/StudioV2CompressPanel.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 1 | 0 | 0 |
| components/studio-v2/StudioV2ContextToolbar.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 0 |
| components/studio-v2/StudioV2Dialog.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 0 |
| components/studio-v2/StudioV2EditWorkspace.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 4 | 0 | 0 | 0 |
| components/studio-v2/StudioV2Entry.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| components/studio-v2/StudioV2Header.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 49 | 13 | 0 | 0 |
| components/studio-v2/StudioV2Inspector.tsx | 0 | 0 | 0 | 4 | 0 | 0 | 36 | 11 | 0 | 0 |
| components/studio-v2/StudioV2InteractiveOverlay.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| components/studio-v2/StudioV2MarkupPanel.tsx | 0 | 0 | 0 | 3 | 0 | 0 | 9 | 0 | 0 | 0 |
| components/studio-v2/StudioV2MobileNav.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 0 |
| components/studio-v2/StudioV2PageNavigator.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 5 | 1 | 0 | 0 |
| components/studio-v2/StudioV2Popover.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| components/studio-v2/StudioV2Shell.tsx | 0 | 0 | 0 | 5 | 0 | 0 | 0 | 0 | 0 | 0 |
| components/studio-v2/StudioV2Sidebar.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 5 | 0 | 0 | 0 |
| components/studio-v2/StudioV2SplitSelector.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| components/studio-v2/StudioV2Workspace.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 3 | 0 | 0 | 0 |
| components/studio-v2/studioV2Tokens.css | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| components/studio/Preview.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 5 | 0 | 0 | 0 |
| components/studio/StudioBanner.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 0 |
| components/studio/StudioHeader.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 3 | 0 | 0 | 0 |
| components/studio/StudioMobileNotice.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| components/studio/StudioSidebar.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 3 | 0 | 0 | 0 |
| components/studio/StudioWelcome.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| components/studio/StudioWorkspace.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| components/studio/ToolBar.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 3 | 0 | 0 | 0 |
| components/studio/export/ExportDialog.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 1 | 0 | 0 |
| components/studio/export/PdfExport.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| components/studio/export/WordExport.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| components/studio/recovery/RecoveryDialog.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 0 |
| components/studio/recovery/RestoreCloudPreviewDialog.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 0 |
| components/studio/tools/AddTextTool.tsx | 0 | 0 | 0 | 1 | 0 | 0 | 5 | 4 | 0 | 0 |
| components/studio/tools/CompressTool.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 0 |
| components/studio/tools/CropTool.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 6 | 5 | 0 | 0 |
| components/studio/tools/DeletePagesTool.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 5 | 0 | 0 | 0 |
| components/studio/tools/DuplicatePagesTool.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 5 | 2 | 0 | 0 |
| components/studio/tools/EditMetadataTool.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 4 | 0 | 0 |
| components/studio/tools/EditPdfTool.tsx | 0 | 0 | 0 | 2 | 0 | 0 | 2 | 1 | 0 | 0 |
| components/studio/tools/GrayscaleTool.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| components/studio/tools/HighlightTool.tsx | 0 | 0 | 0 | 6 | 0 | 0 | 9 | 1 | 0 | 0 |
| components/studio/tools/InsertBlankTool.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 3 | 0 | 0 |
| components/studio/tools/MergeTool.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 5 | 0 | 0 | 0 |
| components/studio/tools/PageNumbersStudioTool.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 2 | 0 | 0 |
| components/studio/tools/RedactTool.tsx | 0 | 0 | 0 | 2 | 0 | 0 | 11 | 1 | 0 | 0 |
| components/studio/tools/ReorderPagesTool.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 4 | 0 | 0 | 0 |
| components/studio/tools/RepairTool.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| components/studio/tools/RotateTool.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 7 | 0 | 0 | 0 |
| components/studio/tools/SignPdfTool.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 4 | 0 | 0 | 0 |
| components/studio/tools/SplitTool.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 5 | 0 | 0 | 0 |
| components/studio/tools/StrikeoutTool.tsx | 0 | 0 | 0 | 5 | 0 | 0 | 9 | 1 | 0 | 0 |
| components/studio/tools/UnderlineTool.tsx | 0 | 0 | 0 | 6 | 0 | 0 | 9 | 1 | 0 | 0 |
| components/studio/tools/WatermarkTool.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 5 | 6 | 0 | 0 |
| components/studio/ui/HeaderDropdown.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| components/studio/ui/JobProgressCard.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| components/studio/ui/StructureJobCard.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| components/ui/IconButton.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| **total** | 0 | 0 | 0 | 52 | 0 | 0 | 277 | 68 | 0 | |

## 5a.6 Selector changes

None. Every class, `data-testid`, `aria-*` and `id` that a spec selects on is unchanged (see 5a.2), so no data attributes were added.

## 5a.7 Verification on the local stack

Signed-in local test user, 10-page fixture, both themes (`data-theme` from the OS preference with the stored toggle value), 390 / 1024 / 1440. Text pairs are measured from computed styles against the composited background; disabled controls are excluded (WCAG 1.4.3).

| View | Theme | Width | Horizontal scroll | Console errors | Text pairs < 4.5 | Note |
|---|---|---|---|---|---|---|
| studio-entry | light | 390 | no | 0 | 0 |  |
| studio-session | light | 390 | no | 0 | 0 |  |
| studio-editor | light | 390 | no | 0 | 0 | edit entry not visible at this width |
| studio-help | light | 390 | no | 0 | 0 | help not visible at this width |
| legacy-studio | light | 390 | no | 0 | 0 |  |
| studio-sessions | light | 390 | no | 0 | 0 |  |
| studio-entry | light | 1024 | no | 0 | 0 |  |
| studio-session | light | 1024 | no | 0 | 0 |  |
| studio-editor | light | 1024 | no | 0 | 0 |  |
| studio-help | light | 1024 | no | 0 | 0 |  |
| legacy-studio | light | 1024 | no | 0 | 0 |  |
| studio-sessions | light | 1024 | no | 0 | 0 |  |
| studio-entry | light | 1440 | no | 0 | 0 |  |
| studio-session | light | 1440 | no | 0 | 0 |  |
| studio-editor | light | 1440 | no | 0 | 0 |  |
| studio-help | light | 1440 | no | 0 | 0 |  |
| legacy-studio | light | 1440 | no | 0 | 0 |  |
| studio-sessions | light | 1440 | no | 0 | 0 |  |
| studio-entry | dark | 390 | no | 0 | 0 |  |
| studio-session | dark | 390 | no | 0 | 3 |  |
| studio-editor | dark | 390 | no | 0 | 3 | edit entry not visible at this width |
| studio-help | dark | 390 | no | 0 | 3 | help not visible at this width |
| legacy-studio | dark | 390 | no | 0 | 0 |  |
| studio-sessions | dark | 390 | no | 0 | 0 |  |
| studio-entry | dark | 1024 | no | 0 | 0 |  |
| studio-session | dark | 1024 | no | 0 | 4 |  |
| studio-editor | dark | 1024 | no | 0 | 0 |  |
| studio-help | dark | 1024 | no | 0 | 4 |  |
| legacy-studio | dark | 1024 | no | 0 | 0 |  |
| studio-sessions | dark | 1024 | no | 0 | 0 |  |
| studio-entry | dark | 1440 | no | 0 | 0 |  |
| studio-session | dark | 1440 | no | 0 | 4 |  |
| studio-editor | dark | 1440 | no | 0 | 0 |  |
| studio-help | dark | 1440 | no | 0 | 4 |  |
| legacy-studio | dark | 1440 | no | 0 | 0 |  |
| studio-sessions | dark | 1440 | no | 0 | 0 |  |

The only pair flagged is the 11px mono page label above each page frame ("Page N", 3.03:1 in dark). The scanner composites it on the white page because it is a child of the page frame, but it is absolutely positioned above the frame. Measured on its real backdrop it is 4.62:1 (light, muted on container) and 5.08:1 (dark). No text under 11px was found. At 390 px the Edit PDF and Help rail entries are not shown (the mobile layout has no rail); the editor and help were checked at 1024 and 1440.

### Real flows (both themes, 1440, 10-page fixture)

| Flow | Light | Dark |
|---|---|---|
| upload | 201, Version 0 | 201, Version 0 |
| rotate | Version 0 -> Version 1 | Version 0 -> Version 1 |
| split | Version 1 -> Version 2, 3 pages | Version 1 -> Version 2, 3 pages |
| merge | Version 2 -> Version 3, 8 pages | Version 2 -> Version 3, 8 pages |
| sign-draw-place-stamp | commands 200, 2 signature overlay(s) on page | commands 200, 2 signature overlay(s) on page |
| edit-pdf-word-and-prepare-export | edited "Edit word PDFNest" -> "Pressed"; compile POST 202 8b5cf1f7-0866-4d31-a46e-01afc7885814/jobs; after: "?" | edited "Edit word PDFNest" -> "Pressed"; compile POST 202 3bad9c23-3635-4af5-b156-0e0f0726966c/jobs; after: "?" |

Console errors during the flows: light {len(f[0]['consoleErrors'])}, dark {len(f[1]['consoleErrors'])}. The Merge / Split action now lives under More document tools and Merge uses an upload queue; uploads ask for Cloud upload authorization. Several older specs predate these and the account requirement, which explains most baseline failures.

### Interactive states (computed styles, 1440)

| State | Light | Dark |
|---|---|---|
| Selected rail item: ink border vs rail | 16.51 | 13.66 |
| Selected rail item: label visible | True | True |
| Editor IconButton hover border vs toolbar (needs 3:1, was 2.44) | 5.56 | 5.6 |
| Editor IconButton hover icon vs fill | 13.71 | 12.41 |
| Editor IconButton focus ring vs toolbar | 16.51 | 13.66 |
| Editor IconButton disabled icon vs fill (exempt, informational) | 4.62 | 5.08 |
| Popover border vs page | 13.71 | 12.41 |
| Popover radius / shadow | 4px / rgb(28, 26, 22) 4px 4px 0px 0px | 4px / rgb(90, 83, 72) 4px 4px 0px 0px |
| Selected swatch ink ring vs popover | 16.51 | 13.66 |
| Error state: icon + text | True | True |
| Error icon vs surface | 4.99 | 6 |
| Error text vs surface | 16.51 | 13.66 |

## 5a.8 E2E comparison with baseline

Same 41 Studio specs, same runner (`workers: 1`, Chrome channel, local stack, free billing mode). Baseline on f1c326e, after on 850fd03.

| Run | Passed | Failed | Skipped |
|---|---|---|---|
| Baseline | 56 | 103 | 2 |
| After | 56 | 103 | 2 |

All 161 tests have the same outcome before and after, so there are no regressions. Of the 103 baseline failures, 36 were timeouts at baseline. They are still timeouts now, but the after run records them as `failed`, not `timedOut`. They fail for the same reasons recorded in 5a.4: the specs never sign in, and they don't handle the Cloud upload authorization dialog. By the brief, they are left unfixed.

Extra specs, run after the Studio specs:

| Spec | Passed | Failed |
|---|---|---|
| tools-category.spec.ts | 10 | 0 |
| workspace-hero.spec.ts | 2 | 0 |
| mobile-nav-a11y.spec.ts | 21 | 0 |
| a11y-001-landmark-hierarchy.spec.ts | 19 | 0 |
| a11y-002-contact-labels.spec.ts | 1 | 0 |

Unit suite: 186/186 files, including the new `pressRoomStudioContrast` test. `tsc --noEmit` is clean. Lint on the touched files shows 155 problems before and 155 after, none new.

# Stage 5b: Repository Analyzer

Stage 5b moves the Repository Analyzer (`/repository-analyzer`, `/repository-analyzer/workspace`, `/repository-analyzer/download`) and the Markdown view it uses onto the Press Room design system. Studio (5a) is done; auth, pricing, legal and admin are untouched.

## 5b.1 Baseline (before any Analyzer change)

Branch `redesign/press-room` at `9b50d1b`, local stack (dev server, Go backend, Postgres, Redis, worker, billing mode free). Analyzer unit tests (13 files) all pass. E2E: every spec that visits an Analyzer page, plus the a11y specs.

| Unit test | Result |
|---|---|
| analyzerArchitectureDeps, analyzerBrief, analyzerContrast, analyzerDiagramsDocs, analyzerEnvironment, analyzerErrors, analyzerIntegration, analyzerLimits, analyzerPollingBounds, analyzerUploadLocalIsolation, analyzerUploadStorageError, analyzerWarnings, analyzerFolderUpload (ESM) | pass (13/13) |

E2E baseline: **86 passed, 1 failed** (87 tests, 2.5 min).

| Spec file | Tests | Baseline failures |
|---|---|---|
| tests/e2e/repository-analyzer-phase5.spec.ts | 7 | 0 |
| tests/repository-analyzer-e2e.spec.ts | 3 | 0 |
| tests/repository-analyzer-errors.spec.ts | 3 | 1 (`a binary-only ZIP shows the empty state instead of "Analysis Complete"`: strict-mode violation on `getByRole('heading', { level: 1 })`; out of scope) |
| tests/repository-analyzer-full-user-journey.spec.ts | 2 | 0 |
| tests/landmarks-and-palette.spec.ts | 23 | 0 |
| tests/offline-platform.spec.ts | 8 | 0 |
| tests/a11y-001-landmark-hierarchy.spec.ts | 19 | 0 |
| tests/a11y-002-contact-labels.spec.ts | 1 | 0 |
| tests/mobile-nav-a11y.spec.ts | 21 | 0 |

Per-test baseline results are kept per test (file, line, title, outcome) and are compared one by one in 5b.8.

## 5b.2 Inventory before migration

Scope: `components/tools/RepositoryAnalyzer*.tsx`, `components/tools/explorers/*.tsx`, `components/markdown/*.tsx`. Counts by regex. "bridge" = legacy bridge tokens (`accent-subtle`, `surface-secondary`, `muted-foreground`, `primary-container`, `var(--card)`, `var(--border)` ...). "palette" = Tailwind palette/white/black colour utilities. "<11px" = font sizes under 11px. "tint /N" = `bg-[var(--x)]/N` and palette `/N` opacity tints. Raw buttons and native fields are for information: aria-pressed toggles, native checkbox/radio/range and tab-like buttons stay native with tokens by owner decision. The `.md-view` rules in `app/globals.css` (31 rules) were unlayered and used `--border`, `--accent-subtle`, `--surface-secondary`, `--muted-foreground`, 0.375rem/0.75rem radii.

| File | lines | bridge | palette | hex/rgb | gradient | <11px | raw button | native field | dark: | tint /N | opacity text |
|---|---|---|---|---|---|---|---|---|---|---|---|
| components/markdown/MarkdownPreview.tsx | 66 | 2 | 0 | 0 | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| components/markdown/MarkdownView.tsx | 15 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| components/tools/RepositoryAnalyzerArchitectureSummary.tsx | 225 | 20 | 35 | 0 | 1 | 15 | 0 | 0 | 8 | 10 | 0 |
| components/tools/RepositoryAnalyzerDownload.tsx | 1152 | 68 | 35 | 0 | 0 | 49 | 13 | 0 | 8 | 13 | 0 |
| components/tools/RepositoryAnalyzerNotes.tsx | 28 | 4 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| components/tools/RepositoryAnalyzerSourceSelector.tsx | 659 | 34 | 27 | 0 | 0 | 21 | 14 | 5 | 3 | 12 | 0 |
| components/tools/RepositoryAnalyzerWorkspace.tsx | 727 | 68 | 67 | 0 | 0 | 40 | 19 | 3 | 13 | 22 | 0 |
| components/tools/explorers/ArchitectureExplorer.tsx | 261 | 14 | 0 | 0 | 0 | 10 | 1 | 0 | 0 | 4 | 0 |
| components/tools/explorers/DiagramsPanel.tsx | 119 | 10 | 3 | 0 | 0 | 6 | 6 | 0 | 1 | 0 | 0 |
| components/tools/explorers/DocsPanel.tsx | 108 | 6 | 2 | 0 | 0 | 4 | 4 | 0 | 1 | 0 | 0 |
| components/tools/explorers/EnvironmentTable.tsx | 142 | 13 | 6 | 0 | 0 | 5 | 1 | 1 | 2 | 2 | 0 |
| components/tools/explorers/EvidenceExplorer.tsx | 157 | 14 | 26 | 0 | 0 | 7 | 1 | 0 | 5 | 12 | 0 |
| components/tools/explorers/FlowExplorer.tsx | 142 | 8 | 9 | 0 | 0 | 4 | 0 | 0 | 3 | 4 | 0 |
| components/tools/explorers/HotspotExplorer.tsx | 196 | 27 | 40 | 0 | 0 | 16 | 0 | 0 | 12 | 11 | 0 |
| components/tools/explorers/ImpactExplorer.tsx | 181 | 13 | 26 | 0 | 0 | 10 | 0 | 1 | 8 | 8 | 0 |
| components/tools/explorers/RepoBriefPanel.tsx | 106 | 7 | 2 | 0 | 0 | 4 | 2 | 0 | 1 | 0 | 0 |
| components/tools/explorers/RepositoryMapExplorer.tsx | 116 | 9 | 3 | 0 | 0 | 4 | 1 | 0 | 0 | 1 | 0 |
| **Total** | | **317** | **281** | **0** | **1** | **197** | **63** | **10** | **65** | **99** | **0** |

Known leftovers confirmed: the "DEVELOPER ARCHITECTURE ENGINE" chip was `--primary` text on `--surface-secondary` (container) at 4.14:1 in Paper; chips and badges built on `bg-[var(--primary)]/10` with `text-[var(--primary)]` measure 4.31:1; the explorer panels used palette colours (emerald, amber, rose, blue, purple, violet) with `dark:` pairs, one `bg-gradient-to-br` plus `backdrop-blur`, and `rounded-3xl/2xl/xl` shapes.


## 5b.3 Inventory after migration

Same regexes and scope as 5b.2 (plus the new shared `analyzerStyles.ts`, which holds class strings only and is also guarded). The 31 unlayered `.md-view` rules moved into `@layer components` (unlayered Analyzer rules 31 to 0). Totals before to after: bridge 317 to 0, palette colours 281 to 0, gradients 1 to 0, text under 11px 0 to 0 (the earlier count included `text-xs`, which is 12px, so it is not counted), `dark:` 65 to 0, opacity tints 99 to 0, opacity text 1 to 0, raw buttons 63 to 25 (the rest are `Button`/`IconButton`), native fields 10 to 5. The remaining raw buttons are aria-pressed toggles, option cards, tab-like buttons, text actions and row icon buttons, which stay native with tokens by owner decision. The remaining native fields are the native checkbox (accent-color), the hidden file inputs and the native select.

| File | lines | bridge | palette | hex/rgb | gradient | <11px | raw button | native field | dark: | tint /N | opacity text |
|---|---|---|---|---|---|---|---|---|---|---|---|
| components/markdown/MarkdownPreview.tsx | 63 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 |
| components/markdown/MarkdownView.tsx | 15 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| components/tools/RepositoryAnalyzerArchitectureSummary.tsx | 217 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| components/tools/RepositoryAnalyzerDownload.tsx | 1088 | 0 | 0 | 0 | 0 | 0 | 6 | 0 | 0 | 0 | 0 |
| components/tools/RepositoryAnalyzerNotes.tsx | 29 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| components/tools/RepositoryAnalyzerSourceSelector.tsx | 583 | 0 | 0 | 0 | 0 | 0 | 3 | 2 | 0 | 0 | 0 |
| components/tools/RepositoryAnalyzerWorkspace.tsx | 681 | 0 | 0 | 0 | 0 | 0 | 11 | 1 | 0 | 0 | 0 |
| components/tools/explorers/ArchitectureExplorer.tsx | 258 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 |
| components/tools/explorers/DiagramsPanel.tsx | 114 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| components/tools/explorers/DocsPanel.tsx | 102 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 |
| components/tools/explorers/EnvironmentTable.tsx | 141 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| components/tools/explorers/EvidenceExplorer.tsx | 144 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 |
| components/tools/explorers/FlowExplorer.tsx | 132 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| components/tools/explorers/HotspotExplorer.tsx | 198 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| components/tools/explorers/ImpactExplorer.tsx | 183 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| components/tools/explorers/RepoBriefPanel.tsx | 100 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| components/tools/explorers/RepositoryMapExplorer.tsx | 118 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 |
| **Total** | | **0** | **0** | **0** | **0** | **0** | **25** | **5** | **0** | **0** | **0** |

## 5b.4 Decisions (derived values are marked)

- **Result and explorer tabs** stay native buttons (no `role=tab`), because no aria change is allowed and `Tabs` would add `role=tab`/`aria-selected`. They use the nav-tab look from spec §8: label-lg, active primary text with a 2px primary underline (primary on surface 4.99 / 6.00), idle muted to ink on hover. The Rendered/Raw switch keeps its existing `role=tab` and uses the same look.
- **Status badges (D)**: required = warning, optional = success, unknown = neutral; confidence CONFIRMED = success, STRONGLY INFERRED = info, WEAKLY INFERRED = warning; grades A success, B info, C warning, D and below error; recommendation priority high = warning, medium = info, low = neutral; security severity CRITICAL/HIGH = error, MEDIUM = warning, other = info. Every badge has an icon and its label, and text is ink. HTTP method chips are neutral `code` badges (colour never carried meaning).
- **Selected option cards and chips**: container fill with an ink border (stage 5a convention).
- **AI synthesis switch**: native checkbox with `accent-color`.
- **Progress**: the scoping overlay uses `Roller` with the existing stage message; form submission shows a `Roller` under the button. Button labels keep their existing copy.
- **Diagram panel (D)**: the generated SVG arrives as an `<img>` data URI with fixed colours, so it always sits on a `--page-paper` sheet (white in both themes) with a 1px ink frame (ink vs page 15.1 light / 14.9 dark). Zoom and scroll stay inside the frame (`max-h-[70vh]`, `overflow-auto`); the Mermaid text is in a labelled code block beneath it using the shared code style. Backend and SVG are unchanged.
- **Markdown**: `.md-view` is layered. Fraunces 500 headings, Plex Sans 15/24 body, Plex Mono 13/18 code, ledger tables (mono uppercase header, ink header rule, `--outline-strong` row rules 5.6:1), code block on `--surface` with an `--outline-strong` border, primary links underlined, margin-note blockquotes.
- **Not touched**: the FAQ block under the results page is the shared `ToolFAQ` SEO component used by every tool page, so it stays as is. The Markdown sanitizer removes `<input>` elements, so task-list checkboxes already render as plain `[ ]`/`[x]` list text.

## 5b.5 Verification on the local stack

Local stack (dev server, Go backend, Postgres, Redis, worker), billing mode free, as a guest (no account was needed). A real analysis of a 10-file fixture (an Express, React and Postgres sample with Dockerfile, compose file, CI workflow, tests, `.env.example`) ran end to end by ZIP upload in both themes: scoping, analysis, results, all 10 result tabs (Diagrams and Docs included) and the 4 explorers. Screenshots are in /tmp/stage5b-shots only.

| View | Light 390, 1024, 1440 (scroll / below 4.5 / under 11px) | Dark 390, 1024, 1440 |
|---|---|---|
| landing-git | no / 0 / 0 | no / 0 / 0 |
| landing-local | no / 0 / 0 | no / 0 / 0 |
| landing-zip-selected | no / 0 / 0 | no / 0 / 0 |
| workspace-scoping | no / 0 / 0 | no / 0 / 0 |
| workspace-pattern-added | no / 0 / 0 | no / 0 / 0 |
| results-top | no / 0 / 0 | no / 0 / 0 |
| tab-Project Structure | no / 0 / 0 | no / 0 / 0 |
| tab-Technology Stack | no / 0 / 0 | no / 0 / 0 |
| tab-Dependencies | no / 0 / 0 | no / 0 / 0 |
| tab-Setup & Run Guide | no / 0 / 0 | no / 0 / 0 |
| tab-Environment Configuration | no / 0 / 0 | no / 0 / 0 |
| tab-API Overview | no / 0 / 0 | no / 0 / 0 |
| tab-Testing | no / 0 / 0 | no / 0 / 0 |
| tab-Deployment | no / 0 / 0 | no / 0 / 0 |
| tab-Diagrams | no / 0 / 0 | no / 0 / 0 |
| tab-Docs | no / 0 / 0 | no / 0 / 0 |
| explorer-Topology | no / 0 / 0 | no / 0 / 0 |
| explorer-Flows | no / 0 / 0 | no / 0 / 0 |
| explorer-Change Impact | no / 0 / 0 | no / 0 / 0 |
| explorer-Hotspots & Scorecard | no / 0 / 0 | no / 0 / 0 |
| err-git-url | no / 0 / 0 | no / 0 / 0 |
| err-submit | no / 0 / 0 | no / 0 / 0 |
| progress-overlay | no / 0 / 0 | no / 0 / 0 |
| err-workspace | no / 0 / 0 | no / 0 / 0 |

- Console errors: 0 in all runs (expected 4xx/5xx from the injected failure were excluded).
- Docs bundle: all 4 Markdown files render decorated (headings, lists); the `.env.example` file shows as a code block; no raw Markdown headings are visible. Diagrams: SVG image present and the Mermaid text rendered in a code block (`flowchart LR ...`).
- Rich Markdown (renderer-shaped HTML injected into a real `.md-view`, since the generated docs have no tables): wide tables scroll inside their wrapper at 1024 and 390, long code lines scroll inside the block at all three widths, the page never overflows; nested lists, blockquote and task-list text render; syntax tokens 5.6 to 6.4:1.
- Errors (git URL, invalid ZIP, workspace failure) each show an icon and text; the progress overlay shows a labelled `progressbar` with the primary fill.

### Interactive states (computed styles, light / dark)

| State | Measure | Light | Dark |
|---|---|---|---|
| Input rest border vs surface | 3:1 | 5.56 | 5.60 |
| Input focus ring (ink 2px) | 3:1 | 16.51 | 13.66 |
| Tab selected (label and underline, primary) | 4.5 / 3 | 4.99 | 6.00 |
| Tab idle (muted) / hover (ink) | 4.5 | 5.56 / 16.51 | 5.60 / 13.66 |
| Tab focus ring | 3:1 | 16.51 | 13.66 |
| Selected option (ink border / text on container) | 3 / 4.5 | 16.51 / 16.26 | 13.66 / 13.51 |
| Badge success (text / border / icon) | 4.5 / 3 / 3 | 14.42 / 5.67 / 4.95 | 11.86 / 5.60 / 4.87 |
| IconButton idle (border / icon) | 3 / 4.5 | 5.10 / 15.14 | 6.11 / 14.92 |
| IconButton hover (border) | 3:1 | 15.14 | 14.92 |
| IconButton focus ring | 3:1 | 15.14 | 14.92 |
| IconButton disabled text (exempt, still) | 4.5 | 4.62 | 5.08 |
| Markdown link on surface | 4.5 | 4.99 | 6.00 |
| Diagram frame (ink) vs page | 3:1 | 15.14 | 14.92 |

## 5b.6 Tests

- New `tests/unit/pressRoomAnalyzerContrast.test.ts`: every Analyzer colour pair in both themes (text 4.5, UI 3), including both known chips, Badge states, tabs, options, tables, code blocks, links, Roller and the diagram frame; checks that `.md-view` is layered, token-only and scrolls code and tables; grep guards over 19 Analyzer files for bridge utilities, palette colours, hex/rgb, gradients, `dark:`, opacity tints, `text-white`, solid vermilion fills, text under 11px, rounded shapes, blur and heavy weights; component contracts (neutral engine Badge, page-paper diagram sheet, Mermaid code block, error icons, Rollers). A throwaway mutation confirmed the guards fail on a violation.
- `tests/unit/analyzerContrast.test.ts`: only stale comments about the old chip gap updated; no assertion changed or weakened.
- `tests/unit/analyzerFolderUpload.test.mts`: module-map entries for the primitives and `analyzerStyles` that the source selector now imports.

## 5b.7 Results

`tsc --noEmit` clean. Unit suite 187/187 files. Lint on touched files: 18 problems at HEAD, 15 now, none new (the source selector and the test helper had been flagged mid-work and were fixed).

## 5b.8 E2E comparison

Same 87 tests (9 spec files): baseline 86 passed, 1 failed; after 86 passed, 1 failed. Every test has the same outcome before and after, including the baseline failure (`repository-analyzer-errors.spec.ts:53`, out of scope). No regressions.
