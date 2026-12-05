"use client";

import { Suspense, useCallback, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { useTools } from "@/context/ToolContext";
import Stat from "./Stat";
import { Badge } from "./Badge";
import { Tabs, type TabCategory } from "./Tabs";
import { ToolCardShell } from "./Card";
import { categoryIconClass } from "./categoryStyle";
import { renderToolIcon } from "@/lib/iconResolver";
import { getToolCode } from "@/lib/toolCodes";

const CATEGORY_PILLS = [
    { id: "all", label: "All" },
    { id: "organize", label: "Organize" },
    { id: "edit", label: "Edit" },
    { id: "convert", label: "Convert" },
    { id: "create", label: "Create" },
    { id: "security", label: "Security" },
    { id: "optimize", label: "Optimize" },
    { id: "studio", label: "Studio" },
] as const;

type Category = (typeof CATEGORY_PILLS)[number]["id"];

/** Unknown, empty or repeated ?category= values fall back to "all". */
export function parseCategory(value: string | null | undefined): Category {
    const match = CATEGORY_PILLS.find((pill) => pill.id === value);
    return match ? match.id : "all";
}

/**
 * The selected category lives in the URL (?category=). /tools always keeps its own
 * canonical URL, so the query only drives the UI. The Suspense fallback renders the
 * unfiltered directory so the server HTML still contains every tool.
 */
export default function ToolsDirectory() {
    return (
        <Suspense fallback={<ToolsDirectoryView category="all" onCategoryChange={() => {}} isFallback />}>
            <ToolsDirectoryFromUrl />
        </Suspense>
    );
}

function ToolsDirectoryFromUrl() {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const category = parseCategory(searchParams.get("category"));

    const handleCategoryChange = useCallback(
        (next: Category) => {
            const params = new URLSearchParams(searchParams.toString());
            if (next === "all") params.delete("category");
            else params.set("category", next);
            const query = params.toString();
            router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
        },
        [pathname, router, searchParams],
    );

    return <ToolsDirectoryView category={category} onCategoryChange={handleCategoryChange} />;
}

export function ToolsDirectoryView({
    category,
    onCategoryChange,
    isFallback = false,
}: {
    category: Category;
    onCategoryChange: (category: Category) => void;
    /** The Suspense fallback is a plain div so the page never has two <main> landmarks while streaming. */
    isFallback?: boolean;
}) {
    const Root = isFallback ? "div" : "main";
    const { tools: toolsList } = useTools();
    const [search, setSearch] = useState("");

    const filteredTools = useMemo(() => {
        return toolsList.filter((tool) => {
            // Backend rows can still arrive with PascalCase keys.
            const legacy = tool as { Category?: string; Title?: string; Description?: string };
            const toolCategory = tool.category || legacy.Category;
            const toolTitle = tool.title || legacy.Title || "";
            const toolDescription = tool.description || legacy.Description || "";

            const matchesCategory =
                category === "all" || toolCategory === category;

            const matchesSearch =
                toolTitle.toLowerCase().includes(search.toLowerCase()) ||
                toolDescription.toLowerCase().includes(search.toLowerCase());

            return matchesCategory && matchesSearch;
        });
    }, [toolsList, search, category]);

    // Counts per category come straight from the catalog; the ledger and the index tabs share them.
    const countOf = (slug: string) => toolsList.filter((t) => (t.category || (t as { Category?: string }).Category) === slug).length;
    const counts = Object.fromEntries(CATEGORY_PILLS.filter((pill) => pill.id !== "all").map((pill) => [pill.id, countOf(pill.id)])) as Record<string, number>;

    return (
        <Root className="mx-auto max-w-7xl px-4 py-8 transition-colors sm:px-6 sm:py-12 lg:px-8">
            {/* Title block */}
            <section className="max-w-3xl">
                <div className="font-mono text-[11px] font-medium uppercase leading-[15px] tracking-widest text-[var(--secondary)]">
                    {toolsList.length} Document Utilities
                </div>

                <h1 className="mt-4 font-display text-[30px] font-medium leading-[34px] tracking-[-0.5px] text-[var(--foreground)] [text-wrap:balance] sm:text-[44px] sm:leading-[48px] sm:tracking-[-0.75px]">
                    PDF Tools Directory
                </h1>

                <p className="mt-4 max-w-2xl text-[15px] leading-[22px] text-[var(--muted)] [text-wrap:pretty] sm:text-[17px] sm:leading-[26px]">
                    Comprehensive suite of precision document manipulation, conversion, and security tools.
                </p>
            </section>

            {/* Ledger stats */}
            <dl className="mt-8 grid grid-cols-2 border-y border-[var(--outline)] sm:grid-cols-4 lg:grid-cols-7">
                {CATEGORY_PILLS.filter((pill) => pill.id !== "all").map((pill) => (
                    <Stat key={pill.id} title={pill.id} value={counts[pill.id]} />
                ))}
            </dl>

            {/* Search */}
            <div className="mt-8 max-w-xl">
                <div className="relative">
                    <Search
                        size={16}
                        aria-hidden="true"
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                    />

                    <input
                        type="text"
                        placeholder="Search tools by name, action or category..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] py-2.5 pl-10 pr-4 text-[15px] leading-[22px] text-[var(--foreground)] placeholder:text-[var(--muted)] transition-colors hover:border-[var(--ink)] focus:border-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
                    />
                </div>
            </div>

            {/* Filters: index tabs with the category rule and count. Exposed as toggle buttons (aria-pressed), see Tabs kind="filter". */}
            <Tabs
                kind="filter"
                ariaLabel="Tool categories"
                className="mt-8 !justify-start"
                value={category}
                onValueChange={(id) => onCategoryChange(parseCategory(id))}
                tabs={CATEGORY_PILLS.map((pill) => ({
                    id: pill.id,
                    label: pill.label,
                    category: pill.id === "all" ? undefined : (pill.id as TabCategory),
                    count: pill.id === "all" ? toolsList.length : counts[pill.id],
                }))}
            />

            {/* Results counter */}
            <div className="mt-4 font-mono text-[11px] font-medium uppercase leading-[15px] tracking-[0.8px] text-[var(--muted)]">
                Showing {filteredTools.length} tools
            </div>

            {/* Grid */}
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {filteredTools.map((tool) => (
                    <ToolCardShell
                        key={tool.href}
                        wrap
                        href={tool.href}
                        prefetch={false}
                        code={getToolCode(tool.href)}
                        icon={<ToolIcon iconName={tool.iconName} category={tool.category} />}
                        title={tool.title}
                        description={<span className="line-clamp-2">{tool.description}</span>}
                        category={tool.category}
                        meta={
                            tool.badge || tool.isNew ? (
                                <div className="flex flex-wrap gap-2">
                                    {tool.badge && (
                                        <Badge variant="accent" data-testid="tool-badge" className="shrink-0">
                                            {tool.badge}
                                        </Badge>
                                    )}
                                    {tool.isNew && <Badge variant="accent">NEW</Badge>}
                                </div>
                            ) : undefined
                        }
                    />
                ))}
            </div>

            {filteredTools.length === 0 && (
                <div className="mx-auto mt-16 flex max-w-md flex-col items-center rounded-[var(--radius-press)] border border-dashed border-[var(--outline-strong)] bg-[var(--surface)] px-6 py-12 text-center">
                    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 16 16" className="mb-4 text-[var(--muted)]">
                        <circle cx="8" cy="8" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
                        <path d="M8 1V15M1 8H15" stroke="currentColor" strokeWidth="1.2" />
                    </svg>
                    <h3 className="font-display text-[22px] font-medium leading-7 tracking-[-0.25px] text-[var(--foreground)]">No tools found</h3>
                    <p className="mt-1 text-[13px] leading-[19px] text-[var(--muted)]">
                        Try searching for a different keyword.
                    </p>
                </div>
            )}
        </Root>
    );
}

function ToolIcon({ iconName, category }: { iconName?: string; category?: string }) {
    return renderToolIcon(iconName, category, { size: 22, "aria-hidden": true, className: `shrink-0 ${categoryIconClass(category)}` });
}
