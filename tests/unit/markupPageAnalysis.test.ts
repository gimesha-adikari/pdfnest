import assert from "node:assert/strict";
import { analyzePageTextLayer, classifyTextLayer, countWords } from "../../lib/markup/pageAnalysis";

assert.equal(countWords([]), 0);
assert.equal(countWords([{ str: "" }, { str: "   " }, {}]), 0, "empty and whitespace-only items are not words");
assert.equal(countWords([{ str: "Hello world" }, { str: " again " }]), 3);

assert.deepEqual(classifyTextLayer(2, 0), { page: 2, kind: "scanned", hasSelectableText: false, wordCount: 0 });
assert.deepEqual(classifyTextLayer(1, 12), { page: 1, kind: "text", hasSelectableText: true, wordCount: 12 });

async function main() {
    const requested: number[] = [];
    const source = {
        getPage: async (page: number) => {
            requested.push(page);
            return { getTextContent: async () => ({ items: page === 1 ? [{ str: "native text here" }] : [] }) };
        },
    };
    assert.equal((await analyzePageTextLayer(source, 1)).kind, "text");
    assert.equal((await analyzePageTextLayer(source, 2)).kind, "scanned");
    assert.deepEqual(requested, [1, 2], "analysis reads only the requested page");
    await assert.rejects(analyzePageTextLayer({ getPage: async () => { throw new Error("broken page"); } }, 1), /broken page/);
    console.log("PASS: local markup page analysis classifies text layers without any network access");
}
main().catch((error) => { console.error(error); process.exit(1); });
