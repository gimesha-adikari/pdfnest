import assert from "node:assert/strict";
import { normalizeEnvironmentVariable } from "../../lib/analyzer/normalize";
import { filterEnvVariables } from "../../components/tools/explorers/EnvironmentTable";

// Old results without the new fields still normalize and keep working.
const old = normalizeEnvironmentVariable({ name: "PORT", required: true, inferredType: "number", source: ".env.example", references: [".env.example"] });
assert.equal(old?.name, "PORT");
assert.equal(old?.status, undefined);
assert.equal(old?.sources, undefined);

// New fields pass through; unknown enum values are dropped, never guessed.
const v = normalizeEnvironmentVariable({
    name: "NEXT_PUBLIC_API_URL", required: true, inferredType: "url", source: "a.ts", references: ["a.ts:3"],
    status: "required", exposure: "browser-public", hasDefault: true, defaultValue: "http://localhost:8080", group: "NEXT",
    sources: [{ file: "a.ts", line: 3, kind: "code" }, { file: "", kind: "code" }], sourceCount: 7,
});
assert.equal(v?.status, "required");
assert.equal(v?.exposure, "browser-public");
assert.equal(v?.hasDefault, true);
assert.equal(v?.sourceCount, 7);
assert.deepEqual(v?.sources, [{ file: "a.ts", line: 3, kind: "code" }]);
const bad = normalizeEnvironmentVariable({ name: "X", inferredType: "string", status: "maybe", exposure: "elsewhere" });
assert.equal(bad?.status, undefined);
assert.equal(bad?.exposure, undefined);
assert.equal(normalizeEnvironmentVariable({ inferredType: "string" }), null);

// The required-only filter keeps exactly the required variables.
const vars = [
    normalizeEnvironmentVariable({ name: "A", status: "required" }),
    normalizeEnvironmentVariable({ name: "B", status: "optional" }),
    normalizeEnvironmentVariable({ name: "C", status: "unknown" }),
].filter((x) => x !== null);
assert.deepEqual(filterEnvVariables(vars, true).map((x) => x.name), ["A"]);
assert.equal(filterEnvVariables(vars, false).length, 3);
