import { ANALYZER_MAX_UPLOAD_MB } from "@/lib/analyzerLimits";

/**
 * Stable analyzer error codes (pdfnest-backend internal/analyzer: api/types.go and
 * worker/public_failure.go) and the message shown for each. Backend text is never
 * shown directly except for Git reasons, which are already application-owned.
 */
export const ANALYZER_ERROR_MESSAGES: Record<string, string> = {
    INVALID_ARCHIVE: "That file isn't a valid ZIP archive.",
    ARCHIVE_TOO_LARGE: `ZIP is larger than ${ANALYZER_MAX_UPLOAD_MB} MB.`,
    UNSAFE_PATH: "The ZIP contains an unsafe file path, so it can't be analyzed.",
    SYMLINK_NOT_PERMITTED: "The ZIP contains symbolic links, which aren't permitted. Remove them and try again.",
    TOO_MANY_FILES: "The repository has more than 25,000 files. Exclude folders such as node_modules and try again.",
    EXTRACTED_TOO_LARGE: "The ZIP expands to more than the allowed size. Exclude large folders and try again.",
    NOTHING_ANALYZABLE: "No analyzable source files were found.",
    TIMED_OUT: "The analysis took too long and was stopped. Try excluding large folders.",
    STORAGE_UNAVAILABLE: "We couldn't store your upload right now. Please try again in a few minutes.",
    ARCHIVE_EXPIRED: "The uploaded archive has expired. Upload the repository again.",
    SERVICE_UNAVAILABLE: "The analysis service is unavailable right now. Please try again shortly.",
    CANCELED: "The analysis was canceled.",
    ANALYSIS_FAILED: "Repository analysis failed.",
};

/** Messages thrown by the in-browser folder/ZIP filter, mapped to the same stable codes. */
const CLIENT_MESSAGE_CODES: ReadonlyArray<[RegExp, string]> = [
    [/unsafe repository relative path|escaped the selected root|duplicate repository relative path/i, "UNSAFE_PATH"],
    [/symbolic links? (are|is) not permitted/i, "SYMLINK_NOT_PERMITTED"],
    [/exceeds maximum allowed file count/i, "TOO_MANY_FILES"],
    [/no valid source files found|no files selected/i, "NOTHING_ANALYZABLE"],
    [/zip is larger than/i, "ARCHIVE_TOO_LARGE"],
    [/not a valid zip/i, "INVALID_ARCHIVE"],
];

export interface AnalyzerErrorInfo {
    code: string;
    message: string;
}

function codeFromText(text: string): string | undefined {
    const prefixed = /^([A-Z][A-Z_]+):/.exec(text);
    if (prefixed && (prefixed[1] in ANALYZER_ERROR_MESSAGES || prefixed[1] === "UPLOAD_FAILED")) return prefixed[1];
    return CLIENT_MESSAGE_CODES.find(([re]) => re.test(text))?.[1];
}

/**
 * Turn a thrown value, an axios-style error, or a backend (code, message) pair into
 * a stable code and a user-facing message. Unknown input yields the fallback message.
 */
export function classifyAnalyzerError(err: unknown, fallback = ANALYZER_ERROR_MESSAGES.ANALYSIS_FAILED): AnalyzerErrorInfo {
    let code: string | undefined;
    let text = "";
    if (err && typeof err === "object") {
        const ax = err as { response?: { data?: { code?: unknown; message?: unknown } }; message?: unknown };
        const data = ax.response?.data;
        if (typeof data?.code === "string") code = data.code;
        if (typeof data?.message === "string") text = data.message;
        if (!text && typeof ax.message === "string") text = ax.message;
    } else if (typeof err === "string") {
        text = err;
    }
    code = code ?? codeFromText(text);
    if (code && ANALYZER_ERROR_MESSAGES[code]) return { code, message: ANALYZER_ERROR_MESSAGES[code] };
    if (/^git_|ssrf|repository (host|url|was|authentication|could)|could not connect to the repository/i.test(`${code ?? ""} ${text}`) && text) {
        return { code: code ?? "ACQUISITION_FAILED", message: text.replace(/^[A-Z_]+:\s*/, "") };
    }
    if (/failed to fetch|network ?error|load failed/i.test(text)) {
        return { code: "SERVICE_UNAVAILABLE", message: ANALYZER_ERROR_MESSAGES.SERVICE_UNAVAILABLE };
    }
    return { code: code ?? "ANALYSIS_FAILED", message: fallback };
}

/** Message for a task failure reported by the backend (errorCode is authoritative). */
export function analyzerTaskFailureMessage(errorCode?: string, errorMessage?: string): string {
    return classifyAnalyzerError({ response: { data: { code: errorCode, message: errorMessage } } }).message;
}
