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
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, ToolCardShell } from "@/components/ui/Card";
import { CATEGORY_ICON_CLASS, categoryIconClass } from "@/components/ui/categoryStyle";
import { getToolCode, TOOL_CATEGORY_LABEL } from "@/lib/toolCodes";
import { buildHomeStats, countCategories } from "@/lib/homeStats";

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

/** The three featured tools. Titles and descriptions are the existing home copy; code and category come from the catalog. */
const FEATURED_TOOLS = [
    { href: "/merge-pdf", icon: Layers, title: "Merge PDF", description: "Combine multiple PDF files into a single document with lossless precision." },
    { href: "/edit-pdf", icon: FileText, title: "PDF Editor", description: "Edit text, signatures, annotations, and elements. Edits are compiled on our servers." },
    { href: "/pdf-to-word", icon: Cpu, title: "PDF to Word", description: "Transform PDF documents into formatted, editable Word (.docx) files." },
] as const;

const SECTION = "border-t border-[var(--outline)] py-14";
const H2 = "font-display text-[32px] font-medium leading-[38px] tracking-[-0.5px] text-[var(--foreground)]";
const MONO_LINK = "font-mono text-[13px] font-medium uppercase leading-[18px] tracking-[0.4px] text-[var(--primary)] transition-colors duration-[var(--duration-stamp)] hover:text-[var(--foreground)]";
const MONO_SM = "font-mono text-[11px] font-medium uppercase leading-[15px] tracking-[0.8px]";

