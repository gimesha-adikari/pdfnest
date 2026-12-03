import assert from "node:assert/strict";
import { unzipSync, strFromU8 } from "fflate";
import { normalizeDiagrams, normalizeDocs, normalizeCanonicalAnalysisResult } from "../../lib/analyzer/normalize";
import { buildDocsZipBytes, safeFileStem, svgDataUri } from "../../lib/analyzer/exports";

// Older results (no diagrams/docs) add nothing, so the tabs and panels render nothing.
assert.deepEqual(normalizeDiagrams(undefined), {});
assert.deepEqual(normalizeDiagrams([]), {});
assert.deepEqual(normalizeDocs(null), {});
assert.deepEqual(normalizeDocs([{ path: "", content: "x" }, { path: "a.md", content: "" }, 5]), {});
const older = normalizeCanonicalAnalysisResult({ analysisId: "a" } as never);
assert.equal(older.diagrams, undefined);
assert.equal(older.docs, undefined);

// Well-formed entries pass through; SVG without an <svg> root is dropped (never shown), Mermaid kept.
const d = normalizeDiagrams([
    { id: "architecture", title: "Arch", mermaid: "flowchart LR\n  n0[\"a\"]\n", svg: "<svg xmlns=\"http://www.w3.org/2000/svg\"/>", truncatedNote: "Showing 40 of 63" },
    { id: "x", title: "Bad svg", mermaid: "flowchart LR\n", svg: "<script>alert(1)</script>" },
    { id: "empty", title: "Nothing" },
]).diagrams!;
assert.equal(d.length, 2);
assert.equal(d[0].truncatedNote, "Showing 40 of 63");
assert.equal(d[1].svg, undefined);

// SVG is delivered as a data URI for <img>, with markup characters escaped.
const uri = svgDataUri("<svg>é</svg>");
assert.ok(uri.startsWith("data:image/svg+xml;charset=utf-8,"));
assert.ok(!uri.includes("<"));
assert.equal(decodeURIComponent(uri.split(",", 2)[1]), "<svg>é</svg>");

assert.equal(safeFileStem("my repo/..", "r"), "my-repo-..".replace(/-+$/, ""));
assert.equal(safeFileStem("///"), "repo");

// The ZIP holds exactly the server-provided text, one entry per file.
const docs = normalizeDocs([
    { path: "README.generated.md", title: "README", content: "# demo\né\n" },
    { path: "API.md", title: "API", content: "api" },
    { path: ".env.example", title: "env", content: "PORT=\n" },
    { path: "../evil/../API.md", title: "dup", content: "dup" },
]).docs!;
const files = unzipSync(buildDocsZipBytes(docs));
assert.deepEqual(Object.keys(files).sort(), ["_API.md", ".env.example", "API.md", "README.generated.md"].sort().map((n) => (n === "_API.md" ? "evil/API.md" : n)).sort());
assert.equal(strFromU8(files["README.generated.md"]), "# demo\né\n");
assert.equal(strFromU8(files[".env.example"]), "PORT=\n");
assert.equal(strFromU8(files["API.md"]), "api");
assert.equal(Object.keys(files).length, 4, "traversal segments are stripped and duplicates keep both files");
assert.ok(Object.keys(files).every((n) => !n.includes("..")));
