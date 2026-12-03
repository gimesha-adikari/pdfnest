/**
 * Page selection parser for Extract Pages.
 *
 * Accepts comma separated page numbers and ranges: "1,3-5", "2, 7-", "4".
 * "N-" means page N to the last page. Output is always de-duplicated and in
 * ORIGINAL page order (ascending), regardless of the order typed, so "5,1,3"
 * extracts pages 1, 3, 5 in that order. Reordering belongs to Reorder Pages.
 *
 * Unlike the older lenient parser used by other tools, anything invalid is an
 * error with a message the UI can show verbatim; nothing is silently dropped.
 */

export type PageSelectionResult =
    | { ok: true; pages: number[] }
    | { ok: false; error: string };

export function parsePageSelection(input: string, totalPages: number): PageSelectionResult {
    const text = String(input ?? "").trim();
    if (!text) return { ok: false, error: "Enter the pages to extract, for example 1,3-5." };
    if (!Number.isInteger(totalPages) || totalPages < 1) {
        return { ok: false, error: "The document has no pages to extract." };
    }

    const selected = new Set<number>();
    for (const rawPart of text.split(",")) {
        const part = rawPart.trim();
        if (!part) return { ok: false, error: "Remove the extra comma; each entry needs a page or a range." };

        const range = /^(\d+)\s*-\s*(\d*)$/.exec(part);
        const single = /^\d+$/.exec(part);
        if (!range && !single) {
            return { ok: false, error: `"${part}" is not a page number or range. Use numbers like 3 or 3-5.` };
        }

        const start = Number(range ? range[1] : part);
        const end = range ? (range[2] === "" ? totalPages : Number(range[2])) : start;

        if (start < 1 || end < 1) return { ok: false, error: "Page numbers start at 1." };
        if (start > totalPages || end > totalPages) {
            return {
                ok: false,
                error: `Page ${Math.max(start, end)} is outside this document, which has ${totalPages} ${totalPages === 1 ? "page" : "pages"}.`,
            };
        }
        if (start > end) {
            return { ok: false, error: `The range "${part}" runs backwards. Write it as ${end}-${start}.` };
        }
        for (let page = start; page <= end; page++) selected.add(page);
    }

    return { ok: true, pages: Array.from(selected).sort((a, b) => a - b) };
}

/** Compact text for a set of pages: [1,3,4,5] -> "1, 3-5". */
export function formatPageSelection(pages: Iterable<number>): string {
    const sorted = Array.from(new Set(pages)).sort((a, b) => a - b);
    const parts: string[] = [];
    let i = 0;
    while (i < sorted.length) {
        let j = i;
        while (j + 1 < sorted.length && sorted[j + 1] === sorted[j] + 1) j++;
        parts.push(j > i ? `${sorted[i]}-${sorted[j]}` : String(sorted[i]));
        i = j + 1;
    }
    return parts.join(", ");
}
