import PdfFileItem from "./PdfFileItem";
import { Button } from "@/components/ui/Button";

interface PdfFileListProps {
    files: File[];
    totalSizeMB: string;
    onMoveUp: (index: number) => void;
    onMoveDown: (index: number) => void;
    onRemove: (index: number) => void;
    onClear: () => void;
}

export default function PdfFileList({
                                        files,
                                        totalSizeMB,
                                        onMoveUp,
                                        onMoveDown,
                                        onRemove,
                                        onClear,
                                    }: PdfFileListProps) {
    return (
        <div className="mt-8">
            <div className="flex items-center justify-between">
                <h3 className="font-display text-[22px] font-medium leading-7 tracking-[-0.25px] text-[var(--foreground)]">
                    Selected Files ({files.length})
                </h3>

                <Button variant="destructive" size="sm" onClick={onClear}>
                    Clear All
                </Button>
            </div>

            <p className="mt-2 font-mono text-[13px] tabular-nums text-[var(--muted)]">
                Total Size: {totalSizeMB} MB
            </p>

            <div className="mt-4 space-y-3">
                {files.map((file, index) => (
                    <PdfFileItem
                        key={`${file.name}-${index}`}
                        file={file}
                        index={index}
                        isFirst={index === 0}
                        isLast={index === files.length - 1}
                        onMoveUp={() => onMoveUp(index)}
                        onMoveDown={() => onMoveDown(index)}
                        onRemove={() => onRemove(index)}
                    />
                ))}
            </div>
        </div>
    );
}