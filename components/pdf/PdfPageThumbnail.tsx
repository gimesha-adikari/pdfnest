import React from "react";

interface PdfPageThumbnailProps {
    thumbnail: string;
    pageNumber: number;
    selected: boolean;
    onClick: (e: React.MouseEvent) => void;
}

export default function PdfPageThumbnail({
                                             thumbnail,
                                             pageNumber,
                                             selected,
                                             onClick,
                                         }: PdfPageThumbnailProps) {
    return (
        <button
            onClick={onClick}
            className={`
                overflow-hidden
                rounded-2xl
                border
                transition-all
                select-none

                ${
                selected
                    ? "border-[var(--primary)] ring-2 ring-[var(--ink)]"
                    : "border-[var(--outline)]"
            }
            `}
        >
            <img
                src={thumbnail}
                alt={`Page ${pageNumber}`}
                className="w-full pointer-events-none"
            />

            <div
                className={`
                    p-3
                    text-center
                    text-sm
                    font-medium

                    ${
                    selected
                        ? "bg-[var(--primary)] text-[var(--on-primary)]"
                        : ""
                }
                `}
            >
                Page {pageNumber}
            </div>
        </button>
    );
}