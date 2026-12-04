/**
 * Home page ledger stats (spec §4 "Ledger stats"). Every number comes from live data, never from a constant:
 *  - tools: length of the tool catalog in ToolContext (falls back to TOTAL_TOOL_COUNT while the catalog is empty)
 *  - categories: distinct categories among those tools
 *  - "$0 cloud processing": only when the backend billing policy mode is "free"
 *  - per-sheet size limit: only when a real configured limit is passed in. No global upload limit exists in the frontend
 *    config today (the only values are OCR/Analyzer specific), so the home page passes none and the stat is omitted.
 */
export type HomeStatTone = "ink" | "primary" | "secondary";

export interface HomeStat {
    id: "tools" | "categories" | "cloud" | "limit";
    value: string;
    label: string;
    tone: HomeStatTone;
}

export interface HomeStatsInput {
    toolCount: number;
    categoryCount: number;
    billingMode?: string | null;
    /** Real per-file limit in MB, if one exists for the whole site. */
    sheetLimitMb?: number;
}

export function buildHomeStats({ toolCount, categoryCount, billingMode, sheetLimitMb }: HomeStatsInput): HomeStat[] {
    const stats: HomeStat[] = [
        { id: "tools", value: String(toolCount), label: "Document utilities", tone: "ink" },
        { id: "categories", value: String(categoryCount), label: "Index categories", tone: "ink" },
    ];
    if (billingMode === "free") {
        stats.push({ id: "cloud", value: "$0", label: "Cloud processing", tone: "primary" });
    }
    if (typeof sheetLimitMb === "number" && sheetLimitMb > 0) {
        stats.push({ id: "limit", value: `${sheetLimitMb} MB`, label: "Per-sheet limit", tone: "secondary" });
    }
    return stats;
}

export function countCategories(tools: ReadonlyArray<{ category?: string | null }>): number {
    return new Set(tools.map((tool) => tool.category).filter(Boolean)).size;
}
