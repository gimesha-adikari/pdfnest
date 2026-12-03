import * as React from "react";
import clsx from "clsx";

/**
 * Masthead wordmark: framed press mark (inline SVG, no image asset) + serif PLATEN.
 * Presentational only; wrap it in a link where needed. The mark is decorative (aria-hidden), the text names the brand.
 * Mark colour is --primary (4.99 / 6.00 on surface), wordmark is --foreground.
 */
export function WordmarkMark({ size = 28, className }: { size?: number; className?: string }) {
    return (
        <svg aria-hidden="true" width={size} height={size} viewBox="0 0 28 28" fill="none" className={clsx("shrink-0 text-[var(--primary)]", className)}>
            <rect x="1" y="1" width="26" height="26" rx="2" stroke="currentColor" strokeWidth="1.5" />
            {/* sheet with a folded corner */}
            <path d="M8 6.5h8l4 4V17H8z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M16 6.5v4h4" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
            {/* the platen bar the sheet is pressed against */}
            <path d="M6 21.5h16" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" />
        </svg>
    );
}

export function Wordmark({ className, textClassName, size = 28 }: { className?: string; textClassName?: string; size?: number }) {
    return (
        <span className={clsx("inline-flex items-center gap-2.5", className)}>
            <WordmarkMark size={size} />
            <span className={clsx("font-display text-[22px] font-medium leading-7 tracking-tight text-[var(--foreground)]", textClassName)}>PLATEN</span>
        </span>
    );
}
