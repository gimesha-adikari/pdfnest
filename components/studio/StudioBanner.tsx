"use client";

import React from "react";
import { FileText, RefreshCw, X } from "lucide-react";

interface StudioBannerProps {
    activeFile: File | null;
    totalPages: number;
    isSidebarOpen: boolean;
    onToggleSidebar: () => void;
    onReset: () => void;
}

export default function StudioBanner({
                                         activeFile,
                                         totalPages,
                                         isSidebarOpen,
                                         onToggleSidebar,
                                         onReset,
                                     }: StudioBannerProps) {
    if (activeFile) {
        return null;
    }

    return (
        <div className="mb-4 flex flex-col gap-4 rounded-[var(--radius-press)] border border-[color:var(--outline)] bg-[var(--surface)] p-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
                <div className="flex items-center gap-2">
                    <div className="rounded-[var(--radius-press)] bg-[var(--accent-subtle)] p-2 text-[var(--foreground)]">
                        <FileText size={20} />
                    </div>

                    <h1 className="text-2xl font-black text-[color:var(--foreground)]">
                        Studio
                    </h1>
                </div>

                <p className="mt-2 text-sm text-[color:var(--muted)]">
                    Upload a PDF, preview pages, and use the canvas as the main document workspace.
                </p>
            </div>

            <div className="flex flex-wrap gap-2">
                <button
                    type="button"
                    onClick={onToggleSidebar}
                    className="inline-flex items-center gap-2 rounded-[var(--radius-press)] border border-[color:var(--outline)] bg-[var(--background)] px-4 py-2 text-sm font-semibold text-[color:var(--foreground)] transition hover:bg-[var(--surface)]"
                >
                    {isSidebarOpen ? <X size={16} /> : <FileText size={16} />}
                    {isSidebarOpen ? "Close panel" : "Open panel"}
                </button>

                <button
                    type="button"
                    onClick={onReset}
                    className="inline-flex items-center gap-2 rounded-[var(--radius-press)] border border-[color:var(--outline)] bg-[var(--background)] px-4 py-2 text-sm font-semibold text-[color:var(--foreground)] transition hover:bg-[var(--surface)]"
                >
                    <RefreshCw size={16} />
                    Reset
                </button>
            </div>
        </div>
    );
}