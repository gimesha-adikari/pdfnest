"use client";

import { FILE_RETENTION_COPY } from "@/lib/fileRetentionCopy";

import Link from "next/link";
import Logo from "@/components/ui/Logo";
import {useAuth} from "@/context/AuthContext";

export default function Footer() {
    const {billingPolicy} = useAuth();
    return (
        <footer
            className="
                relative
                z-10
                mt-auto
                border-t
                border-[var(--border)]
                bg-[var(--surface)]
                text-[var(--foreground)]
                transition-colors
            "
        >
            <div className="mx-auto max-w-7xl px-4 py-14 pb-28 sm:px-6 md:pb-14 lg:px-8">
                <div className="grid grid-cols-2 gap-8 md:grid-cols-4 lg:grid-cols-6">

                    {/* =====================================================
                        BRAND
                    ====================================================== */}
                    <div className="col-span-2 flex flex-col items-start gap-4 pr-6">

                        <Link
                            href="/"
                            prefetch={false}
                            className="
                                group
                                flex
                                items-center
                                gap-3
                                rounded-lg
                                focus-visible:outline-none
                                focus-visible:ring-2
                                focus-visible:ring-[var(--accent)]
                            "
                        >
                            {/* Platen Logo */}
                            <div
                                className="
                                    relative
                                    flex
                                    h-9
                                    w-9
                                    shrink-0
                                    items-center
                                    justify-center
                                    rounded-[9px]
                                    border
                                    border-[var(--border)]
                                    bg-[var(--surface-secondary)]
                                    transition-all
                                    duration-200
                                    group-hover:border-[var(--accent)]/50
                                    group-hover:bg-[var(--surface-hover)]
                                "
                            >
                                <div className="relative h-11 w-11 shrink-0">
                                    <Logo />
                                </div>
                            </div>

                            {/* Wordmark */}
                            <div className="flex flex-col">
                                <span
                                    className="
                                        text-base
                                        font-bold
                                        leading-none
                                        tracking-tight
                                        text-[var(--foreground)]
                                        transition-colors
                                        group-hover:text-[var(--accent)]
                                    "
                                >
                                    PLATEN
                                </span>

                                <span
                                    className="
                                        mt-1
                                        font-mono
                                        text-[9px]
                                        uppercase
                                        leading-none
                                        tracking-wider
                                        text-[var(--muted-foreground)]
                                    "
                                >
                                    CORE v2.0
                                </span>
                            </div>
                        </Link>

                        <p className="max-w-sm text-xs leading-relaxed text-[var(--muted-foreground)]">
                            {FILE_RETENTION_COPY.summary}
                        </p>

                        <p className="font-mono text-[11px] text-[var(--muted-foreground)]">
                            © {new Date().getFullYear()} Platen Engine. All rights reserved.
                        </p>
                    </div>

                    {/* =====================================================
                        PRODUCTS
                    ====================================================== */}
                    <div className="flex flex-col gap-2.5">
                        <span
                            className="
                                font-mono
                                text-[11px]
                                font-semibold
                                uppercase
                                tracking-wider
                                text-[var(--foreground)]
                            "
                        >
                            PRODUCTS
                        </span>

                        <div className="flex flex-col gap-1.5 text-xs text-[var(--muted)]">
                            <Link
                                href="/merge-pdf"
                                prefetch={false}
                                className="transition-colors hover:text-[var(--foreground)]"
                            >
                                Merge PDF
                            </Link>

                            <Link
                                href="/edit-pdf"
                                prefetch={false}
                                className="transition-colors hover:text-[var(--foreground)]"
                            >
                                Edit PDF
                            </Link>

                            <Link
                                href="/pdf-to-word"
                                prefetch={false}
                                className="transition-colors hover:text-[var(--foreground)]"
                            >
                                PDF to Word
                            </Link>

                            <Link
                                href="/pdf-to-markdown"
                                prefetch={false}
                                className="transition-colors hover:text-[var(--foreground)]"
                            >
                                PDF to Markdown
                            </Link>

                            <Link
                                href="/tools"
                                prefetch={false}
                                className="
                                    pt-1
                                    font-medium
                                    text-[var(--accent-muted)]
                                    hover:underline
                                "
                            >
                                Browse all tools →
                            </Link>
                        </div>
                    </div>

                    {/* =====================================================
                        ECOSYSTEM
                    ====================================================== */}
                    <div className="flex flex-col gap-2.5">
                        <span
                            className="
                                font-mono
                                text-[11px]
                                font-semibold
                                uppercase
                                tracking-wider
                                text-[var(--foreground)]
                            "
                        >
                            ECOSYSTEM
                        </span>

                        <div className="flex flex-col gap-1.5 text-xs text-[var(--muted)]">
                            <Link
                                href="/studio-v2"
                                prefetch={false}
                                className="
                                    flex
                                    items-center
                                    gap-1.5
                                    transition-colors
                                    hover:text-[var(--foreground)]
                                "
                            >
                                <span>PDF Studio</span>

                                <span
                                    className="
                                        rounded
                                        border
                                        border-[var(--border)]
                                        bg-[var(--surface-secondary)]
                                        px-1
                                        py-0.5
                                        font-mono
                                        text-[9px]
                                        uppercase
                                        text-[var(--muted)]
                                    "
                                >
                                    WORKSPACE
                                </span>
                            </Link>

                            <Link
                                href="/repository-analyzer"
                                prefetch={false}
                                className="
                                    flex
                                    items-center
                                    gap-1.5
                                    transition-colors
                                    hover:text-[var(--foreground)]
                                "
                            >
                                <span>Repository Analyzer</span>

                                <span
                                    className="
                                        rounded
                                        bg-[var(--accent-subtle)]
                                        px-1
                                        py-0.5
                                        font-mono
                                        text-[9px]
                                        font-semibold
                                        uppercase
                                        text-[var(--accent-muted)]
                                    "
                                >
                                    NEW
                                </span>
                            </Link>

                            {billingPolicy?.mode === "normal" && (
                            <Link
                                href="/pricing"
                                prefetch={false}
                                className="transition-colors hover:text-[var(--foreground)]"
                            >
                                Pricing & Compute
                            </Link>
                            )}

                            <Link
                                href="/about"
                                prefetch={false}
                                className="transition-colors hover:text-[var(--foreground)]"
                            >
                                Architecture Details
                            </Link>
                        </div>
                    </div>

                    {/* =====================================================
                        LEGAL & SECURE
                    ====================================================== */}
                    <div className="flex flex-col gap-2.5">
                        <span
                            className="
                                font-mono
                                text-[11px]
                                font-semibold
                                uppercase
                                tracking-wider
                                text-[var(--foreground)]
                            "
                        >
                            LEGAL & SECURE
                        </span>

                        <div className="flex flex-col gap-1.5 text-xs text-[var(--muted)]">
                            <Link
                                href="/security"
                                prefetch={false}
                                className="transition-colors hover:text-[var(--foreground)]"
                            >
                                Security Architecture
                            </Link>

                            <Link
                                href="/privacy"
                                prefetch={false}
                                className="transition-colors hover:text-[var(--foreground)]"
                            >
                                Privacy Policy
                            </Link>

                            <Link
                                href="/terms"
                                prefetch={false}
                                className="transition-colors hover:text-[var(--foreground)]"
                            >
                                Terms of Service
                            </Link>

                            <Link
                                href="/acceptable-use"
                                prefetch={false}
                                className="transition-colors hover:text-[var(--foreground)]"
                            >
                                Acceptable Use
                            </Link>

                            <Link
                                href="/cookies"
                                prefetch={false}
                                className="transition-colors hover:text-[var(--foreground)]"
                            >
                                Cookie Policy
                            </Link>

                            <Link
                                href="/refund"
                                prefetch={false}
                                className="transition-colors hover:text-[var(--foreground)]"
                            >
                                Refund Policy
                            </Link>

                            <Link
                                href="/contact"
                                prefetch={false}
                                className="transition-colors hover:text-[var(--foreground)]"
                            >
                                Contact
                            </Link>
                        </div>
                    </div>

                    {/* =====================================================
                        SYSTEM STATUS
                    ====================================================== */}
                    <div className="flex flex-col gap-2.5">
                        <span
                            className="
                                font-mono
                                text-[11px]
                                font-semibold
                                uppercase
                                tracking-wider
                                text-[var(--foreground)]
                            "
                        >
                            SYSTEM
                        </span>

                        <div className="mt-1 flex items-center gap-2">
                            <div className="h-2 w-2 rounded-full bg-[var(--muted)]"/>

                            <span
                                className="
                                    font-mono
                                    text-xs
                                    font-medium
                                    text-[var(--muted)]
                                "
                            >
                                Service availability varies
                            </span>
                        </div>

                        <div
                            className="
                                mt-2
                                font-mono
                                text-[11px]
                                leading-relaxed
                                text-[var(--muted-foreground)]
                            "
                        >
                            This is not a live service monitor.
                        </div>
                    </div>
                </div>
            </div>
        </footer>
    );
}
