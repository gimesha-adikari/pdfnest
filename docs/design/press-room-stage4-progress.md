# Press Room stage 4 progress

Stage 4 migrates tool workspaces onto the design system, in batches. Counts come from a regex inventory (colour utilities from the bridge families and hard-coded palette/white/black, hex/rgb literals, gradients, text under 11px, raw `<button>`, native input/select/textarea, `dark:` colour overrides, progress-like markup). Later batches continue this table.

## Batch A: Organize (11), Security (5), Optimize (3)

Columns are counts BEFORE migration; `after` is filled when the batch lands.

| Tool | Workspace file | indigo/violet/purple | hard-coded colour | hex/rgb | gradient | <11px | raw button | native field | dark: colour | own progress | Shared sub-components | Status |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| merge-pdf | components/tools/MergePdfWorkspace.tsx | 1 | 8 | 0 | 0 | 2 | 0 | 7 | 0 | 0 | LazyPdfThumbnail, PdfFileItem, PdfFileList | **after:** bridge 0, hard-coded 0, hex 0, gradient 0, <11px 0, raw button 0, native 5, dark: 0 | done |
| split-pdf | components/tools/SplitPdfWorkspace.tsx | 12 | 12 | 0 | 0 | 1 | 3 | 0 | 2 | 0 | LazyPdfThumbnail | **after:** bridge 0, hard-coded 0, hex 0, gradient 0, <11px 0, raw button 1, native 0, dark: 0 | done |
| rotate-pdf | components/tools/RotatePdfWorkspace.tsx | 9 | 11 | 0 | 0 | 2 | 3 | 0 | 2 | 0 | LazyPdfThumbnail | **after:** bridge 0, hard-coded 0, hex 0, gradient 0, <11px 0, raw button 1, native 0, dark: 0 | done |
| delete-pages | components/tools/DeletePagesWorkspace.tsx | 3 | 23 | 0 | 0 | 0 | 3 | 0 | 3 | 0 | LazyPdfThumbnail | **after:** bridge 0, hard-coded 0, hex 0, gradient 0, <11px 0, raw button 1, native 0, dark: 0 | done |
| reorder-pages | components/tools/ReorderPagesWorkspace.tsx | 4 | 7 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | PageReorderGrid, SortablePageCard | **after:** bridge 0, hard-coded 0, hex 0, gradient 0, <11px 0, raw button 0, native 0, dark: 0 | done |
| extract-pages | components/tools/ExtractPagesWorkspace.tsx | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | LazyPdfThumbnail, PageThumbGrid | **after:** bridge 0, hard-coded 0, hex 0, gradient 0, <11px 0, raw button 0, native 0, dark: 0 | done |
| duplicate-pages | components/tools/DuplicatePagesWorkspace.tsx | 12 | 15 | 0 | 0 | 8 | 7 | 2 | 3 | 1 | - | **after:** bridge 0, hard-coded 0, hex 0, gradient 0, <11px 0, raw button 1, native 0, dark: 0 | done |
| insert-blank-pages | components/tools/InsertBlankWorkspace.tsx | 12 | 13 | 0 | 0 | 3 | 4 | 3 | 3 | 0 | - | **after:** bridge 0, hard-coded 0, hex 0, gradient 0, <11px 0, raw button 1, native 0, dark: 0 | done |
| remove-blank-pages | components/tools/RemoveBlankPagesWorkspace.tsx | 0 | 2 | 0 | 0 | 0 | 1 | 1 | 0 | 9 | LazyPdfThumbnail, PageThumbGrid | **after:** bridge 0, hard-coded 0, hex 0, gradient 0, <11px 0, raw button 0, native 1, dark: 0 | done (action disabled for fixture: no blank pages) |
| crop-pdf | components/tools/CropPdfWorkspace.tsx | 26 | 20 | 1 | 0 | 6 | 5 | 5 | 3 | 0 | - | **after:** bridge 0, hard-coded 0, hex 0, gradient 0, <11px 0, raw button 3, native 0, dark: 0 | done |
| resize-pdf | components/tools/ResizePagesWorkspace.tsx | 0 | 8 | 0 | 0 | 0 | 0 | 10 | 1 | 0 | - | **after:** bridge 0, hard-coded 1, hex 0, gradient 0, <11px 0, raw button 0, native 3, dark: 0 | done |
| lock-pdf | components/tools/LockPdfWorkspace.tsx | 2 | 15 | 0 | 0 | 0 | 0 | 0 | 4 | 0 | PasswordField | **after:** bridge 0, hard-coded 0, hex 0, gradient 0, <11px 0, raw button 0, native 0, dark: 0 | done |
| unlock-pdf | components/tools/UnlockPdfWorkspace.tsx | 2 | 15 | 0 | 0 | 0 | 0 | 0 | 4 | 0 | PasswordField | **after:** bridge 0, hard-coded 0, hex 0, gradient 0, <11px 0, raw button 0, native 0, dark: 0 | done |
| redact-pdf | components/tools/RedactPdfWorkspace.tsx | 2 | 18 | 3 | 0 | 1 | 3 | 1 | 4 | 1 | - | **after:** bridge 0, hard-coded 1, hex 1, gradient 0, <11px 0, raw button 2, native 0, dark: 0 | done |
| flatten-pdf | components/tools/FlattenPdfWorkspace.tsx | 0 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | - | **after:** bridge 0, hard-coded 0, hex 0, gradient 0, <11px 0, raw button 0, native 0, dark: 0 | done (action disabled for fixture: nothing to flatten) |
| sanitize-pdf | components/tools/SanitizePdfWorkspace.tsx | 0 | 5 | 0 | 0 | 0 | 1 | 1 | 0 | 0 | - | **after:** bridge 0, hard-coded 0, hex 0, gradient 0, <11px 0, raw button 0, native 1, dark: 0 | done (result shown in place) |
| compress-pdf | components/tools/CompressPdfWorkspace.tsx | 30 | 27 | 0 | 0 | 3 | 3 | 0 | 18 | 12 | - | **after:** bridge 0, hard-coded 0, hex 0, gradient 0, <11px 0, raw button 3, native 0, dark: 0 | done |
| grayscale-pdf | components/tools/GrayscalePdfWorkspace.tsx | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | PdfSimpleAction | **after:** bridge 0, hard-coded 0, hex 0, gradient 0, <11px 0, raw button 0, native 0, dark: 0 | done |
| repair-pdf | components/tools/RepairPdfWorkspace.tsx | 0 | 8 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | - | **after:** bridge 0, hard-coded 0, hex 0, gradient 0, <11px 0, raw button 0, native 0, dark: 0 | done |

