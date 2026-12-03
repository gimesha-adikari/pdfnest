/**
 * Compare PDF: pure text comparison logic (no DOM, no pdf.js).
 *
 * Compares EXTRACTED TEXT only, word by word, page N of one file against
 * page N of the other. It does not look at layout, fonts, images, colours or
 * any other formatting. Words are whitespace-separated and compared exactly
 * (case and punctuation count).
 */

export const MAX_COMPARE_PAGES = 300;
export const MAX_COMPARE_CHARS = 2_000_000;
/** Per page and per side. Keeps the LCS table under ~18 MB. */
export const MAX_WORDS_PER_PAGE = 3000;

export type DiffKind = "same" | "added" | "removed";

export interface DiffSegment {
    kind: DiffKind;
    /** Words joined by single spaces. */
    text: string;
    words: number;
}

export interface PageDiff {
    page: number;
    /** Page exists in A / in B. */
    inA: boolean;
    inB: boolean;
    segments: DiffSegment[];
    added: number;
    removed: number;
    same: number;
}

export interface CompareSummary {
    pagesA: number;
    pagesB: number;
    pageCountDifference: number;
    added: number;
    removed: number;
    same: number;
    pagesChanged: number;
    pagesCompared: number;
}

export class CompareLimitError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "CompareLimitError";
    }
}

export function tokenizeWords(text: string): string[] {
    return text.split(/\s+/u).filter(Boolean);
}

interface TextItemLike {
    str: string;
    hasEOL?: boolean;
    width?: number;
    height?: number;
    transform?: number[];
}

/**
 * Joins pdf.js text items into a string. Items on the same baseline that
 * touch (gap under 10% of the glyph height) are joined without a space so a
 * word split into several runs stays one word.
 */
export function joinTextItems(items: readonly TextItemLike[]): string {
    let out = "";
    let prev: TextItemLike | null = null;
    for (const item of items) {
        if (typeof item.str !== "string") continue;
        if (prev && out.length > 0) {
            const pt = prev.transform;
            const ct = item.transform;
            let joinTight = false;
            if (pt && ct && typeof prev.width === "number") {
                const sameLine = Math.abs(pt[5] - ct[5]) < 1;
                const gap = ct[4] - (pt[4] + prev.width);
                const height = item.height || prev.height || 10;
                joinTight = sameLine && gap < height * 0.1 && gap > -height * 0.5 && !prev.hasEOL;
            }
            if (!joinTight && !/\s$/u.test(out) && !/^\s/u.test(item.str)) out += " ";
        }
        out += item.str;
        if (item.hasEOL && !/\s$/u.test(out)) out += " ";
        prev = item;
    }
    return out;
}

/** Word-level diff via LCS after trimming the common prefix and suffix. */
export function diffWords(a: readonly string[], b: readonly string[]): DiffSegment[] {
    if (a.length > MAX_WORDS_PER_PAGE || b.length > MAX_WORDS_PER_PAGE) {
        throw new CompareLimitError(
            `A page has more than ${MAX_WORDS_PER_PAGE} words, which is too many to compare in the browser.`,
        );
    }
    let start = 0;
    while (start < a.length && start < b.length && a[start] === b[start]) start++;
    let endA = a.length;
    let endB = b.length;
    while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
        endA--;
        endB--;
    }

    const ops: { kind: DiffKind; word: string }[] = [];
    for (let i = 0; i < start; i++) ops.push({ kind: "same", word: a[i] });

    const n = endA - start;
    const m = endB - start;
    if (n === 0) {
        for (let j = start; j < endB; j++) ops.push({ kind: "added", word: b[j] });
    } else if (m === 0) {
        for (let i = start; i < endA; i++) ops.push({ kind: "removed", word: a[i] });
    } else {
        const width = m + 1;
        const table = new Uint16Array((n + 1) * width);
        for (let i = n - 1; i >= 0; i--) {
            for (let j = m - 1; j >= 0; j--) {
                table[i * width + j] =
                    a[start + i] === b[start + j]
                        ? table[(i + 1) * width + j + 1] + 1
                        : Math.max(table[(i + 1) * width + j], table[i * width + j + 1]);
            }
        }
        let i = 0;
        let j = 0;
        while (i < n && j < m) {
            if (a[start + i] === b[start + j]) {
                ops.push({ kind: "same", word: a[start + i] });
                i++;
                j++;
            } else if (table[(i + 1) * width + j] >= table[i * width + j + 1]) {
                ops.push({ kind: "removed", word: a[start + i] });
                i++;
            } else {
                ops.push({ kind: "added", word: b[start + j] });
                j++;
            }
        }
        while (i < n) ops.push({ kind: "removed", word: a[start + i++] });
        while (j < m) ops.push({ kind: "added", word: b[start + j++] });
    }
    for (let i = endA; i < a.length; i++) ops.push({ kind: "same", word: a[i] });

    const segments: DiffSegment[] = [];
    for (const op of ops) {
        const last = segments[segments.length - 1];
        if (last && last.kind === op.kind) {
            last.text += ` ${op.word}`;
            last.words++;
        } else {
            segments.push({ kind: op.kind, text: op.word, words: 1 });
        }
    }
    return segments;
}

