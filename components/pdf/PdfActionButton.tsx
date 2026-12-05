import { Button } from "@/components/ui/Button";

interface PdfActionButtonProps {
    text: string;
    /** Label while loading (kept from the caller so the meaning is unchanged); defaults to the primitive's "PRESSING…". */
    loadingText?: string;
    loading?: boolean;
    disabled?: boolean;
    onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

/**
 * The main tool CTA, built on the Button primitive: stamp shadow at rest, press on hover/active, "PRESSING…" label with the
 * roller strip while loading, flat disabled look. `data-primary-action` is the stable test hook (replaces the old
 * `from-indigo-500` gradient selector in tests/helpers/pdf-tool.ts).
 */
export default function PdfActionButton({
                                            text,
                                            loadingText,
                                            loading = false,
                                            disabled = false,
                                            onClick,
                                        }: PdfActionButtonProps) {
    return (
        <Button
            data-primary-action
            size="lg"
            className="mt-8 w-full"
            loading={loading}
            loadingLabel={loadingText}
            disabled={disabled}
            onClick={onClick}
        >
            {text}
        </Button>
    );
}
