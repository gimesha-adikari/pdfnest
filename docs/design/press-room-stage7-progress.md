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
