/**
 * Single source of truth for where-processing-happens copy.
 *
 * Each tool in lib/toolsData.ts carries an explicit `processingDisclosure`.
 * Copy is derived from that field, never from capability flags (those are not
 * reliable indicators of what a tool actually does).
 *
 * Do not edit lib/fileRetentionCopy.ts wording from here; it is legal-sensitive.
 */

export type ProcessingDisclosure = "server" | "browser-default" | "browser-only" | "partial-server";

export const PROCESSING_DISCLOSURES: readonly ProcessingDisclosure[] = [
    "server",
    "browser-default",
    "browser-only",
    "partial-server",
];

export const PROCESSING_CARD_TITLE = "Where Your File Is Processed";

export const PROCESSING_CARD_COPY: Record<ProcessingDisclosure, string> = {
    server: "Processed on our servers. Your file is uploaded to run this tool.",
    "browser-default":
        "Runs in your browser by default. If your browser can't process a file, or you choose Cloud mode, it may be sent to our servers.",
    "browser-only": "Processed in your browser, on your device. Your file is not uploaded.",
    "partial-server": "Parts of this tool run on our servers. Your file may be uploaded for processing.",
};

/** Retention card for tools that run in the browser by default. */
export const RETENTION_BROWSER_DEFAULT_COPY =
    "In Device mode your file is not uploaded. Cloud retention details apply only if Cloud processing is used.";

/**
 * Retention card for tools that have no cloud route at all ("browser-only").
 * Only for tools whose spec proves zero /api requests while processing.
 */
export const RETENTION_BROWSER_ONLY_COPY =
    "Your file is not uploaded, so no copy of it is kept on our servers.";

export const RETENTION_DETAILS_HREF = "/privacy#security";

/**
 * Studio uploads the source PDF into a backend-owned session, so the generic
 * partial-server wording would understate server-side storage. Shown on the
 * Studio entry screen, with a link to RETENTION_DETAILS_HREF.
 * Wording stays within what lib/fileRetentionCopy.ts already says.
 */
export const STUDIO_SESSION_STORAGE_COPY =
    "Studio uploads your PDF to our servers. Session files, edits, snapshots and exports may be stored on our servers.";

/**
 * Tools verified (by reading the code, not by a runtime test) to work with a
 * guest session: they run in the browser by default, and every Cloud/Auto
 * fallback route they use is registered on the backend's guest-capable tool
 * group (identity.Resolve), not behind middleware.Protect().
 * Every other tool gets the generic account statement.
 */
export const NO_ACCOUNT_VERIFIED_HREFS: readonly string[] = [
    "/merge-pdf",
    "/split-pdf",
    "/rotate-pdf",
    "/delete-pages",
    "/reorder-pages",
    "/markdown-to-pdf",
    "/code-to-pdf",
    "/repair-pdf",
    "/sign-pdf",
    "/duplicate-pages",
    "/insert-blank-pages",
    "/watermark-pdf",
    "/add-page-numbers",
    "/images-to-pdf",
    "/add-text",
    "/lock-pdf",
    "/pdf-to-images",
    "/crop-pdf",
    "/edit-metadata",
    "/unlock-pdf",
    "/flatten-pdf",
    "/remove-blank-pages",
    "/extract-pdf-images",
    "/extract-pages",
    "/compare-pdf",
    "/sanitize-pdf",
    "/add-header-footer",
    "/resize-pdf",
];

export const ACCOUNT_CARD_COPY = {
    noAccount: {
        title: "No Account Required",
        description: "You can use this tool without creating an account.",
    },
    someFeatures: {
        title: "Accounts",
        description: "Some features need an account.",
    },
} as const;

export interface ToolFeatureCard {
    key: "processing" | "retention" | "account";
    title: string;
    description: string;
    /** Optional link to retention details. */
    linkHref?: string;
    linkLabel?: string;
}

export function isProcessingDisclosure(value: unknown): value is ProcessingDisclosure {
    return typeof value === "string" && (PROCESSING_DISCLOSURES as readonly string[]).includes(value);
}

/**
 * Cards for a tool page. An unknown or missing disclosure falls back to the
 * conservative "partial-server" wording, which never claims browser processing.
 */
export function getToolFeatureCards(
    disclosure: ProcessingDisclosure | undefined,
    options: { href?: string; retentionSummary: string },
): ToolFeatureCard[] {
    const effective: ProcessingDisclosure = isProcessingDisclosure(disclosure) ? disclosure : "partial-server";
    const normalizedHref = options.href
        ? (options.href.startsWith("/") ? options.href : `/${options.href}`).toLowerCase()
        : "";
    const noAccount = NO_ACCOUNT_VERIFIED_HREFS.includes(normalizedHref);
    const account = noAccount ? ACCOUNT_CARD_COPY.noAccount : ACCOUNT_CARD_COPY.someFeatures;

    const retention: ToolFeatureCard =
        effective === "browser-only"
            ? {
                key: "retention",
                title: "File Privacy and Retention",
                description: RETENTION_BROWSER_ONLY_COPY,
                linkHref: RETENTION_DETAILS_HREF,
                linkLabel: "Retention details",
            }
            : effective === "browser-default"
            ? {
                key: "retention",
                title: "File Privacy and Retention",
                description: RETENTION_BROWSER_DEFAULT_COPY,
                linkHref: RETENTION_DETAILS_HREF,
                linkLabel: "Retention details",
            }
            : {
                key: "retention",
                title: "File Privacy and Retention",
                description: options.retentionSummary,
                linkHref: RETENTION_DETAILS_HREF,
                linkLabel: "Retention details",
            };

    return [
        retention,
        {
            key: "processing",
            title: PROCESSING_CARD_TITLE,
            description: PROCESSING_CARD_COPY[effective],
            ...(effective === "browser-default" || effective === "browser-only"
                ? {}
                : { linkHref: RETENTION_DETAILS_HREF, linkLabel: "Retention details" }),
        },
        { key: "account", title: account.title, description: account.description },
    ];
}

/** Site-wide strings that must not imply browser-only processing. */
export const SITE_META_DESCRIPTION =
    "Merge, split, rotate, convert, compress, edit and secure PDFs. Many tools run in your browser; some conversion and OCR tools run on our servers.";

export const SITE_LLMS_SUMMARY =
    "Platen PDF is an online platform with free tools to edit, convert, compress, merge, split, sign, and protect PDF documents. Some tools run in your browser; others process files on our servers.";
