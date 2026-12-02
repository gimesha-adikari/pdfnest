# Live copy update plan

Scope: tool and site strings on the live catalog that make processing, privacy or security claims, or that are garbled.
Nothing in this plan has been applied. No backend repo and no live catalog was edited.

## Evidence and limits

- Source: `docs/platen_findings/production-tool-catalog.json`, `production-tools.txt`, plus `production-about.txt`, `production-home.txt` and `production-security.txt` (snapshots dated 2026-10-12, so possibly stale).
- The catalog snapshot only holds each tool's card title and `description`. It does **not** include `seoDescription`, `faq`, `features` or `intent`, so live values for those are **unverified**; Table 2 shows the last bundled values instead.
- 44 of 46 live card descriptions are byte-identical to the bundled catalog in `lib/toolsData.ts`. The two that differ are `/pdf-to-powerpoint` (live text is wrong, see Table 1) and `/repository-analyzer` (snapshot text starts with a "NEW" badge artifact, no copy difference).
- `processingDisclosure` (browser-default / server / partial-server) comes only from the bundled registry (`lib/server/tools.ts`), so it cannot be changed or weakened from the CMS.

## Table 1 - live card descriptions (live `description` field)

Disclosure column is each tool's `processingDisclosure`. Proposed text is at most 110 characters and makes no claim about where processing happens; where-processing copy lives on the tool page card (`lib/processingCopy.ts`).

| tool slug | disclosure | field | current live text | accurate? | proposed text |
|---|---|---|---|---|---|
| /rotate-pdf | browser-default | description | Rotate PDF pages easily and permanently change document orientations layout grids. | partly: garbled ("orientations layout grids") | Rotate PDF pages and save the new page orientation. |
| /delete-pages | browser-default | description | Remove specific unneeded pages from a PDF document stream instantly. | partly: garbled ("document stream instantly") | Remove unwanted pages from a PDF. |
| /reorder-pages | browser-default | description | Change the order of PDF pages visually using an interactive sorting grid sequence layout. | partly: garbled ("sorting grid sequence layout") | Rearrange PDF pages visually in a sortable page grid. |
| /watermark-pdf | browser-default | description | Add custom text watermarks or image stamps securely to PDF layout backgrounds. | partly: garbled ("layout backgrounds") + "securely" with no stated meaning | Add a text or image watermark to your PDF pages. |
| /compress-pdf | partial-server | description | Reduce PDF file sizes instantly by stripping object redundancy and unneeded systems metadata. | partly: garbled ("unneeded systems metadata"); "instantly" is unverifiable | Reduce PDF file size by removing redundant data and unneeded metadata. |
| /edit-metadata | browser-default | description | Modify document property values like Title, Author, Subject description and system Keywords tags. | partly: garbled ("system Keywords tags") | Edit a PDF's Title, Author, Subject and Keywords. |
| /lock-pdf | browser-default | description | Secure your documents by applying robust, high-grade permissions access encryption configurations. | partly: garbled ("permissions access encryption configurations") | Protect a PDF with a password and set permissions for printing, copying and editing. |
| /unlock-pdf | browser-default | description | Strip protection limits, passwords, and security encryption blocks instantly from your documents. | partly: garbled; "instantly" unverifiable | Remove password protection and usage restrictions from a PDF. |
| /pdf-to-text | partial-server | description | Extract hidden raw text layer data strings directly out of text-based PDF pages. | partly: garbled ("data strings") | Extract the text layer from text-based PDF pages. |
| /studio-v2 | partial-server | description | Edit, chain operations, process, reorganize layout topologies, and configure your PDF in one tool. | partly: garbled ("layout topologies") | Edit, organize, merge and process your PDF in one workspace. |
| /url-to-pdf | server | description | Input a live webpage link to render, scrape, and capture the DOM viewport directly into a printable vector PDF template document. | partly: garbled ("DOM viewport… template document") | Enter a web page address and save the page as a PDF. |
| /redact-pdf | server | description | Permanently scrub and strip explicit textual reference target vectors entirely out of underlying objects properties. | partly: garbled ("target vectors… objects properties") | Permanently black out and remove selected text from a PDF. |
| /edit-pdf | server | description | Modify explicit text components inline coordinates matrices while preserving format matrix loops seamlessly. | partly: garbled; "seamlessly" and "preserving format" are unverifiable | Edit the text on your PDF pages. |
| /pdf-to-excel | server | description | Extract data metrics and convert embedded calculation tabular columns out of document sections into structured Excel sheets. | partly: garbled ("calculation tabular columns") | Extract tables and data from a PDF into an Excel spreadsheet. |
| /pdf-to-word | server | description | Transform uneditable flat layout parameters back into fluid selectable Microsoft Word document properties. | partly: garbled ("flat layout parameters") | Convert a PDF into an editable Word document. |
| /pdf-to-powerpoint | server | description | Transform presentation data frames back into entirely editable Microsoft PowerPoint pitch layout slides structures. | no: INACCURATE: says "entirely editable"; the tool produces image-based slides (code already overrides this href in normalizeTool, so this only appears if the snapshot is stale) | Create a PowerPoint with one image-based slide per PDF page. |
| /grayscale-pdf | server | description | Remove color tracks from your files to optimize printing consumption parameters and drop server weights paths. | partly: garbled ("drop server weights paths") | Convert a PDF to grayscale, for example to save ink when printing. |
| /repair-pdf | browser-default | description | Rebuild cross reference tables and fix damaged dictionary tree layouts components so they open without corruption warnings. | partly: garbled ("dictionary tree layouts components") | Repair damaged PDFs so they open without errors. |
| /word-to-pdf | server | description | Convert Word (.docx, .doc) documents into standard printable vector PDFs instantly. | partly: awkward ("printable vector PDFs"); "instantly" unverifiable | Convert Word (.docx, .doc) documents to PDF. |
| /excel-to-pdf | server | description | Convert Excel (.xlsx, .xls) sheets and grid data directly into standard printable vector PDFs. | partly: awkward ("grid data… vector PDFs") | Convert Excel (.xlsx, .xls) spreadsheets to PDF. |
| /powerpoint-to-pdf | server | description | Convert PowerPoint (.pptx, .ppt) pitch slide decks into standard vector PDF presentation frames. | partly: awkward ("pitch slide decks… presentation frames") | Convert PowerPoint (.pptx, .ppt) presentations to PDF. |
| /markdown-to-pdf | browser-default | description | Convert documentation markdown files (.md) into clean, typography-focused stylized portrait vector PDFs. | partly: awkward ("typography-focused stylized portrait vector PDFs") | Convert Markdown (.md) files into formatted PDFs. |
| /code-to-pdf | browser-default | description | Convert development script source files into clean syntax-highlighted printable vector layout sheets. | partly: awkward ("layout sheets") | Convert source code files into syntax-highlighted PDFs. |
| /pdf-to-images | browser-default | description | Convert PDF pages into high-resolution JPG or PNG graphic image files instantly. | partly: "high-resolution… instantly" unverifiable | Convert PDF pages into JPG or PNG images. |
| /images-to-pdf | browser-default | description | Convert graphic image files (PNG, JPG, WebP) into organized, optimized PDF files easily. | partly: minor ("organized, optimized") | Convert images (PNG, JPG, WebP) into a single PDF. |

