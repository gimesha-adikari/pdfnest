/**
 * Inventory of the OCR V2 surfaces.
 *
 * This registry is the single metadata source for OCR V2 route fallbacks and
 * the internal surface directory. Dedicated entries that are
 * ready for normal discovery are classified as public-main-catalog and are
 * composed into the public fallback catalog by lib/toolsData.ts.
 */

export type OcrV2DevelopmentSurface = {
    id: string;
    title: string;
    description: string;
    href: string;
    publicHref: string;
    category: "convert" | "create" | "edit" | "studio";
    iconName: string;
    /** Optional short chip shown on the tool card (max 24 characters). */
    badge?: string;
    accept: string;
    multiple: boolean;
    /**
     * Policy for promoted (public-main-catalog) surfaces, which lib/toolsData.ts
     * composes into the catalog. Left unset for surfaces whose catalog entry is
     * owned by lib/toolsData.ts (e.g. studio-v2) so the policy has one source.
     */
    toolPolicy?: "BACKEND_ONLY" | "CLIENT_PREFERRED";
    /** Optional public SEO and help content, copied into the catalog entry. */
    seoTitle?: string;
    seoDescription?: string;
    intent?: string;
    keywords?: string[];
    related?: string[];
    features?: string[];
    faq?: { question: string; answer: string }[];
    kind: "dedicated" | "shared" | "stable" | "hybrid";
    classification: string;
    discovery: "hidden-from-public-catalog" | "public-main-catalog" | "public-shared-route" | "public-stable-route" | "public-hybrid-route";
    notes: string;
};

export const OCR_V2_DEDICATED_TOOL_IDS = [
    "ocr-text-v2",
    "searchable-pdf-v2",
    "document-extraction-v2",
    "pdf-to-markdown-v2",
    "highlight-pdf-v2",
    "underline-pdf-v2",
    "strikeout-pdf-v2",
] as const;

