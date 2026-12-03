import { requestR2PresignedUploads, uploadFileToPresignedUrl } from "./r2";
import { ANALYZER_MAX_UPLOAD_BYTES, ANALYZER_ZIP_TOO_LARGE_MESSAGE } from "@/lib/analyzerLimits";

export interface AnalyzerUploadResult {
    storageKey: string;
    fileName: string;
    sha256?: string;
    size: number;
    repositoryName: string;
}

function getBackendBaseUrl(): string {
    if (typeof window !== "undefined") {
        return process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
    }
    return process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
}

/**
 * uploadArchiveToStorage uploads a ZIP file or bundled directory to authoritative storage.
 * It first tries R2 presigned uploads if configured; if unavailable, it seamlessly uploads
 * directly via multipart POST to /api/v1/analyzer/upload on the backend.
 *
 * If persistence fails, it throws a classified error and NEVER returns a fake key.
 */
export async function uploadArchiveToStorage(
    file: File | Blob,
    fileName: string,
    repositoryName?: string,
    signal?: AbortSignal,
    options?: { skipPresign?: boolean },
): Promise<AnalyzerUploadResult> {
    if (signal?.aborted) throw new DOMException("Repository upload cancelled", "AbortError");
    if (file.size > ANALYZER_MAX_UPLOAD_BYTES) throw new Error(ANALYZER_ZIP_TOO_LARGE_MESSAGE);
    const safeName = fileName.endsWith(".zip") ? fileName : `${fileName}.zip`;
    const cleanRepoName = repositoryName || safeName.replace(/\.zip$/i, "") || "repository";

    // 1. Try R2 Presigned Upload if available (presign requires an account; guests go straight to step 2)
    try {
        if (options?.skipPresign) throw new Error("presign skipped for guest");
        const uploadableFile = file instanceof File ? file : new File([file], safeName, { type: "application/zip" });
        const fileLike = {
            name: safeName,
            size: uploadableFile.size,
            type: "application/zip",
        };

        const presigned = await requestR2PresignedUploads([fileLike], {
            purpose: "repository_analyzer",
            prefix: "repositories/raw",
            signal,
        });

        if (presigned && presigned[0]?.uploadUrl && presigned[0]?.key) {
            await uploadFileToPresignedUrl(uploadableFile, presigned[0], signal);
            return {
                storageKey: presigned[0].key,
                fileName: safeName,
                size: uploadableFile.size,
                repositoryName: cleanRepoName,
            };
        }
    } catch {
        if (signal?.aborted) throw new DOMException("Repository upload cancelled", "AbortError");
        // R2 not configured or presign failed -> fall through to direct multipart backend upload
    }

    // 2. Direct Multipart Upload to Backend
    const formData = new FormData();
    formData.append("file", file, safeName);
    if (cleanRepoName) {
        formData.append("repositoryName", cleanRepoName);
    }

    const endpoint = `${getBackendBaseUrl()}/api/v1/analyzer/upload`;
    let response: Response;
    try {
        response = await fetch(endpoint, {
            method: "POST",
            credentials: "include",
            body: formData,
            signal,
        });
    } catch (networkErr: unknown) {
        const msg = networkErr instanceof Error ? networkErr.message : "Network error";
        throw new Error(`UPLOAD_FAILED: Could not connect to backend upload service (${msg})`);
    }

    if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        const code = errJson.code || "UPLOAD_FAILED";
        const message = errJson.message || `Upload failed with HTTP ${response.status}`;
        throw new Error(`${code}: ${message}`);
    }

    const result = (await response.json()) as AnalyzerUploadResult;
    if (!result.storageKey) {
        throw new Error("UPLOAD_FAILED: Server did not return a valid storage key.");
    }

    return result;
}
