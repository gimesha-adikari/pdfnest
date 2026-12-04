"use client";

import React from "react";
import PdfUploader from "@/components/pdf/PdfUploader";

interface StudioWelcomeProps {
    onFilesAccepted: (files: File[]) => Promise<void>;
    onFilesSelected: (files: File[]) => void;
    errorMessage: string | null;
}

export default function StudioWelcome({
                                          onFilesAccepted,
                                          onFilesSelected,
                                          errorMessage,
                                      }: StudioWelcomeProps) {
    return (
        <div className="w-full rounded-[var(--radius-press)] border border-[color:var(--outline)] bg-[var(--surface)] p-6 ">
            <PdfUploader
                onFilesAccepted={onFilesAccepted}
                onFilesSelected={onFilesSelected}
                title="Upload a PDF to start the Studio"
                description="This Studio handles upload and preview as the base editing shell."
                accept=".pdf,.pns"
                multiple={false}
            />

            {errorMessage && (
                <p className="mt-4 text-sm text-[var(--error)]">
                    {errorMessage}
                </p>
            )}
        </div>
    );
}
