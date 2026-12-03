"use client";

import Link from "next/link";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { useTools } from "@/context/ToolContext";

export default function ToolSearch() {
    const { tools } = useTools();
    const [query, setQuery] = useState("");

    const results = useMemo(() => {
        if (!query.trim()) return [];

        return tools.filter((tool) => {
            const title = tool.title || (tool as any).Title || "";
            return title.toLowerCase().includes(query.toLowerCase());
        }).slice(0, 8);
    }, [query, tools]);

    return (
        <div className="relative hidden lg:block">
            <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
            />

            <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search tools..."
                className="w-60 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] pl-8 pr-12 py-1.5 text-xs text-[var(--foreground)] placeholder:text-[var(--muted)] transition-colors duration-[var(--duration-stamp)] hover:border-[var(--ink)] focus:border-[var(--ink)]"
            />

            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5 pointer-events-none">
                <kbd className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--container)] px-1 py-0.5 font-mono text-[11px] font-medium text-[var(--muted)]">
                    ⌘K
                </kbd>
            </div>

            {results.length > 0 && (
                <div className="absolute top-full left-0 z-50 mt-2 w-72 rounded-[var(--radius-press-lg)] border border-[var(--ink)] bg-[var(--surface)] p-1.5 [box-shadow:var(--shadow-stamp)]">
                    <div className="mb-1 border-b border-[var(--outline)] px-2 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--muted)]">
                        Matching Tools ({results.length})
                    </div>
                    {results.map((tool) => (
                        <Link
                            key={tool.href}
                            href={tool.href}
                            onClick={() => setQuery("")}
                            className="flex items-center justify-between rounded-[var(--radius-press)] px-2.5 py-1.5 text-xs text-[var(--foreground)] transition-colors hover:bg-[var(--container)]"
                        >
                            <span className="truncate">{tool.title}</span>
                            <span className="font-mono text-[11px] uppercase text-[var(--muted)]">
                                {tool.category}
                            </span>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
}
