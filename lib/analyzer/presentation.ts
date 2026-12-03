import type { CanonicalAnalysisResult } from "@/types/analyzer";

export const NO_ANALYZABLE_MESSAGE = "No analyzable source files were found.";

/** True when the analysis ran but found nothing it can describe (e.g. a binary-only archive). */
export function isEmptyAnalysis(result: CanonicalAnalysisResult): boolean {
    return (
        result.metrics.languages.length === 0 &&
        result.technologies.length === 0 &&
        result.dependencies.runtime.length === 0 &&
        result.dependencies.development.length === 0 &&
        result.routes.length === 0 &&
        result.environment.variables.length === 0
    );
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Display name for a repository: strips folders, owner/uuid storage prefixes and the
 * .zip extension. A bare UUID or empty name becomes "Repository". Never returns a storage key.
 */
export function displayRepositoryName(...candidates: Array<string | null | undefined>): string {
    for (const raw of candidates) {
        if (!raw) continue;
        let name = raw.trim().split(/[\\/]/).filter(Boolean).pop() ?? "";
        name = name.replace(/\.zip$/i, "").replace(/[\u0000-\u001f]/g, "").trim();
        if (!name || UUID_RE.test(name)) continue;
        return name.length > 80 ? `${name.slice(0, 77)}...` : name;
    }
    return "Repository";
}

/** Returns the non-empty string entries of a result's `warnings`; anything else (missing, wrong type) is an empty list. */
export function analyzerWarnings(raw: unknown): string[] {
    if (!Array.isArray(raw)) return [];
    return raw
        .filter((w): w is string => typeof w === "string" && w.trim() !== "")
        .map((w) => w.trim())
        .slice(0, 100);
}
