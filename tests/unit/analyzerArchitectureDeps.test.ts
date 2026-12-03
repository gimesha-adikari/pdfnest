import assert from "node:assert/strict";
import { normalizeArchitectureComponent, normalizeDependsOn } from "../../lib/analyzer/normalize";

// Missing, empty or malformed dependsOn yields nothing (nothing renders).
assert.equal(normalizeDependsOn(undefined), undefined);
assert.equal(normalizeDependsOn([]), undefined);
assert.equal(normalizeDependsOn("x"), undefined);
assert.equal(normalizeDependsOn([{ targetId: "", imports: 2 }, { targetId: "dir:a", imports: 0 }, null, 5]), undefined);

// Well-formed entries are kept in order.
assert.deepEqual(
    normalizeDependsOn([{ targetId: "dir:internal/store", imports: 3 }, { targetId: "dir:config", imports: 1 }]),
    [{ targetId: "dir:internal/store", imports: 3 }, { targetId: "dir:config", imports: 1 }],
);

// The component keeps module fields and still works for old results without them.
const mod = normalizeArchitectureComponent({
    entityId: "dir:internal/web", tier: "Module", confidence: "CONFIRMED", evidence: [],
    path: "internal/web", fileCount: 4, importedBy: 2, dependsOn: [{ targetId: "dir:internal/store", imports: 3 }],
});
assert.equal(mod?.path, "internal/web");
assert.equal(mod?.dependsOn?.[0].imports, 3);
const old = normalizeArchitectureComponent({ entityId: "file:a.go", tier: "API", confidence: "CONFIRMED", evidence: [] });
assert.equal(old?.dependsOn, undefined);
assert.equal(old?.path, undefined);
