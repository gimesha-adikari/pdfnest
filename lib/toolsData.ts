import type { ToolPolicy } from "@/lib/execution/types";
import type { ProcessingDisclosure } from "@/lib/processingCopy";
import { OCR_V2_DEVELOPMENT_TOOLS } from "@/lib/ocrV2DevelopmentTools";

export type ToolCategory =
    | "organize"
    | "edit"
    | "convert"
    | "create"
    | "security"
    | "optimize"
    | "studio";

export interface ToolFAQ {
    question: string;
    answer: string;
}

/**
 * Multi-dimensional capability descriptor.
 * Captures execution reality, workspace-level dependencies, and hybrid capabilities.
 */
export interface ToolCapability {
    /** True if the core transformation can run in-browser (via pdf-lib, pdfcpu.wasm, or canvas). */
    clientExecutable: boolean;
    /** True if the main workspace workflow (upload -> preview -> configure -> execute -> download) works without the backend. Some modes may still need the cloud (see `offlineReason`). */
    workspaceOffline: boolean;
    /** True only if the tool strictly requires the backend; tools that merely use the cloud for part of their function keep this false. */
    requiresBackend: boolean;
    /** Why the tool cannot work offline, or which part of it may need the cloud. Not shown to users. */
    offlineReason?: string;
}

export interface ToolItem {
    ID?: number;
    title: string;
    description: string;
    href: string;
    category: ToolCategory;
    keywords?: string[];
    seoTitle?: string;
    seoDescription?: string;
    intent?: string;
    related?: string[];
    faq?: ToolFAQ[];
    features?: string[];
    isNew?: boolean;
    accept?: string;
    multiple?: boolean;
    iconName?: string;
    /** Optional short chip shown on tool cards (plain text, max 24 chars; supplied by the catalog). */
    badge?: string;
    /** Multi-dimensional runtime capability */
    capability?: ToolCapability;
    /** Legacy boolean flag — kept for backwards compatibility */
    clientCapable?: boolean;
    /** Execution policy for ExecutionManager */
    toolPolicy?: ToolPolicy;
    /** Where processing happens, as disclosed to users. Drives all processing copy (see lib/processingCopy.ts). */
    processingDisclosure?: ProcessingDisclosure;
    /** Protected PDF input contract for the actual route implementation. */
    protectedPdfPolicy?:
        | "execution-manager"
        | "cloud-only"
        | "cloud-consent"
        | "explicit-unlock"
        | "studio-session-consent"
        | "unqualified";
    /** Mirrors `capability.offlineReason`: why the tool cannot work offline, or which part may need the cloud. */
    offlineReason?: string;
}

/**
 * Returns true if the tool can be safely discovered and used while the backend is offline.
 */
export function isToolAvailableOffline(tool: ToolItem): boolean {
    if (tool.capability) {
        return tool.capability.workspaceOffline === true;
    }
    return tool.clientCapable === true;
}

/**
 * Number of tools whose workspace works with the backend down (`workspaceOffline`).
 * tests/unit/toolCapabilityConsistency.test.ts verifies this against the catalog.
 */
export const OFFLINE_TOOL_COUNT = 33;
export const CLIENT_CAPABLE_TOOL_COUNT = 33;