Tools whose live card description was reviewed and is acceptable as written: /merge-pdf, /split-pdf, /add-page-numbers, /image-to-searchable-pdf, /pdf-to-markdown, /sign-pdf, /crop-pdf, /duplicate-pages, /insert-blank-pages, /add-text, /highlight-pdf, /underline-pdf, /strikeout-pdf, /repository-analyzer, and the seven V2 tools. (/image-to-searchable-pdf and the V2 tools describe their output and make no location claim.)

## Table 2 - SEO, FAQ and features strings (live values unverified)

These were edited in `lib/toolsData.ts` in the previous task. They only show on the live site if the backend does not serve that tool's field, or if the database row is updated to match. "Current live text" is the last bundled value before the edit, because the snapshot does not capture these fields.

| tool slug | field | current live text (last bundled) | accurate? | proposed text |
|---|---|---|---|---|
| /compress-pdf | faq[1] | Yes, you can upload and significantly reduce the size of large PDF documents securely right in your browser. | partly (omits cloud fallback) | Yes, you can upload and significantly reduce the size of large PDF documents. Compression runs in your browser by default; large or aggressive compression may use cloud processing. |
| /edit-pdf | seoDescription | Edit text, add shapes, insert images, and modify your PDF directly in your browser. | no (edits are compiled on our servers) | Edit text, add shapes, insert images, and modify your PDF. Edits are compiled on our servers. |
| /sign-pdf | faq[0] | Yes, your document is processed securely in the browser, allowing you to add signatures safely without permanently storing your files. | partly (omits cloud mode/fallback; storage claim unverifiable) | Signing runs in your browser by default, so your document is not uploaded unless you choose Cloud mode or a cloud fallback is used. Cloud retention details apply in that case. |
| /crop-pdf | seoDescription | ...customize PDF page dimensions securely in your browser. | partly | ...customize PDF page dimensions. Runs in your browser by default. |
| /studio-v2 | faq[1] | Yes, our advanced PDF processing canvas and all of its integrated features are completely free to use directly in your browser. | no (Studio uploads to a server session; plan limits apply) | Yes, our advanced PDF processing canvas and its integrated features are free to use. Some features may use cloud processing. |
| /studio-v2 | seoDescription | ...edit, merge, process, and completely manage your PDF documents online. | partly ("completely") | ...edit, merge, process, and manage your PDF documents online. |
| /lock-pdf | faq[0] | We utilize robust, industry-standard AES encryption to ensure your document remains completely secure. | no (absolute claim; no algorithm or key length) | Cloud processing encrypts your PDF with AES-128. Browser processing uses the same pdfcpu library with a 128-bit key. (Backend AES-128 verified in `internal/security/lock.go`; browser algorithm unverified because the WASM source is not in the repo.) |
| /merge-pdf | faq[1] | Yes, our PDF merging tool is completely free to use online. | partly ("completely"; plan limits exist) | Yes, our PDF merging tool is free to use online. |
| /unlock-pdf | faq[1] | ...leaving your document's text, images, and formatting completely intact. | partly ("completely") | ...leaving your document's text, images, and formatting intact. |
| /markdown-to-pdf | faq[0] | Yes, the tool completely and accurately renders all standard markdown syntax... | partly ("completely") | Yes, the tool accurately renders all standard markdown syntax... |

