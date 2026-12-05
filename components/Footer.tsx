"use client";

import { FILE_RETENTION_COPY } from "@/lib/fileRetentionCopy";

import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Wordmark } from "@/components/ui/Wordmark";
import {useAuth} from "@/context/AuthContext";

/**
 * Colophon footer (spec §8 "Colophon footer"): double rule (1px ink, 4px gap, 1px outline), the existing link groups
 * as mono-sm headings with body-sm links (hover ink + underline), and a bottom mono strip. Every link and its text is
 * unchanged; no new claims. The page-level retention summary and the service-status note keep their existing copy.
 */
const heading = "font-mono text-[11px] font-medium uppercase leading-[15px] tracking-wider text-[var(--foreground)]";
const group = "flex flex-col gap-1.5 text-[13px] leading-[19px] text-[var(--muted)]";
const link = "transition-colors duration-[var(--duration-stamp)] hover:text-[var(--foreground)] hover:underline hover:underline-offset-2";

const SOURCE_REPOS = [
    { label: "Frontend", href: "https://github.com/gimesha-adikari/pdfnest" },
    { label: "Backend", href: "https://github.com/gimesha-adikari/pdfnest-backend" },
    { label: "Worker", href: "https://github.com/gimesha-adikari/pdfnest-worker" },
    { label: "SDK", href: "https://github.com/gimesha-adikari/platen-document" },
] as const;

export function FooterView({ billingMode }: { billingMode?: "free" | "normal" | null }) {
    return (
        <footer
            className="
 relative
                z-10
                mt-auto
                border-t
                border-[var(--ink)]
                bg-[var(--background)]
                pt-1
                text-[var(--foreground)]
            "
        >
            <div className="border-t border-[var(--outline)]">
                <div className="mx-auto max-w-7xl px-4 pb-28 pt-12 sm:px-6 md:pb-12 lg:px-8">
                    <div className="grid grid-cols-2 gap-8 md:grid-cols-4 lg:grid-cols-6">

                        {/* BRAND */}
                        <div className="col-span-2 flex flex-col items-start gap-4 pr-6">
                            <Link href="/" prefetch={false} className="group rounded-[var(--radius-press)]">
                                <Wordmark textClassName="transition-colors duration-[var(--duration-stamp)] group-hover:text-[var(--primary)]" />
                            </Link>

                            <p className="max-w-sm text-[13px] leading-[19px] text-[var(--muted)]">
                                {FILE_RETENTION_COPY.summary}
                            </p>
                        </div>

                        {/* PRODUCTS */}
                        <div className="flex flex-col gap-2.5">
                            <span className={heading}>PRODUCTS</span>

                            <div className={group}>
                                <Link href="/merge-pdf" prefetch={false} className={link}>Merge PDF</Link>
                                <Link href="/edit-pdf" prefetch={false} className={link}>Edit PDF</Link>
                                <Link href="/pdf-to-word" prefetch={false} className={link}>PDF to Word</Link>
                                <Link href="/pdf-to-markdown" prefetch={false} className={link}>PDF to Markdown</Link>
                                <Link
                                    href="/tools"
                                    prefetch={false}
                                    className="pt-1 font-semibold text-[var(--primary)] hover:underline hover:underline-offset-2"
                                >
                                    Browse all tools →
                                </Link>
                            </div>
                        </div>

                        {/* ECOSYSTEM */}
                        <div className="flex flex-col gap-2.5">
                            <span className={heading}>ECOSYSTEM</span>

                            <div className={group}>
                                <Link href="/studio-v2" prefetch={false} className={`flex items-center gap-1.5 ${link}`}>
                                    <span>PDF Studio</span>
                                    <Badge>WORKSPACE</Badge>
                                </Link>

                                <Link href="/repository-analyzer" prefetch={false} className={`flex items-center gap-1.5 ${link}`}>
                                    <span>Repository Analyzer</span>
                                    <Badge variant="accent">NEW</Badge>
                                </Link>

                                {billingMode === "normal" && (
                                    <Link href="/pricing" prefetch={false} className={link}>Pricing & Compute</Link>
                                )}

                                <Link href="/about" prefetch={false} className={link}>Architecture Details</Link>
                            </div>
                        </div>

                        {/* LEGAL & SECURITY */}
                        <div className="flex flex-col gap-2.5">
                            <span className={heading}>LEGAL & SECURITY</span>

                            <div className={group}>
                                <Link href="/security" prefetch={false} className={link}>Security Architecture</Link>
                                <Link href="/privacy" prefetch={false} className={link}>Privacy Policy</Link>
                                <Link href="/terms" prefetch={false} className={link}>Terms of Service</Link>
                                <Link href="/acceptable-use" prefetch={false} className={link}>Acceptable Use</Link>
                                <Link href="/cookies" prefetch={false} className={link}>Cookie Policy</Link>
                                <Link href="/refund" prefetch={false} className={link}>Refund Policy</Link>
                                <Link href="/contact" prefetch={false} className={link}>Contact</Link>
                            </div>
                        </div>

                        {/* SERVICE STATUS */}
                        <div className="flex flex-col gap-2.5">
                            <span className={heading}>SERVICE STATUS</span>

                            <p className="font-mono text-[11px] leading-[15px] text-[var(--muted)]">
                                If cloud processing is unavailable, a notice appears at the top of the page.
                                Tools that run in your browser keep working.
                            </p>
                        </div>
                    </div>

                    {/* SOURCE CODE */}
                    <div className="mt-10 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[var(--outline)] pt-4 font-mono text-[11px] font-medium leading-[15px] tracking-[0.8px] text-[var(--muted)]">
                        <span className="uppercase text-[var(--foreground)]">SOURCE CODE</span>
                        {SOURCE_REPOS.map((repo) => (
                            <a
                                key={repo.href}
                                href={repo.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={link}
                            >
                                {repo.label}
                            </a>
                        ))}
                    </div>

                    {/* COLOPHON STRIP */}
                    <div className="mt-3 flex flex-col gap-2 font-mono text-[11px] font-medium leading-[15px] tracking-[0.8px] text-[var(--muted)] sm:flex-row sm:items-center sm:justify-between">
                        <span className="uppercase">PLATEN PRESS ROOM · DEVICE &amp; CLOUD PROCESSING</span>
                        <span>© {new Date().getFullYear()} Platen PDF. All rights reserved.</span>
                    </div>
                </div>
            </div>
        </footer>
    );
}

export default function Footer() {
    const {billingPolicy} = useAuth();
    return <FooterView billingMode={billingPolicy?.mode} />;
}
