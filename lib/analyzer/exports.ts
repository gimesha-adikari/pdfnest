import { strToU8, zipSync } from "fflate";
import type { AnalyzerDocFile } from "../../types/analyzer";

/** A data URI for an SVG string. SVG is shown only through <img src>, never injected into the DOM. */
export function svgDataUri(svg: string): string {
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** A file-name-safe version of a repository name. */
export function safeFileStem(name: string | undefined, fallback = "repo"): string {
    return (name ?? "").replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || fallback;
}

/**
 * Builds a ZIP from the server-provided text files with fflate. Nothing is generated here: each
 * entry is exactly the text the preview shows. Paths are flattened and de-duplicated defensively.
 */
export function buildDocsZipBytes(docs: AnalyzerDocFile[]): Uint8Array {
    const files: Record<string, Uint8Array> = {};
    for (const d of docs) {
        let name = d.path.replace(/\\/g, "/").split("/").filter((p) => p && p !== "." && p !== "..").join("/") || "file.txt";
        while (files[name]) name = `_${name}`;
        files[name] = strToU8(d.content);
    }
    return zipSync(files, { level: 6, mtime: new Date("2000-01-01T00:00:00Z") });
}

/** Saves text or bytes as a file download. */
export function downloadBlob(name: string, data: BlobPart, type: string) {
    const blob = new Blob([data], { type });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
}