Remaining generic "secure"/"securely" in bundled `seoDescription`, `description` and `intent` fields (Delete Pages, Watermark, Compress, Protect, Unlock, Word/PowerPoint to PDF, Redact, PDF to Excel, Sign) were left as-is on request because they do not claim a processing location.

## Table 3 - site content pages (served from the backend, not from code)

| page | field | current live text | accurate? | proposed text |
|---|---|---|---|---|
| About | HeroTitle | Built for Performance, Security, and Local-First Reliability | no | Built for Performance, Security, and Reliability |
| About | HeroDescription | Platen PDF delivers high-performance client-side document processing with seamless offline capabilities and secure cloud execution. | no | Platen PDF delivers high-performance document processing. Many tools run in your browser, and some run on our servers. |
| About | HighlightsJson[0].description | Standard operations execute 100% locally in your browser using WASM. | no | Many standard operations run in your browser using WASM. Cloud processing is used for conversion and OCR tools, and when you choose it or Auto falls back. |
| About | HighlightsJson[1].description ("Privacy First") | Zero document telemetry. Files are never stored permanently. | no (contradicts the retention copy; "zero telemetry" is unverified) | Use FILE_RETENTION_COPY.summary: "Cloud file retention varies by tool. Studio session files and exports can remain after processing; cleanup may be delayed." |
| About | SecurityDescription (seed default) | ...automatically removed after processing. (`site_content_seed.go`) | no | Use FILE_RETENTION_COPY.summary |
| About | StatsJson (seed default) | {"value":"100%","label":"Privacy First"} | no (unverifiable absolute) | Replace with a factual stat, or remove it |
| Home | PDF Editor card | Edit text, signatures, annotations, and elements directly in your browser. | no | Edit text, signatures, annotations, and elements. Edits are compiled on our servers. (Hard-coded in `Home.tsx`, already fixed in code; needs a deploy, not a CMS edit.) |
| Security | retention paragraph (snapshot line 63) | ...files are automatically deleted within... | no | Already replaced in code by `FILE_RETENTION_COPY`; snapshot is stale. Verify live after deploy. |

## How to apply (no code deploy)

**Tool strings (Tables 1 and 2).** Log in as an admin and open `/admin/content`, then choose the **tools** section (`components/admin/WorkspaceConfigurations.tsx`). Edit `Description`, `SeoDescription`, `FaqJson` and `FeaturesJson` per tool and use **Save all**: it sends `PUT /api/admin/site-content/tools-config/bulk` (single tool: `PUT .../tools-config`; both require `Protect()` + `RequireAdmin()`), then calls the `revalidateToolsCache` server action to drop the Next.js "tools" cache. Without that, pages refresh within the 1-hour revalidate window. The data lives in the backend table behind `models.DynamicToolItem` (GORM default name `dynamic_tool_items`, not confirmed against the live database), keyed by unique `href`, fields `description`, `seo_description`, `faq_json`, `features_json`, `intent`.

**Site content (Table 3).** Same `/admin/content` screen, other sections, saved through `PUT /api/admin/site-content/about`, `/home` and `/subscribe` (tables behind `AboutPageContent`, `HomePageContent`, `SubscribePageContent`).

**Cautions.**
- The admin tools screen loads the bundled fallback list when the backend returns none, and Save all then writes every tool into the database. From that point the database copy overrides all later code edits to those fields.
- If the backend serves a tool, its description, SEO fields, FAQ and features always win over the bundled ones, so edits to `lib/toolsData.ts` do not reach those tools.
- `processingDisclosure` cannot be edited here by design.
- The `Home.tsx` PDF Editor line and the security page text are hard-coded: they change with a code deploy, not through the CMS.

