"use client";
import { buttonClassName } from "@/components/ui/Button";

import { FILE_RETENTION_COPY } from "@/lib/fileRetentionCopy";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
    ShieldCheck,
    Rocket,
    Flame,
    Mail,
    ArrowRight,
} from "lucide-react";
import { fetchJson } from "@/lib/api";
import { useTools } from "@/context/ToolContext";
import {
    resolveAboutHighlightTitle,
    resolveAboutToolCount,
} from "@/lib/aboutToolCount";

interface AboutData {
    HeroTag: string;
    HeroTitle: string;
    HeroDescription: string;
    StatsJson: string;
    SectionTitle: string;
    SectionSubtitle: string;
    HighlightsJson: string;
    StudioTitle: string;
    StudioDescription: string;
    StudioFeaturesJson: string;
    CanvasTitle: string;
    CanvasDescription: string;
    CanvasFeaturesJson: string;
    SecurityTitle: string;
    SecurityDescription: string;
    RoadmapTitle: string;
    RoadmapDescription: string;
    RoadmapJson: string;
    MissionTitle: string;
    MissionDescription: string;
}

export default function AboutPage() {
    const [data, setData] = useState<AboutData | null>(null);

    // Tools come from ToolContext — already seeded from the static registry,
    // never shows 0 when the backend is offline
    const { tools: toolsList, totalCount } = useTools();

    useEffect(() => {
        fetchJson<AboutData>("/site-content/about")
            .then((aboutRes) => {
                setData(aboutRes);
            })
            .catch((err) => {
                console.error("Backend fetch error:", err);
            });
    }, []);

    const fallbackData: AboutData = {
        HeroTag: "Next-Gen PDF Architecture",
        HeroTitle: "Built for Performance, Security, and Reliability",
        HeroDescription: "Platen PDF delivers high-performance document processing. Many tools run in your browser, and some run on our servers.",
        StatsJson: JSON.stringify([]),
        SectionTitle: "Core Platform Philosophy",
        SectionSubtitle: "Designed with privacy, performance, and simplicity as first principles.",
        HighlightsJson: JSON.stringify([
            { title: "Client-Side Processing", description: "Many standard operations run in your browser using WASM. Cloud processing is used for conversion and OCR tools, and when you choose it or Auto falls back." },
            { title: "Privacy First", description: FILE_RETENTION_COPY.summary },
            { title: "Universal Compatibility", description: "Works on desktop, mobile, and tablets with equal speed." },
        ]),
        StudioTitle: "Platen Studio Architecture",
        StudioDescription: "Our unified studio workspace allows you to visually manipulate, annotate, organize, and transform document layouts with real-time feedback.",
        StudioFeaturesJson: JSON.stringify([
            "Dynamic Page Matrix Layout",
            "Multi-layer Vector Watermarks",
            "Real-time Canvas Rendering",
            "Cross-document Page Merging"
        ]),
        CanvasTitle: "Modern Rendering Pipeline",
        CanvasDescription: "Optimized canvas viewports deliver crisp vector clarity at any zoom level without exhausting client memory resources.",
        CanvasFeaturesJson: JSON.stringify([
            "Sub-pixel Text Layout Engine",
            "High-DPI Viewport Scaling",
            "Zero-latency Pagination",
            "Lossless Asset Handling"
        ]),
        SecurityTitle: "File Privacy and Retention",
        SecurityDescription: FILE_RETENTION_COPY.summary,
        RoadmapTitle: "Platform Capabilities",
        RoadmapDescription: "Continuously expanding PDF engine utilities.",
        RoadmapJson: JSON.stringify(["Fast OCR Engine", "Batch Conversion", "High-DPI Render", "Cloudflare R2 Sync"]),
        MissionTitle: "Our Mission",
        MissionDescription: "Provide high-performance document tools accessible anywhere without compromising user privacy or file security."
    };

    // Keep source-supported retention copy authoritative over older CMS promises.
    const activeData = {
        ...fallbackData, ...(data || {}),
        SecurityTitle: fallbackData.SecurityTitle,
        SecurityDescription: FILE_RETENTION_COPY.summary,
    };

    const uniqueCategories = new Set(
        toolsList.length > 0
            ? toolsList.map((t) => (t.category || "organize").toLowerCase())
            : ["organize", "edit", "convert", "create", "security", "optimize", "studio"]
    );
    const workspaceCount = uniqueCategories.size;
    const resolvedToolCount = resolveAboutToolCount(totalCount);

    const stats = [
        { value: resolvedToolCount + "+", label: "PDF Tools Available" },
        { value: String(workspaceCount), label: "Workspace Modules" },
        { value: "Free", label: "Plan Available" },
        { value: "Pro", label: "High-Capacity Plans" },
    ];

    const parse = (json: string) => {
        try {
            const parsed = JSON.parse(json);
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    };

    const highlights = parse(activeData.HighlightsJson);
    const studioFeatures = parse(activeData.StudioFeaturesJson);
    const canvasFeatures = parse(activeData.CanvasFeaturesJson);
    const roadmapItems = parse(activeData.RoadmapJson);

    const heroParts = activeData.HeroTitle.trim().split(/\s+/);
    const heroLead =
        heroParts.length > 2 ? heroParts.slice(0, -2).join(" ") : heroParts[0] || "";
    const heroAccent =
        heroParts.length > 2 ? heroParts.slice(-2).join(" ") : heroParts.slice(1).join(" ");

    return (
        <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)] px-4 py-16 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-6xl">
                <header className="text-center">
                    <div className="inline-flex items-center gap-2 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--container)] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[var(--foreground)]">
                        <Flame size={12} />
                        {activeData.HeroTag}
                    </div>

                    <h1 className="mt-8 text-4xl font-display font-medium tracking-tight sm:text-6xl">
                        <span className="block">{heroLead}</span>
                        {heroAccent ? (
                            <span className="block text-[var(--foreground)]">
                                {heroAccent}
                            </span>
                        ) : null}
                    </h1>

                    <p className="mx-auto mt-8 max-w-3xl text-base leading-relaxed text-[var(--muted)] md:text-lg">
                        {activeData.HeroDescription}
                    </p>

                    <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
                        <Link
                            href="/contact"
                            className={buttonClassName("primary")}
                        >
                            <Mail size={16} />
                            Contact Platen PDF
                        </Link>

                        <Link
                            href="/privacy"
                            className={buttonClassName("secondary")}
                        >
                            Learn more
                            <ArrowRight size={16} />
                        </Link>
                    </div>
                </header>

                <section className="mt-16">
                    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                        {stats.map((stat, i) => (
                            <div
                                key={i}
                                className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-6 text-center "
                            >
                                <div className="text-3xl font-display font-medium">{stat.value}</div>
                                <div className="mt-2 text-sm text-[var(--muted)]">
                                    {stat.label}
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                <section className="mt-24">
                    <div className="text-center mb-12">
                        <h2 className="text-3xl font-display font-medium">{activeData.SectionTitle}</h2>
                        <p className="mt-4 text-[var(--muted)]">
                            {activeData.SectionSubtitle}
                        </p>
                    </div>

                    <div className="grid gap-6 md:grid-cols-3">
                        {highlights.map((item: any, i: number) => (
                            <div
                                key={i}
                                className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-8 transition  "
                            >
                                <h3 className="text-xl mb-3 font-display font-medium">
                                    {resolveAboutHighlightTitle(item, resolvedToolCount)}
                                </h3>
                                <p className="text-[15px] leading-[24px] text-[var(--muted)]">
                                    {item.title === "Privacy First" ? FILE_RETENTION_COPY.summary : item.description}
                                </p>
                            </div>
                        ))}
                    </div>
                </section>

                <section className="mt-24 grid gap-8 lg:grid-cols-2">
                    <div className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-8">
                        <h3 className="text-2xl mb-4 font-display font-medium">
                            {activeData.StudioTitle}
                        </h3>
                        <p className="text-[var(--muted)] mb-6 leading-relaxed">
                            {activeData.StudioDescription}
                        </p>
                        <ul className="space-y-3 text-sm text-[var(--muted)]">
                            {studioFeatures.map((f: string, i: number) => (
                                <li key={i} className="leading-6">
                                    ✓ {f}
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-8">
                        <h3 className="text-2xl mb-4 font-display font-medium">
                            {activeData.CanvasTitle}
                        </h3>
                        <p className="text-[var(--muted)] mb-6 leading-relaxed">
                            {activeData.CanvasDescription}
                        </p>
                        <ul className="space-y-3 text-sm text-[var(--muted)]">
                            {canvasFeatures.map((f: string, i: number) => (
                                <li key={i} className="leading-6">
                                    ✓ {f}
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>

                <section className="mt-24 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--container)] p-10">
                    <h2 className="mb-4 flex items-center gap-2 text-2xl font-display font-medium">
                        <ShieldCheck className="text-[var(--success)]" />
                        {activeData.SecurityTitle}
                    </h2>
                    <p className="max-w-3xl text-[var(--muted)] leading-relaxed">
                        {activeData.SecurityDescription}
                    </p>
                </section>

                <section className="mt-24 grid gap-8 md:grid-cols-2">
                    <div className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-10">
                        <h2 className="mb-6 flex items-center gap-2 text-2xl font-display font-medium">
                            <Rocket className="text-[var(--foreground)]" />
                            {activeData.RoadmapTitle}
                        </h2>
                        <div className="grid grid-cols-2 gap-4">
                            {roadmapItems.map((item: string, i: number) => (
                                <div
                                    key={i}
                                    className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] px-4 py-3 text-sm font-semibold text-[var(--muted)]"
                                >
                                    🚀 {item}
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-10">
                        <h2 className="mb-6 text-2xl font-display font-medium">
                            {activeData.MissionTitle}
                        </h2>
                        <p className="text-[var(--muted)] leading-relaxed">
                            {activeData.MissionDescription}
                        </p>

                        <div className="mt-8 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--container)] p-5">
                            <p className="text-[15px] leading-[24px] text-[var(--muted)]">
                                Want to talk to us directly? The contact page is the best place for support,
                                questions, or feedback.
                            </p>
                            <Link
                                href="/contact"
                                className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[var(--foreground)] hover:underline"
                            >
                                Contact Platen PDF
                                <ArrowRight size={14} />
                            </Link>
                        </div>
                    </div>
                </section>

                <section className="mt-24 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-10">
                    <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                        <div className="max-w-2xl">
                            <h2 className="text-2xl font-display font-medium mb-3">
                                Need help or have a question?
                            </h2>
                            <p className="text-[var(--muted)] leading-relaxed">
                                Reach out to the Platen team if you need support, want to report an issue,
                                or have a question about the platform.
                            </p>
                        </div>

                        <Link
                            href="/contact"
                            className={buttonClassName("primary")}
                        >
                            <Mail size={16} />
                            Contact Platen PDF
                            <ArrowRight size={16} />
                        </Link>
                    </div>
                </section>
            </div>
        </main>
    );
}
