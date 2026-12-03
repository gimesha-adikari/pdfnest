import assert from "node:assert/strict";
import {
    CompareLimitError, MAX_WORDS_PER_PAGE, buildReportHtml, comparePages, diffWords, hasNoTextLayer, joinTextItems, summarize, tokenizeWords,
} from "@/lib/execution/pdftools/textDiff";

const w = (s: string) => tokenizeWords(s);

// identical text: one "same" segment
assert.deepEqual(diffWords(w("a b c"), w("a b c")), [{ kind: "same", text: "a b c", words: 3 }]);

// replacement in the middle
assert.deepEqual(diffWords(w("the quick brown fox"), w("the slow brown fox")), [
    { kind: "same", text: "the", words: 1 },
    { kind: "removed", text: "quick", words: 1 },
    { kind: "added", text: "slow", words: 1 },
    { kind: "same", text: "brown fox", words: 2 },
]);

// pure insertion and pure deletion
assert.deepEqual(diffWords(w("a c"), w("a b c")).map((s) => s.kind), ["same", "added", "same"]);
assert.deepEqual(diffWords(w("a b c"), w("a c")).map((s) => s.kind), ["same", "removed", "same"]);
assert.deepEqual(diffWords([], w("x y")), [{ kind: "added", text: "x y", words: 2 }]);

// case and punctuation count
assert.deepEqual(diffWords(w("Hello world"), w("hello world.")).map((s) => s.kind), ["removed", "added"]);

// per-page comparison, page-count difference, summary
const diffs = comparePages(["one two", "same page"], ["one three", "same page", "extra words here"]);
assert.equal(diffs.length, 3);
assert.deepEqual([diffs[0].added, diffs[0].removed], [1, 1]);
assert.deepEqual([diffs[1].added, diffs[1].removed], [0, 0]);
assert.deepEqual([diffs[2].inA, diffs[2].inB, diffs[2].added, diffs[2].removed], [false, true, 3, 0]);
const summary = summarize(diffs, 2, 3);
assert.deepEqual(
    [summary.added, summary.removed, summary.pageCountDifference, summary.pagesChanged, summary.pagesCompared],
    [4, 1, 1, 2, 2],
);

// words are conserved: same+removed = words in A, same+added = words in B
for (const [a, b] of [["a b c d e", "b x d y e z"], ["", "q"], ["m n", ""]]) {
    const segs = diffWords(w(a), w(b));
    const count = (kinds: string[]) => segs.filter((s) => kinds.includes(s.kind)).reduce((n, s) => n + s.words, 0);
    assert.equal(count(["same", "removed"]), w(a).length);
    assert.equal(count(["same", "added"]), w(b).length);
}

// limits
assert.throws(() => diffWords(new Array(MAX_WORDS_PER_PAGE + 1).fill("x"), []), CompareLimitError);

// scans
assert.equal(hasNoTextLayer(["", "  \n "]), true);
assert.equal(hasNoTextLayer(["", "x"]), false);

// text items: touching runs join into one word, separated runs get a space
const item = (str: string, x: number, width: number, y = 100) => ({ str, width, height: 10, transform: [1, 0, 0, 1, x, y] });
assert.equal(joinTextItems([item("Hel", 10, 15), item("lo", 25, 10), item("world", 45, 25)]), "Hello world");
assert.equal(joinTextItems([item("a", 10, 5, 100), item("b", 10, 5, 80)]), "a b");

// report escapes content
const html = buildReportHtml("<a>.pdf", "b.pdf", comparePages(["x <script>alert(1)</script>"], ["y"]), summarize([], 1, 1));
assert.ok(!html.includes("<script>alert"), "script text is escaped");
assert.ok(html.includes("&lt;a&gt;.pdf"));

console.log("PASS: text diff");
