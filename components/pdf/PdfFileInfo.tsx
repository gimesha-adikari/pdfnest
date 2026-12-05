import { Button } from "@/components/ui/Button";

interface PdfFileInfoProps {
    file: File;
    onClear?: () => void;
}

/**
 * Selected-file row in ledger style (spec §8 tables): bordered row, mono "PDF" code cell, name, mono tabular-nums size.
 * Page count is not known to this shared component (it only receives the File), so it is not shown here.
 */
export default function PdfFileInfo({
                                        file,
                                        onClear,
                                    }: PdfFileInfoProps) {
    return (
        <div
            data-file-row
            className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-4"
        >
            <div className="flex items-center gap-4">
                <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-press)] border border-[var(--ink)] bg-[var(--container)] font-mono text-[11px] font-medium uppercase tracking-[0.8px] text-[var(--foreground)]"
                >
                    PDF
                </div>

                <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold leading-[22px] text-[var(--foreground)]">
                        {file.name}
                    </p>

                    <p className="mt-0.5 font-mono text-[13px] font-medium leading-[18px] tracking-[0.4px] tabular-nums text-[var(--muted)]">
                        {(file.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                </div>

                {onClear && (
                    <Button variant="ghost" size="sm" onClick={onClear}>
                        Remove
                    </Button>
                )}
            </div>
        </div>
    );
}
