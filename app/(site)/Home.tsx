"use client";

import { FILE_RETENTION_COPY } from "@/lib/fileRetentionCopy";

import Link from "next/link";
import {useEffect, useState} from "react";
import {
    ArrowRight,
    ArrowUpRight,
    Check,
    CheckCircle2,
    Code,
    Cpu,
    ExternalLink,
    FileText,
    FolderKanban,
    Layers,
    Shield,
    Sparkles,
    Wand2,
    Zap,
} from "lucide-react";

import { useTools } from "@/context/ToolContext";
import {useAuth} from "@/context/AuthContext";
import {fetchJson} from "@/lib/api";
import {fallbackHomeContent, HomeContent} from "@/lib/contentHome";
import { TOTAL_TOOL_COUNT } from "@/lib/toolsData";
import {canStartPurchase} from "@/lib/billingPolicyUi";

const HOME_CATEGORIES = [
    {
        slug: "organize",
        label: "Organize",
        icon: FolderKanban,
        links: [
            { href: "/rotate-pdf", title: "Rotate PDF" },
            { href: "/split-pdf", title: "Split PDF" },
            { href: "/crop-pdf", title: "Crop PDF" },
            { href: "/reorder-pages", title: "Reorder Pages" },
        ],
    },
    {
        slug: "edit",
        label: "Edit",
        icon: FileText,
        links: [
            { href: "/sign-pdf", title: "Sign On PDF" },
            { href: "/watermark-pdf", title: "Watermark PDF" },
            { href: "/add-text", title: "Add Text" },
            { href: "/highlight-pdf", title: "Highlight PDF" },
        ],
    },
    {
        slug: "convert",
        label: "Convert",
        icon: Cpu,
        links: [
            { href: "/pdf-to-markdown", title: "PDF to Markdown" },
            { href: "/pdf-to-images", title: "PDF to Images" },
            { href: "/pdf-to-excel", title: "PDF to Excel" },
            { href: "/pdf-to-word", title: "PDF to Word" },
            { href: "/pdf-to-powerpoint", title: "PDF to PowerPoint" },
        ],
    },
    {
        slug: "create",
        label: "Create",
        icon: Sparkles,
        links: [
            { href: "/images-to-pdf", title: "Images to PDF" },
            { href: "/word-to-pdf", title: "Word to PDF" },
            { href: "/excel-to-pdf", title: "Excel to PDF" },
            { href: "/powerpoint-to-pdf", title: "PowerPoint to PDF" },
            { href: "/markdown-to-pdf", title: "Markdown to PDF" },
            { href: "/url-to-pdf", title: "URL to PDF Website Capture" },
            { href: "/image-to-searchable-pdf", title: "Image to Searchable PDF" },
        ],
    },
    {
        slug: "security",
        label: "Security",
        icon: Shield,
        links: [
            { href: "/lock-pdf", title: "Protect PDF" },
            { href: "/unlock-pdf", title: "Unlock PDF" },
            { href: "/redact-pdf", title: "Secure Redaction" },
        ],
    },
    {
        slug: "optimize",
        label: "Optimize",
        icon: Zap,
        links: [
            { href: "/compress-pdf", title: "Compress PDF" },
            { href: "/grayscale-pdf", title: "Grayscale PDF" },
            { href: "/repair-pdf", title: "Repair PDF" },
        ],
    },
    {
        slug: "studio",
        label: "Studio",
        icon: Wand2,
        links: [
            { href: "/studio-v2", title: "PDF Studio" },
            { href: "/repository-analyzer", title: "Repository Analyzer" },
        ],
    },
] as const;