export function comparePages(pagesA: readonly string[], pagesB: readonly string[]): PageDiff[] {
    const total = Math.max(pagesA.length, pagesB.length);
    const result: PageDiff[] = [];
    for (let index = 0; index < total; index++) {
        const inA = index < pagesA.length;
        const inB = index < pagesB.length;
        const segments = diffWords(tokenizeWords(pagesA[index] ?? ""), tokenizeWords(pagesB[index] ?? ""));
        const count = (kind: DiffKind) => segments.filter((s) => s.kind === kind).reduce((sum, s) => sum + s.words, 0);
        result.push({ page: index + 1, inA, inB, segments, added: count("added"), removed: count("removed"), same: count("same") });
    }
    return result;
}

export function summarize(diffs: readonly PageDiff[], pagesA: number, pagesB: number): CompareSummary {
    return {
        pagesA,
        pagesB,
        pageCountDifference: pagesB - pagesA,
        added: diffs.reduce((sum, d) => sum + d.added, 0),
        removed: diffs.reduce((sum, d) => sum + d.removed, 0),
        same: diffs.reduce((sum, d) => sum + d.same, 0),
        pagesChanged: diffs.filter((d) => d.added > 0 || d.removed > 0).length,
        pagesCompared: Math.min(pagesA, pagesB),
    };
}

/** True when the extracted text of every page is empty (a scan or image-only PDF). */
export function hasNoTextLayer(pages: readonly string[]): boolean {
    return pages.every((text) => tokenizeWords(text).length === 0);
}

export function escapeHtml(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

export function describePageCounts(summary: CompareSummary): string {
    const d = summary.pageCountDifference;
    if (d === 0) return `Both files have ${summary.pagesA} ${summary.pagesA === 1 ? "page" : "pages"}.`;
    return `File A has ${summary.pagesA} pages and file B has ${summary.pagesB} (${d > 0 ? "+" : ""}${d}).`;
}

/** Self-contained HTML report. All text is escaped; no scripts, no network. */
export function buildReportHtml(nameA: string, nameB: string, diffs: readonly PageDiff[], summary: CompareSummary): string {
    const pages = diffs
        .filter((d) => d.added > 0 || d.removed > 0)
        .map((d) => {
            const body = d.segments
                .map((s) =>
                    s.kind === "same"
                        ? escapeHtml(s.text)
                        : `<${s.kind === "added" ? "ins" : "del"}>${escapeHtml(s.text)}</${s.kind === "added" ? "ins" : "del"}>`,
                )
                .join(" ");
            const note = !d.inA ? " (page only in file B)" : !d.inB ? " (page only in file A)" : "";
            return `<section><h2>Page ${d.page}${note}: +${d.added} / -${d.removed} words</h2><p>${body}</p></section>`;
        })
        .join("\n");
    return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>PDF text comparison</title>
<style>body{font:15px/1.6 system-ui,sans-serif;max-width:860px;margin:2rem auto;padding:0 1rem;color:#111}ins{background:#c9f2d3;text-decoration:none}del{background:#fbd0d0}h2{font-size:1rem;margin-top:1.5rem}</style></head><body>
<h1>PDF text comparison</h1>
<p><strong>A:</strong> ${escapeHtml(nameA)}<br><strong>B:</strong> ${escapeHtml(nameB)}</p>
<p>This report compares extracted text only, page by page and word by word. It does not compare layout, images or formatting. <del>Removed</del> words are in A only; <ins>added</ins> words are in B only.</p>
<ul><li>${escapeHtml(describePageCounts(summary))}</li><li>Added words: ${summary.added}</li><li>Removed words: ${summary.removed}</li><li>Pages with text changes: ${summary.pagesChanged}</li></ul>
${pages || "<p>No text differences were found.</p>"}
</body></html>`;
}

export function buildReportText(nameA: string, nameB: string, diffs: readonly PageDiff[], summary: CompareSummary): string {
    const lines = [
        "PDF text comparison (extracted text only; not layout, images or formatting)",
        `A: ${nameA}`,
        `B: ${nameB}`,
        describePageCounts(summary),
        `Added words: ${summary.added}  Removed words: ${summary.removed}  Pages with text changes: ${summary.pagesChanged}`,
        "",
    ];
    for (const d of diffs) {
        if (d.added === 0 && d.removed === 0) continue;
        lines.push(`Page ${d.page}: +${d.added} / -${d.removed}`);
        for (const s of d.segments) {
            if (s.kind === "added") lines.push(`  + ${s.text}`);
            if (s.kind === "removed") lines.push(`  - ${s.text}`);
        }
        lines.push("");
    }
    return lines.join("\n");
}
