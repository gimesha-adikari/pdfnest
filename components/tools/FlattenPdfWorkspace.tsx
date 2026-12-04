"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { PDFDocument } from "pdf-lib";
import { handleClientError } from "@/lib/errorHandler";
import { useAuth } from "@/context/AuthContext";
import { useSharedTool } from "@/app/(site)/[toolId]/ClientToolLayout";
import PdfFileInfo from "@/components/pdf/PdfFileInfo";
import PdfActionButton from "@/components/pdf/PdfActionButton";
import PdfToolHero from "@/components/pdf/PdfToolHero";
import { ExecutionManager } from "@/lib/execution/ExecutionManager";
import { inspectInteractivity, KEPT_REASON_LABEL, type InteractivitySummary } from "@/lib/execution/pdftools/flatten";

export default function FlattenPdfWorkspace() {
    const { requireAuth } = useAuth();
    const router = useRouter();
    const { toolId, file, setFile, setDownloadData } = useSharedTool();

    const [summary, setSummary] = useState<InteractivitySummary | null>(null);
    const [readError, setReadError] = useState<string | null>(null);
    const [isReading, setIsReading] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);

    useEffect(() => {
        if (!file) return;
        let cancelled = false;
        (async () => {
            setIsReading(true);
            setSummary(null);
            setReadError(null);
            try {
                const doc = await PDFDocument.load(await file.arrayBuffer());
                if (!cancelled) setSummary(inspectInteractivity(doc));
            } catch (error) {
                console.error(error);
                if (!cancelled) {
                    setReadError("This PDF could not be read in your browser. If it is password-protected, unlock it first.");
                }
            } finally {
                if (!cancelled) setIsReading(false);
            }
        })();
        return () => { cancelled = true; };
    }, [file]);

    const flattenEntries = summary ? Object.entries(summary.flattenable) : [];
    const nothingToFlatten = summary !== null && summary.formFields === 0 && flattenEntries.length === 0;

    const handleFlatten = () => {
        setDownloadData(null);
        requireAuth(async () => {
            if (!file) return;
            try {
                setIsProcessing(true);
                const result = await ExecutionManager.run({ tool: "flatten", files: [file], mode: "device" });
                setDownloadData({ blob: result.blob, fileName: result.fileName });
                router.push(`/${toolId}/download`);
            } catch (err) {
                console.error(err);
                handleClientError(err);
            } finally {
                setIsProcessing(false);
            }
        });
    };

    if (!file) return null;

    return (
        <>
            <PdfToolHero
                title="Flatten PDF"
                description="Bake form fields and annotations that have a stored appearance into the page so they can no longer be edited. This page lists exactly what your file contains and what will change."
            />

            <div className="mt-12 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-8 ">
                <div className="space-y-6">
                    <PdfFileInfo file={file} onClear={() => { setFile(null); router.push(`/${toolId}`); }} />

                    <section aria-labelledby="flatten-found" className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] p-5">
                        <h3 id="flatten-found" className="mb-3 font-display text-[22px] leading-7 tracking-[-0.25px] font-medium">What is in this PDF</h3>
                        {isReading && (
                            <p className="flex items-center gap-2 text-sm text-[var(--muted)]">
                                <Loader2 size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> Inspecting the file…
                            </p>
                        )}
                        {readError && <p role="alert" className="text-sm text-[var(--foreground)]">{readError}</p>}
                        {summary && (
                            <div className="grid gap-4 md:grid-cols-2">
                                <div data-testid="flatten-will">
                                    <h4 className="text-sm font-medium">Will be flattened</h4>
                                    {nothingToFlatten ? (
                                        <p className="mt-2 text-sm text-[var(--muted)]">
                                            Nothing. This PDF has no form fields and no annotations with a stored appearance, so flattening would not change it.
                                        </p>
                                    ) : (
                                        <ul className="mt-2 list-disc pl-5 text-sm">
                                            {summary.formFields > 0 && (
                                                <li>{summary.formFields} form {summary.formFields === 1 ? "field" : "fields"}</li>
                                            )}
                                            {flattenEntries.map(([type, count]) => (
                                                <li key={type}>{count} {type} {count === 1 ? "annotation" : "annotations"}</li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                                <div data-testid="flatten-kept">
                                    <h4 className="text-sm font-medium">Stays as it is</h4>
                                    {summary.kept.length === 0 ? (
                                        <p className="mt-2 text-sm text-[var(--muted)]">Nothing else.</p>
                                    ) : (
                                        <ul className="mt-2 list-disc pl-5 text-sm">
                                            {summary.kept.map((item) => (
                                                <li key={`${item.subtype}-${item.reason}`}>
                                                    {item.count} {item.subtype} ({KEPT_REASON_LABEL[item.reason]})
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                            </div>
                        )}
                    </section>

                    <div className="rounded-[var(--radius-press)] border border-[var(--warning)] bg-[var(--warning-subtle)] p-4 text-xs text-[var(--muted)]">
                        <p className="font-semibold">Limits</p>
                        <ul className="mt-1 list-disc pl-5">
                            <li>Only annotations that carry a stored appearance can be baked in. Others are listed above and left untouched.</li>
                            <li>Digital signature fields are flattened too, which invalidates the signature.</li>
                            <li>XFA (dynamic) forms are not flattened; their fields keep working only in viewers that support XFA.</li>
                            <li>Flattening cannot be undone. Your original file is not changed; keep it if you need the editable version.</li>
                        </ul>
                    </div>

                    <PdfActionButton
                        text="Flatten PDF"
                        loadingText="Flattening in your browser..."
                        loading={isProcessing}
                        disabled={!summary || nothingToFlatten}
                        onClick={handleFlatten}
                    />
                </div>
            </div>
        </>
    );
}
