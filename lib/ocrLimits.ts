/**
 * User-facing OCR limits. These mirror the server defaults (pdfnest-backend
 * internal/ocrv2/service.go: OCR_V2_MAX_PAGES / OCR_V2_MAX_BYTES, and the API
 * request body limit in main.go; worker result retention in
 * internal/worker/durability.go: WorkerResultRetention). The server stays the
 * authority; update these if the defaults change.
 */
export const OCR_MAX_PAGES = 150;
export const OCR_MAX_UPLOAD_MB = 100;
export const OCR_DEFAULT_MAX_LANGUAGES = 3;
export const OCR_RESULT_RETENTION_HOURS = 24;

export const OCR_UPLOAD_NOTICE = "Your file is uploaded to our servers to be processed.";
export const OCR_RETENTION_NOTICE = `Results stay available for ${OCR_RESULT_RETENTION_HOURS} hours so you can come back to them, then they are scheduled for deletion.`;