const BASE_NAV_TOOLS_FALLBACK: ToolItem[] = [
    {
        title: "Merge PDF",
        description: "Combine multiple PDF files into one document quickly and easily.",
        href: "/merge-pdf",
        iconName: "Merge",
        category: "organize",
        capability: { clientExecutable: true, workspaceOffline: true, requiresBackend: false },
        clientCapable: true,
        toolPolicy: "CLIENT_PREFERRED",
        processingDisclosure: "browser-default",
        seoTitle: "Merge PDF Online Free - Combine PDF Files",
        seoDescription: "Merge multiple PDF files into one document online. Arrange pages and create a single PDF quickly with Platen PDF.",
        intent: "Users want to combine multiple PDF documents into one file.",
        keywords: [
            "merge pdf online",
            "combine pdf files",
            "join pdf documents",
            "pdf merger"
        ],
        related: [
            "/split-pdf",
            "/compress-pdf",
            "/pdf-to-word"
        ],
        accept: ".pdf",
        multiple: true,
        faq: [
            {
                question: "Can I merge multiple PDF files?",
                answer: "Yes. Platen PDF allows you to combine multiple PDF documents into one file."
            },
            {
                question: "Is it free to merge PDFs?",
                answer: "Yes, our PDF merging tool is free to use online."
            }
        ]
    },
    {
        title: "Split PDF",
        description: "Extract specific pages from a PDF or separate files into individual sheets.",
        href: "/split-pdf",
        iconName: "Scissors",
        category: "organize",
        capability: { clientExecutable: true, workspaceOffline: true, requiresBackend: false },
        clientCapable: true,
        toolPolicy: "CLIENT_PREFERRED",
        processingDisclosure: "browser-default",
        seoTitle: "Split PDF Online Free - Extract Pages",
        seoDescription: "Extract specific pages or separate a large PDF into multiple smaller files instantly online.",
        intent: "Users want to separate a PDF into multiple files or extract specific pages.",
        keywords: [
            "extract pdf pages",
            "cut pdf pages",
            "separate pdf"
        ],
        related: [
            "/merge-pdf",
            "/delete-pages"
        ],
        accept: ".pdf",
        multiple: false,
        faq: [
            {
                question: "Can I extract specific pages from a PDF?",
                answer: "Yes, you can choose exact page numbers or specific ranges to extract into a new PDF document."
            },
            {
                question: "Will splitting a PDF affect its original quality?",
                answer: "No, our tool extracts the pages without altering the original visual quality or formatting."
            }
        ]
    },
    {
        title: "Rotate PDF",
        description: "Rotate PDF pages and save the new page orientation.",
        href: "/rotate-pdf",
        iconName: "RotateCw",
        category: "organize",
        capability: { clientExecutable: true, workspaceOffline: true, requiresBackend: false },
        clientCapable: true,
        toolPolicy: "CLIENT_PREFERRED",
        processingDisclosure: "browser-default",
        seoTitle: "Rotate PDF Pages Online Free",
        seoDescription: "Permanently rotate individual PDF pages or entire documents online quickly and easily.",
        intent: "Users want to fix the orientation of PDF pages.",
        keywords: [
            "turn pdf pages",
            "flip pdf document",
            "change pdf orientation"
        ],
        related: [
            "/edit-pdf",
            "/delete-pages"
        ],
        accept: ".pdf",
        multiple: false,
        faq: [
            {
                question: "Can I rotate individual pages or the whole document?",
                answer: "You can choose to rotate specific individual pages or apply the rotation to the entire PDF document simultaneously."
            },
            {
                question: "Is the rotation permanent?",
                answer: "Yes, once you apply the changes and save the rotated PDF, the new orientation is permanently saved to the file."
            }
        ]
    },
    {
        title: "Delete Pages",
        description: "Remove unwanted pages from a PDF.",
        href: "/delete-pages",
        iconName: "Trash2",
        category: "organize",
        capability: { clientExecutable: true, workspaceOffline: true, requiresBackend: false },
        clientCapable: true,
        toolPolicy: "CLIENT_PREFERRED",
        processingDisclosure: "browser-default",
        seoTitle: "Delete Pages from PDF Online Free",
        seoDescription: "Remove unwanted pages from your PDF documents instantly. Fast, secure, and free online tool.",
        intent: "Users want to remove unwanted pages from a PDF document.",
        keywords: [
            "remove pdf pages",
            "prune pdf",
            "discard document frames"
        ],
        related: [
            "/split-pdf",
            "/reorder-pages"
        ],
        accept: ".pdf",
        multiple: false,
        faq: [
            {
                question: "How do I remove a page from my PDF?",
                answer: "Simply upload your PDF, visually select the specific pages you want to discard, and click delete to generate your new document."
            },
            {
                question: "Can I delete multiple pages at once?",
                answer: "Yes, you can select multiple individual pages or specify a continuous range of pages to delete simultaneously."
            }
        ]
    },
    {
        title: "Reorder Pages",
        description: "Rearrange PDF pages visually in a sortable page grid.",
        href: "/reorder-pages",
        iconName: "AlignJustify",
        category: "organize",
        capability: { clientExecutable: true, workspaceOffline: true, requiresBackend: false },
        clientCapable: true,
        toolPolicy: "CLIENT_PREFERRED",
        processingDisclosure: "browser-default",
        seoTitle: "Reorder PDF Pages Online Free",
        seoDescription: "Drag and drop to rearrange PDF pages easily. Organize your document exactly how you need it.",
        intent: "Users want to change the sequence of pages within a PDF.",
        keywords: [
            "rearrange pdf pages",
            "organize pdf sheets",
            "sort pdf frames"
        ],
        related: [
            "/merge-pdf",
            "/delete-pages"
        ],
        accept: ".pdf",
        multiple: false,
        faq: [
            {
                question: "How do I rearrange the pages in my PDF?",
                answer: "Upload your file and use our interactive visual grid to simply drag and drop pages into your desired sequence."
            },
            {
                question: "Does reordering pages change the file size?",
                answer: "No, reordering simply changes the sequence of the existing pages without affecting the content or significantly altering the file size."
            }
        ]
    },
    {
        title: "Watermark PDF",
        description: "Add a text or image watermark to your PDF pages.",
        href: "/watermark-pdf",
        iconName: "Stamp",
        category: "edit",
        capability: { clientExecutable: true, workspaceOffline: true, requiresBackend: false },
        clientCapable: true,
        toolPolicy: "HYBRID",
        processingDisclosure: "browser-default",
        seoTitle: "Add Watermark to PDF Online Free",
        seoDescription: "Stamp your documents by adding customizable text or image watermarks to your PDF files securely.",
        intent: "Users want to brand or protect their PDFs with a visual watermark.",
        keywords: [
            "stamp pdf",
            "add logo to pdf",
            "text overlay pdf"
        ],
        related: [
            "/edit-pdf",
            "/lock-pdf"
        ],
        accept: ".pdf",
        multiple: false,
        faq: [
            {
                question: "Can I use an image as a watermark?",
                answer: "Yes, our tool allows you to upload an image logo or type custom text to use as your document watermark."
            },
            {
                question: "Can I adjust the transparency of the watermark?",
                answer: "Yes, you have full control to customize the opacity, scale, position, and rotation of your applied watermark."
            }
        ]
    },
    {
        title: "Compress PDF",
        description: "Reduce PDF file size by removing redundant data and unneeded metadata.",
        href: "/compress-pdf",
        iconName: "Minimize2",
        category: "optimize",
        capability: {
            clientExecutable: true,
            workspaceOffline: true,
            requiresBackend: false,
            offlineReason: "High compression and aggressive raster downsampling may require cloud processing",
        },
        clientCapable: true,
        toolPolicy: "CLIENT_PREFERRED",
        processingDisclosure: "partial-server",
        seoTitle: "Compress PDF Files Online Free",
        seoDescription: "Reduce the size of your PDF files without losing quality. Fast and secure online PDF optimizer.",
        intent: "Users want to make a PDF file smaller for emailing or uploading.",
        keywords: [
            "shrink pdf file",
            "optimize pdf footprint",
            "make pdf size smaller"
        ],
        related: [
            "/merge-pdf",
            "/grayscale-pdf"
        ],
        accept: ".pdf",
        multiple: false,
        faq: [
            {
                question: "Will compressing my PDF ruin the images?",
                answer: "Our compression tool intelligently optimizes the file size while maintaining the best possible visual quality for all embedded images."
            },
            {
                question: "Can I compress very large PDF files?",
                answer: "Yes, you can upload and significantly reduce the size of large PDF documents. Compression runs in your browser by default; large or aggressive compression may use cloud processing."
            }
        ]
    },
    {
        title: "Add Page Numbers",
        description: "Easily add sequential page numbers to your PDF document. Choose positions, dimensions, and styling elements.",
        href: "/add-page-numbers",
        iconName: "Hash",
        category: "edit",
        capability: { clientExecutable: true, workspaceOffline: true, requiresBackend: false },
        clientCapable: true,
        toolPolicy: "HYBRID",
        processingDisclosure: "browser-default",
        seoTitle: "Add Page Numbers to PDF Online Free",
        seoDescription: "Insert page numbers into your PDF documents. Customize position, font, and starting number easily.",
        intent: "Users want to number the pages of a PDF document.",
        keywords: [
            "pdf pagination",
            "insert page indices",
            "number pdf sheets"
        ],
        related: [
            "/edit-pdf",
            "/watermark-pdf"
        ],
        isNew: false,
        accept: ".pdf",
        multiple: false,
        faq: [
            {
                question: "Can I choose where the page numbers appear?",
                answer: "Yes, you can select exact positioning, such as bottom center, top right, or custom margins for your page numbers."
            },
            {
                question: "Can I start numbering from a specific page?",
                answer: "Yes, you can configure the starting page number and choose from different numerical sequence styles."
            }
        ]
    },
    {
        title: "Edit PDF Metadata",
        description: "Edit a PDF's Title, Author, Subject and Keywords.",
        href: "/edit-metadata",
        iconName: "FileType",
        category: "edit",
        capability: { clientExecutable: true, workspaceOffline: true, requiresBackend: false },
        clientCapable: true,
        toolPolicy: "CLIENT_PREFERRED",
        processingDisclosure: "browser-default",
        seoTitle: "Edit PDF Metadata Online Free",
        seoDescription: "View and change hidden PDF properties, including author, title, keywords, and subject data.",
        intent: "Users want to change the hidden property fields of a PDF.",
        keywords: [
            "change pdf properties",
            "update document author",
            "hidden file info tag"
        ],
        related: [
            "/edit-pdf",
            "/repair-pdf"
        ],
        accept: ".pdf",
        multiple: false,
        faq: [
            {
                question: "What metadata fields can I edit?",
                answer: "You can modify all standard document properties including Title, Author, Subject, and Keywords."
            },
            {
                question: "Why should I edit PDF metadata?",
                answer: "Updating metadata improves document organization, helps with SEO and searchability, and ensures accurate file attribution."
            }
        ]
    },
    {
        title: "Protect PDF",
        description: "Protect a PDF with a password and set permissions for printing, copying and editing.",
        href: "/lock-pdf",
        iconName: "Lock",
        category: "security",
        capability: { clientExecutable: true, workspaceOffline: true, requiresBackend: false },
        clientCapable: true,
        toolPolicy: "HYBRID",
        processingDisclosure: "browser-default",
        seoTitle: "Password Protect PDF Online Free",
        seoDescription: "Encrypt and lock your PDF files with a secure password to prevent unauthorized access or printing.",
        intent: "Users want to add a password to restrict access to their PDF.",
        keywords: [
            "password protect pdf",
            "encrypt pdf online",
            "secure file restriction"
        ],
        related: [
            "/unlock-pdf",
            "/watermark-pdf"
        ],
        accept: ".pdf",
        multiple: false,
        faq: [
            {
                question: "What type of encryption is used to protect my PDF?",
                answer: "Cloud processing encrypts your PDF with AES-128."
            },
            {
                question: "Can I prevent printing or copying of my PDF?",
                answer: "Yes, our tool allows you to set specific owner permissions to restrict printing, copying text, and editing."
            }
        ]
    },
    {
        title: "Unlock PDF",
        description: "Remove password protection and usage restrictions from a PDF.",
        href: "/unlock-pdf",
        iconName: "Unlock",
        category: "security",
        capability: { clientExecutable: true, workspaceOffline: true, requiresBackend: false },
        clientCapable: true,
        toolPolicy: "HYBRID",
        processingDisclosure: "browser-default",
        protectedPdfPolicy: "explicit-unlock",
        seoTitle: "Unlock PDF Online Free - Remove Password",
        seoDescription: "Remove passwords and security restrictions from PDF files quickly. Decrypt PDFs instantly.",
        intent: "Users want to remove password protection or restrictions from a PDF.",
        keywords: [
            "remove password from pdf",
            "decrypt restricted pdf",
            "bypass pdf permissions"
        ],
        related: [
            "/lock-pdf",
            "/edit-pdf"
        ],
        accept: ".pdf",
        multiple: false,
        faq: [
            {
                question: "Can I remove a password if I forgot it?",
                answer: "Our tool can instantly remove owner passwords and restrictions. However, if the file has a strict user/open password, you must provide the password to decrypt it."
            },
            {
                question: "Will unlocking the PDF change its contents?",
                answer: "No, unlocking only strips the security restrictions, leaving your document's text, images, and formatting intact."
            }
        ]
    },
    {
        title: "Images to PDF",
        description: "Convert images (PNG, JPG, WebP) into a single PDF.",
        href: "/images-to-pdf",
        iconName: "FileImage",
        category: "create",
        capability: { clientExecutable: true, workspaceOffline: true, requiresBackend: false },
        clientCapable: true,
        toolPolicy: "HYBRID",
        processingDisclosure: "browser-default",
        seoTitle: "Convert Images to PDF Online Free",
        seoDescription: "Combine JPG, PNG, and WebP images into a single PDF document easily. High-quality image conversion.",
        intent: "Users want to turn picture files into a single PDF document.",
        keywords: [
            "convert jpg to pdf",
            "png to pdf converter",
            "compile picture package"
        ],
        related: [
            "/pdf-to-images",
            "/merge-pdf"
        ],
        accept: "image/*, .png, .jpg, .jpeg, .webp, .gif",
        multiple: true,
        faq: [
            {
                question: "What image formats are supported?",
                answer: "You can convert all popular web image formats including JPG, PNG, WebP, and GIF directly into a PDF."
            },
            {
                question: "Can I combine multiple images into a single PDF?",
                answer: "Yes, you can upload multiple images at once, rearrange their order, and merge them all into one organized PDF document."
            }
        ]
    },
    {
        title: "PDF to Images",
        description: "Convert PDF pages into JPG or PNG images.",
        href: "/pdf-to-images",
        iconName: "FileImage",
        category: "convert",
        capability: { clientExecutable: true, workspaceOffline: true, requiresBackend: false },
        clientCapable: true,
        toolPolicy: "HYBRID",
        processingDisclosure: "browser-default",
        seoTitle: "Convert PDF to JPG/PNG Images Free",
        seoDescription: "Extract pages from your PDF and save them as high-quality JPG or PNG images instantly.",
        intent: "Users want to turn PDF pages into standalone image files.",
        keywords: [
            "rasterize pdf to image",
            "pdf to png download",
            "extract pages as photos"
        ],
        related: [
            "/images-to-pdf",
            "/pdf-to-text"
        ],
        accept: ".pdf",
        multiple: false,
        faq: [
            {
                question: "Will each page become a separate image?",
                answer: "Yes, the conversion tool extracts every single page of your PDF and converts it into its own high-resolution JPG or PNG file."
            },
            {
                question: "Does it preserve the original image quality?",
                answer: "Yes, the conversion process uses high-DPI rendering to maintain the crisp visual fidelity of your original document."
            }
        ]
    },
    {
        title: "PDF to text",
        description: "Extract the text layer from text-based PDF pages.",
        href: "/pdf-to-text",
        iconName: "Type",
        category: "convert",
        capability: {
            clientExecutable: true,
            workspaceOffline: true,
            requiresBackend: false,
            offlineReason: "Image-only pages require cloud OCR for full text extraction",
        },
        clientCapable: true,
        toolPolicy: "HYBRID",
        processingDisclosure: "partial-server",
        seoTitle: "Convert PDF to Text Online Free",
        seoDescription: "Extract text from PDF documents quickly. Convert PDF to raw TXT files instantly online.",
        intent: "Users want to extract readable text from a PDF file.",
        keywords: [
            "convert pdf to txt",
            "scrape text from pdf",
            "copy unselectable pdf text"
        ],
        related: [
            "/pdf-to-word",
            "/pdf-to-markdown",
            "/image-to-searchable-pdf"
        ],
        accept: ".pdf",
        multiple: false,
        faq: [
            {
                question: "Can this tool extract text from scanned documents?",
                answer: "If the PDF contains a selectable text layer, it will be extracted perfectly. For fully flattened image scans, our OCR tool is recommended."
            },
            {
                question: "What format will the extracted text be in?",
                answer: "The tool outputs clean, raw text data into a standard TXT format file that you can easily copy, edit, and paste anywhere."
            }
        ]
    },
    /*
     * Historical OCR V2 catalog definitions.
     *
     * Runtime entries for these routes are composed from
     * OCR_V2_DEVELOPMENT_TOOLS below so the promotion registry remains the
     * single source of truth for their public metadata.
     */
    /* {
        title: "Extract Text from PDF",
        description: "Extract copyable text from scanned or digital PDFs.",
        href: "/ocr-text-v2",
        category: "convert",
        capability: {
            clientExecutable: false,
            workspaceOffline: false,
            requiresBackend: true,
            offlineReason: "Requires server-side OCR job processing",
        },
        clientCapable: false,
        toolPolicy: "BACKEND_ONLY",
        processingDisclosure: "server",
        isNew: true,
        seoTitle: "Extract Text from PDF Online - OCR Scanned PDFs",
        seoDescription: "Extract copyable text from scanned or digital PDF documents with durable processing and page progress.",
        intent: "Users want to extract readable text from native or scanned PDF documents.",
        keywords: [
            "ocr text",
            "scanned pdf to text",
            "pdf ocr",
            "extract text from scanned pdf",
        ],
        related: [
            "/pdf-to-text",
            "/image-to-searchable-pdf",
        ],
        accept: ".pdf",
        multiple: false,
        iconName: "ScanText",
        features: [
            "Durable page-by-page OCR progress",
            "Copy and download extracted text",
            "Automatic detection with manual language selection",
        ],
        faq: [
            {
                question: "Can this tool process scanned PDFs?",
                answer: "Yes. The service can detect the document language automatically or use a language you choose, then process scanned pages into copyable plain text.",
            },
            {
                question: "Can I leave while a document is processing?",
                answer: "Yes. The job is durable, and you can return to the workspace to resume its status.",
            },
        ],
    }, */
    {
        title: "Image to Searchable PDF",
        description: "Turn scanned images into searchable PDFs that keep the original layout and colors.",
        href: "/image-to-searchable-pdf",
        iconName: "FileSearch",
        category: "create",
        capability: { clientExecutable: false, workspaceOffline: false, requiresBackend: true, offlineReason: "Requires server-side OCR engine" },
        clientCapable: false,
        toolPolicy: "BACKEND_ONLY",
        processingDisclosure: "server",

        seoTitle: "Image to Searchable PDF Online Free | OCR Image to PDF",
        seoDescription: "Convert images, screenshots, and scanned documents into searchable PDFs online for free. Preserve the original appearance while adding selectable and searchable text with OCR.",

        intent: "Users want to convert scanned images into searchable PDFs without losing the original visual layout and formatting.",

        keywords: [
            "image to searchable pdf",
            "ocr image to pdf",
            "searchable pdf from image",
            "scan image to searchable pdf",
            "image ocr pdf",
            "searchable scanned pdf",
            "screenshot to searchable pdf",
            "convert image to searchable pdf",
            "ocr searchable pdf online",
            "searchable document from image"
        ],

        related: [
            "/pdf-to-text",
            "/images-to-pdf",
            "/ocr-text-v2"
        ],

        accept: "image/*, .png, .jpg, .jpeg, .webp, .gif",

        multiple: true,

        faq: [
            {
                question: "Does this tool preserve the original image layout?",
                answer: "Your images become the pages of the PDF, and OCR text is added as a text layer you can search and copy. Each image is prepared first: it is rotated to match its orientation data, converted to RGB and saved as a 300 DPI PNG. Compare the result with your original."
            },
            {
                question: "Can I search and copy text from the generated PDF?",
                answer: "Yes. The generated PDF has an OCR text layer, so you can search, select and copy the recognized text."
            },
            {
                question: "Will the PDF look different from my uploaded image?",
                answer: "It can, slightly. Images are re-encoded before OCR (orientation applied, converted to RGB, saved as PNG), so transparency or color profiles may not carry over."
            },
            {
                question: "What image formats are supported?",
                answer: "You can upload JPG, JPEG, PNG, WebP, GIF, and most common image formats for OCR conversion."
            },
            {
                question: "Do I need an account?",
                answer: "Yes. Uploading images for this tool requires signing in. You are asked to sign in before any file is uploaded."
            },
            {
                question: "What languages does OCR support?",
                answer: "The language list in the tool shows the languages installed on our server, plus an Auto detect option."
            }
        ]
    },
    /* {
        title: "Build a searchable PDF",
        description: "Create a searchable PDF from ordered scanned images with durable processing and a preserved visual page layer.",
        href: "/searchable-pdf-v2",
        category: "create",
        capability: {
            clientExecutable: false,
            workspaceOffline: false,
            requiresBackend: true,
        offlineReason: "Requires server-side OCR and PDF rendering",
        },
        clientCapable: false,
        toolPolicy: "BACKEND_ONLY",
        processingDisclosure: "server",
        isNew: true,
        seoTitle: "Build a Searchable PDF Online - Create Searchable PDFs from Images",
        seoDescription: "Arrange scanned images and create a searchable PDF with durable page-by-page processing.",
        intent: "Users want to turn ordered scanned images into a searchable PDF without changing the visual pages.",
        keywords: [
            "searchable pdf",
            "scanned images to searchable pdf",
            "image ocr pdf",
            "make scanned pdf searchable",
        ],
        related: [
            "/ocr-text-v2",
            "/image-to-searchable-pdf",
            "/images-to-pdf",
        ],
        accept: "image/jpeg, image/png, image/webp",
        multiple: true,
        iconName: "ScanSearch",
        features: [
            "Arrange image pages before processing",
            "Durable page-by-page progress",
            "Download a PDF with an invisible searchable text layer",
        ],
        faq: [
            {
                question: "Can I change the page order before processing?",
                answer: "Yes. Add your images and drag pages into the order you want, or use the keyboard-friendly move controls.",
            },
            {
                question: "Will the original image appearance be preserved?",
                answer: "Yes. The generated PDF preserves each uploaded image as the visual page and adds searchable OCR text separately.",
            },
            {
                question: "Can I leave while the PDF is processing?",
                answer: "Yes. The job is durable, and the workspace can resume its server status after a reload.",
            },
        ],
    }, */
    /* {
        title: "Extract Data from PDF",
        description: "Extract structured text, sections, lists, tables, and document content from scanned or digital PDFs.",
        href: "/document-extraction-v2",
        category: "convert",
        capability: { clientExecutable: false, workspaceOffline: false, requiresBackend: true, offlineReason: "Requires server-side structured document processing" },
        clientCapable: false,
        toolPolicy: "BACKEND_ONLY",
        processingDisclosure: "server",
        isNew: true,
        seoTitle: "Extract Data from PDF Online - Structured PDF Extraction",
        seoDescription: "Extract structured text, sections, lists, tables, and document content from native and scanned PDFs with durable processing.",
        related: ["/ocr-text-v2", "/pdf-to-markdown-v2"],
        accept: ".pdf",
        multiple: false,
        iconName: "FileSearch",
        features: ["Native-first PDF extraction", "Structured JSON result", "Durable progress and resume", "Automatic language detection"],
    }, */
    /* {
        title: "Convert PDF to Markdown",
        description: "Turn native, scanned, and mixed PDFs into clean Markdown with durable processing.",
        href: "/pdf-to-markdown-v2",
        category: "convert",
        capability: { clientExecutable: false, workspaceOffline: false, requiresBackend: true, offlineReason: "Requires authenticated structured document processing" },
        clientCapable: false,
        toolPolicy: "BACKEND_ONLY",
        processingDisclosure: "server",
        isNew: true,
        seoTitle: "Convert PDF to Markdown - Structured Markdown Extraction",
        seoDescription: "Convert PDFs to Markdown with clean structured extraction for native and scanned pages.",
        related: ["/document-extraction-v2", "/pdf-to-markdown"],
        accept: ".pdf",
        multiple: false,
        iconName: "FileCode",
        features: ["Clean Markdown output", "Scanned-page text recognition", "Copy and download Markdown"],
    }, */
    /* {
        title: "Highlight text in PDF",
        description: "Highlight exact text in native or scanned PDFs with precise text selection.",
        href: "/highlight-pdf-v2",
        category: "edit",
        capability: { clientExecutable: false, workspaceOffline: false, requiresBackend: true, offlineReason: "Requires authenticated OCR-aware markup processing" },
        clientCapable: false,
        toolPolicy: "BACKEND_ONLY",
        processingDisclosure: "server",
        isNew: true,
        accept: ".pdf",
        multiple: false,
        iconName: "Highlighter",
        related: ["/underline-pdf-v2", "/strikeout-pdf-v2", "/highlight-pdf"],
        features: ["Precise text selection", "Scanned PDF text recognition", "Durable PDF annotations"],
    }, */
    /* {
        title: "Underline text in PDF",
        description: "Underline exact text in native or scanned PDFs with precise text selection.",
        href: "/underline-pdf-v2",
        category: "edit",
        capability: { clientExecutable: false, workspaceOffline: false, requiresBackend: true, offlineReason: "Requires authenticated OCR-aware markup processing" },
        clientCapable: false,
        toolPolicy: "BACKEND_ONLY",
        processingDisclosure: "server",
        isNew: true,
        accept: ".pdf",
        multiple: false,
        iconName: "Underline",
        related: ["/highlight-pdf-v2", "/strikeout-pdf-v2", "/underline-pdf"],
        features: ["Precise text selection", "Works with rotated pages", "Durable PDF annotations"],
    }, */
    /* {
        title: "Strike out text in PDF",
        description: "Strike out exact text in native or scanned PDFs with precise text selection.",
        href: "/strikeout-pdf-v2",
        category: "edit",
        capability: { clientExecutable: false, workspaceOffline: false, requiresBackend: true, offlineReason: "Requires authenticated OCR-aware markup processing" },
        clientCapable: false,
        toolPolicy: "BACKEND_ONLY",
        processingDisclosure: "server",
        isNew: true,
        accept: ".pdf",
        multiple: false,
        iconName: "Strikethrough",
        related: ["/highlight-pdf-v2", "/underline-pdf-v2", "/strikeout-pdf"],
        features: ["Reading-order phrase matching", "Scanned PDF text recognition", "Durable PDF annotations"],
    }, */
    {
        title: "PDF Studio",
        description: "Edit, organize, merge and process your PDF in one workspace.",
        href: "/studio-v2",
        iconName: "Wrench",
        category: "studio",
        capability: {
            clientExecutable: false,
            workspaceOffline: false,
            requiresBackend: true,
            offlineReason: "Requires a signed-in session and server-side Studio document sessions",
        },
        clientCapable: false,
        toolPolicy: "BACKEND_ONLY",
        processingDisclosure: "partial-server",
        protectedPdfPolicy: "studio-session-consent",
        seoTitle: "Advanced PDF Studio - All-in-One Editor",
        seoDescription: "A powerful all-in-one workspace to edit, merge, process, and manage your PDF documents online.",
        intent: "Users need a comprehensive workspace to do multiple operations on a PDF.",
        keywords: [
            "all in one pdf tool",
            "advanced layout editor",
            "pdf processing canvas workbench"
        ],
        related: [
            "/edit-pdf",
            "/merge-pdf"
        ],
        accept: ".pdf",
        multiple: false,
        faq: [
            {
                question: "What can I do in the PDF Studio?",
                answer: "The Studio is a powerful, unified workspace where you can visually edit, rearrange, merge, delete, and process your PDFs simultaneously without switching tools."
            },
            {
                question: "Is it free to use the PDF Studio?",
                answer: "Yes, our advanced PDF processing canvas and its integrated features are free to use. Some features may use cloud processing."
            }
        ]
    },
    {
        title: "Word to PDF",
        description: "Convert Word (.docx, .doc) documents to PDF.",
        href: "/word-to-pdf",
        iconName: "FileType",
        category: "create",
        capability: { clientExecutable: false, workspaceOffline: false, requiresBackend: true, offlineReason: "Requires LibreOffice conversion engine" },
        clientCapable: false,
        toolPolicy: "BACKEND_ONLY",
        processingDisclosure: "server",
        seoTitle: "Convert Word to PDF Online Free",
        seoDescription: "Turn Microsoft Word documents into PDF files securely while preserving all original formatting.",
        intent: "Users want to securely share a Word document by converting it to PDF format.",
        keywords: [
            "convert docx to pdf",
            "ms word template to pdf",
            "office formats translator"
        ],
        related: [
            "/pdf-to-word",
            "/excel-to-pdf"
        ],
        isNew: false,
        accept: ".doc, .docx, application/msword, application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        multiple: false,
        faq: [
            {
                question: "Will my Word formatting be preserved?",
                answer: "Yes, converting your DOCX or DOC file to PDF ensures your fonts, custom layouts, and formatting remain exactly as they appear in Word."
            },
            {
                question: "Can I convert older .doc files?",
                answer: "Yes, both modern .docx formats and older .doc legacy file formats are fully supported by our converter."
            }
        ]
    },
    {
        title: "Excel to PDF",
        description: "Convert Excel (.xlsx, .xls) spreadsheets to PDF.",
        href: "/excel-to-pdf",
        iconName: "FileSpreadsheet",
        category: "create",
        capability: { clientExecutable: false, workspaceOffline: false, requiresBackend: true, offlineReason: "Requires LibreOffice conversion engine" },
        clientCapable: false,
        toolPolicy: "BACKEND_ONLY",
        processingDisclosure: "server",
        seoTitle: "Convert Excel to PDF Online Free",
        seoDescription: "Transform Excel spreadsheets into easily readable and printable PDF documents instantly.",
        intent: "Users want to lock spreadsheet data into a fixed PDF view.",
        keywords: [
            "flatten spreadsheet calculation",
            "convert xlsx table to document",
            "printable tabular layout map"
        ],
        related: [
            "/pdf-to-excel",
            "/word-to-pdf"
        ],
        isNew: false,
        accept: ".xls, .xlsx, application/vnd.ms-excel, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        multiple: false,
        faq: [
            {
                question: "Will all my spreadsheet tabs convert to PDF?",
                answer: "Yes, the conversion process can intelligently capture your active sheets and translate them into sequential PDF pages."
            },
            {
                question: "How does the tool handle very wide tables?",
                answer: "The converter scales your tabular data responsibly to fit standard vector PDF page layouts cleanly without aggressive cropping."
            }
        ]
    },
    {
        title: "PowerPoint to PDF",
        description: "Convert PowerPoint (.pptx, .ppt) presentations to PDF.",
        href: "/powerpoint-to-pdf",
        iconName: "Presentation",
        category: "create",
        capability: { clientExecutable: false, workspaceOffline: false, requiresBackend: true, offlineReason: "Requires LibreOffice conversion engine" },
        clientCapable: false,
        toolPolicy: "BACKEND_ONLY",
        processingDisclosure: "server",
        seoTitle: "Convert PowerPoint to PDF Online Free",
        seoDescription: "Save your PPT and PPTX presentation slides as static PDF files easily and securely.",
        intent: "Users want to share presentations in a universally viewable PDF format.",
        keywords: [
            "export pptx to presentation",
            "slides file to layout package",
            "pitch layout template saver"
        ],
        related: [
            "/pdf-to-powerpoint",
            "/word-to-pdf"
        ],
        isNew: false,
        accept: ".ppt, .pptx, application/vnd.ms-powerpoint, application/vnd.openxmlformats-officedocument.presentationml.presentation",
        multiple: false,
        faq: [
            {
                question: "Will animations from my presentation carry over?",
                answer: "Dynamic animations are not supported in standard PDFs, but each slide's final visual state will be perfectly preserved as a static, high-quality vector page."
            },
            {
                question: "Are speaker notes included in the PDF?",
                answer: "The standard conversion focuses entirely on the presentation slides themselves, outputting them purely as standard presentation frames."
            }
        ]
    },
    {
        title: "URL to PDF Website Capture",
        description: "Enter a web page address and save the page as a PDF.",
        href: "/url-to-pdf",
        iconName: "Globe",
        category: "create",
        capability: { clientExecutable: false, workspaceOffline: false, requiresBackend: true, offlineReason: "Requires server-side Chromium render engine" },
        clientCapable: false,
        toolPolicy: "BACKEND_ONLY",
        processingDisclosure: "server",
        seoTitle: "Convert URL Website to PDF Online Free",
        seoDescription: "Capture any live webpage and save it as a high-quality, printable PDF document instantly.",
        intent: "Users want to save a web page as a PDF for offline viewing or archiving.",
        keywords: [
            "html snapshot download",
            "save full webpage as pdf",
            "render dom layout blueprint"
        ],
        related: [
            "/markdown-to-pdf",
            "/code-to-pdf"
        ],
        isNew: false,
        accept: "text/html",
        multiple: false,
        faq: [
            {
                question: "How does the website capture work?",
                answer: "Simply paste a live HTTP URL, and our secure backend tool will render and snapshot the entire webpage layout natively into a PDF."
            },
            {
                question: "Can I capture pages that require a login?",
                answer: "The tool engine can only capture publicly accessible webpages that do not require active user authentication or paywall bypasses."
            }
        ]
    },
    {
        title: "Markdown to PDF",
        description: "Convert Markdown (.md) files into formatted PDFs.",
        href: "/markdown-to-pdf",
        iconName: "FileCode",
        category: "create",
        capability: { clientExecutable: true, workspaceOffline: true, requiresBackend: false },
        clientCapable: true,
        toolPolicy: "CLIENT_PREFERRED",
        processingDisclosure: "browser-default",
        seoTitle: "Convert Markdown to PDF Online Free",
        seoDescription: "Render MD files into beautiful, formatted PDF documents with proper typography and layouts.",
        intent: "Users want to turn plain text markdown into a visually appealing document.",
        keywords: [
            "render md notes to print",
            "markdown formatting compiler",
            "tech documentation layouts build"
        ],
        related: [
            "/code-to-pdf",
            "/word-to-pdf"
        ],
        isNew: false,
        accept: ".md, text/markdown",
        multiple: false,
        faq: [
            {
                question: "Are markdown formatting styles like tables and code blocks supported?",
                answer: "Yes, the tool accurately renders all standard markdown syntax, including tables and blockquotes, into clean typography."
            },
            {
                question: "Does the output look professional?",
                answer: "Absolutely. The tool utilizes a clean, professional default typography focus designed specifically for optimal reading and technical documentation."
            }
        ]
    },
    {
        title: "Source Code to PDF",
        description: "Convert source code files into syntax-highlighted PDFs.",
        href: "/code-to-pdf",
        iconName: "FileCode",
        category: "create",
        capability: { clientExecutable: true, workspaceOffline: true, requiresBackend: false },
        clientCapable: true,
        toolPolicy: "CLIENT_PREFERRED",
        processingDisclosure: "browser-default",
        seoTitle: "Convert Source Code to PDF Online Free",
        seoDescription: "Format programming code files into beautiful PDFs with full syntax highlighting and line numbers.",
        intent: "Users want to print or share code snippets in a readable, formatted way.",
        keywords: [
            "programming syntax highlighted sheets",
            "source script formatting code snapshot",
            "save repository logs"
        ],
        related: [
            "/markdown-to-pdf",
            "/url-to-pdf"
        ],
        isNew: false,
        accept: "text/*, .js, .ts, .jsx, .tsx, .py, .java, .c, .cpp, .h, .hpp, .cs, .php, .rb, .go, .rs, .swift, .kt, .kts, .sh, .bat, .ps1, .pl, .pm, .sql, .json, .yaml, .yml, .ini, .conf, .toml, .xml, .md, .csv, .cfg, .log",
        multiple: false,
        faq: [
            {
                question: "Will my code's syntax highlighting be preserved?",
                answer: "Yes, the tool automatically detects your programming language and applies clean, professional syntax color highlighting to the output."
            },
            {
                question: "Does the PDF support line numbers?",
                answer: "Yes, the printable vector layout sheets format your code cleanly and automatically generate structured line numbering."
            }
        ]
    },
    {
        title: "Secure Redaction",
        description: "Permanently black out and remove selected text from a PDF.",
        href: "/redact-pdf",
        iconName: "Strikethrough",
        category: "security",
        capability: { clientExecutable: false, workspaceOffline: false, requiresBackend: true, offlineReason: "Requires server-side redaction engine" },
        clientCapable: false,
        toolPolicy: "SECURITY_CRITICAL_BACKEND",
        processingDisclosure: "server",
        seoTitle: "Redact PDF Online Free - Hide Sensitive Text",
        seoDescription: "Securely black out and permanently redact sensitive information from your PDF documents.",
        intent: "Users need to permanently hide confidential information in a PDF.",
        keywords: [
            "blackout sensitive information",
            "sanitize pdf content fields",
            "censor document record layers"
        ],
        related: [
            "/lock-pdf",
            "/edit-metadata"
        ],
        accept: ".pdf",
        multiple: false,
        faq: [
            {
                question: "Is the redacted text permanently removed?",
                answer: "Yes, the tool permanently scrubs the explicit textual data entirely out of the document's code, ensuring it cannot be recovered or copy-pasted."
            },
            {
                question: "Can I redact images as well as text?",
                answer: "The primary tool focus is permanently blacking out explicit sensitive text fields and record layers securely."
            }
        ]
    },
    {
        title: "PDF Editor",
        description: "Edit the text on your PDF pages.",
        href: "/edit-pdf",
        iconName: "Pen",
        category: "edit",
        capability: { clientExecutable: false, workspaceOffline: false, requiresBackend: true, offlineReason: "Requires server-side text extraction and compilation" },
        clientCapable: false,
        toolPolicy: "BACKEND_ONLY",
        processingDisclosure: "server",
        seoTitle: "Edit PDF Online Free - Full Document Editor",
        seoDescription: "Edit text, add shapes, insert images, and modify your PDF. Edits are compiled on our servers.",
        intent: "Users want to make direct text or layout changes to an existing PDF.",
        keywords: [
            "precision text coordinate overwrite",
            "modify vector string frames",
            "patch structural layer inline"
        ],
        related: [
            "/studio-v2",
            "/sign-pdf"
        ],
        accept: ".pdf",
        multiple: false,
        faq: [
            {
                question: "Can I edit existing text in my PDF?",
                answer: "Yes, you can select and modify text components and their inline coordinates directly within the document."
            },
            {
                question: "Does the editor support custom fonts?",
                answer: "You can add new text using standard system fonts, and modify existing strings while preserving the document's internal layout matrix seamlessly."
            }
        ]
    },
    {
        title: "PDF to Excel",
        description: "Extract tables and data from a PDF into an Excel spreadsheet.",
        href: "/pdf-to-excel",
        iconName: "FileSpreadsheet",
        category: "convert",
        capability: { clientExecutable: false, workspaceOffline: false, requiresBackend: true, offlineReason: "Requires server-side tabular conversion engine" },
        clientCapable: false,
        toolPolicy: "BACKEND_ONLY",
        processingDisclosure: "server",
        seoTitle: "Convert PDF to Excel Online Free",
        seoDescription: "Accurately convert PDF tables and data into editable Excel spreadsheets quickly and securely.",
        intent: "Users want to pull tabular data from a PDF into a working spreadsheet.",
        keywords: [
            "convert pdf to spreadsheet table",
            "unflatten grid values columns data",
            "reclaim financial files parameters"
        ],
        related: [
            "/excel-to-pdf",
            "/pdf-to-word"
        ],
        accept: ".pdf",
        multiple: false,
        faq: [
            {
                question: "Will it maintain my table columns and rows?",
                answer: "Yes, the intelligent tool is designed to extract embedded tabular data arrays and seamlessly map them into structured Excel grid cells."
            },
            {
                question: "Can it extract data from scanned PDFs?",
                answer: "If the PDF contains a searchable text layer, it will be extracted perfectly. Scan documents require advanced configuration templates."
            }
        ]
    },
    {
        title: "PDF to Word",
        description: "Convert a PDF into an editable Word document.",
        href: "/pdf-to-word",
        iconName: "FileType",
        category: "convert",
        capability: { clientExecutable: false, workspaceOffline: false, requiresBackend: true, offlineReason: "Requires server-side Word conversion engine" },
        clientCapable: false,
        toolPolicy: "BACKEND_ONLY",
        processingDisclosure: "server",
        seoTitle: "Convert PDF to Word Online Free",
        seoDescription: "Convert PDF documents to fully editable Microsoft Word DOCX files while keeping the formatting.",
        intent: "Users want to convert a PDF back into a Word document for extensive text editing.",
        keywords: [
            "convert pdf to editable text text document",
            "translate vector page files format back to docx",
            "unprotect locked elements streams"
        ],
        related: [
            "/word-to-pdf",
            "/pdf-to-text"
        ],
        accept: ".pdf",
        multiple: false,
        faq: [
            {
                question: "Can I edit the converted Word document?",
                answer: "Yes, the tool actively transforms the static PDF layout parameters back into a fully fluid, selectable, and editable Microsoft Word file."
            },
            {
                question: "Will complex layouts like columns be kept intact?",
                answer: "Our advanced converter intelligently reconstructs vector page layouts, including columns and margins, back into accurate document properties."
            }
        ]
    },
    {
        features: ["One slide per PDF page", "Image-based slide content", "Rearrange slides and add new content in PowerPoint"],
        title: "PDF to PowerPoint",
        description: "Create a PowerPoint with one image-based slide per PDF page.",
        href: "/pdf-to-powerpoint",
        iconName: "Presentation",
        category: "convert",
        capability: { clientExecutable: false, workspaceOffline: false, requiresBackend: true, offlineReason: "Requires server-side PowerPoint conversion engine" },
        clientCapable: false,
        toolPolicy: "BACKEND_ONLY",
        processingDisclosure: "server",
        seoTitle: "Convert PDF to PowerPoint Online Free",
        seoDescription: "Convert PDF to PowerPoint PPTX with one image-based slide per page. Text and graphics within each page image are not individually editable.",
        intent: "Users want to present PDF pages as image-based PowerPoint slides.",
        keywords: [
            "pdf to powerpoint",
            "pdf pages to image-based slides",
            "pdf to pptx"
        ],
        related: [
            "/powerpoint-to-pdf",
            "/pdf-to-word"
        ],
        accept: ".pdf",
        multiple: false,
        faq: [
            {
                question: "Can I edit the slides in PowerPoint after conversion?",
                answer: "Each PDF page becomes a slide-sized image. Text and graphics within that image are not individually editable. You can rearrange the slides and add new text, shapes or other content in PowerPoint."
            },
            {
                question: "Are images in the PDF transferred to the presentation?",
                answer: "The converter renders each PDF page as a PNG image and places it on a slide, producing one slide per PDF page. Images, text and graphics remain part of that page image, rather than separate PowerPoint objects."
            }
        ]
    },
    {
        title: "PDF to Markdown",
        description: "Convert PDFs to GitHub-Flavored Markdown with headings, tables and images.",
        href: "/pdf-to-markdown",
        category: "convert",
        capability: { clientExecutable: false, workspaceOffline: false, requiresBackend: true, offlineReason: "Requires server-side PDF analysis and Markdown conversion engine" },
        clientCapable: false,
        toolPolicy: "BACKEND_ONLY",
        processingDisclosure: "server",
        seoTitle: "Convert PDF to Markdown Online Free",
        seoDescription: "Convert PDF documents to clean GitHub-Flavored Markdown (GFM) while preserving headings, tables, code blocks, lists, and images.",
        intent: "Users want to convert PDF documents into structured Markdown text for codebases and LLMs.",
        keywords: [
            "pdf to markdown",
            "convert pdf to gfm",
            "extract pdf markdown text",
            "pdf to md converter"
        ],
        related: [
            "/pdf-to-word",
            "/pdf-to-text"
        ],
        accept: ".pdf",
        multiple: false,
        iconName: "FileCode",
        faq: [
            {
                question: "Can I convert complex PDFs with tables and code blocks?",
                answer: "Yes, our document analysis engine reconstructs headers, multi-column layouts, tables, code blocks, and embedded figures into valid GitHub-Flavored Markdown."
            },
            {
                question: "Is the output safe for web display?",
                answer: "Yes, all converted Markdown output is sanitized using DOMPurify before rendering."
            }
        ]
    },
    {
        title: "Grayscale PDF",
        description: "Convert a PDF to grayscale, for example to save ink when printing.",
        href: "/grayscale-pdf",
        iconName: "FileImage",
        category: "optimize",
        capability: { clientExecutable: false, workspaceOffline: false, requiresBackend: true, offlineReason: "Requires server-side color conversion engine" },
        clientCapable: false,
        toolPolicy: "BACKEND_ONLY",
        processingDisclosure: "server",
        seoTitle: "Convert PDF to Grayscale Online Free",
        seoDescription: "Easily convert color PDF documents to black and white or grayscale to save ink and reduce file size.",
        intent: "Users want to remove color from a PDF to save printer ink.",
        keywords: [
            "convert black and white pdf",
            "strip document tint profiles color layer fields",
            "save printing machinery ink metrics"
        ],
        related: [
            "/compress-pdf"
        ],
        accept: ".pdf",
        multiple: false,
        faq: [
            {
                question: "What does converting to grayscale do?",
                answer: "It removes all color profiles from your PDF, leaving only black, white, and gray tones, which is perfect for optimizing printer ink consumption."
            },
            {
                question: "Does grayscale conversion reduce file size?",
                answer: "Yes, stripping the color profiles and rich color layer fields out of the document often results in a significantly optimized file size."
            }
        ]
    },
    {
        title: "Repair PDF",
        description: "Repair damaged PDFs so they open without errors.",
        href: "/repair-pdf",
        iconName: "Wrench",
        category: "optimize",
        capability: { clientExecutable: true, workspaceOffline: true, requiresBackend: false },
        clientCapable: true,
        toolPolicy: "CLIENT_PREFERRED",
        processingDisclosure: "browser-default",
        seoTitle: "Repair Corrupted PDF Online Free",
        seoDescription: "Repair damaged PDF files and restore documents that fail to open.",
        intent: "Users need to recover broken PDF files.",
        keywords: [
            "repair pdf",
            "fix corrupted pdf",
            "recover pdf file"
        ],
        related: [
            "/compress-pdf",
            "/edit-metadata"
        ],
        accept: ".pdf",
        multiple: false,
        faq: [
            {
                question: "What kind of PDF damage can be fixed?",
                answer: "The tool attempts to rebuild cross-reference tables and fix corrupted dictionary layout trees that cause files to fail to open correctly."
            },
            {
                question: "What will happen if my file data bytes are corrupted?",
                answer: "While it actively recovers broken document structures, severely truncated or fully overwritten file data bytes might not be fully recoverable."
            }
        ]
    },
    {
        title: "Sign On PDF",
        description: "Add signatures to PDF documents with a simple online signing tool.",
        href: "/sign-pdf",
        iconName: "Pen",
        category: "edit",
        capability: { clientExecutable: true, workspaceOffline: true, requiresBackend: false },
        clientCapable: true,
        toolPolicy: "CLIENT_PREFERRED",
        processingDisclosure: "browser-default",
        seoTitle: "Sign PDF Online Free",
        seoDescription: "Add electronic signatures to PDF documents quickly and securely.",
        intent: "Users want to sign PDF documents digitally.",
        keywords: [
            "sign pdf",
            "electronic signature pdf",
            "esign pdf"
        ],
        related: [
            "/lock-pdf",
            "/edit-pdf"
        ],
        accept: ".pdf",
        multiple: false,
        faq: [
            {
                question: "Is it secure to sign a PDF online?",
                answer: "Signing runs in your browser by default, so your document is not uploaded unless you choose Cloud mode or a cloud fallback is used. Cloud retention details apply in that case."
            },
            {
                question: "Can I draw my signature on a mobile device?",
                answer: "Yes, you can easily use your touchscreen, mouse, or trackpad to draw custom signature layers directly onto the page layout tracks."
            }
        ]
    },
    {
        title: "Crop PDF",
        description: "Crop PDF pages by trimming margins, whitespace or other unwanted page areas.",
        href: "/crop-pdf",
        iconName: "Crop",
        category: "organize",
        capability: { clientExecutable: true, workspaceOffline: true, requiresBackend: false },
        clientCapable: true,
        toolPolicy: "CLIENT_PREFERRED",
        processingDisclosure: "browser-default",

        seoTitle: "Crop PDF Online Free | Remove Margins & White Space from PDFs",

        seoDescription: "Crop PDF pages online for free. Remove white space, adjust margins, trim page boundaries, and customize PDF page dimensions. Runs in your browser by default.",

        intent: "Users want to remove unwanted page areas, trim white margins, crop scanned documents, or adjust the visible boundaries of PDF pages.",

        keywords: [
            "crop pdf",
            "crop pdf online",
            "crop pdf free",
            "crop pdf pages",
            "remove pdf margins",
            "crop pdf margins",
            "remove white space pdf",
            "crop scanned pdf",
            "trim pdf pages",
            "trim white borders pdf",
            "pdf page crop",
            "resize pdf page",
            "adjust pdf margins",
            "change pdf dimensions",
            "crop pdf without adobe"
        ],

        related: [
            "/split-pdf",
            "/rotate-pdf",
            "/delete-pages",
            "/reorder-pages",
            "/compress-pdf"
        ],

        accept: ".pdf",

        multiple: false,

        faq: [
            {
                question: "What does cropping a PDF do?",
                answer: "Cropping changes the visible area of a PDF page by removing unwanted margins, whitespace, or page sections. The content outside the crop area is hidden from view in the output document."
            },
            {
                question: "Can I crop all pages in a PDF at once?",
                answer: "Yes. Most crop operations can be applied to a single page, selected pages, or every page in the document, depending on your chosen settings."
            },
            {
                question: "Can I remove white borders from scanned PDFs?",
                answer: "Yes. Cropping is commonly used to remove scanner borders, excess margins, and unwanted whitespace from scanned documents."
            },
            {
                question: "Will cropping reduce the file size?",
                answer: "Cropping may reduce file size slightly, but its primary purpose is to change the visible page area. The exact reduction depends on how the PDF is processed."
            },
            {
                question: "Will cropping affect the quality of my PDF?",
                answer: "No. Cropping changes the visible page boundaries without reducing the quality of text, images, or graphics contained within the document."
            },
            {
                question: "Can I crop password-protected PDFs?",
                answer: "Yes. If the PDF is password-protected, you can provide the correct password before applying crop adjustments."
            }
        ]
    },
    {
        title: "Duplicate PDF Pages",
        description: "Copy selected PDF pages or page ranges, one or more times.",
        href: "/duplicate-pages",
        iconName: "Copy",
        category: "organize",
        capability: { clientExecutable: true, workspaceOffline: true, requiresBackend: false },
        clientCapable: true,
        toolPolicy: "CLIENT_PREFERRED",
        processingDisclosure: "browser-default",

        seoTitle: "Duplicate PDF Pages Online Free | Copy PDF Pages Instantly",

        seoDescription: "Duplicate PDF pages online for free. Copy individual pages or page ranges multiple times while preserving formatting, layout, images, and document quality.",

        intent: "Users want to duplicate one or more pages in a PDF document for printing, templates, forms, repeated sections, worksheets, or document organization.",

        keywords: [
            "duplicate pdf pages",
            "copy pdf pages",
            "duplicate pages in pdf",
            "clone pdf pages",
            "repeat pdf pages",
            "duplicate page pdf online",
            "copy page in pdf",
            "duplicate pdf free",
            "repeat pages in pdf",
            "duplicate multiple pdf pages",
            "copy pdf page online",
            "duplicate page range pdf",
            "clone pages pdf",
            "duplicate pdf without adobe",
            "duplicate document pages"
        ],

        related: [
            "/reorder-pages",
            "/delete-pages",
            "/split-pdf",
            "/rotate-pdf",
            "/merge-pdf"
        ],

        accept: ".pdf",

        multiple: false,

        faq: [
            {
                question: "What does duplicating PDF pages do?",
                answer: "Duplicating PDF pages creates one or more exact copies of selected pages and inserts them into the PDF while preserving all text, images, formatting, and layout."
            },
            {
                question: "Can I duplicate multiple pages at once?",
                answer: "Yes. You can duplicate individual pages, multiple selected pages, or entire page ranges in a single operation."
            },
            {
                question: "Can I create multiple copies of the same page?",
                answer: "Yes. You can specify how many copies you want to create for each selected page, making it easy to repeat templates, worksheets, or forms."
            },
            {
                question: "Will duplicated pages keep the original quality?",
                answer: "Yes. Duplicated pages are exact copies of the originals, so text, images, graphics, and formatting remain unchanged."
            },
            {
                question: "Can I duplicate pages in a password-protected PDF?",
                answer: "Yes. If your PDF is password-protected, simply provide the correct password before duplicating the selected pages."
            },
            {
                question: "Will duplicating pages increase the PDF file size?",
                answer: "Yes. Since additional pages are added to the document, the output PDF will usually be larger depending on the number and complexity of the duplicated pages."
            }
        ]
    },
    {
        title: "Insert Blank PDF Pages",
        description: "Insert blank pages at the start, at the end or after any page of a PDF.",
        href: "/insert-blank-pages",
        iconName: "PlusSquare",
        category: "organize",
        capability: { clientExecutable: true, workspaceOffline: true, requiresBackend: false },
        clientCapable: true,
        toolPolicy: "CLIENT_PREFERRED",
        processingDisclosure: "browser-default",

        seoTitle: "Insert Blank Pages into PDF Online Free | Add Empty PDF Pages",

        seoDescription: "Insert blank pages into PDF files for free. Add empty pages at the beginning, end, or anywhere in your document while preserving formatting and document quality.",

        intent: "Users want to add one or more blank pages into an existing PDF document for note-taking, separators, signatures, printing, document organization, or future content.",

        keywords: [
            "insert blank pages pdf",
            "add blank pages pdf",
            "insert empty page pdf",
            "add empty page to pdf",
            "blank pdf page",
            "insert page into pdf",
            "add page pdf",
            "pdf blank page",
            "append blank page pdf",
            "insert blank sheet pdf",
            "pdf page insertion",
            "add pages to pdf online",
            "insert page after pdf",
            "blank page pdf online",
            "add blank pages without adobe"
        ],

        related: [
            "/delete-pages",
            "/duplicate-pages",
            "/reorder-pages",
            "/merge-pdf",
            "/split-pdf"
        ],

        accept: ".pdf",

        multiple: false,

        faq: [
            {
                question: "What does inserting blank PDF pages do?",
                answer: "It adds one or more empty pages into your PDF without changing the existing content. Blank pages can be inserted at the beginning, end, or after any selected page."
            },
            {
                question: "Can I insert multiple blank pages at once?",
                answer: "Yes. You can add one or several blank pages in a single operation wherever you need them within the document."
            },
            {
                question: "Where can I insert blank pages?",
                answer: "You can insert blank pages at the beginning of the PDF, at the end, or after any specific page in the document."
            },
            {
                question: "Will adding blank pages affect my existing content?",
                answer: "No. Existing pages remain unchanged. The selected blank pages are simply inserted into the document while preserving all formatting and quality."
            },
            {
                question: "Can I insert blank pages into a password-protected PDF?",
                answer: "Yes. If your PDF is password-protected, simply provide the correct password before inserting blank pages."
            },
            {
                question: "Why would I add blank pages to a PDF?",
                answer: "Blank pages are useful for adding notes, creating chapter separators, preparing printed documents, leaving space for signatures, or organizing large PDF files."
            }
        ]
    },
    {
        title: "Add Text to PDF",
        description: "Add text such as labels, dates and names anywhere on your PDF pages.",
        href: "/add-text",
        iconName: "Type",
        category: "edit",
        capability: { clientExecutable: true, workspaceOffline: true, requiresBackend: false },
        clientCapable: true,
        toolPolicy: "HYBRID",
        processingDisclosure: "browser-default",

        seoTitle: "Add Text to PDF Online Free | Insert Custom Text into PDFs",

        seoDescription: "Add text to PDF files online for free. Insert custom text, annotations, labels, dates, names, and notes on selected PDF pages with adjustable font size, color, and placement.",

        intent: "Users want to add custom text, labels, notes, names, dates, document numbers, comments, or annotations to one or more pages of a PDF document without editing the original content.",

        keywords: [
            "add text to pdf",
            "insert text into pdf",
            "write on pdf",
            "pdf text editor",
            "type on pdf",
            "annotate pdf text",
            "add custom text pdf",
            "edit pdf text online",
            "add notes to pdf",
            "stamp text on pdf",
            "pdf text annotation",
            "fill pdf text",
            "add labels to pdf",
            "write text on pdf online",
            "add text to pdf without adobe"
        ],

        related: [
            "/add-signature",
            "/watermark-pdf",
            "/edit-pdf",
            "/edit-metadata",
            "/protect-pdf"
        ],

        accept: ".pdf",

        multiple: false,

        faq: [
            {
                question: "What does adding text to a PDF do?",
                answer: "It allows you to place custom text anywhere on one or more PDF pages without changing the existing document content. You can add notes, names, labels, dates, or other information."
            },
            {
                question: "Can I choose where the text appears?",
                answer: "Yes. You can position the text at various locations on the page, such as the top, bottom, center, or any predefined anchor point."
            },
            {
                question: "Can I customize the text appearance?",
                answer: "Yes. You can adjust the font size, choose the text color, and select where the text should be placed on the page."
            },
            {
                question: "Can I add text to only certain pages?",
                answer: "Yes. You can apply text to all pages or specify individual pages or page ranges, such as page 1, pages 3-5, or any custom selection."
            },
            {
                question: "Will adding text affect the existing PDF content?",
                answer: "No. The original content remains unchanged. Your custom text is added as a new layer on top of the selected pages."
            },
            {
                question: "Can I add text to a password-protected PDF?",
                answer: "Yes. If your PDF is password-protected, simply provide the correct password before adding text."
            }
        ]
    },
    {
        title: "Highlight PDF",
        description: "Highlight text and key passages in a PDF with colored markers.",
        href: "/highlight-pdf",
        iconName: "Highlighter",
        category: "edit",
        capability: { clientExecutable: true, workspaceOffline: true, requiresBackend: false, offlineReason: "Scanned pages and OCR mode need cloud OCR; manual and smart markup run in the browser" },
        clientCapable: true,
        toolPolicy: "CLIENT_PREFERRED",
        processingDisclosure: "partial-server",
        protectedPdfPolicy: "cloud-consent",

        seoTitle: "Highlight PDF Online Free | Add Highlight Markers to PDF",

        seoDescription: "Highlight PDF documents online for free. Mark important text and document sections using customizable highlight colors without changing the original PDF content.",

        intent: "Users want to highlight important text, paragraphs, sentences, or document sections in PDF files for reviewing, studying, collaboration, or document annotation.",

        keywords: [
            "highlight pdf",
            "highlight text in pdf",
            "pdf highlighter",
            "highlight pdf online",
            "highlight pdf free",
            "mark text in pdf",
            "annotate pdf",
            "pdf annotation",
            "highlight document pdf",
            "highlight important text pdf",
            "pdf markup",
            "highlight paragraphs pdf",
            "add highlights to pdf",
            "pdf review tool",
            "highlight pdf without adobe"
        ],

        related: [
            "/add-text",
            "/draw-on-pdf",
            "/add-signature",
            "/edit-pdf",
            "/watermark-pdf"
        ],

        accept: ".pdf",

        multiple: false,

        faq: [
            {
                question: "What does highlighting a PDF do?",
                answer: "Highlighting adds colored translucent markers over important text or document areas, making key information easier to find while keeping the original content unchanged."
            },
            {
                question: "Can I choose different highlight colors?",
                answer: "Yes. You can select from multiple highlight colors such as yellow, green, blue, pink, and orange before applying highlights."
            },
            {
                question: "Can I highlight multiple sections in one PDF?",
                answer: "Yes. You can add multiple highlight markers across one or more pages before saving the edited document."
            },
            {
                question: "Will highlighting change or erase the original text?",
                answer: "No. Highlights are added as annotations over the document and do not modify or remove the underlying text or graphics."
            },
            {
                question: "Can I highlight password-protected PDFs?",
                answer: "Yes. If your PDF is password-protected, simply provide the correct password before adding highlights."
            },
            {
                question: "Will the highlights be visible in other PDF readers?",
                answer: "Yes. The highlights are embedded into the output PDF and can be viewed in most modern PDF readers and browsers."
            }
        ]
    },
    {
        title: "Underline PDF",
        description: "Underline words, sentences or sections of a PDF with colored lines.",
        href: "/underline-pdf",
        iconName: "Underline",
        category: "edit",
        capability: { clientExecutable: true, workspaceOffline: true, requiresBackend: false, offlineReason: "Scanned pages and OCR mode need cloud OCR; manual and smart markup run in the browser" },
        clientCapable: true,
        toolPolicy: "CLIENT_PREFERRED",
        processingDisclosure: "partial-server",
        protectedPdfPolicy: "cloud-consent",

        seoTitle: "Underline PDF Online Free | Add Underlines to PDF Documents",

        seoDescription: "Underline text in PDF files for free. Draw colored underline annotations on selected text and document sections while preserving the original PDF quality and formatting.",

        intent: "Users want to underline important words, sentences, paragraphs, or document sections in PDF files for studying, reviewing, proofreading, collaboration, or document annotation.",

        keywords: [
            "underline pdf",
            "underline text in pdf",
            "pdf underline",
            "underline pdf online",
            "underline pdf free",
            "draw underline on pdf",
            "annotate pdf",
            "mark text in pdf",
            "pdf annotation",
            "underline document pdf",
            "underline words pdf",
            "underline sentences pdf",
            "edit pdf online",
            "pdf markup tool",
            "underline pdf without adobe"
        ],

        related: [
            "/highlight-pdf",
            "/draw-on-pdf",
            "/add-text",
            "/edit-pdf",
            "/add-signature"
        ],

        accept: ".pdf",

        multiple: false,

        faq: [
            {
                question: "What does underlining a PDF do?",
                answer: "Underlining adds colored lines beneath selected text or document areas to emphasize important information without changing the original PDF content."
            },
            {
                question: "Can I choose different underline colors?",
                answer: "Yes. You can select from multiple underline colors before applying your annotations to the PDF."
            },
            {
                question: "Can I underline multiple sections in the same PDF?",
                answer: "Yes. You can add as many underline annotations as needed across one or more pages before saving the final document."
            },
            {
                question: "Will underlining modify the original text?",
                answer: "No. Underlines are added as annotations on top of the document while leaving the original text, images, and formatting unchanged."
            },
            {
                question: "Can I underline text in password-protected PDFs?",
                answer: "Yes. If your PDF is password-protected, simply provide the correct password before adding underline annotations."
            },
            {
                question: "Will underlines appear in other PDF readers?",
                answer: "Yes. The underlines are permanently embedded into the output PDF and can be viewed in most modern PDF readers and web browsers."
            }
        ]
    },
    {
        title: "Strikeout PDF",
        description: "Strike through words, sentences or sections of a PDF.",
        href: "/strikeout-pdf",
        iconName: "Strikethrough",
        category: "edit",
        capability: { clientExecutable: true, workspaceOffline: true, requiresBackend: false, offlineReason: "Scanned pages and OCR mode need cloud OCR; manual and smart markup run in the browser" },
        clientCapable: true,
        toolPolicy: "CLIENT_PREFERRED",
        processingDisclosure: "partial-server",
        protectedPdfPolicy: "cloud-consent",

        seoTitle: "Strikeout PDF Online Free | Add Strikethrough to PDF Text",

        seoDescription: "Strike through text in PDF files for free. Add strikethrough annotations to words, sentences, and document sections while preserving the original PDF quality and formatting.",

        intent: "Users want to cross out text, words, sentences, paragraphs, or document sections in PDF files for proofreading, reviewing, editing, redaction preparation, document revisions, or collaboration.",

        keywords: [
            "strikeout pdf",
            "strikethrough pdf",
            "cross out text in pdf",
            "strike through pdf",
            "pdf strikeout",
            "pdf strikethrough",
            "strikeout pdf online",
            "strikeout pdf free",
            "cross out words pdf",
            "annotate pdf",
            "pdf annotation",
            "mark text in pdf",
            "edit pdf online",
            "strike text pdf without adobe",
            "pdf markup tool"
        ],

        related: [
            "/underline-pdf",
            "/highlight-pdf",
            "/draw-on-pdf",
            "/add-text",
            "/edit-pdf"
        ],

        accept: ".pdf",

        multiple: false,

        faq: [
            {
                question: "What does striking out text in a PDF do?",
                answer: "Strikeout adds a line through selected text or document areas to indicate deleted, replaced, or obsolete content while keeping the original text visible."
            },
            {
                question: "Can I strike through multiple sections in the same PDF?",
                answer: "Yes. You can add multiple strikeout annotations across one or more pages before saving the edited PDF."
            },
            {
                question: "Can I choose the strikeout color?",
                answer: "Yes. You can select different strikeout colors such as red, black, blue, or green before applying them to your document."
            },
            {
                question: "Will striking out text delete it from the PDF?",
                answer: "No. Strikeout only adds a visual annotation over the selected text. The original content remains in the document unless you permanently redact or edit it."
            },
            {
                question: "Can I strike through text in scanned PDFs?",
                answer: "Yes. For scanned documents, OCR or manual selection can be used to apply strikeout annotations to image-based text."
            },
            {
                question: "Can I strike through text in password-protected PDFs?",
                answer: "Yes. If your PDF is password-protected, simply provide the correct password before applying strikeout annotations."
            }
        ]
    },
    {
        title: "Repository Analyzer",
        description: "Analyze a repository and generate documentation: folder tree, tech stack, dependencies and setup guide.",
        href: "/repository-analyzer",
        category: "studio",
        isNew: true,

        capability: {
            clientExecutable: false,
            workspaceOffline: false,
            requiresBackend: true,
            offlineReason: "Analysis runs in a server-side session; only folder filtering and zipping happen in the browser"
        },

        clientCapable: false,
        toolPolicy: "BACKEND_ONLY",
        processingDisclosure: "partial-server",

        seoTitle: "Repository Analyzer - Generate Project Documentation",
        seoDescription: "Analyze a Git repository, local project, or ZIP archive and generate useful project documentation including folder structure, technology stack, dependencies, and setup guides.",

        intent: "Users want to understand and document a software repository without manually inspecting the entire project.",

        keywords: [
            "repository analyzer",
            "github repository analyzer",
            "git repository documentation",
            "project documentation generator",
            "repository structure",
            "technology stack detector",
            "codebase analyzer",
            "project structure generator",
            "github project analyzer",
            "codebase documentation"
        ],

        related: [
            "/code-to-pdf",
            "/markdown-to-pdf"
        ],

        accept: ".zip",
        multiple: false,

        iconName: "GitBranch",

        faq: [
            {
                question: "What can the Repository Analyzer generate?",
                answer: "It can generate documentation covering project structure, technology stack, dependencies, setup instructions, environment configuration, APIs, testing, and deployment."
            },
            {
                question: "Can I analyze a local project?",
                answer: "Yes. You can select a local project folder directly from your device."
            },
            {
                question: "Can I use a Git repository URL?",
                answer: "Yes. You can provide a Git repository URL as the project source."
            },
            {
                question: "Can I upload a ZIP repository?",
                answer: "Yes. ZIP archives can be used as another way to provide a project."
            }
        ]
    },
    {
        title: "Extract Pages",
        description: "Pull chosen pages or ranges out of a PDF and save them as a new, smaller PDF.",
        href: "/extract-pages",
        iconName: "FileOutput",
        category: "organize",
        badge: "Runs in your browser",
        isNew: true,
        capability: { clientExecutable: true, workspaceOffline: true, requiresBackend: false },
        clientCapable: true,
        toolPolicy: "CLIENT_PREFERRED",
        processingDisclosure: "browser-only",
        seoTitle: "Extract Pages from PDF Online Free | Save Selected Pages",
        seoDescription: "Type page numbers or ranges like 1,3-5, or tick thumbnails, and save only those pages as a new PDF. Runs in your browser by default.",
        intent: "Users want to save selected pages or page ranges from a PDF as a new, separate PDF.",
        keywords: ["extract pages from pdf", "save selected pages as pdf", "pull pages out of pdf", "pdf page extractor", "extract page range pdf", "get pages from pdf"],
        related: ["/split-pdf", "/delete-pages", "/reorder-pages"],
        features: ["Type ranges like 1,3-5 or tick page thumbnails", "One PDF with the chosen pages, in original order", "Clear messages for invalid ranges", "Runs in your browser"],
        accept: ".pdf",
        multiple: false,
        faq: [
            {
                question: "How do I choose which pages to extract?",
                answer: "Type page numbers and ranges such as 1,3-5 in the box, or click page thumbnails. The box and the thumbnails stay in sync. Use 7- to mean page 7 through the last page.",
            },
            {
                question: "In what order do the extracted pages appear?",
                answer: "Always the original page order, with duplicates removed. Typing 5,1,3 gives a PDF with pages 1, 3 and 5. To change the order afterwards, use Reorder Pages.",
            },
            {
                question: "What happens to bookmarks and form fields?",
                answer: "Page content is copied as it is, but bookmarks, document-level form data and attachments from the original are not carried into the extracted file.",
            },
            {
                question: "Does this upload my PDF?",
                answer: "Extract Pages processes your PDF in the browser and has no server path of its own. Password-protected files are not supported here; unlock them first.",
            },
        ],
    },
    {
        title: "Flatten PDF",
        description: "Bake form fields and annotations that have a stored appearance into the page so they stop being editable.",
        href: "/flatten-pdf",
        iconName: "Layers",
        category: "security",
        badge: "Runs in your browser",
        isNew: true,
        capability: { clientExecutable: true, workspaceOffline: true, requiresBackend: false },
        clientCapable: true,
        toolPolicy: "CLIENT_PREFERRED",
        processingDisclosure: "browser-only",
        seoTitle: "Flatten PDF Online Free | Make Form Fields & Annotations Permanent",
        seoDescription: "Flatten a PDF to lock filled form fields and annotations with stored appearances into the page. See what changes before you run it. Runs in your browser by default.",
        intent: "Users want to make filled form fields and annotations in a PDF permanent so recipients cannot edit them.",
        keywords: ["flatten pdf", "flatten pdf form", "make pdf form fields uneditable", "flatten pdf annotations", "lock filled pdf form", "bake pdf fields into page"],
        related: ["/lock-pdf", "/redact-pdf", "/sign-pdf"],
        features: ["Flattens AcroForm fields and annotations with a stored appearance", "Shows what will and will not change before you run it", "Page text and appearance are kept", "Runs in your browser"],
        accept: ".pdf",
        multiple: false,
        faq: [
            {
                question: "What does Flatten PDF change?",
                answer: "It draws form fields and annotations that have a stored appearance (for example highlights, shapes, stamps and free text) into the page and removes the editable objects. You see the exact list for your file before you run it.",
            },
            {
                question: "Which annotations are not flattened?",
                answer: "Links are left clickable, annotations without a stored appearance have nothing to bake in, and hidden annotations are left alone. These are listed on the page for your file.",
            },
            {
                question: "Does it affect digital signatures?",
                answer: "Yes. Signature fields are flattened like other fields, which invalidates the signature. Flatten a copy if you need the signed original.",
            },
            {
                question: "Does this upload my PDF?",
                answer: "Flatten PDF processes your PDF in the browser and has no server path of its own. Password-protected files are not supported here; unlock them first.",
            },
        ],
    },
    {
        title: "Remove Blank Pages",
        description: "Find blank and nearly blank pages in a PDF, review them, and remove the ones you confirm.",
        href: "/remove-blank-pages",
        iconName: "FileMinus",
        category: "organize",
        badge: "Runs in your browser",
        isNew: true,
        capability: { clientExecutable: true, workspaceOffline: true, requiresBackend: false },
        clientCapable: true,
        toolPolicy: "CLIENT_PREFERRED",
        processingDisclosure: "browser-only",
        seoTitle: "Remove Blank Pages from PDF Online Free | Review Before Removing",
        seoDescription: "Detect blank and near-blank pages in a PDF with adjustable sensitivity, review them as thumbnails, then remove only the pages you confirm. Runs in your browser by default.",
        intent: "Users want to delete empty or nearly empty pages, such as blank scan backs, from a PDF without checking every page by hand.",
        keywords: ["remove blank pages from pdf", "delete empty pages pdf", "remove blank pages scanned pdf", "detect blank pages", "strip blank pages from pdf", "remove empty pages from pdf"],
        related: ["/delete-pages", "/extract-pages", "/crop-pdf"],
        features: ["Detects blank and near-blank pages with adjustable sensitivity", "Thumbnail review: untick any page to keep it", "Handles grey scans and scanner specks", "Nothing is removed until you confirm", "Runs in your browser"],
        accept: ".pdf",
        multiple: false,
        faq: [
            {
                question: "How does it decide a page is blank?",
                answer: "Each page is drawn at low resolution and the share of clearly dark pixels is measured against the page's own paper colour. Pages below the sensitivity threshold are proposed. Isolated specks and the outer page edge, where scanners leave shadows, are ignored.",
            },
            {
                question: "Will it remove pages without asking?",
                answer: "No. Detected pages are marked in a thumbnail grid, you can untick any of them or mark others, and pages are only removed when you press the Remove button.",
            },
            {
                question: "What about pages with only a footer or page number?",
                answer: "By default they count as content and are kept. Move the sensitivity slider to the right to also propose pages with very little ink, then check them in the thumbnails.",
            },
            {
                question: "Does this upload my PDF?",
                answer: "Remove Blank Pages scans and edits your PDF in the browser and has no server path of its own. Password-protected files are not supported here; unlock them first.",
            },
        ],
    },
    {
        title: "Extract Images",
        description: "Save the pictures stored inside a PDF as JPEG or PNG files, one by one or as a ZIP.",
        href: "/extract-pdf-images",
        iconName: "ImageDown",
        category: "convert",
        badge: "Runs in your browser",
        isNew: true,
        capability: { clientExecutable: true, workspaceOffline: true, requiresBackend: false },
        clientCapable: true,
        toolPolicy: "CLIENT_PREFERRED",
        processingDisclosure: "browser-only",
        seoTitle: "Extract Images from PDF Online Free | Save Embedded JPG & PNG",
        seoDescription: "Extract the embedded pictures from a PDF in their original quality: JPEGs stay JPEG, others become PNG. Preview thumbnails and download one by one or as a ZIP. Runs in your browser by default.",
        intent: "Users want to save the pictures stored inside a PDF as separate image files, not render the pages as images.",
        keywords: ["extract images from pdf", "save pdf images", "pull pictures out of pdf", "extract embedded images pdf", "pdf image extractor", "get images from pdf"],
        related: ["/pdf-to-images", "/images-to-pdf", "/compress-pdf"],
        features: ["Extracts the embedded images, not rendered pages", "JPEGs are saved unchanged; other images as PNG", "Thumbnails, count and per-image download", "Optional filter to skip small images", "Runs in your browser"],
        accept: ".pdf",
        multiple: false,
        faq: [
            {
                question: "How is this different from PDF to Images?",
                answer: "PDF to Images draws each page as a picture. Extract Images pulls out the picture files stored inside the PDF, at their original resolution, without the surrounding text or layout.",
            },
            {
                question: "Which formats do I get?",
                answer: "JPEG images are saved byte-for-byte as JPG. Other images are rebuilt as lossless PNG. JPEG 2000, JBIG2 and CCITT fax images, and pictures drawn inline in page content, are not extracted; any skipped images are listed on the page.",
            },
            {
                question: "Will tiny decorative images be included?",
                answer: "Yes, everything is listed by default. Switch on Skip small images to hide anything below a size you choose, and the ZIP follows that setting.",
            },
            {
                question: "Does this upload my PDF?",
                answer: "Extract Images reads your PDF in the browser and has no server path of its own. Password-protected files are not supported here; unlock them first.",
            },
        ],
    },
    {
        title: "Compare PDF",
        description: "Compare the text of two PDFs and see the words added and removed on each page.",
        href: "/compare-pdf",
        iconName: "GitCompare",
        category: "edit",
        badge: "Runs in your browser",
        isNew: true,
        capability: { clientExecutable: true, workspaceOffline: true, requiresBackend: false },
        clientCapable: true,
        toolPolicy: "CLIENT_PREFERRED",
        processingDisclosure: "browser-only",
        protectedPdfPolicy: "explicit-unlock",
        seoTitle: "Compare PDF Online Free | See Text Differences Between Two PDFs",
        seoDescription: "Compare two PDF files word by word and see which text was added or removed on each page. Compares extracted text only, not layout or images. Runs in your browser.",
        intent: "Users want to see which words changed between two versions of a PDF document.",
        keywords: ["compare pdf", "compare two pdfs", "pdf diff", "pdf text difference", "find changes between pdf versions", "pdf comparison tool"],
        related: ["/pdf-to-text", "/merge-pdf", "/image-to-searchable-pdf"],
        features: ["Word-level diff of the extracted text, page by page", "Inline or side-by-side view of added and removed words", "Summary of pages, added and removed words and page-count difference", "Downloadable HTML or plain-text report", "Runs in your browser"],
        accept: ".pdf",
        multiple: true,
        faq: [
            {
                question: "What does Compare PDF compare?",
                answer: "Only the extracted text, word by word, comparing page N of the first file with page N of the second. Layout, images, fonts, colours and other formatting are not compared.",
            },
            {
                question: "Why does it say my PDF has no text?",
                answer: "Scanned and image-only PDFs have no text layer to extract. Run them through Image to Searchable PDF or OCR Text first, then compare the results.",
            },
            {
                question: "Are there size limits?",
                answer: "Each file can have up to 300 pages and 3,000 words on a single page, and 2 million characters of text in total, so your browser does not stall. You can cancel a comparison while it runs.",
            },
            {
                question: "Does this upload my PDFs?",
                answer: "Compare PDF reads both files in the browser and has no server path of its own. Password-protected files are not supported here; unlock them first.",
            },
        ],
    },
    {
        title: "Sanitize PDF",
        description: "Strip metadata, comments, scripts, attachments and bookmarks from a PDF file and see what was removed.",
        href: "/sanitize-pdf",
        iconName: "Eraser",
        category: "security",
        badge: "Runs in your browser",
        isNew: true,
        capability: { clientExecutable: true, workspaceOffline: true, requiresBackend: false },
        clientCapable: true,
        toolPolicy: "CLIENT_PREFERRED",
        processingDisclosure: "browser-only",
        protectedPdfPolicy: "explicit-unlock",
        seoTitle: "Sanitize PDF Online Free | Remove Metadata, Comments, JavaScript & Attachments",
        seoDescription: "Choose what to strip from a PDF: document metadata, annotations, JavaScript, embedded attachments and bookmarks. See counts before and after. Not redaction. Runs in your browser.",
        intent: "Users want to remove hidden metadata, comments, scripts or attachments from a PDF before sharing it.",
        keywords: ["sanitize pdf", "remove pdf metadata", "remove pdf comments", "remove javascript from pdf", "remove pdf attachments", "strip hidden data from pdf"],
        related: ["/edit-metadata", "/flatten-pdf", "/redact-pdf"],
        features: ["Pick what to remove: metadata, annotations, JavaScript, attachments, bookmarks", "Counts of what the file contains and what is left afterwards", "Page content is not modified", "Runs in your browser"],
        accept: ".pdf",
        multiple: false,
        faq: [
            {
                question: "What does Sanitize PDF remove?",
                answer: "Only the items you tick: the Info dictionary and XMP metadata, comments and other markup annotations, JavaScript and auto-run actions, embedded file attachments, and bookmarks. The page shows how many of each the file contained and how many remain in the result.",
            },
            {
                question: "Is this redaction?",
                answer: "No. It does not remove visible text, images, hidden text or layers. To permanently remove visible content use Secure Redaction.",
            },
            {
                question: "Can anything remain in the file?",
                answer: "Yes. Metadata inside embedded images or fonts, XFA form scripts and unusual file structures are not handled, and links and form fields are kept. Check the After column on the page. This is not a security or anonymization guarantee.",
            },
            {
                question: "Does this upload my PDF?",
                answer: "Sanitize PDF processes your PDF in the browser and has no server path of its own. Password-protected files are not supported here; unlock them first.",
            },
        ],
    },
    {
        title: "Add Header & Footer",
        description: "Stamp text in the top and bottom margins of your pages, with page numbers, the date and Bates numbering.",
        href: "/add-header-footer",
        iconName: "PanelTop",
        category: "edit",
        badge: "Runs in your browser",
        isNew: true,
        capability: { clientExecutable: true, workspaceOffline: true, requiresBackend: false },
        clientCapable: true,
        toolPolicy: "CLIENT_PREFERRED",
        processingDisclosure: "browser-only",
        protectedPdfPolicy: "explicit-unlock",
        seoTitle: "Add Header and Footer to PDF Online Free | Bates Numbering & Page Tokens",
        seoDescription: "Add header and footer text to a PDF in six positions with page, total and date tokens, optional Bates numbering, a page range and a live preview. Latin text only. Runs in your browser.",
        intent: "Users want to add running header or footer text, dates or Bates numbers to the pages of a PDF.",
        keywords: ["add header and footer to pdf", "pdf footer text", "pdf header", "bates numbering pdf", "stamp date on pdf pages", "pdf running header"],
        related: ["/add-page-numbers", "/add-text", "/watermark-pdf"],
        features: ["Text in six positions: top and bottom, left, center and right", "Tokens for page, total pages, date and Bates number", "Bates numbering with prefix, start, zero-padded digits and suffix", "Page range, font size, margin and a live preview", "Runs in your browser"],
        accept: ".pdf",
        multiple: false,
        faq: [
            {
                question: "How is this different from Add Page Numbers?",
                answer: "Add Page Numbers places a page number. Add Header & Footer places your own text in up to six positions and can include the page, total, date and Bates tokens, so you can build headers, confidentiality lines and document IDs.",
            },
            {
                question: "How does Bates numbering work?",
                answer: "Switch on Bates numbering, set a prefix, start number, number of digits and suffix, and use {bates} in any position. The first stamped page gets the start number and each following stamped page adds one.",
            },
            {
                question: "Can I write Sinhala, Tamil or other non-Latin text?",
                answer: "No. The tool draws with the built-in Helvetica font, so it supports Latin letters, digits, punctuation and Western European accents only. If your text contains anything else, the page lists the characters it cannot draw and does not stamp.",
            },
            {
                question: "Does this upload my PDF?",
                answer: "Add Header & Footer processes your PDF in the browser and has no server path of its own. Password-protected files are not supported here; unlock them first.",
            },
        ],
    },
    {
        title: "Resize PDF Pages",
        description: "Scale pages to A3, A4, A5, Letter, Legal or a custom size, fitting or filling the new page.",
        href: "/resize-pdf",
        iconName: "Scaling",
        category: "organize",
        badge: "Runs in your browser",
        isNew: true,
        capability: { clientExecutable: true, workspaceOffline: true, requiresBackend: false },
        clientCapable: true,
        toolPolicy: "CLIENT_PREFERRED",
        processingDisclosure: "browser-only",
        protectedPdfPolicy: "explicit-unlock",
        seoTitle: "Resize PDF Pages Online Free | Change PDF Page Size to A4, Letter, A3",
        seoDescription: "Change the page size of a PDF to A3, A4, A5, Letter, Legal or a custom size. Scale content to fit or fill, choose orientation and pages, and preview the first page. Runs in your browser.",
        intent: "Users want to change the page size of a PDF and scale its content to the new size, for example to print on A4 or Letter.",
        keywords: ["resize pdf", "change pdf page size", "convert pdf to a4", "pdf to letter size", "scale pdf pages", "resize pdf pages online"],
        related: ["/crop-pdf", "/rotate-pdf", "/compress-pdf"],
        features: ["Presets: A3, A4, A5, Letter, Legal, or a custom size in mm, inches or points", "Fit with a margin or fill the page; content is never stretched", "Portrait, landscape or match each page", "All pages or a page range, with a first-page preview", "Runs in your browser"],
        accept: ".pdf",
        multiple: false,
        faq: [
            {
                question: "How is this different from Crop PDF?",
                answer: "Crop PDF changes which part of the page is visible. Resize PDF Pages changes the page size and scales the whole page to fit it, so the content gets smaller or larger instead of being cut away. The Fill option can push parts off the page edge; they are hidden, not deleted.",
            },
            {
                question: "Is the text still selectable?",
                answer: "Yes. Pages are scaled as vector content, not turned into pictures, so text and images are kept and text stays selectable.",
            },
            {
                question: "What happens to links, comments and form fields?",
                answer: "Links and other annotations on resized pages are removed because their positions no longer match. You can flatten form fields and annotations that have a stored appearance first, which keeps them visible; that applies to the whole document.",
            },
            {
                question: "Does this upload my PDF?",
                answer: "Resize PDF Pages processes your PDF in the browser and has no server path of its own. Password-protected files are not supported here; unlock them first.",
            },
        ],
    },
];

