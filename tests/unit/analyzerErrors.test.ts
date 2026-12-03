import assert from "node:assert/strict";
import { ANALYZER_ERROR_MESSAGES, analyzerTaskFailureMessage, classifyAnalyzerError } from "../../lib/analyzer/errors";
import { displayRepositoryName, isEmptyAnalysis } from "../../lib/analyzer/presentation";
import type { CanonicalAnalysisResult } from "../../types/analyzer";

// Backend codes map to their own messages.
for (const code of ["INVALID_ARCHIVE", "UNSAFE_PATH", "SYMLINK_NOT_PERMITTED", "TOO_MANY_FILES", "ARCHIVE_TOO_LARGE", "NOTHING_ANALYZABLE", "TIMED_OUT", "ARCHIVE_EXPIRED", "STORAGE_UNAVAILABLE"]) {
    const info = classifyAnalyzerError({ response: { data: { code, message: "internal /tmp/x detail" } } });
    assert.equal(info.code, code);
    assert.equal(info.message, ANALYZER_ERROR_MESSAGES[code]);
    assert.ok(!info.message.includes("/tmp"), "internals must not leak");
}
assert.equal(ANALYZER_ERROR_MESSAGES.ARCHIVE_TOO_LARGE, "ZIP is larger than 100 MB.");

// Messages thrown by the browser-side filter map to stable codes.
assert.equal(classifyAnalyzerError(new Error("Unsafe repository relative path.")).code, "UNSAFE_PATH");
assert.equal(classifyAnalyzerError(new Error("ZIP symbolic links are not permitted.")).code, "SYMLINK_NOT_PERMITTED");
assert.equal(classifyAnalyzerError(new Error("Directory exceeds maximum allowed file count (25,000 files).")).code, "TOO_MANY_FILES");
assert.equal(classifyAnalyzerError(new Error("No valid source files found in ZIP after applying exclusions.")).code, "NOTHING_ANALYZABLE");
assert.equal(classifyAnalyzerError(new Error("INVALID_ARCHIVE: Uploaded file is not a valid ZIP archive format.")).code, "INVALID_ARCHIVE");

// Network failure is plain; unknown errors fall back to the last-resort message.
assert.equal(classifyAnalyzerError(new TypeError("Failed to fetch")).code, "SERVICE_UNAVAILABLE");
assert.equal(classifyAnalyzerError(new Error("kaboom at /srv/app.go:12")).message, "Repository analysis failed.");
assert.equal(analyzerTaskFailureMessage("SYMLINK_NOT_PERMITTED", "x"), ANALYZER_ERROR_MESSAGES.SYMLINK_NOT_PERMITTED);
assert.equal(analyzerTaskFailureMessage(undefined, "Repository was not found or is inaccessible."), "Repository was not found or is inaccessible.");

// Names never expose storage keys or UUIDs.
assert.equal(displayRepositoryName("owned/abc/repository_analyzer/0391df11-2fdf-49c8-81d1-d45b98db4753.zip", "my-repo.zip"), "my-repo");
assert.equal(displayRepositoryName("0391df11-2fdf-49c8-81d1-d45b98db4753"), "Repository");
assert.equal(displayRepositoryName("a-platen-document.zip"), "a-platen-document");

const empty = {
    metrics: { languages: [] }, technologies: [], routes: [],
    dependencies: { runtime: [], development: [] }, environment: { variables: [] },
} as unknown as CanonicalAnalysisResult;
assert.equal(isEmptyAnalysis(empty), true);
assert.equal(isEmptyAnalysis({ ...empty, metrics: { languages: [{ name: "Go" }] } } as unknown as CanonicalAnalysisResult), false);
console.log("analyzer error mapping verified ✓");
