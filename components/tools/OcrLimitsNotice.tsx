"use client";

import { Info } from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import {
    OCR_DEFAULT_MAX_LANGUAGES,
    OCR_MAX_PAGES,
    OCR_MAX_UPLOAD_MB,
    OCR_RETENTION_NOTICE,
    OCR_UPLOAD_NOTICE,
} from "@/lib/ocrLimits";

type OcrLimitsNoticeProps = {
    kind: "pdf" | "images";
    maxLanguages?: number;
};

/**
 * Compact limits and privacy summary for the OCR workspaces. Quota wording is
 * shown only when the backend reports that processing-unit limits are enforced
 * (billing_policy from /api/auth/session); in free mode nothing about quotas
 * is displayed.
 */
export default function OcrLimitsNotice({ kind, maxLanguages }: OcrLimitsNoticeProps) {
    const { billingPolicy } = useAuth();
    const languages = maxLanguages && maxLanguages > 0 ? maxLanguages : OCR_DEFAULT_MAX_LANGUAGES;
    const accepted = kind === "pdf"
        ? `PDF up to ${OCR_MAX_UPLOAD_MB} MB and ${OCR_MAX_PAGES} pages`
        : `JPG, PNG or WebP, up to ${OCR_MAX_PAGES} images and ${OCR_MAX_UPLOAD_MB} MB in total`;

    return (
        <div data-testid="ocr-limits-notice" className="mt-5 flex items-start gap-2 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] p-3 text-xs leading-relaxed text-[var(--muted)]">
            <Info size={14} className="mt-0.5 shrink-0 text-[var(--primary)]" aria-hidden="true" />
            <p>
                {accepted}, with up to {languages} languages per run. {OCR_UPLOAD_NOTICE} {OCR_RETENTION_NOTICE}
                {billingPolicy?.processing_unit_limits_enforced === true && " Each run uses processing units from your plan or guest allowance."}
            </p>
        </div>
    );
}