## Card and V2 follow-ups

Added after the card/homepage UI review. Spec only: nothing here has been applied to the backend or the live catalog. Slugs are the `href` values; "bundle" means `lib/toolsData.ts` (and `lib/ocrV2DevelopmentTools.ts` for the V2 tools).

### What blocked or limited the frontend work

| Item | What the frontend could not do alone |
|---|---|
| Tool-card icons | The bundle sets `iconName` on only 9 of 46 tools; the backend column defaults to `"FileText"` (`models/tool_content.go`, `IconName ... default:'FileText'`). Live `iconName` values are **unverified**: the snapshot has card text only. So cards fall back to a per-category icon until rows get real values. |
| V2 titles and badges | Live titles carry a "V2" suffix ("Highlight PDF V2"), come from the DB rows, and cannot be changed or badged from code. |
| Card descriptions | The 12 garbled live descriptions in Table 1 still show on cards. Unchanged by this work. |
| Hard-coded jargon (Open Module etc.) | Not blocked: fixed in code. |

### Frontend half (done, small)

- `lib/iconResolver.ts`: new `resolveToolIcon(iconName, category)`: own icon, else category icon (organize Merge, edit Pen, convert FileDown, create PlusSquare, security Lock, optimize Minimize2, studio Wrench), else FileText. Only names in its `ICON_MAP` resolve.
- `lib/server/tools.ts`: a generic `"FileText"` from the CMS no longer hides a specific bundled icon (it only applies when the bundle has none).
- `components/ui/ToolsDirectory.tsx` renders the icon (via `renderToolIcon`). The homepage no longer shows tool cards, and the unused `ToolCard` component was deleted. The header dropdown lists are text-only rows, so no icon there.

### 1. `iconName` per tool (field `iconName`, all 46 rows)

Apply compare-and-set: change a row only when its `icon_name` is empty or `FileText`. Every value below exists in `ICON_MAP`; any new icon also needs adding to `lib/iconResolver.ts`.

| slug | current (bundle) | proposed |
|---|---|---|
| /merge-pdf | none | Merge |
| /split-pdf | none | Scissors |
| /rotate-pdf | none | RotateCw |
| /delete-pages | none | Trash2 |
| /reorder-pages | none | AlignJustify |
| /crop-pdf | none | Crop |
| /duplicate-pages | none | Copy |
| /insert-blank-pages | none | PlusSquare |
| /watermark-pdf | none | Stamp |
| /add-page-numbers | none | Hash |
| /add-text | none | Type |
| /edit-pdf | none | Pen |
| /sign-pdf | none | Pen |
| /edit-metadata | none | FileType |
| /highlight-pdf | none | Highlighter |
| /underline-pdf | none | Underline |
| /strikeout-pdf | none | Strikethrough |
| /compress-pdf | none | Minimize2 |
| /grayscale-pdf | none | FileImage |
| /repair-pdf | none | Wrench |
| /lock-pdf | none | Lock |
| /unlock-pdf | none | Unlock |
| /redact-pdf | none | Strikethrough |
| /images-to-pdf | none | FileImage |
| /pdf-to-images | none | FileImage |
| /pdf-to-text | none | Type |
| /pdf-to-word | none | FileType |
| /pdf-to-excel | none | FileSpreadsheet |
| /pdf-to-powerpoint | none | Presentation |
| /word-to-pdf | none | FileType |
| /excel-to-pdf | none | FileSpreadsheet |
| /powerpoint-to-pdf | none | Presentation |
| /url-to-pdf | none | Globe |
| /markdown-to-pdf | none | FileCode |
| /code-to-pdf | none | FileCode |
| /image-to-searchable-pdf | none | FileSearch |
| /studio-v2 | none | Wrench |
| /pdf-to-markdown | FileCode | FileCode (keep) |
| /repository-analyzer | GitBranch | GitBranch (keep) |
| /ocr-text-v2, /searchable-pdf-v2, /document-extraction-v2, /pdf-to-markdown-v2, /highlight-pdf-v2, /underline-pdf-v2, /strikeout-pdf-v2 | ScanText, ScanSearch, FileSearch, FileCode, Highlighter, Underline, Strikethrough | keep (set in `lib/ocrV2DevelopmentTools.ts`) |

Also change the model/seed default for new rows from `FileText` to empty so the category icon applies.

### 2. V2 titles, descriptions and badge (pending approval of option E)

