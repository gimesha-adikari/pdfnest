"use client";

import { FileText, Loader2 } from "lucide-react";
import LazyPdfThumbnail from "@/components/pdf/LazyPdfThumbnail";

export interface PageThumbGridProps {
    file: File;
    pageCount: number;
    selected: ReadonlySet<number>;
    onToggle: (page: number, event: React.MouseEvent) => void;
    /** Label shown on the thumbnail footer when selected, e.g. "Keep". */
    selectedLabel: string;
    /** Accessible description of what selecting does, used in each button's name. */
    actionLabel: string;
    /** Optional extra text per page (e.g. ink coverage). */
    detail?: (page: number) => string | undefined;
}

/** Selectable page thumbnail grid shared by the page-selection tools. */
export default function PageThumbGrid({
    file,
    pageCount,
    selected,
    onToggle,
    selectedLabel,
    actionLabel,
    detail,
}: PageThumbGridProps) {
    return (
        <ul
            className="grid max-h-[500px] grid-cols-3 gap-4 overflow-y-auto p-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8"
            aria-label="Document pages"
        >
            {Array.from({ length: pageCount }).map((_, idx) => {
                const pageNum = idx + 1;
                const isSelected = selected.has(pageNum);
                const extra = detail?.(pageNum);
                return (
                    <li key={pageNum}>
                        <button
                            type="button"
                            aria-pressed={isSelected}
                            aria-label={`${actionLabel} page ${pageNum}${extra ? `, ${extra}` : ""}`}
                            onClick={(event) => onToggle(pageNum, event)}
                            className={`group relative flex aspect-[1/1.4] w-full select-none flex-col items-center justify-center overflow-hidden rounded-[var(--radius-press)] border-2 p-2 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)] ${
                                isSelected
                                    ? "border-[var(--primary)] bg-[var(--surface)]"
                                    : "border-[var(--outline-strong)] bg-[var(--surface)] hover:border-[var(--ink)]"
                            }`}
                        >
                            <LazyPdfThumbnail file={file} page={pageNum} scale={0.3} className="h-full w-full pointer-events-none">
                                {({ src, isLoading }) =>
                                    src ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img src={src} alt="" className="pointer-events-none h-full w-full rounded-[var(--radius-press)] object-cover" />
                                    ) : (
                                        <div className="flex h-full w-full flex-col items-center justify-center text-[var(--muted)]">
                                            <FileText size={24} className="mb-2" />
                                            {isLoading && <Loader2 size={14} className="mt-1 animate-spin" />}
                                        </div>
                                    )
                                }
                            </LazyPdfThumbnail>
                            <div
                                className={`absolute bottom-0 w-full border-t py-1 text-center font-mono text-[11px] font-medium uppercase tabular-nums tracking-[0.8px] ${
                                    isSelected ? "border-[var(--ink)] bg-[var(--primary)] text-[var(--on-primary)]" : "border-[var(--outline)] bg-[var(--container)] text-[var(--foreground)]"
                                }`}
                            >
                                {isSelected ? `${selectedLabel} ${pageNum}` : `Page ${pageNum}`}
                            </div>
                        </button>
                    </li>
                );
            })}
        </ul>
    );
}
