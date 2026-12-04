import type { ReceiptRow } from "@/components/ui/Receipt";

/** "1.23 MB", "512 KB", "87 B". Mono tabular-nums in the receipt, so the format is fixed-width friendly. */
export function formatBytes(bytes: number): string {
    if (!Number.isFinite(bytes) || bytes < 0) return "";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export function formatSizeChange(sourceBytes: number, resultBytes: number): string | undefined {
    if (!(sourceBytes > 0) || !(resultBytes >= 0)) return undefined;
    const change = ((resultBytes - sourceBytes) / sourceBytes) * 100;
    const rounded = Math.round(change);
    if (rounded === 0) return "0%";
    return `${rounded > 0 ? "+" : "−"}${Math.abs(rounded)}%`;
}

export interface ReceiptInput {
    /** Result file name. */
    fileName?: string;
    /** Result size in bytes (blob.size). */
    resultBytes?: number;
    /** Size of the single source file, only when the tool takes exactly one input and the size is known (> 0). */
    sourceBytes?: number;
}

/**
 * Receipt rows from fields that really exist on the result: file name, result size and, for single-input tools with a
 * known source size, the original size and the size change. Page count and elapsed time are not recorded by the result
 * contract, so they are never shown. Nothing is invented: each row is dropped when its value is missing.
 */
export function buildReceiptRows(input: ReceiptInput): { rows: ReceiptRow[]; summary?: ReceiptRow } {
    const rows: ReceiptRow[] = [];
    if (input.fileName) rows.push({ label: "File", value: input.fileName });
    if (typeof input.resultBytes === "number") rows.push({ label: "Size", value: formatBytes(input.resultBytes) });
    const hasSource = typeof input.sourceBytes === "number" && input.sourceBytes > 0;
    if (hasSource) rows.push({ label: "Original", value: formatBytes(input.sourceBytes as number) });
    const change = hasSource && typeof input.resultBytes === "number"
        ? formatSizeChange(input.sourceBytes as number, input.resultBytes)
        : undefined;
    return { rows, summary: change ? { label: "Size change", value: change } : undefined };
}