Live (snapshot 2026-10-12) title and description come from the same registry as the bundle (`lib/ocrV2DevelopmentTools.ts`). Proposed wording below reuses the plain titles already drafted in `lib/toolsData.ts` (commented "Historical OCR V2 catalog definitions"). Do not apply until the V2 presentation is approved.

| slug | field | current | proposed |
|---|---|---|---|
| /highlight-pdf-v2 | title | Highlight PDF V2 | Highlight text in PDF |
| /highlight-pdf-v2 | description | Select native or scanned text visually and apply durable Highlight markup. | Highlight text in native or scanned PDFs by selecting it on the page. |
| /underline-pdf-v2 | title | Underline PDF V2 | Underline text in PDF |
| /underline-pdf-v2 | description | Select native or scanned text visually and apply durable Underline markup. | Underline text in native or scanned PDFs by selecting it on the page. |
| /strikeout-pdf-v2 | title | Strikeout PDF V2 | Strike out text in PDF |
| /strikeout-pdf-v2 | description | Select native or scanned text visually and apply durable Strikeout markup. | Strike out text in native or scanned PDFs by selecting it on the page. |
| /ocr-text-v2 | title | OCR Text V2 | Extract text from scanned PDFs |
| /ocr-text-v2 | description | Extract copyable text from native or scanned PDFs with the durable OCR Text V2 workflow. | Extract copyable text from native or scanned PDFs. |
| /pdf-to-markdown-v2 | title | PDF to Markdown V2 | Convert scanned PDF to Markdown |
| /pdf-to-markdown-v2 | description | Convert native, scanned, and mixed PDFs to structured Markdown with durable processing. | Convert native, scanned or mixed PDFs to structured Markdown. |
| /searchable-pdf-v2 | title | Searchable PDF V2 | Build a searchable PDF |
| /searchable-pdf-v2 | description | Create a searchable PDF from ordered image pages while preserving the visual page layer. | Turn ordered page images into a searchable PDF that keeps the page's look. |
| /document-extraction-v2 | title | Document Extraction V2 | Extract structured content from PDF |

New optional catalog field **`badge`** (short text, e.g. "Scanned PDFs", "OCR"; empty = none) on `DynamicToolItem` and the admin tools screen. Frontend half (done): `badge?: string` on `ToolItem`, normalized in `normalizeTool` (trimmed, max 24 chars, plain text), rendered as a chip on the `/tools` cards. The header lists do not show it. Proposed values: highlight/underline/strikeout/pdf-to-markdown/searchable `-v2` = "Scanned PDFs"; /ocr-text-v2 = "OCR"; /document-extraction-v2 = "Scanned PDFs".

### 3. Not blocked, for the record

`Open Module`, `Tool Matrix Scope`, the two terminal-style lines and the uploader default text were hard-coded and are fixed in code. Table 1 descriptions remain the only card text that needs the CMS. `/tools?category=` support is a frontend task (see proposal D).

## Bundle-side fixes