/** Halftone dot accent for the hero corner (spec §4: 256px, cell 10, dot r 1.2, 15% muted). Decorative. */
function Halftone() {
    return (
        <svg aria-hidden="true" width="256" height="256" className="pointer-events-none absolute right-0 top-0 text-[var(--muted)] opacity-15">
            <defs>
                <pattern id="home-halftone" width="10" height="10" patternUnits="userSpaceOnUse">
                    <circle cx="5" cy="5" r="1.2" fill="currentColor" />
                </pattern>
            </defs>
            <rect width="256" height="256" fill="url(#home-halftone)" />
        </svg>
    );
}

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

    // Ledger stats: tool and category counts from the catalog, "$0 cloud processing" only in free mode. No global per-sheet limit
    // exists in config, so none is passed and that stat is omitted (see lib/homeStats.ts).
    const stats = buildHomeStats({
        toolCount: resolvedToolCount,
        categoryCount: countCategories(toolsList) || HOME_CATEGORIES.length,
        billingMode: billingPolicy?.mode,
    });
    const categoryOfHref = (href: string) => toolsList.find((tool) => tool.href === href)?.category;

    useEffect(() => {
        fetchJson("/site-content/home")
            .then((data: any) => {
                if (data && typeof data === "object" && !("error" in data)) {
                    setContent((prev) => ({...prev, ...data}));
                }
            })
            .catch((err) => console.error("Error loading home settings:", err));
    }, []);

    const heroBadgeText = !isLoading && isLoggedIn
        ? isProUser
            ? content.heroBadgePro || "PRO PLAN"
            : isPlusUser
                ? content.heroBadgePlus || "PLUS PLAN"
                : content.heroBadgeFree || "FREE PLAN"
        : content.heroBadgeGuest || "PDF TOOLS";

    return (
        <div className="flex h-full min-h-0 w-full flex-col bg-[var(--background)] text-[var(--foreground)] transition-colors">
            <main className="relative min-h-screen overflow-hidden pb-24">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    {/* Hero Section */}
                    <section className="relative mt-8 overflow-hidden border border-[var(--outline)] bg-[var(--surface)] px-6 py-14 text-center sm:mt-14 sm:px-14 sm:py-16">
                        <Halftone />

                        <div className="relative mx-auto flex max-w-3xl flex-col items-center">
                            {/* FREE stamp only in free billing mode; otherwise a neutral badge with no price claim. */}
                            <div className="mb-8">
                                {isFreeOperatingMode ? (
                                    <Badge variant="stamp" tone="primary" data-free-stamp>Free</Badge>
                                ) : (
                                    <Badge variant="neutral" data-hero-badge>{heroBadgeText}</Badge>
                                )}
                            </div>

                            {/* Hero Headline */}
                            <h1 className="font-display text-[32px] font-medium leading-9 tracking-[-0.5px] text-[var(--foreground)] [text-wrap:balance] md:text-[64px] md:leading-[68px] md:tracking-[-1.5px]">
                                {!isLoading && isLoggedIn && content.heroWelcomeBack ? (
                                    <>
                                        {content.heroWelcomeBack},{" "}
                                        <span className="text-[var(--primary)]">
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
                                        <span className="text-[var(--primary)]">everyone.</span>
                                    </>
                                )}
                            </h1>

                            {/* Hero Subtitle */}
                            <p className="mt-6 max-w-2xl text-[15px] leading-[22px] text-[var(--muted)] [text-wrap:pretty] sm:text-[17px] sm:leading-[26px]">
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
                            <div className="mt-10 flex w-full flex-col items-center gap-4 sm:w-auto sm:flex-row">
                                {/* Guest CTA */}
                                {(!isLoggedIn || isGuest) && (
                                    <Button href="/register" size="lg" className="w-full sm:w-auto">
                                        {isFreeOperatingMode ? "Create an account" : "Start for Free"}
                                    </Button>
                                )}

                                {/* Logged-in Free user CTA */}
                                {isLoggedIn && isFreeUser && purchasesEnabled && (
                                    <Button href="/subscribe" size="lg" className="w-full sm:w-auto">
                                        Upgrade to Plus
                                    </Button>
                                )}

                                {/* Logged-in Plus or Pro user CTA */}
                                {isLoggedIn && ((isPlusUser || isProUser) || (isFreeUser && !purchasesEnabled)) && (
                                    <Button href="/dashboard" size="lg" className="w-full sm:w-auto">
                                        Open Dashboard
                                    </Button>
                                )}

                                {/* Secondary CTA for all users */}
                                <Button href="/tools" variant="secondary" size="lg" className="w-full sm:w-auto">
                                    Explore all tools
                                </Button>
                            </div>

                            {/* Logged in User Usage / Access Banner */}
                            {!isLoading && isLoggedIn && (
                                <Card className="mt-8 flex w-full max-w-lg items-center justify-between gap-3 p-3.5 text-left text-[13px] leading-[19px] text-[var(--muted)]">
                                    <div className="flex items-center gap-2">
                                        {isProUser || isPlusUser ? (
                                            <CheckCircle2 aria-hidden="true" className="shrink-0 text-[var(--success)]" size={16} />
                                        ) : (
                                            <Zap aria-hidden="true" className="shrink-0 text-[var(--primary)]" size={16} />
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
                                            className={`${MONO_LINK} flex shrink-0 items-center gap-1`}
                                        >
                                            {content.authBannerFreeAction || "Upgrade"} <ArrowUpRight aria-hidden="true" size={12} />
                                        </Link>
                                    )}
                                </Card>
                            )}
                        </div>
                    </section>

                    {/* Ledger stats: every number is live (see lib/homeStats.ts) */}
                    <dl
                        data-home-stats
                        className={`mt-8 grid grid-cols-2 divide-x divide-[var(--outline)] border-y border-[var(--outline)] ${stats.length >= 4 ? "md:grid-cols-4" : stats.length === 3 ? "md:grid-cols-3" : ""}`}
                    >
                        {stats.map((stat) => (
                            <div key={stat.id} data-stat={stat.id} className="flex flex-col-reverse px-4 py-6 text-center">
                                <dt className={`mt-1 ${MONO_SM} text-[var(--muted)]`}>{stat.label}</dt>
                                <dd
                                    className={`font-display text-[44px] font-medium leading-[48px] tracking-[-0.75px] tabular-nums ${
                                        stat.tone === "primary" ? "text-[var(--primary)]" : stat.tone === "secondary" ? "text-[var(--secondary)]" : "text-[var(--foreground)]"
                                    }`}
                                >
                                    {stat.value}
                                </dd>
                            </div>
                        ))}
                    </dl>

                    {/* Popular Workflows / "Engineered for Efficiency" */}
                    <section className={SECTION}>
                        <div className="mb-8 flex flex-col gap-2 border-b border-[var(--outline)] pb-4 sm:flex-row sm:items-end sm:justify-between">
                            <div>
                                <h2 className={H2}>
                                    Engineered for Efficiency
                                </h2>
                                <p className="mt-1 text-[13px] leading-[19px] text-[var(--muted)]">
                                    Powerful tools to manage your documents with ease.
                                </p>
                            </div>
                            <Link href="/tools" className={MONO_LINK}>
                                View all {resolvedToolCount} →
                            </Link>
                        </div>

                        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                            {FEATURED_TOOLS.map((tool) => {
                                const category = categoryOfHref(tool.href);
                                const Icon = tool.icon;
                                return (
                                    <ToolCardShell
                                        key={tool.href}
                                        href={tool.href}
                                        code={getToolCode(tool.href)}
                                        icon={<Icon size={22} className={categoryIconClass(category)} />}
                                        title={tool.title}
                                        description={tool.description}
                                        category={category ? TOOL_CATEGORY_LABEL[category] : undefined}
                                    />
                                );
                            })}
                        </div>
                    </section>

                    {/* Category navigation */}
                    <section className={SECTION}>
                        <div className="mb-8 flex flex-col justify-between gap-4 border-b border-[var(--outline)] pb-4 sm:flex-row sm:items-end">
                            <div>
                                <h2 className={H2}>
                                    All tools by category
                                </h2>
                                <p className="mt-1 text-[13px] leading-[19px] text-[var(--muted)]">
                                    Comprehensive suite of document utilities.
                                </p>
                            </div>
                            <Link
                                href="/tools"
                                className={`${MONO_LINK} flex items-center gap-1.5 self-start sm:self-auto`}
                            >
                                Browse all {resolvedToolCount} tools <ArrowRight aria-hidden="true" size={13} />
                            </Link>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            {HOME_CATEGORIES.map((category) => {
                                const CategoryIcon = category.icon;
                                const count = toolsList.filter((tool) => tool.category === category.slug).length;
                                return (
                                    <Card
                                        key={category.slug}
                                        interactive
                                        className="p-5"
                                    >
                                        <div className="mb-3.5 flex items-center gap-2 border-b border-[var(--outline)] pb-2">
                                            <CategoryIcon size={16} aria-hidden="true" className={CATEGORY_ICON_CLASS[category.slug]} />
                                            <Link
                                                href={`/tools?category=${category.slug}`}
                                                className="text-[14px] font-semibold leading-[18px] tracking-[0.2px] text-[var(--foreground)] transition-colors hover:text-[var(--primary)]"
                                            >
                                                {category.label}
                                            </Link>
                                            {count > 0 && (
                                                <span className={`ml-auto ${MONO_SM} tabular-nums text-[var(--muted)]`}>{count}</span>
                                            )}
                                        </div>
                                        <ul className="space-y-2 text-[13px] leading-[19px] text-[var(--muted)]">
                                            {category.links.map((link) => (
                                                <li key={link.href}>
                                                    <Link href={link.href} prefetch={false} className="transition-colors hover:text-[var(--foreground)] hover:underline">
                                                        {link.title}
                                                    </Link>
                                                </li>
                                            ))}
                                        </ul>
                                        <Link
                                            href={`/tools?category=${category.slug}`}
                                            className={`mt-4 inline-flex items-center gap-1 ${MONO_SM} text-[var(--primary)] transition-colors hover:text-[var(--foreground)]`}
                                        >
                                            All {category.label.toLowerCase()} tools <ArrowRight aria-hidden="true" size={11} />
                                        </Link>
                                    </Card>
                                );
                            })}
                        </div>
                    </section>

                    {/* Advanced Ecosystem: PDF Studio & Repository Analyzer */}
                    <section className={SECTION}>
                        <div className="mb-8 border-b border-[var(--outline)] pb-4">
                            <h2 className={H2}>
                                Advanced Ecosystem
                            </h2>
                            <p className="mt-1 text-[13px] leading-[19px] text-[var(--muted)]">
                                Workspaces for complete document management and repository analysis.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                            {/* Studio Card */}
                            <Card interactive className="flex flex-col justify-between p-7">
                                <div>
                                    <div className="mb-5 flex items-start justify-between">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--container)]">
                                            <Wand2 className={CATEGORY_ICON_CLASS.studio} size={20} aria-hidden="true" />
                                        </div>
                                        <Badge variant="neutral">WORKSPACE</Badge>
                                    </div>
                                    <h3 className="mb-2 font-display text-[22px] font-medium leading-7 tracking-[-0.25px] text-[var(--foreground)]">
                                        PDF Studio
                                    </h3>
                                    <p className="mb-6 text-[13px] leading-[19px] text-[var(--muted)]">
                                        An advanced interactive environment for complete PDF editing, multi-layer annotation, and document manipulation.
                                    </p>
                                </div>
                                <div className="space-y-4">
                                    <div className="border-t border-[var(--outline)] pt-3 text-[13px] leading-[19px] text-[var(--muted)]">
                                        Edit, organize and export in one workspace.
                                    </div>
                                    <Button href="/studio-v2" variant="secondary" size="sm" iconRight={<ExternalLink size={13} aria-hidden="true" />}>
                                        Launch Studio
                                    </Button>
                                </div>
                            </Card>

                            {/* Analyzer Card */}
                            <Card interactive className="flex flex-col justify-between p-7">
                                <div>
                                    <div className="mb-5 flex items-start justify-between">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--container)]">
                                            <Code className={CATEGORY_ICON_CLASS.studio} size={20} aria-hidden="true" />
                                        </div>
                                        <Badge variant="accent">NEW</Badge>
                                    </div>
                                    <h3 className="mb-2 font-display text-[22px] font-medium leading-7 tracking-[-0.25px] text-[var(--foreground)]">
                                        Repository Analyzer
                                    </h3>
                                    <p className="mb-6 text-[13px] leading-[19px] text-[var(--muted)]">
                                        Analyze software repositories and generate architectural diagrams, project documentation, and compile direct to PDF.
                                    </p>
                                </div>
                                <div className="space-y-4">
                                    <div className="border-t border-[var(--outline)] pt-3 text-[13px] leading-[19px] text-[var(--muted)]">
                                        Turn a code repository into an architecture report.
                                    </div>
                                    <Button href="/repository-analyzer" variant="secondary" size="sm" iconRight={<ExternalLink size={13} aria-hidden="true" />}>
                                        Analyze Repo
                                    </Button>
                                </div>
                            </Card>
                        </div>
                    </section>

                    {/* File handling and workflow-specific retention */}
                    <section className={SECTION}>
                        <Card className="flex flex-col items-center justify-between gap-8 p-6 sm:p-10 md:flex-row">
                            <div className="space-y-4 md:w-1/2">
                                <div className="inline-flex items-center gap-2">
                                    <Shield className="text-[var(--primary)]" size={16} aria-hidden="true" />
                                    <span className={`${MONO_SM} text-[var(--primary)]`}>
                                        File Handling
                                    </span>
                                </div>
                                <h2 className={H2}>
                                    Processing and File Retention.
                                </h2>
                                <p className="text-[13px] leading-[19px] text-[var(--muted)] sm:text-[15px] sm:leading-[22px]">
                                    {FILE_RETENTION_COPY.summary}
                                </p>
                                <div>
                                    <Link
                                        href="/security"
                                        className="border-b border-[var(--foreground)] pb-0.5 font-mono text-[13px] leading-[18px] text-[var(--foreground)] transition-colors hover:text-[var(--primary)] hover:border-[var(--primary)]"
                                    >
                                        Read File Handling Details →
                                    </Link>
                                </div>
                            </div>

                            {/* Terminal Mockup */}
                            <div className="w-full rounded-[var(--radius-press)] border border-[var(--terminal-border)] bg-[var(--terminal-bg)] p-5 font-mono text-xs leading-relaxed text-[var(--terminal-foreground)] md:w-1/2">
                                <div className="mb-3 flex items-center gap-2 border-b border-[var(--terminal-border)] pb-2 text-[11px] text-[color:var(--terminal-foreground)]/70">
                                    <div className="h-2.5 w-2.5 rounded-full bg-[var(--terminal-foreground)]/30" />
                                    <div className="h-2.5 w-2.5 rounded-full bg-[var(--terminal-foreground)]/30" />
                                    <div className="h-2.5 w-2.5 rounded-full bg-[var(--terminal-foreground)]/30" />
                                    <span className="ml-2">Studio file lifecycle (illustration)</span>
                                </div>
                                <div className="space-y-1">
                                    <div>1. Process the requested document</div>
                                    <div>2. Keep active session and export files</div>
                                    <div>3. Expire access according to the workflow</div>
                                    <div>4. Handle cleanup separately; retry when needed</div>
                                </div>
                            </div>
                        </Card>
                    </section>

                    {/* Pricing comparisons are only displayed in normal mode. */}
                    {billingPolicy?.mode === "normal" && (
                    <section className={SECTION}>
                        <div className="mb-8 border-b border-[var(--outline)] pb-4 text-center">
                            <h2 className={H2}>
                                {isFreeOperatingMode ? "Processing is currently free for everyone." : isBillingPolicyUnknown ? "Explore Platen PDF" : "Built for everyone. Scaled for power users."}
                            </h2>
                            <p className="mt-1 text-[13px] leading-[19px] text-[var(--muted)]">
                                {isFreeOperatingMode
                                    ? "Membership and billing records remain separate. Technical and safety limits still apply."
                                    : isBillingPolicyUnknown
                                        ? "Processing allowance details are unavailable until billing policy is confirmed."
                                        : "Transparent computing tiers for your daily document workflows."}
                            </p>
                        </div>

                        <div className="mx-auto grid max-w-4xl grid-cols-1 gap-6 md:grid-cols-2">
                            {/* Free */}
                            <Card className="flex flex-col justify-between p-7">
                                <div>
                                    <h3 className="mb-1 text-[15px] font-semibold leading-[22px] text-[var(--foreground)]">
                                        Free Plan Included
                                    </h3>
                                    <p className="mb-6 text-[13px] leading-[19px] text-[var(--muted)]">
                                        {isFreeOperatingMode
                                            ? `Access all ${resolvedToolCount}+ PDF tools and Studio workspace. Cloud processing is currently free for everyone.`
                                            : isBillingPolicyUnknown
                                                ? `Access all ${resolvedToolCount}+ PDF tools and Studio workspace. Processing allowance details are unavailable until policy is confirmed.`
                                                : `Access all ${resolvedToolCount}+ PDF tools and Studio workspace with a daily processing allowance at zero cost.`}
                                    </p>
                                    <ul className="mb-8 space-y-3 text-[13px] leading-[19px] text-[var(--muted)]">
                                        <li className="flex items-center gap-2.5">
                                            <Check size={14} aria-hidden="true" className="text-[var(--foreground)]" /> Access to all {resolvedToolCount}+ PDF tools & Studio
                                        </li>
                                        {isFreeOperatingMode ? (
                                            <li className="flex items-center gap-2.5">
                                                <Check size={14} aria-hidden="true" className="text-[var(--foreground)]" /> Technical file and safety limits still apply
                                            </li>
                                        ) : isBillingPolicyUnknown ? (
                                            <li className="flex items-center gap-2.5" role="status">
                                                Processing limits are unavailable until policy is confirmed
                                            </li>
                                        ) : (
                                            <>
                                                <li className="flex items-center gap-2.5">
                                                    <Check size={14} aria-hidden="true" className="text-[var(--foreground)]" /> 20 processing units per day allowance
                                                </li>
                                                <li className="flex items-center gap-2.5">
                                                    <Check size={14} aria-hidden="true" className="text-[var(--foreground)]" /> 8 units / 3-hour window • 80 units / month
                                                </li>
                                            </>
                                        )}
                                    </ul>
                                </div>
                                <Button href="/tools" variant="secondary" className="w-full">
                                    {!isLoggedIn || isGuest ? "Start Free" : "Explore Baseline Tools"}
                                </Button>
                            </Card>

                            {/* Pro */}
                            <Card className="relative flex flex-col justify-between border-[var(--ink)] p-7 [box-shadow:var(--shadow-stamp)]">
                                <Badge variant="accent" className="absolute right-4 top-4">
                                    {isFreeOperatingMode ? "PRO SUBSCRIPTION" : isBillingPolicyUnknown ? "PLAN DETAILS" : "HIGH CAPACITY"}
                                </Badge>
                                <div>
                                    <h3 className="mb-1 flex items-center gap-2 pt-6 text-[15px] font-semibold leading-[22px] text-[var(--foreground)]">
                                        {isFreeOperatingMode ? "Pro subscription" : isBillingPolicyUnknown ? "Pro plan" : "Pro High-Capacity"}
                                        {!isFreeOperatingMode && !isBillingPolicyUnknown && <Zap size={15} aria-hidden="true" className="fill-[var(--primary)] text-[var(--primary)]" />}
                                    </h3>
                                    <p className="mb-6 text-[13px] leading-[19px] text-[var(--muted)]">
                                        {isFreeOperatingMode
                                            ? "Existing Pro subscriptions remain active and manageable. Processing is currently free for everyone."
                                            : isBillingPolicyUnknown
                                                ? "Pro membership details remain separate from the current processing policy."
                                                : "Maximum unit allowance for high-volume document workflows, multi-page batch conversions, and heavy OCR."}
                                    </p>
                                    <ul className="mb-8 space-y-3 text-[13px] leading-[19px] text-[var(--muted)]">
                                        {isFreeOperatingMode ? (
                                            <>
                                                <li className="flex items-center gap-2.5">
                                                    <Check size={14} aria-hidden="true" className="text-[var(--primary)]" /> Processing-unit billing limits are not enforced
                                                </li>
                                                <li className="flex items-center gap-2.5">
                                                    <Check size={14} aria-hidden="true" className="text-[var(--primary)]" /> Technical and safety limits still apply
                                                </li>
                                            </>
                                        ) : isBillingPolicyUnknown ? (
                                            <li className="flex items-center gap-2.5" role="status">
                                                Current processing limits are unavailable until policy is confirmed
                                            </li>
                                        ) : (
                                            <>
                                                <li className="flex items-center gap-2.5">
                                                    <Check size={14} aria-hidden="true" className="text-[var(--primary)]" /> 400 processing units per day allowance
                                                </li>
                                                <li className="flex items-center gap-2.5">
                                                    <Check size={14} aria-hidden="true" className="text-[var(--primary)]" /> 150 units / 3-hour window • 2,000 units / month
                                                </li>
                                                <li className="flex items-center gap-2.5">
                                                    <Check size={14} aria-hidden="true" className="text-[var(--primary)]" /> Extended page duplication batch limits
                                                </li>
                                            </>
                                        )}
                                    </ul>
                                </div>
                                {isProUser ? (
                                    <Button href="/dashboard" className="w-full">
                                        Current Plan (Dashboard)
                                    </Button>
                                ) : purchasesEnabled ? (
                                    <Button href="/subscribe" className="w-full">
                                        Upgrade Anytime
                                    </Button>
                                ) : (
                                    <p role="status" className="text-center text-[13px] leading-[19px] text-[var(--muted)]">
                                        {isFreeOperatingMode ? "Processing is currently free for everyone." : "Purchase availability is being checked."}
                                    </p>
                                )}
                            </Card>
                        </div>
                    </section>

                    )}
                </div>
            </main>
        </div>
    );
}
