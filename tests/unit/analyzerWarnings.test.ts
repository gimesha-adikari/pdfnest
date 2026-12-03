import assert from "node:assert/strict";
import { analyzerWarnings } from "../../lib/analyzer/presentation";
import { normalizeCanonicalAnalysisResult } from "../../lib/analyzer/normalize";

// Missing, empty or malformed warnings show nothing.
assert.deepEqual(analyzerWarnings(undefined), []);
assert.deepEqual(analyzerWarnings(null), []);
assert.deepEqual(analyzerWarnings([]), []);
assert.deepEqual(analyzerWarnings("not a list"), []);
assert.deepEqual(analyzerWarnings([1, null, "  ", {}]), []);

// Strings are kept, trimmed, in order.
assert.deepEqual(analyzerWarnings([" a ", "b"]), ["a", "b"]);

// Results from older stored analyses (no warnings field) normalize to an empty list.
const base = { schemaVersion: "1.0.0", analysisId: "x", createdAt: new Date().toISOString(), repository: { name: "r", sourceType: "zip" } };
assert.deepEqual(normalizeCanonicalAnalysisResult(base).warnings, []);
assert.deepEqual(normalizeCanonicalAnalysisResult({ ...base, warnings: ["note one"] }).warnings, ["note one"]);