export const OCR_V2_DEVELOPMENT_TOOLS: readonly OcrV2DevelopmentSurface[] = [
    {
        id: "ocr-text-v2",
        title: "Extract Text from PDF (OCR)",
        description: "Extract copyable text from scanned or digital PDFs with OCR.",
        href: "/ocr-text-v2",
        publicHref: "/ocr-text-v2",
        badge: "OCR",
        category: "convert",
        iconName: "ScanText",
        accept: ".pdf",
        multiple: false,
        seoTitle: "OCR PDF Online - Extract Text from Scanned PDFs",
        seoDescription: "Run OCR on a scanned or digital PDF and copy or download the text. Choose up to 3 languages or let the tool detect them. Files are processed on our servers.",
        intent: "Users want to extract readable text from scanned or digital PDF documents with OCR.",
        keywords: ["ocr pdf", "scanned pdf to text", "extract text from scanned pdf", "pdf ocr online", "image pdf to text"],
        related: ["/searchable-pdf-v2", "/document-extraction-v2", "/pdf-to-markdown-v2"],
        features: [
            "Works on scanned and digital PDFs",
            "Choose up to 3 languages or detect automatically",
            "Page-by-page progress you can cancel",
            "Copy or download the extracted text",
        ],
        faq: [
            {
                question: "Is my PDF uploaded to a server?",
                answer: "Yes. OCR runs on our servers, so your PDF is uploaded to be processed.",
            },
            {
                question: "How long are results kept?",
                answer: "Results stay available for 24 hours so you can reopen a job after leaving the page. After that they are scheduled for deletion. Cleanup is not instant and storage providers can delay physical deletion, so this is not an immediate erase.",
            },
            {
                question: "What are the limits?",
                answer: "PDFs up to 100 MB and 150 pages, with up to 3 languages per run.",
            },
            {
                question: "Which languages can I use?",
                answer: "Choose from the languages listed in the tool, or let it detect the language. If detection is unsure, you are asked to pick the language and run it again.",
            },
            {
                question: "How accurate is the text?",
                answer: "OCR works best on clear, straight, high-resolution scans. It can misread handwriting and low-resolution pages, and tables may lose their layout in plain text. Check important text before relying on it.",
            },
            {
                question: "Do I need an account?",
                answer: "No. You can start without signing in.",
            },
        ],
        toolPolicy: "BACKEND_ONLY",
        kind: "dedicated",
        classification: "MIGRATED_SDK_CONSUMER",
        discovery: "public-main-catalog",
        notes: "Dedicated OCR V2 route promoted to the normal public catalog.",
    },
    {
        id: "searchable-pdf-v2",
        title: "Searchable PDF from Images",
        description: "Arrange scanned page images and build one searchable PDF.",
        href: "/searchable-pdf-v2",
        publicHref: "/searchable-pdf-v2",
        badge: "Images only",
        category: "create",
        iconName: "ScanSearch",
        accept: "image/jpeg, image/png, image/webp",
        multiple: true,
        seoTitle: "Searchable PDF from Scanned Images - JPG, PNG, WebP",
        seoDescription: "Put scanned page images in order and build one searchable PDF with a hidden OCR text layer. Accepts JPG, PNG and WebP. Files are processed on our servers.",
        intent: "Users want to turn an ordered set of scanned page images into one searchable PDF.",
        keywords: ["searchable pdf from images", "scanned images to searchable pdf", "jpg to searchable pdf", "ocr images to pdf", "make scanned pages searchable"],
        related: ["/ocr-text-v2", "/image-to-searchable-pdf", "/images-to-pdf"],
        features: [
            "Accepts JPG, PNG and WebP page images",
            "Arrange page order before processing",
            "Choose up to 3 languages or detect automatically",
            "Download one PDF with a hidden text layer",
        ],
        faq: [
            {
                question: "Can I upload a PDF here?",
                answer: "No. This tool builds a PDF from page images (JPG, PNG or WebP). To read text from an existing PDF, use Extract Text from PDF (OCR).",
            },
            {
                question: "Can I change the page order?",
                answer: "Yes. Add your images, then drag pages into the order you want, or use the move controls.",
            },
            {
                question: "Will the pages look like my images?",
                answer: "Each image is used as the visible page and the OCR text is added as a hidden layer, so you can search and select text. Check the result before relying on it.",
            },
            {
                question: "Is my file uploaded, and how long is the result kept?",
                answer: "Yes. Your images are uploaded to our servers to be processed. The finished PDF stays available for 24 hours so you can come back to it, then it is scheduled for deletion. Cleanup is not instant, so this is not an immediate erase.",
            },
            {
                question: "What are the limits?",
                answer: "Up to 150 images and 100 MB in total per run, with up to 3 languages.",
            },
            {
                question: "How accurate is the searchable text?",
                answer: "OCR works best on clear, straight, high-resolution scans. It can misread handwriting and low-resolution pages, and text inside tables may be found less reliably.",
            },
        ],
        toolPolicy: "BACKEND_ONLY",
        kind: "dedicated",
        classification: "MIGRATED_SDK_CONSUMER",
        discovery: "public-main-catalog",
        notes: "Dedicated OCR V2 route promoted to the normal public catalog.",
    },
    {
        id: "document-extraction-v2",
        title: "Extract structured content from PDF",
        description: "Extract structured sections, lists, tables, and document content from native or scanned PDFs.",
        href: "/document-extraction-v2",
        publicHref: "/document-extraction-v2",
        badge: "Scanned PDFs",
        category: "convert",
        iconName: "FileSearch",
        accept: ".pdf",
        multiple: false,
        toolPolicy: "BACKEND_ONLY",
        kind: "dedicated",
        classification: "MIGRATED_SDK_CONSUMER",
        discovery: "public-main-catalog",
        notes: "Dedicated structured OCR V2 route promoted to the normal public catalog.",
    },
    {
        id: "pdf-to-markdown-v2",
        title: "Convert scanned PDF to Markdown",
        description: "Convert native, scanned or mixed PDFs to structured Markdown.",
        href: "/pdf-to-markdown-v2",
        publicHref: "/pdf-to-markdown-v2",
        badge: "Scanned PDFs",
        category: "convert",
        iconName: "FileCode",
        accept: ".pdf",
        multiple: false,
        toolPolicy: "BACKEND_ONLY",
        kind: "dedicated",
        classification: "MIGRATED_SDK_CONSUMER",
        discovery: "public-main-catalog",
        notes: "Dedicated structured OCR V2 route promoted to the normal public catalog.",
    },
    {
        id: "highlight-pdf-v2",
        title: "Highlight text in PDF",
        description: "Highlight text in native or scanned PDFs by selecting it on the page.",
        href: "/highlight-pdf-v2",
        publicHref: "/highlight-pdf-v2",
        badge: "Scanned PDFs",
        category: "edit",
        iconName: "Highlighter",
        accept: ".pdf",
        multiple: false,
        toolPolicy: "BACKEND_ONLY",
        kind: "dedicated",
        classification: "MIGRATED_SDK_CONSUMER",
        discovery: "public-main-catalog",
        notes: "Dedicated OCR-aware markup V2 route promoted to the normal public catalog.",
    },
    {
        id: "underline-pdf-v2",
        title: "Underline text in PDF",
        description: "Underline text in native or scanned PDFs by selecting it on the page.",
        href: "/underline-pdf-v2",
        publicHref: "/underline-pdf-v2",
        badge: "Scanned PDFs",
        category: "edit",
        iconName: "Underline",
        accept: ".pdf",
        multiple: false,
        toolPolicy: "BACKEND_ONLY",
        kind: "dedicated",
        classification: "MIGRATED_SDK_CONSUMER",
        discovery: "public-main-catalog",
        notes: "Dedicated OCR-aware markup V2 route promoted to the normal public catalog.",
    },
    {
        id: "strikeout-pdf-v2",
        title: "Strike out text in PDF",
        description: "Strike out text in native or scanned PDFs by selecting it on the page.",
        href: "/strikeout-pdf-v2",
        publicHref: "/strikeout-pdf-v2",
        badge: "Scanned PDFs",
        category: "edit",
        iconName: "Strikethrough",
        accept: ".pdf",
        multiple: false,
        toolPolicy: "BACKEND_ONLY",
        kind: "dedicated",
        classification: "MIGRATED_SDK_CONSUMER",
        discovery: "public-main-catalog",
        notes: "Dedicated OCR-aware markup V2 route promoted to the normal public catalog.",
    },
    {
        id: "general-editor-ocr-v2",
        title: "General Editor OCR V2",
        description: "Open the shared PDF Editor route with the OCR V2 editor extraction path enabled.",
        href: "/edit-pdf?ocr_v2=1",
        publicHref: "/edit-pdf",
        category: "edit",
        iconName: "Pen",
        accept: ".pdf",
        multiple: false,
        toolPolicy: "BACKEND_ONLY",
        kind: "shared",
        classification: "MIGRATED_SDK_CONSUMER_SHARED_ROUTE",
        discovery: "public-shared-route",
        notes: "The ordinary /edit-pdf legacy entry remains public; this query selects the General Editor V2 path.",
    },
    {
        id: "pdf-to-word-ocr-fallback",
        title: "PDF to Word OCR Fallback",
        description: "Use the public PDF-to-Word product while exercising its migrated OCR fallback path.",
        href: "/pdf-to-word",
        publicHref: "/pdf-to-word",
        category: "convert",
        iconName: "FileType",
        accept: ".pdf",
        multiple: false,
        toolPolicy: "BACKEND_ONLY",
        kind: "stable",
        classification: "MIGRATED_CONSUMER_FALLBACK_ONLY",
        discovery: "public-stable-route",
        notes: "The route remains a normal public product; only its OCR fallback is an SDK migration surface.",
    },
    {
        id: "studio-v2",
        title: "Studio V2 OCR/Document Surface",
        description: "Open the active Studio V2 document workspace whose OCR/document paths remain on their current internal implementation.",
        href: "/studio-v2",
        publicHref: "/studio-v2",
        category: "studio",
        iconName: "Layers",
        accept: ".pdf",
        multiple: false,
        kind: "hybrid",
        classification: "STUDIO_ACTIVE_INTERNAL",
        discovery: "public-hybrid-route",
        notes: "Included for development visibility only; Studio is not migrated by this task.",
    },
] as const;

const hiddenHrefSet = new Set<string>(
    OCR_V2_DEVELOPMENT_TOOLS
        .filter((surface) => surface.discovery === "hidden-from-public-catalog")
        .map((surface) => surface.publicHref),
);

function normalizeHref(href: string): string {
    const clean = href.startsWith("/") ? href : `/${href}`;
    return clean.replace(/\/+$/, "") || "/";
}

export function isOcrV2DevelopmentToolId(toolId: string): boolean {
    return (OCR_V2_DEDICATED_TOOL_IDS as readonly string[]).includes(toolId);
}

export function isHiddenOcrV2PublicHref(href: string): boolean {
    return hiddenHrefSet.has(normalizeHref(href).split("?")[0]);
}

export function getOcrV2DevelopmentSurfaceByHref(href: string): OcrV2DevelopmentSurface | undefined {
    const normalized = normalizeHref(href).split("?")[0];
    return OCR_V2_DEVELOPMENT_TOOLS.find((surface) => surface.publicHref === normalized);
}

export function getOcrV2DevelopmentRouteConfig(toolId: string): OcrV2DevelopmentSurface | undefined {
    return OCR_V2_DEVELOPMENT_TOOLS.find((surface) => surface.id === toolId && surface.kind === "dedicated");
}
