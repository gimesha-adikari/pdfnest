import { Button } from "@/components/ui/Button";

interface PdfFileItemProps {
    file: File;
    index: number;
    isFirst: boolean;
    isLast: boolean;
    onMoveUp: () => void;
    onMoveDown: () => void;
    onRemove: () => void;
}

export default function PdfFileItem({
                                        file,
                                        index,
                                        isFirst,
                                        isLast,
                                        onMoveUp,
                                        onMoveDown,
                                        onRemove,
                                    }: PdfFileItemProps) {
    return (
        <div className="flex items-center justify-between gap-3 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-4">
            <div className="min-w-0">
                <p className="truncate text-[15px] font-semibold leading-[22px] text-[var(--foreground)]">
                    <span className="font-mono tabular-nums">#{index + 1}</span> • {file.name}
                </p>

                <p className="font-mono text-[13px] tabular-nums text-[var(--muted)]">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                </p>
            </div>

            <div className="flex shrink-0 gap-2">
                <Button variant="secondary" size="sm" onClick={onMoveUp} aria-label="Move file up" disabled={isFirst}>
                    ↑
                </Button>

                <Button variant="secondary" size="sm" onClick={onMoveDown} aria-label="Move file down" disabled={isLast}>
                    ↓
                </Button>

                <Button variant="destructive" size="sm" onClick={onRemove}>
                    Remove
                </Button>
            </div>
        </div>
    );
}
