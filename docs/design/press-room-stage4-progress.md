# Press Room stage 4 progress

Stage 4 migrates tool workspaces onto the design system, in batches. Counts come from a regex inventory (colour utilities from the bridge families and hard-coded palette/white/black, hex/rgb literals, gradients, text under 11px, raw `<button>`, native input/select/textarea, `dark:` colour overrides, progress-like markup). Later batches continue this table.

## Batch A: Organize (11), Security (5), Optimize (3)

Columns are counts BEFORE migration; `after` is filled when the batch lands.

| Tool | Workspace file | indigo/violet/purple | hard-coded colour | hex/rgb | gradient | <11px | raw button | native field | dark: colour | own progress | Shared sub-components | Status |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| merge-pdf | components/tools/MergePdfWorkspace.tsx | 1 | 8 | 0 | 0 | 2 | 0 | 7 | 0 | 0 | LazyPdfThumbnail, PdfFileItem, PdfFileList | todo |
| split-pdf | components/tools/SplitPdfWorkspace.tsx | 12 | 12 | 0 | 0 | 1 | 3 | 0 | 2 | 0 | LazyPdfThumbnail | todo |
| rotate-pdf | components/tools/RotatePdfWorkspace.tsx | 9 | 11 | 0 | 0 | 2 | 3 | 0 | 2 | 0 | LazyPdfThumbnail | todo |
| delete-pages | components/tools/DeletePagesWorkspace.tsx | 3 | 23 | 0 | 0 | 0 | 3 | 0 | 3 | 0 | LazyPdfThumbnail | todo |
| reorder-pages | components/tools/ReorderPagesWorkspace.tsx | 4 | 7 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | PageReorderGrid, SortablePageCard | todo |
| extract-pages | components/tools/ExtractPagesWorkspace.tsx | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | LazyPdfThumbnail, PageThumbGrid | todo |
| duplicate-pages | components/tools/DuplicatePagesWorkspace.tsx | 12 | 15 | 0 | 0 | 8 | 7 | 2 | 3 | 1 | - | todo |
| insert-blank-pages | components/tools/InsertBlankWorkspace.tsx | 12 | 13 | 0 | 0 | 3 | 4 | 3 | 3 | 0 | - | todo |
| remove-blank-pages | components/tools/RemoveBlankPagesWorkspace.tsx | 0 | 2 | 0 | 0 | 0 | 1 | 1 | 0 | 9 | LazyPdfThumbnail, PageThumbGrid | todo |
| crop-pdf | components/tools/CropPdfWorkspace.tsx | 26 | 20 | 1 | 0 | 6 | 5 | 5 | 3 | 0 | - | todo |
| resize-pdf | components/tools/ResizePagesWorkspace.tsx | 0 | 8 | 0 | 0 | 0 | 0 | 10 | 1 | 0 | - | todo |
| lock-pdf | components/tools/LockPdfWorkspace.tsx | 2 | 15 | 0 | 0 | 0 | 0 | 0 | 4 | 0 | PasswordField | todo |
| unlock-pdf | components/tools/UnlockPdfWorkspace.tsx | 2 | 15 | 0 | 0 | 0 | 0 | 0 | 4 | 0 | PasswordField | todo |
| redact-pdf | components/tools/RedactPdfWorkspace.tsx | 2 | 18 | 3 | 0 | 1 | 3 | 1 | 4 | 1 | - | todo |
| flatten-pdf | components/tools/FlattenPdfWorkspace.tsx | 0 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | - | todo |
| sanitize-pdf | components/tools/SanitizePdfWorkspace.tsx | 0 | 5 | 0 | 0 | 0 | 1 | 1 | 0 | 0 | - | todo |
| compress-pdf | components/tools/CompressPdfWorkspace.tsx | 30 | 27 | 0 | 0 | 3 | 3 | 0 | 18 | 12 | - | todo |
| grayscale-pdf | components/tools/GrayscalePdfWorkspace.tsx | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | PdfSimpleAction | todo |
| repair-pdf | components/tools/RepairPdfWorkspace.tsx | 0 | 8 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | - | todo |

## Shared sub-components touched in batch A

| File | indigo/violet/purple | hard-coded colour | hex/rgb | gradient | <11px | raw button | native field | dark: colour | own progress | Serves (batch A) | Also serves later |
|---|---|---|---|---|---|---|---|---|---|---|---|
| components/pdf/LazyPdfThumbnail.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | merge-pdf, split-pdf, rotate-pdf, delete-pages, extract-pages, remove-blank-pages | (filled when the batch lands) |
| components/pdf/PdfFileItem.tsx | 0 | 3 | 0 | 0 | 0 | 3 | 0 | 0 | 0 | merge-pdf | (filled when the batch lands) |
| components/pdf/PdfFileList.tsx | 0 | 3 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | merge-pdf | (filled when the batch lands) |
| components/pdf/PageReorderGrid.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | reorder-pages | (filled when the batch lands) |
| components/pdf/SortablePageCard.tsx | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | reorder-pages | (filled when the batch lands) |
| components/tools/PageThumbGrid.tsx | 0 | 5 | 0 | 0 | 0 | 1 | 0 | 1 | 0 | extract-pages, remove-blank-pages | (filled when the batch lands) |
| components/ui/PasswordField.tsx | 1 | 0 | 0 | 0 | 0 | 1 | 1 | 0 | 0 | lock-pdf, unlock-pdf | (filled when the batch lands) |
| components/pdf/PdfSimpleAction.tsx | 0 | 7 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | grayscale-pdf | (filled when the batch lands) |

## Out of this batch

Edit, Convert and Create workspaces (batches B and C), Studio, Analyzer, auth, pricing, legal and admin pages.
