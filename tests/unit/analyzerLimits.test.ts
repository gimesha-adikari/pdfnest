import assert from "node:assert/strict";
import { ANALYZER_MAX_UPLOAD_BYTES, ANALYZER_MAX_UPLOAD_MB, ANALYZER_ZIP_TOO_LARGE_MESSAGE } from "../../lib/analyzerLimits";

assert.equal(ANALYZER_MAX_UPLOAD_BYTES, ANALYZER_MAX_UPLOAD_MB * 1024 * 1024);
// Must equal pdfnest-backend config.MaxRequestBodyBytes (100 MiB).
assert.equal(ANALYZER_MAX_UPLOAD_MB, 100);
assert.equal(ANALYZER_ZIP_TOO_LARGE_MESSAGE, "ZIP is larger than 100 MB.");
