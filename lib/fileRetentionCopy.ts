import { OCR_RESULT_RETENTION_HOURS } from "@/lib/ocrLimits";

// Product copy, not a retention timer or a storage-deletion guarantee.
export const FILE_RETENTION_COPY = {
    summary: "Cloud file retention varies by tool. Studio session files and exports can remain after processing; cleanup may be delayed.",
    processing: "Cloud workflows use temporary processing files. Studio sessions can also retain source files, edits and snapshots while the session is active.",
    exports: "Some Studio exports can remain available for up to 24 hours, subject to session expiry. This is a download-access limit, not a physical-deletion deadline.",
    cleanup: "Cleanup follows each workflow's expiry and removal rules. Deletion failures may be retried, and storage-provider retention restrictions can delay physical deletion. Expired access or scheduled cleanup does not confirm physical erasure; no single deletion deadline applies to all workflows.",
    studioSessionRemoval: "This removes the saved Studio session and schedules its stored files for cleanup. Storage-provider retention can delay physical deletion. Your exported PDFs will not be affected.",
} as const;

/**
 * Retention statement for the OCR tools that use the server job pipeline
 * (Extract Text from PDF (OCR) and Searchable PDF from Images). The 24-hour
 * window is the worker result retention in pdfnest-backend internal/worker.
 */
export const OCR_RETENTION_COPY = `These OCR tools upload your file to our servers to process it. Results stay available for ${OCR_RESULT_RETENTION_HOURS} hours so you can come back to them, then they are scheduled for deletion. Cleanup is not instant, and storage-provider retention can delay physical deletion.`;

/**
 * Retention statement for the Repository Analyzer. Backed by pdfnest-backend
 * internal/analyzer/api/retention.go (archive deleted about 24 hours after upload, a
 * session in active use keeps it longer) and worker/queue.go (result kept 7 days).
 */
export const REPOSITORY_ANALYZER_RETENTION_COPY =
    "Repository Analyzer uploads your project as a ZIP to our servers. A folder is packed into a ZIP before upload, and a Git URL is cloned by our servers. Your uploaded archive is scheduled for deletion about 24 hours after you upload it, and analysis results are kept for up to 7 days. Cleanup is not instant, and storage-provider retention can delay physical deletion. Optional AI summaries are off unless enabled.";

const OCR_RETENTION_HREFS: readonly string[] = ["/ocr-text-v2", "/searchable-pdf-v2"];

/** Retention summary shown on a tool page; the OCR tools get their own, other tools keep the general one. */
export function getRetentionSummaryForHref(href: string): string {
    const normalized = (href.startsWith("/") ? href : `/${href}`).toLowerCase();
    if (normalized === "/repository-analyzer") return REPOSITORY_ANALYZER_RETENTION_COPY;
    return OCR_RETENTION_HREFS.includes(normalized) ? OCR_RETENTION_COPY : FILE_RETENTION_COPY.summary;
}