Added after the production check on 2026-12-02. **The live database has no `dynamic_tool_items` rows** (0 rows), so the live site serves the
bundled catalog and every tool string in Tables 1 and 2 and the card/V2 follow-ups lives in the frontend files, not in the database.
Do not "Save all" from the admin screen: it would write the whole bundled catalog (including the strings below) into the database.
The backend half is done: the `badge` column now exists, and the About, Home and Subscribe copy was corrected in the database with
`go run ./cmd/contentfix --apply` (see the backend's `docs/content-migration.md`). Line numbers below are for the working tree on 2026-12-02;
re-check them before editing.

### A. Card descriptions (`lib/toolsData.ts`, field `description`)

Replace the current text with the proposed text (Table 1).

| slug | line | current text | proposed text |
|---|---|---|---|
| /rotate-pdf | 166 | Rotate PDF pages easily and permanently change document orientations layout grids. | Rotate PDF pages and save the new page orientation. |
| /delete-pages | 200 | Remove specific unneeded pages from a PDF document stream instantly. | Remove unwanted pages from a PDF. |
| /reorder-pages | 234 | Change the order of PDF pages visually using an interactive sorting grid sequence layout. | Rearrange PDF pages visually in a sortable page grid. |
| /watermark-pdf | 268 | Add custom text watermarks or image stamps securely to PDF layout backgrounds. | Add a text or image watermark to your PDF pages. |
| /compress-pdf | 302 | Reduce PDF file sizes instantly by stripping object redundancy and unneeded systems metadata. | Reduce PDF file size by removing redundant data and unneeded metadata. |
| /edit-metadata | 378 | Modify document property values like Title, Author, Subject description and system Keywords tags. | Edit a PDF's Title, Author, Subject and Keywords. |
| /lock-pdf | 412 | Secure your documents by applying robust, high-grade permissions access encryption configurations. | Protect a PDF with a password and set permissions for printing, copying and editing. |
| /unlock-pdf | 446 | Strip protection limits, passwords, and security encryption blocks instantly from your documents. | Remove password protection and usage restrictions from a PDF. |
| /pdf-to-text | 549 | Extract hidden raw text layer data strings directly out of text-based PDF pages. | Extract the text layer from text-based PDF pages. |
| /studio-v2 | 842 | Edit, chain operations, process, reorganize layout topologies, and configure your PDF in one tool. | Edit, organize, merge and process your PDF in one workspace. |
| /url-to-pdf | 982 | Input a live webpage link to render, scrape, and capture the DOM viewport directly into a printable vector PDF template document. | Enter a web page address and save the page as a PDF. |
| /redact-pdf | 1087 | Permanently scrub and strip explicit textual reference target vectors entirely out of underlying objects properties. | Permanently black out and remove selected text from a PDF. |
| /edit-pdf | 1121 | Modify explicit text components inline coordinates matrices while preserving format matrix loops seamlessly. | Edit the text on your PDF pages. |
| /pdf-to-excel | 1155 | Extract data metrics and convert embedded calculation tabular columns out of document sections into structured Excel sheets. | Extract tables and data from a PDF into an Excel spreadsheet. |
| /pdf-to-word | 1189 | Transform uneditable flat layout parameters back into fluid selectable Microsoft Word document properties. | Convert a PDF into an editable Word document. |
| /pdf-to-powerpoint | 1224 | Create a PowerPoint PPTX with one slide per PDF page, using a slide-sized image of each page. Text and graphics within the images are not individually editable. | Create a PowerPoint with one image-based slide per PDF page. (already accurate; plan text keeps the wording consistent, optional) |
| /grayscale-pdf | 1294 | Remove color tracks from your files to optimize printing consumption parameters and drop server weights paths. | Convert a PDF to grayscale, for example to save ink when printing. |
| /repair-pdf | 1327 | Rebuild cross reference tables and fix damaged dictionary tree layouts components so they open without corruption warnings. | Repair damaged PDFs so they open without errors. |
| /word-to-pdf | 877 | Convert Word (.docx, .doc) documents into standard printable vector PDFs instantly. | Convert Word (.docx, .doc) documents to PDF. |
| /excel-to-pdf | 912 | Convert Excel (.xlsx, .xls) sheets and grid data directly into standard printable vector PDFs. | Convert Excel (.xlsx, .xls) spreadsheets to PDF. |
| /powerpoint-to-pdf | 947 | Convert PowerPoint (.pptx, .ppt) pitch slide decks into standard vector PDF presentation frames. | Convert PowerPoint (.pptx, .ppt) presentations to PDF. |
| /markdown-to-pdf | 1017 | Convert documentation markdown files (.md) into clean, typography-focused stylized portrait vector PDFs. | Convert Markdown (.md) files into formatted PDFs. |
| /code-to-pdf | 1052 | Convert development script source files into clean syntax-highlighted printable vector layout sheets. | Convert source code files into syntax-highlighted PDFs. |
| /pdf-to-images | 515 | Convert PDF pages into high-resolution JPG or PNG graphic image files instantly. | Convert PDF pages into JPG or PNG images. |
| /images-to-pdf | 481 | Convert graphic image files (PNG, JPG, WebP) into organized, optimized PDF files easily. | Convert images (PNG, JPG, WebP) into a single PDF. |

### B. Tool icons (`lib/toolsData.ts`, field `iconName`)

None of these 37 tools sets `iconName` yet. Add `iconName: "<proposed>"` next to the tool's `href` line. Every name below already exists in
`ICON_MAP` in `lib/iconResolver.ts`. Keep `/pdf-to-markdown` (FileCode, line 1280) and `/repository-analyzer` (GitBranch, line 1951).

| slug | `href` line | current | proposed `iconName` |
|---|---|---|---|
| /merge-pdf | 97 | none | Merge |
| /split-pdf | 133 | none | Scissors |
| /rotate-pdf | 167 | none | RotateCw |
| /delete-pages | 201 | none | Trash2 |
| /reorder-pages | 235 | none | AlignJustify |
| /crop-pdf | 1396 | none | Crop |
| /duplicate-pages | 1469 | none | Copy |
| /insert-blank-pages | 1542 | none | PlusSquare |
| /watermark-pdf | 269 | none | Stamp |
| /add-page-numbers | 344 | none | Hash |
| /add-text | 1615 | none | Type |
| /edit-pdf | 1122 | none | Pen |
| /sign-pdf | 1362 | none | Pen |
| /edit-metadata | 379 | none | FileType |
| /highlight-pdf | 1688 | none | Highlighter |
| /underline-pdf | 1762 | none | Underline |
| /strikeout-pdf | 1836 | none | Strikethrough |
| /compress-pdf | 303 | none | Minimize2 |
| /grayscale-pdf | 1295 | none | FileImage |
| /repair-pdf | 1328 | none | Wrench |
| /lock-pdf | 413 | none | Lock |
| /unlock-pdf | 447 | none | Unlock |
| /redact-pdf | 1088 | none | Strikethrough |
| /images-to-pdf | 482 | none | FileImage |
| /pdf-to-images | 516 | none | FileImage |
| /pdf-to-text | 550 | none | Type |
| /pdf-to-word | 1190 | none | FileType |
| /pdf-to-excel | 1156 | none | FileSpreadsheet |
| /pdf-to-powerpoint | 1225 | none | Presentation |
| /word-to-pdf | 878 | none | FileType |
| /excel-to-pdf | 913 | none | FileSpreadsheet |
| /powerpoint-to-pdf | 948 | none | Presentation |
| /url-to-pdf | 983 | none | Globe |
| /markdown-to-pdf | 1018 | none | FileCode |
| /code-to-pdf | 1053 | none | FileCode |
| /image-to-searchable-pdf | 646 | none | FileSearch |
| /studio-v2 | 843 | none | Wrench |

### C. V2 titles, descriptions and badges (`lib/ocrV2DevelopmentTools.ts`)

The seven promoted V2 tools get plain titles and descriptions (section 2 above). `lib/toolsData.ts` builds these cards in
`PROMOTED_OCR_V2_TOOLS` from this file (about line 1975), so editing the registry is enough for titles and descriptions.

| slug | field | line | current | proposed |
|---|---|---|---|---|
| /highlight-pdf-v2 | title | 104 | Highlight PDF V2 | Highlight text in PDF |
| /highlight-pdf-v2 | description | 105 | Select native or scanned text visually and apply durable Highlight markup. | Highlight text in native or scanned PDFs by selecting it on the page. |
| /underline-pdf-v2 | title | 120 | Underline PDF V2 | Underline text in PDF |
| /underline-pdf-v2 | description | 121 | Select native or scanned text visually and apply durable Underline markup. | Underline text in native or scanned PDFs by selecting it on the page. |
| /strikeout-pdf-v2 | title | 136 | Strikeout PDF V2 | Strike out text in PDF |
| /strikeout-pdf-v2 | description | 137 | Select native or scanned text visually and apply durable Strikeout markup. | Strike out text in native or scanned PDFs by selecting it on the page. |
| /ocr-text-v2 | title | 40 | OCR Text V2 | Extract text from scanned PDFs |
| /ocr-text-v2 | description | 41 | Extract copyable text from native or scanned PDFs with the durable OCR Text V2 workflow. | Extract copyable text from native or scanned PDFs. |
| /pdf-to-markdown-v2 | title | 88 | PDF to Markdown V2 | Convert scanned PDF to Markdown |
| /pdf-to-markdown-v2 | description | 89 | Convert native, scanned, and mixed PDFs to structured Markdown with durable processing. | Convert native, scanned or mixed PDFs to structured Markdown. |
| /searchable-pdf-v2 | title | 56 | Searchable PDF V2 | Build a searchable PDF |
| /searchable-pdf-v2 | description | 57 | Create a searchable PDF from ordered image pages while preserving the visual page layer. | Turn ordered page images into a searchable PDF that keeps the page's look. |
| /document-extraction-v2 | title | 72 | Document Extraction V2 | Extract structured content from PDF |

**Badges.** `ToolItem.badge` and `normalizeTool` already support it (`lib/toolsData.ts:56`, `lib/server/tools.ts:94`), but the V2 registry has no
badge field and `PROMOTED_OCR_V2_TOOLS` (`lib/toolsData.ts`, the `.map` that sets `iconName: surface.iconName`) does not pass one through.
Add `badge?: string` to the surface type (`lib/ocrV2DevelopmentTools.ts`, interface at lines 10-30), set the values below, and add
`badge: surface.badge,` in that `.map`. Max 24 characters.

| slug | `id` line | proposed `badge` |
|---|---|---|
| /highlight-pdf-v2 | 103 | Scanned PDFs |
| /underline-pdf-v2 | 119 | Scanned PDFs |
| /strikeout-pdf-v2 | 135 | Scanned PDFs |
| /pdf-to-markdown-v2 | 87 | Scanned PDFs |
| /searchable-pdf-v2 | 55 | Scanned PDFs |
| /document-extraction-v2 | 71 | Scanned PDFs |
| /ocr-text-v2 | 39 | OCR |

Heads-up: `tests/e2e/ocr-v2-developing-tools.spec.ts` (lines 67 and 76) fills the directory and header search with `surface.title`, so it keeps
working when the registry titles change; it would only break if the database later overrides the titles.

### D. Table 2 (SEO / FAQ strings): already applied in the bundle

Checked on 2026-12-02: none of the old phrases remain in `lib/toolsData.ts`, and the new text is present at lib/toolsData.ts lines 126, 337,
436, 475, 871, 1042, 1129, 1385 and 1405 (plus the Studio V2 `seoDescription` at line 851). One follow-up: line 436 (`/lock-pdf` FAQ) still says
"Browser processing uses the same pdfcpu library with a 128-bit key." The browser-side algorithm is unverified (the WASM source is not in the
repo), so drop that sentence unless it is verified. The backend `contentfix` rule uses only "Cloud processing encrypts your PDF with AES-128."

### E. Not changed by `contentfix` in production

No tool rows exist, so none of the tool rules ran. They will apply compare-and-set later if the admin ever saves tool rows with the old
text. Do not seed the database from this bundle.

## Markup v1 follow-ups

Found while auditing capability flags (2026-12-02). Not changed: the v1 Highlight, Underline and Strikeout workspaces behave as before. Both items
need a separate task. Line numbers below are for `HighlightPdfWorkspace.tsx`; the Underline and Strikeout workspaces carry the same code (see the table).

| | Highlight | Underline | Strikeout |
|---|---|---|---|
| analyze upload on file load | :521 | :521 | :521 |
| `markCloudSubmissionInitiated` before it | :520 | :520 | :520 |
| `ExecutionManager.run` with hard-coded `mode: "auto"` | :844-851 | :849-856 | :852-859 |
| fall-through job submission | :871 | :887 | :890 |

### 1. Unconditional `/api/structure/analyze` upload on file load

- Each workspace's file-load effect always POSTs the whole PDF (plus any `file_password`) to `/api/structure/analyze`
  ([HighlightPdfWorkspace.tsx:489-522](components/tools/HighlightPdfWorkspace.tsx:489)) and marks the file as cloud-submitted just before the request
  (:520). It does not look at a processing mode, because these workspaces have no Execution Venue selector: `ExecutionManager.run` is called with
  `mode: "auto"` hard-coded (:851).
- Consequence: a user cannot keep the file on their device in v1 markup. The upload happens before they choose anything, and
  `markCloudSubmissionInitiated` (`lib/security/pdfInputPreparation.ts`) then makes Device-only unavailable for that source.
- The request is gated only by `assertCloudProcessingAuthorized` (:519), which is why the route has `protectedPdfPolicy: "cloud-consent"`.
  Unprotected PDFs are uploaded with no prompt.
- With the backend down the call fails and the workspace shows an "Analysis unavailable" banner (:1019); manual and smart modes still run in the
  browser (Apply is not gated on the analysis, :1169). So the capability flags (`workspaceOffline: true`) are defensible, but the privacy behaviour
  is only disclosed as `partial-server`.
- Possible fixes for the follow-up task: add a mode selector and skip analysis in Device mode, or request analysis lazily (only when the user picks
  Smart on a page that needs it), or make the analysis a client-side text-layer check.

### 2. Possible double submission through CloudExecutor (read from code, not run)

- In Auto mode, when the client engine throws (or the safety gate rejects the file size/WASM), `ExecutionManager.run` falls back to
  `CloudExecutor.execute` ([ExecutionManager.ts:318](lib/execution/ExecutionManager.ts:318), safety-gate path at :376). For `highlight`,
  `underline` and `strikeout` that posts the file and all `params` (boxes, mode) to `/api/markup/<action>` via `uploadAndDownloadFile`
  ([CloudExecutor.ts:107](lib/execution/CloudExecutor.ts:107), endpoint map :332-348). That endpoint creates an async markup job.
- The workspace only handles the client result (`if (result.executionMode === "client")`, :857). For any other result it falls through and calls its
  own `submit*Job` (:871), which POSTs the same file, boxes and mode to the same `/api/markup/<action>` endpoint again (:131-168).
- Net effect on that path: two job-creating requests for one user click, and the `ExecutionManager` result (a cloud blob that is not used) is
  discarded. Whether the first request creates a billable or queued job, and what `uploadAndDownloadFile` does with a job-JSON response when it
  expects a PDF, was not tested. Verify against the local stack (force a client failure, e.g. `NEXT_PUBLIC_HYBRID_ENABLE_HIGHLIGHT=false`, and
  count `/api/markup/highlight` POSTs) before choosing between: skipping `ExecutionManager`'s cloud fallback with `allowFallback: false` and keeping
  the workspace's own job flow, or consuming the `ExecutionManager` result instead of re-submitting.
