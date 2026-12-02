"use client";

import type { MouseEvent } from "react";

/**
 * First focusable element on every page. Visible only while focused.
 * Targets the page's single <main>. It gets id="main-content" (for the #hash
 * fallback) and tabIndex -1 the first time the link is used.
 */
export default function SkipToContent() {
    const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
        const target = document.querySelector<HTMLElement>("main");
        if (!target) return;
        event.preventDefault();
        if (!target.id) target.id = "main-content";
        if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
        target.style.outline = "none";
        target.focus();
        target.scrollIntoView({ block: "start" });
    };

    return (
        <a
            href="#main-content"
            onClick={handleClick}
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[1000] focus:rounded-lg focus:border focus:border-[var(--border)] focus:bg-[var(--surface-elevated)] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-[var(--foreground)] focus:shadow-xl"
        >
            Skip to content
        </a>
    );
}
