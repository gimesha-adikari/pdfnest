// Repository Analyzer upload limit. Mirrors pdfnest-backend config.MaxRequestBodyBytes
// (the server rejects larger request bodies), exposed to the analyzer as
// MaxUploadArchiveBytes in internal/analyzer/api/limits.go. Keep the three in step.
export const ANALYZER_MAX_UPLOAD_MB = 100;
export const ANALYZER_MAX_UPLOAD_BYTES = ANALYZER_MAX_UPLOAD_MB * 1024 * 1024;
/** Archive size is checked after local filtering, so excluded folders do not count. */
export const ANALYZER_ZIP_TOO_LARGE_MESSAGE = `ZIP is larger than ${ANALYZER_MAX_UPLOAD_MB} MB.`;
