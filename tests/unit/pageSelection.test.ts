import assert from "node:assert/strict";
import { formatPageSelection, parsePageSelection } from "@/lib/execution/pdftools/pageRange";

const ok = (input: string, total: number) => {
    const result = parsePageSelection(input, total);
    assert.ok(result.ok, `expected "${input}" to parse: ${result.ok ? "" : result.error}`);
    return result.pages;
};
const bad = (input: string, total: number) => {
    const result = parsePageSelection(input, total);
    assert.ok(!result.ok, `expected "${input}" to be rejected`);
    return result.error;
};

assert.deepEqual(ok("1,3-5", 10), [1, 3, 4, 5]);
assert.deepEqual(ok(" 2 , 7- ", 9), [2, 7, 8, 9]);
// Original page order, duplicates removed, regardless of typed order.
assert.deepEqual(ok("5,1,3-4,4", 6), [1, 3, 4, 5]);

assert.match(bad("", 5), /Enter the pages/);
assert.match(bad("abc", 5), /not a page number/);
assert.match(bad("0", 5), /start at 1/);
assert.match(bad("6", 5), /outside this document.*5 pages/);
assert.match(bad("4-9", 5), /outside this document/);
assert.match(bad("5-3", 9), /runs backwards.*3-5/);
assert.match(bad("1,,2", 5), /extra comma/);
assert.match(bad("-3", 5), /not a page number/);
assert.match(bad("1", 0), /no pages/);

assert.equal(formatPageSelection([1, 3, 4, 5, 9]), "1, 3-5, 9");
assert.equal(formatPageSelection([]), "");
console.log("pageSelection tests passed");
