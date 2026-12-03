"use client";

import { ExecutionError } from "../types";
import { SANITIZE_OPTIONS, loadForSanitize, sanitizeDocument, saveSanitized, type SanitizeOption } from "./sanitize";

/** Execution entry for "sanitize_pdf": params.options is a list of SanitizeOption names. */
export async function executeSanitizePdf(
    file: File,
    params: Record<string, unknown>,
    originalPassword?: string,
): Promise<Blob> {
    if (originalPassword) {
        throw new ExecutionError("UNSUPPORTED_CLIENT_OP", "Password-protected files must be unlocked before sanitizing.");
    }
    const requested = Array.isArray(params.options) ? params.options : [];
    const options = new Set(requested.filter((o): o is SanitizeOption => SANITIZE_OPTIONS.includes(o as SanitizeOption)));
    if (options.size === 0) throw new ExecutionError("INVALID_INPUT", "Choose at least one thing to remove.");
    let doc;
    try {
        doc = await loadForSanitize(await file.arrayBuffer());
    } catch (error) {
        throw new ExecutionError("CLIENT_FAILURE", "This PDF could not be read in your browser. If it is password-protected, unlock it first.", error);
    }
    sanitizeDocument(doc, options);
    const bytes = await saveSanitized(doc);
    return new Blob([bytes as BlobPart], { type: "application/pdf" });
}
