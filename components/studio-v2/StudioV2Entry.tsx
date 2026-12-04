"use client";

import React, { useCallback } from "react";
import { FileUp, Loader2, AlertTriangle } from "lucide-react";
import Link from "next/link";
import PdfUploader from "@/components/pdf/PdfUploader";
import BackendUnavailableNotice from "@/components/pdf/BackendUnavailableNotice";
import { useBackendHealth } from "@/context/BackendHealthContext";
import { RETENTION_DETAILS_HREF, STUDIO_SESSION_STORAGE_COPY } from "@/lib/processingCopy";
import { validateStudioPdfSourceFile } from "@/lib/studio-v2/sourceAdmission";

interface StudioV2EntryProps {
  isCreating: boolean;
  error: string | null;
  onUpload: (file: File) => Promise<unknown>;
  onFilesSelected?: () => void;
}

// The entry page is intentionally narrow: it collects a real PDF and hands it
// to the backend-owned Studio initializer. It never invents page metadata.
export const StudioV2Entry: React.FC<StudioV2EntryProps> = ({
  isCreating,
  error,
  onUpload,
  onFilesSelected,
}) => {
  // Studio runs entirely in backend-owned sessions, so it follows the same
  // availability rule as other backend-only tools.
  const { isAvailable } = useBackendHealth();
  const onFilesAccepted = useCallback(
    (files: File[]) => {
      const file = files[0];
      if (file && !isCreating) {
        void onUpload(file).catch(() => {
          // The hook exposes a user-facing server validation error below.
        });
      }
    },
    [isCreating, onUpload]
  );

  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)] flex items-center justify-center p-6">
      <section className="w-full max-w-xl rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] p-6 sm:p-9 ">
        <div className="mb-7 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--accent-subtle)] text-[var(--foreground)]">
            <FileUp className="h-6 w-6" />
          </div>
          <p className="text-[11px] font-semibold tracking-[0.22em] text-[var(--foreground)]">PLATEN</p>
          <h1 className="mt-2 text-xl font-semibold text-[var(--foreground)]">Open a PDF in Studio</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Choose a PDF to create a new Studio document. Your source file and Version 0 are initialized securely by the backend.
          </p>
          <p className="mt-2 text-xs text-[var(--muted)]">
            {STUDIO_SESSION_STORAGE_COPY}{" "}
            <Link href={RETENTION_DETAILS_HREF} className="underline underline-offset-2 hover:text-[var(--foreground)]">
              Retention details
            </Link>
          </p>
        </div>

        {isCreating ? (
          <div className="flex min-h-52 flex-col items-center justify-center rounded-[var(--radius-press)] border border-dashed border-[var(--outline)] bg-[var(--accent-subtle)] text-center">
            <Loader2 className="h-7 w-7 animate-spin text-[var(--foreground)]" />
            <p className="mt-3 text-sm font-medium text-[var(--foreground)]">Preparing Studio document…</p>
            <p className="mt-1 text-xs text-[var(--muted)]">Validating the PDF and building Version 0.</p>
          </div>
        ) : !isAvailable ? (
          <BackendUnavailableNotice toolName="PDF Studio" />
        ) : (
          <PdfUploader
            title="Upload or drop a PDF"
            description="PDF source files up to 50 MiB. Studio will inspect the source before opening it."
            validateFile={validateStudioPdfSourceFile}
            onFilesSelected={onFilesSelected}
            accept="application/pdf,.pdf"
            multiple={false}
            bypassEncryptionCheck
            protectedFileHandling="cloud-session-consent"
            onFilesAccepted={onFilesAccepted}
          />
        )}

        {error && (
          <p role="alert" className="mt-4 flex items-start gap-2 rounded-[var(--radius-press)] border border-[var(--outline)] border-l-2 border-l-[var(--error)] bg-[var(--surface)] px-3 py-2 text-left text-[13px] leading-[19px] text-[var(--foreground)]">
            <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0 text-[var(--error)]" aria-hidden="true" />
            <span>{error}</span>
          </p>
        )}
      </section>
    </main>
  );
};