// Capability flags for promoted surfaces derive from the policy so the
// "BACKEND_ONLY implies no client path" invariant cannot drift.
function surfaceRequiresBackend(policy: ToolPolicy | undefined): boolean {
    return (policy ?? "BACKEND_ONLY") === "BACKEND_ONLY" || policy === "SECURITY_CRITICAL_BACKEND";
}

const PROMOTED_OCR_V2_TOOLS: ToolItem[] = OCR_V2_DEVELOPMENT_TOOLS
    .filter((surface) => surface.discovery === "public-main-catalog")
    .map((surface) => ({
        title: surface.title,
        description: surface.description,
        href: surface.publicHref,
        category: surface.category,
        accept: surface.accept,
        multiple: surface.multiple,
        iconName: surface.iconName,
        badge: surface.badge,
        seoTitle: surface.seoTitle,
        seoDescription: surface.seoDescription,
        intent: surface.intent,
        keywords: surface.keywords,
        related: surface.related,
        features: surface.features,
        faq: surface.faq,
        capability: {
            clientExecutable: !surfaceRequiresBackend(surface.toolPolicy),
            workspaceOffline: !surfaceRequiresBackend(surface.toolPolicy),
            requiresBackend: surfaceRequiresBackend(surface.toolPolicy),
            offlineReason: "Requires server-side OCR V2 processing",
        },
        clientCapable: !surfaceRequiresBackend(surface.toolPolicy),
        toolPolicy: surface.toolPolicy ?? "BACKEND_ONLY",
        // Every promoted OCR V2 tool is processed by the server-side OCR V2 pipeline.
        processingDisclosure: "server",
    }));

/** Canonical public fallback catalog, including every promoted ready tool. */
export const NAV_TOOLS_FALLBACK: ToolItem[] = [
    ...BASE_NAV_TOOLS_FALLBACK,
    ...PROMOTED_OCR_V2_TOOLS,
];

/** Number of tools currently exposed by the normal public fallback catalog. */
export const TOTAL_TOOL_COUNT = NAV_TOOLS_FALLBACK.length;