## Shared sub-components touched in batch A

| File | indigo/violet/purple | hard-coded colour | hex/rgb | gradient | <11px | raw button | native field | dark: colour | own progress | Serves (batch A) | Also serves later |
|---|---|---|---|---|---|---|---|---|---|---|---|
| components/pdf/LazyPdfThumbnail.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | merge-pdf, split-pdf, rotate-pdf, delete-pages, extract-pages, remove-blank-pages | see below |
| components/pdf/PdfFileItem.tsx | 0 | 3 | 0 | 0 | 0 | 3 | 0 | 0 | 0 | merge-pdf | see below |
| components/pdf/PdfFileList.tsx | 0 | 3 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | merge-pdf | see below |
| components/pdf/PageReorderGrid.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | reorder-pages | see below |
| components/pdf/SortablePageCard.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | reorder-pages | see below |
| components/tools/PageThumbGrid.tsx | 0 | 5 | 0 | 0 | 0 | 1 | 0 | 1 | 0 | extract-pages, remove-blank-pages | see below |
| components/ui/PasswordField.tsx | 1 | 0 | 0 | 0 | 0 | 1 | 1 | 0 | 0 | lock-pdf, unlock-pdf | see below |
| components/pdf/PdfSimpleAction.tsx | 0 | 7 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | grayscale-pdf | see below |

## Out of this batch

Edit, Convert and Create workspaces (batches B and C), Studio, Analyzer, auth, pricing, legal and admin pages.

## Batch A result

- After counts above come from the same regex inventory. Bridge-dependent utilities: 0 in all 19 workspaces and the shared sub-components. Text under 11px: 0.
- "native" after counts are checkbox, radio and range inputs. They are left native (they already sit inside their own `<label>` wrappers, so the Checkbox/Radio primitives, which render a label, would nest labels) and use `accent-[var(--primary)]`.
- "raw button" after counts are selectable page tiles, option toggle tiles (Crop modes, Compress levels, Redact modes) and overlay icon controls. They keep native `<button>` with tokens; every ordinary action button uses the Button primitive.
- "progress" counts are the page-scan status text in Remove Blank Pages and `progress`-named state in Compress; progress UI itself is Roller (Remove Blank Pages scan) or PdfProgressTracker (Compress).
- `bg-[var(--page-paper)]` (new theme-independent token `--page-paper: #FFFFFF`, derived) replaces `bg-white` behind rendered PDF pages and canvases. The black redaction preview rectangle in `RedactPdfWorkspace` is the redaction itself, not UI colour.

### Shared sub-components and later batches

| File | Also used by (later batches) |
|---|---|
| components/pdf/LazyPdfThumbnail.tsx | `components/studio` tools (SplitTool, RotateTool, DeletePagesTool, MergeTool; Studio stage), SearchablePdfV2Workspace (batch C), Edit/Convert/Create workspaces with previews (to check in B/C) |
| components/pdf/PdfFileItem.tsx, PdfFileList.tsx | Merge only (also `components/studio/tools/MergeTool.tsx` via its own list) |
| components/pdf/PageReorderGrid.tsx, SortablePageCard.tsx | Reorder Pages only (also `components/studio/tools/ReorderPagesTool.tsx`) |
| components/tools/PageThumbGrid.tsx | Extract Pages, Remove Blank Pages only |
| components/ui/PasswordField.tsx | Lock, Unlock; also AuthModal, auth pages and settings (stage 6) |
| components/pdf/PdfSimpleAction.tsx | Grayscale only |

## Next batches

Batch B: Edit (14) tools. Batch C: Convert (10) and Create (9) tools.