export default function Home() {
    const {
        isLoggedIn,
        isGuest,
        subscription,
        billingPolicy,
        isLoading,
    } = useAuth();
    const { tools: toolsList } = useTools();
    const resolvedToolCount = toolsList.length || TOTAL_TOOL_COUNT;

    const [content, setContent] = useState<HomeContent>(fallbackHomeContent);

    const isProUser =
        isLoggedIn && subscription?.tier === "pro";

    const isPlusUser =
        isLoggedIn && subscription?.tier === "plus";

    const isFreeUser =
        isLoggedIn &&
        (!subscription || subscription.tier === "free");
    const isFreeOperatingMode = billingPolicy?.mode === "free";
    const isBillingPolicyUnknown = !billingPolicy;
    const purchasesEnabled = canStartPurchase(billingPolicy);

    useEffect(() => {
        fetchJson("/site-content/home")
            .then((data: any) => {
                if (data && typeof data === "object" && !("error" in data)) {
                    setContent((prev) => ({...prev, ...data}));
                }
            })
            .catch((err) => console.error("Error loading home settings:", err));
    }, []);

    return (
        <div className="flex h-full min-h-0 w-full flex-col bg-[var(--background)] text-[var(--foreground)] transition-colors">
            <main className="relative min-h-screen overflow-hidden pb-24">
                {/* Subtle Ambient Background */}
                <div className="pointer-events-none absolute inset-0 -z-10 select-none overflow-hidden">
                    <div className="absolute inset-0 bg-[radial-gradient(var(--border)_1px,transparent_1px)] bg-[size:24px_24px] opacity-40" />
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 h-[32rem] w-[50rem] rounded-full bg-[var(--accent)]/5 blur-[160px]" />
                </div>

                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    {/* Hero Section */}
                    <section className="py-20 sm:py-28 flex flex-col items-center text-center">
                        {/* Status / Telemetry Badge */}
                        <div className="inline-flex items-center gap-2 border border-[var(--border)] bg-[var(--surface-card)] px-3.5 py-1 rounded-full mb-8 shadow-sm">
                            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                            <span className="font-mono text-xs text-[var(--muted-foreground)] font-medium">
                                {isFreeOperatingMode
                                    ? "FREE PDF PROCESSING"
                                    : !isLoading && isLoggedIn
                                    ? isProUser
                                        ? content.heroBadgePro || "PLATEN_CORE_v2.0 • PRO_ACTIVE"
                                        : isPlusUser
                                            ? content.heroBadgePlus || "PLATEN_CORE_v2.0 • PLUS_ACTIVE"
                                            : content.heroBadgeFree || "PLATEN_CORE_v2.0 • FREE_TIER"
                                    : content.heroBadgeGuest || "PLATEN_CORE_v2.0 • DOCUMENT_ENGINE"}
                            </span>
                        </div>

                        {/* Hero Headline */}
                        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-[var(--foreground)] max-w-4xl leading-[1.1]">
                            {!isLoading && isLoggedIn && content.heroWelcomeBack ? (
                                <>
                                    {content.heroWelcomeBack},{" "}
                                    <span className="text-[var(--accent-muted)]">
                                        {isFreeOperatingMode
                                            ? "Your Workspace"
                                            : isProUser
                                                ? content.heroTitlePro || "Pro Workspace"
                                            : isPlusUser
                                                ? content.heroTitlePlus || "Plus Workspace"
                                                : content.heroTitleGuest || "Document Platform"}
                                    </span>
                                </>
                            ) : (
                                <>
                                    The modern document platform for{" "}
                                    <span className="text-[var(--accent-muted)]">everyone.</span>
                                </>
                            )}
                        </h1>

                        {/* Hero Subtitle */}
                        <p className="mt-6 text-base sm:text-lg text-[var(--muted)] max-w-2xl leading-relaxed">
                            {isFreeOperatingMode ? (
                                "Cloud processing is currently free for everyone. Technical file and safety limits still apply."
                            ) : isBillingPolicyUnknown && !isLoading ? (
                                "Explore document tools and account features. Purchase availability is currently unknown."
                            ) : !isLoading && isLoggedIn ? (
                                isProUser || isPlusUser
                                    ? "High-capacity processing allowance for demanding document workflows and multi-page batch operations."
                                    : "Access baseline document utilities and local tools with 20 daily units. Upgrade for higher capacity."
                            ) : (
                                content.heroSubtitleGuest ||
                                    "Edit, convert, organize, and secure your documents with professional-grade tools. Start for free today."
                            )}
                        </p>

                        {/* Hero Actions (Dynamic User-Tier CTAs) */}
                        <div className="mt-10 flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
                            {/* Guest CTA */}
                            {(!isLoggedIn || isGuest) && (
                                <Link
                                    href="/register"
                                    className="w-full sm:w-auto bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] px-8 py-3 rounded-lg text-sm font-medium transition-colors shadow-sm text-center"
                                >
                                    {isFreeOperatingMode ? "Create an account" : "Start for Free"}
                                </Link>
                            )}

                            {/* Logged-in Free user CTA */}
                            {isLoggedIn && isFreeUser && purchasesEnabled && (
                                <Link
                                    href="/subscribe"
                                    className="w-full sm:w-auto bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] px-8 py-3 rounded-lg text-sm font-medium transition-colors shadow-sm text-center"
                                >
                                    Upgrade to Plus
                                </Link>
                            )}

                            {/* Logged-in Plus or Pro user CTA */}
                            {isLoggedIn && ((isPlusUser || isProUser) || (isFreeUser && !purchasesEnabled)) && (
                                <Link
                                    href="/dashboard"
                                    className="w-full sm:w-auto bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] px-8 py-3 rounded-lg text-sm font-medium transition-colors shadow-sm text-center"
                                >
                                    Open Dashboard
                                </Link>
                            )}

                            {/* Secondary CTA for all users */}
                            <Link
                                href="/tools"
                                className="w-full sm:w-auto border border-[var(--border)] bg-[var(--surface-card)] text-[var(--foreground)] hover:bg-[var(--surface-hover)] hover:border-[var(--muted)] px-8 py-3 rounded-lg text-sm font-medium transition-colors text-center shadow-sm"
                            >
                                Explore all tools
                            </Link>
                        </div>

                        {/* Logged in User Usage / Access Banner */}
                        {!isLoading && isLoggedIn && (
                            <div className="mt-8 w-full max-w-lg rounded-lg border border-[var(--border)] bg-[var(--surface-card)] p-3.5 text-xs text-[var(--muted)] flex items-center justify-between shadow-sm">
                                <div className="flex items-center gap-2">
                                    {isProUser || isPlusUser ? (
                                        <CheckCircle2 className="text-emerald-500" size={16} />
                                    ) : (
                                        <Zap className="text-[var(--accent)]" size={16} />
                                    )}
                                    <span>
                                        {isFreeOperatingMode
                                            ? "Cloud processing is currently free for everyone"
                                            : isBillingPolicyUnknown
                                                ? `${isProUser ? "Pro membership" : isPlusUser ? "Plus membership" : "Account"} · billing policy is currently unavailable`
                                                : isProUser || isPlusUser
                                                    ? content.authBannerProAccess || "Capacity: High-allowance unit allocation for intensive processing"
                                                    : content.authBannerFreeUsage || "Usage: 20 daily units • 8 per 3-hour window • 80 per month"}
                                    </span>
                                </div>
                                {isFreeUser && purchasesEnabled && (
                                    <Link
                                        href="/subscribe"
                                        className="font-mono text-[var(--accent-muted)] hover:underline flex items-center gap-1 font-semibold"
                                    >
                                        {content.authBannerFreeAction || "Upgrade"} <ArrowUpRight size={12} />
                                    </Link>
                                )}
                            </div>
                        )}
                    </section>

                    {/* Popular Workflows / "Engineered for Efficiency" */}
                    <section className="py-14 border-t border-[var(--border)]">
                        <div className="text-center mb-12">
                            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--foreground)]">
                                Engineered for Efficiency
                            </h2>
                            <p className="text-sm text-[var(--muted)] mt-2">
                                Powerful tools to manage your documents with ease.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                            {/* Card 1 */}
                            <Link
                                href="/merge-pdf"
                                className="group bg-[var(--surface-card)] border border-[var(--border)] rounded-lg p-6 hover:border-[var(--accent)]/40 hover:bg-[var(--surface-hover)] transition-all flex flex-col justify-between shadow-sm"
                            >
                                <div>
                                    <div className="w-10 h-10 rounded-md bg-[var(--surface-secondary)] border border-[var(--border)] flex items-center justify-center mb-4 group-hover:border-[var(--accent)]/30 group-hover:bg-[var(--accent-subtle)] transition-colors">
                                        <Layers className="text-[var(--accent)]" size={18} />
                                    </div>
                                    <h3 className="font-semibold text-base text-[var(--foreground)] mb-2 group-hover:text-[var(--accent)] transition-colors">
                                        Merge PDF
                                    </h3>
                                    <p className="text-xs text-[var(--muted)] leading-relaxed mb-6">
                                        Combine multiple PDF files into a single document with lossless precision.
                                    </p>
                                </div>
                                <div className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-[var(--accent-muted)] group-hover:text-[var(--foreground)] transition-colors">
                                    Open <ArrowRight size={12} className="transition-transform group-hover:translate-x-1" />
                                </div>
                            </Link>

                            {/* Card 2 */}
                            <Link
                                href="/edit-pdf"
                                className="group bg-[var(--surface-card)] border border-[var(--border)] rounded-lg p-6 hover:border-[var(--accent)]/40 hover:bg-[var(--surface-hover)] transition-all flex flex-col justify-between shadow-sm"
                            >
                                <div>
                                    <div className="w-10 h-10 rounded-md bg-[var(--surface-secondary)] border border-[var(--border)] flex items-center justify-center mb-4 group-hover:border-[var(--accent)]/30 group-hover:bg-[var(--accent-subtle)] transition-colors">
                                        <FileText className="text-[var(--accent)]" size={18} />
                                    </div>
                                    <h3 className="font-semibold text-base text-[var(--foreground)] mb-2 group-hover:text-[var(--accent)] transition-colors">
                                        PDF Editor
                                    </h3>
                                    <p className="text-xs text-[var(--muted)] leading-relaxed mb-6">
                                        Edit text, signatures, annotations, and elements. Edits are compiled on our servers.
                                    </p>
                                </div>
                                <div className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-[var(--accent-muted)] group-hover:text-[var(--foreground)] transition-colors">
                                    Open <ArrowRight size={12} className="transition-transform group-hover:translate-x-1" />
                                </div>
                            </Link>

                            {/* Card 3 */}
                            <Link
                                href="/pdf-to-word"
                                className="group bg-[var(--surface-card)] border border-[var(--border)] rounded-lg p-6 hover:border-[var(--accent)]/40 hover:bg-[var(--surface-hover)] transition-all flex flex-col justify-between shadow-sm"
                            >
                                <div>
                                    <div className="w-10 h-10 rounded-md bg-[var(--surface-secondary)] border border-[var(--border)] flex items-center justify-center mb-4 group-hover:border-[var(--accent)]/30 group-hover:bg-[var(--accent-subtle)] transition-colors">
                                        <Cpu className="text-[var(--accent)]" size={18} />
                                    </div>
                                    <h3 className="font-semibold text-base text-[var(--foreground)] mb-2 group-hover:text-[var(--accent)] transition-colors">
                                        PDF to Word
                                    </h3>
                                    <p className="text-xs text-[var(--muted)] leading-relaxed mb-6">
                                        Transform PDF documents into formatted, editable Word (.docx) files.
                                    </p>
                                </div>
                                <div className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-[var(--accent-muted)] group-hover:text-[var(--foreground)] transition-colors">
                                    Open <ArrowRight size={12} className="transition-transform group-hover:translate-x-1" />
                                </div>
                            </Link>
                        </div>
                    </section>

                    {/* Category navigation */}
                    <section className="py-14 border-t border-[var(--border)]">
                        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
                            <div>
                                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--foreground)]">
                                    All tools by category
                                </h2>
                                <p className="text-sm text-[var(--muted)] mt-1">
                                    Comprehensive suite of document utilities.
                                </p>
                            </div>
                            <Link
                                href="/tools"
                                className="text-xs font-mono text-[var(--accent-muted)] hover:text-[var(--foreground)] flex items-center gap-1.5 transition-colors self-start sm:self-auto font-semibold"
                            >
                                Browse all {resolvedToolCount} tools <ArrowRight size={13} />
                            </Link>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            {HOME_CATEGORIES.map((category) => {
                                const CategoryIcon = category.icon;
                                const count = toolsList.filter((tool) => tool.category === category.slug).length;
                                return (
                                    <div
                                        key={category.slug}
                                        className="bg-[var(--surface-card)] border border-[var(--border)] rounded-lg p-5 hover:border-[var(--accent)]/30 transition-colors shadow-sm"
                                    >
                                        <div className="flex items-center gap-2 mb-3.5 pb-2 border-b border-[var(--border-subtle)]">
                                            <CategoryIcon size={16} className="text-[var(--accent)]" />
                                            <Link
                                                href={`/tools?category=${category.slug}`}
                                                className="font-semibold text-sm text-[var(--foreground)] hover:text-[var(--accent)] transition-colors"
                                            >
                                                {category.label}
                                            </Link>
                                            {count > 0 && (
                                                <span className="ml-auto font-mono text-[10px] text-[var(--muted-foreground)]">{count}</span>
                                            )}
                                        </div>
                                        <ul className="space-y-2 text-xs text-[var(--muted)]">
                                            {category.links.map((link) => (
                                                <li key={link.href}>
                                                    <Link href={link.href} prefetch={false} className="hover:text-[var(--foreground)] transition-colors">
                                                        {link.title}
                                                    </Link>
                                                </li>
                                            ))}
                                        </ul>
                                        <Link
                                            href={`/tools?category=${category.slug}`}
                                            className="mt-4 inline-flex items-center gap-1 font-mono text-[11px] text-[var(--accent-muted)] hover:text-[var(--foreground)] transition-colors"
                                        >
                                            All {category.label.toLowerCase()} tools <ArrowRight size={11} />
                                        </Link>
                                    </div>
                                );
                            })}
                        </div>
                    </section>

                    {/* Advanced Ecosystem: PDF Studio & Repository Analyzer */}
                    <section className="py-16 border-t border-[var(--border)]">
                        <div className="text-center mb-12">
                            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--foreground)]">
                                Advanced Ecosystem
                            </h2>
                            <p className="text-sm text-[var(--muted)] mt-2">
                                Workspaces for complete document management and repository analysis.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* Studio Card */}
                            <div className="bg-[var(--surface-card)] border border-[var(--border)] rounded-xl p-7 hover:border-[var(--accent)]/40 transition-colors group flex flex-col justify-between shadow-sm">
                                <div>
                                    <div className="flex justify-between items-start mb-5">
                                        <div className="h-10 w-10 rounded-lg bg-[var(--surface-secondary)] border border-[var(--border)] flex items-center justify-center">
                                            <Wand2 className="text-[var(--accent)]" size={20} />
                                        </div>
                                        <span className="bg-[var(--surface-secondary)] text-[var(--muted)] border border-[var(--border)] font-mono text-[10px] uppercase px-2.5 py-1 rounded">
                                            WORKSPACE
                                        </span>
                                    </div>
                                    <h3 className="text-lg font-bold text-[var(--foreground)] mb-2">
                                        PDF Studio
                                    </h3>
                                    <p className="text-xs text-[var(--muted)] leading-relaxed mb-6">
                                        An advanced interactive environment for complete PDF editing, multi-layer annotation, and document manipulation.
                                    </p>
                                </div>
                                <div className="space-y-4">
                                    <div className="border-t border-[var(--border-subtle)] pt-3 text-[11px] text-[var(--muted-foreground)]">
                                        Edit, organize and export in one workspace.
                                    </div>
                                    <Link
                                        href="/studio-v2"
                                        className="inline-flex items-center gap-2 bg-[var(--surface-secondary)] text-[var(--foreground)] border border-[var(--border)] px-4 py-2 rounded-lg text-xs font-medium hover:bg-[var(--surface-hover)] transition-colors"
                                    >
                                        Launch Studio <ExternalLink size={13} />
                                    </Link>
                                </div>
                            </div>

                            {/* Analyzer Card */}
                            <div className="bg-[var(--surface-card)] border border-[var(--border)] rounded-xl p-7 hover:border-[var(--accent)]/40 transition-colors group flex flex-col justify-between shadow-sm">
                                <div>
                                    <div className="flex justify-between items-start mb-5">
                                        <div className="h-10 w-10 rounded-lg bg-[var(--surface-secondary)] border border-[var(--border)] flex items-center justify-center">
                                            <Code className="text-[var(--accent)]" size={20} />
                                        </div>
                                        <span className="bg-[var(--accent)] text-white font-mono text-[10px] uppercase px-2.5 py-1 rounded font-bold">
                                            NEW
                                        </span>
                                    </div>
                                    <h3 className="text-lg font-bold text-[var(--foreground)] mb-2">
                                        Repository Analyzer
                                    </h3>
                                    <p className="text-xs text-[var(--muted)] leading-relaxed mb-6">
                                        Analyze software repositories and generate architectural diagrams, project documentation, and compile direct to PDF.
                                    </p>
                                </div>
                                <div className="space-y-4">
                                    <div className="border-t border-[var(--border-subtle)] pt-3 text-[11px] text-[var(--muted-foreground)]">
                                        Turn a code repository into an architecture report.
                                    </div>
                                    <Link
                                        href="/repository-analyzer"
                                        className="inline-flex items-center gap-2 bg-[var(--surface-secondary)] text-[var(--foreground)] border border-[var(--border)] px-4 py-2 rounded-lg text-xs font-medium hover:bg-[var(--surface-hover)] transition-colors"
                                    >
                                        Analyze Repo <ExternalLink size={13} />
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* File handling and workflow-specific retention */}
                    <section className="py-16 border-t border-[var(--border)]">
                        <div className="bg-[var(--surface-card)] border border-[var(--border)] rounded-xl p-6 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-8 shadow-sm">
                            <div className="md:w-1/2 space-y-4">
                                <div className="inline-flex items-center gap-2">
                                    <Shield className="text-rose-500" size={16} />
                                    <span className="font-mono text-xs uppercase tracking-wider text-rose-500 font-semibold">
                                        File Handling
                                    </span>
                                </div>
                                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--foreground)]">
                                    Processing and File Retention.
                                </h2>
                                <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
                                    {FILE_RETENTION_COPY.summary}
                                </p>
                                <div>
                                    <Link
                                        href="/security"
                                        className="text-xs font-mono text-[var(--foreground)] border-b border-[var(--foreground)] hover:text-[var(--accent)] hover:border-[var(--accent)] transition-colors pb-0.5"
                                    >
                                        Read File Handling Details →
                                    </Link>
                                </div>
                            </div>

                            {/* Terminal Mockup */}
                            <div className="md:w-1/2 w-full bg-[var(--terminal-bg)] text-[var(--terminal-foreground)] border border-[var(--terminal-border)] rounded-lg p-5 font-mono text-xs leading-relaxed shadow-inner">
                                <div className="flex items-center gap-2 mb-3 pb-2 border-b border-[var(--terminal-border)] text-[11px] text-[var(--muted-foreground)]">
                                    <div className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
                                    <div className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
                                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
                                    <span className="ml-2">Studio file lifecycle (illustration)</span>
                                </div>
                                <div className="space-y-1">
                                    <div>1. Process the requested document</div>
                                    <div>2. Keep active session and export files</div>
                                    <div>3. Expire access according to the workflow</div>
                                    <div>4. Handle cleanup separately; retry when needed</div>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Pricing comparisons are only displayed in normal mode. */}
                    {billingPolicy?.mode === "normal" && (
                    <section className="py-16 border-t border-[var(--border)]">
                        <div className="text-center mb-12">
                            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--foreground)]">
                                {isFreeOperatingMode ? "Processing is currently free for everyone." : isBillingPolicyUnknown ? "Explore Platen PDF" : "Built for everyone. Scaled for power users."}
                            </h2>
                            <p className="text-sm text-[var(--muted)] mt-2">
                                {isFreeOperatingMode
                                    ? "Membership and billing records remain separate. Technical and safety limits still apply."
                                    : isBillingPolicyUnknown
                                        ? "Processing allowance details are unavailable until billing policy is confirmed."
                                        : "Transparent computing tiers for your daily document workflows."}
                            </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
                            {/* Free */}
                            <div className="bg-[var(--surface-card)] border border-[var(--border)] rounded-xl p-7 flex flex-col justify-between shadow-sm">
                                <div>
                                    <h3 className="text-base font-bold text-[var(--foreground)] mb-1">
                                        Free Plan Included
                                    </h3>
                                    <p className="text-xs text-[var(--muted)] mb-6">
                                        {isFreeOperatingMode
                                            ? `Access all ${resolvedToolCount}+ PDF tools and Studio workspace. Cloud processing is currently free for everyone.`
                                            : isBillingPolicyUnknown
                                                ? `Access all ${resolvedToolCount}+ PDF tools and Studio workspace. Processing allowance details are unavailable until policy is confirmed.`
                                                : `Access all ${resolvedToolCount}+ PDF tools and Studio workspace with a daily processing allowance at zero cost.`}
                                    </p>
                                    <ul className="space-y-3 text-xs text-[var(--muted)] mb-8">
                                        <li className="flex items-center gap-2.5">
                                            <Check size={14} className="text-[var(--foreground)]" /> Access to all {resolvedToolCount}+ PDF tools & Studio
                                        </li>
                                        {isFreeOperatingMode ? (
                                            <li className="flex items-center gap-2.5">
                                                <Check size={14} className="text-[var(--foreground)]" /> Technical file and safety limits still apply
                                            </li>
                                        ) : isBillingPolicyUnknown ? (
                                            <li className="flex items-center gap-2.5" role="status">
                                                Processing limits are unavailable until policy is confirmed
                                            </li>
                                        ) : (
                                            <>
                                                <li className="flex items-center gap-2.5">
                                                    <Check size={14} className="text-[var(--foreground)]" /> 20 processing units per day allowance
                                                </li>
                                                <li className="flex items-center gap-2.5">
                                                    <Check size={14} className="text-[var(--foreground)]" /> 8 units / 3-hour window • 80 units / month
                                                </li>
                                            </>
                                        )}
                                    </ul>
                                </div>
                                <Link
                                    href="/tools"
                                    className="block w-full text-center border border-[var(--border)] bg-[var(--surface-secondary)] text-[var(--foreground)] py-2.5 rounded-lg text-xs font-medium hover:bg-[var(--surface-hover)] transition-colors"
                                >
                                    {!isLoggedIn || isGuest ? "Start Free" : "Explore Baseline Tools"}
                                </Link>
                            </div>

                            {/* Pro */}
                            <div className="bg-[var(--surface-card)] border-2 border-[var(--accent)] rounded-xl p-7 relative flex flex-col justify-between shadow-lg">
                                <div className="absolute top-0 right-0 bg-[var(--accent)] text-white font-mono text-[10px] uppercase tracking-wider px-3 py-1 rounded-bl-lg rounded-tr-lg font-bold">
                                    {isFreeOperatingMode ? "PRO SUBSCRIPTION" : isBillingPolicyUnknown ? "PLAN DETAILS" : "HIGH CAPACITY"}
                                </div>
                                <div>
                                    <h3 className="text-base font-bold text-[var(--foreground)] mb-1 flex items-center gap-2">
                                        {isFreeOperatingMode ? "Pro subscription" : isBillingPolicyUnknown ? "Pro plan" : "Pro High-Capacity"}
                                        {!isFreeOperatingMode && !isBillingPolicyUnknown && <Zap size={15} className="text-[var(--accent)] fill-[var(--accent)]" />}
                                    </h3>
                                    <p className="text-xs text-[var(--muted)] mb-6">
                                        {isFreeOperatingMode
                                            ? "Existing Pro subscriptions remain active and manageable. Processing is currently free for everyone."
                                            : isBillingPolicyUnknown
                                                ? "Pro membership details remain separate from the current processing policy."
                                                : "Maximum unit allowance for high-volume document workflows, multi-page batch conversions, and heavy OCR."}
                                    </p>
                                    <ul className="space-y-3 text-xs text-[var(--muted)] mb-8">
                                        {isFreeOperatingMode ? (
                                            <>
                                                <li className="flex items-center gap-2.5">
                                                    <Check size={14} className="text-[var(--accent)]" /> Processing-unit billing limits are not enforced
                                                </li>
                                                <li className="flex items-center gap-2.5">
                                                    <Check size={14} className="text-[var(--accent)]" /> Technical and safety limits still apply
                                                </li>
                                            </>
                                        ) : isBillingPolicyUnknown ? (
                                            <li className="flex items-center gap-2.5" role="status">
                                                Current processing limits are unavailable until policy is confirmed
                                            </li>
                                        ) : (
                                            <>
                                                <li className="flex items-center gap-2.5">
                                                    <Check size={14} className="text-[var(--accent)]" /> 400 processing units per day allowance
                                                </li>
                                                <li className="flex items-center gap-2.5">
                                                    <Check size={14} className="text-[var(--accent)]" /> 150 units / 3-hour window • 2,000 units / month
                                                </li>
                                                <li className="flex items-center gap-2.5">
                                                    <Check size={14} className="text-[var(--accent)]" /> Extended page duplication batch limits
                                                </li>
                                            </>
                                        )}
                                    </ul>
                                </div>
                                {isProUser ? (
                                    <Link href="/dashboard" className="block w-full text-center bg-[var(--accent)] text-white py-2.5 rounded-lg text-xs font-medium hover:bg-[var(--accent-hover)] transition-colors shadow-sm">
                                        Current Plan (Dashboard)
                                    </Link>
                                ) : purchasesEnabled ? (
                                    <Link href="/subscribe" className="block w-full text-center bg-[var(--accent)] text-white py-2.5 rounded-lg text-xs font-medium hover:bg-[var(--accent-hover)] transition-colors shadow-sm">
                                        Upgrade Anytime
                                    </Link>
                                ) : (
                                    <p role="status" className="text-center text-xs text-[var(--muted)]">
                                        {isFreeOperatingMode ? "Processing is currently free for everyone." : "Purchase availability is being checked."}
                                    </p>
                                )}
                            </div>
                        </div>
                    </section>

                    )}
                </div>
            </main>
        </div>
    );
}
