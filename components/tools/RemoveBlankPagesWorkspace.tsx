"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FileMinus, Loader2 } from "lucide-react";
import { handleClientError } from "@/lib/errorHandler";
import { useAuth } from "@/context/AuthContext";
import { useSharedTool } from "@/app/(site)/[toolId]/ClientToolLayout";
import PdfFileInfo from "@/components/pdf/PdfFileInfo";
import PdfActionButton from "@/components/pdf/PdfActionButton";
import PdfToolHero from "@/components/pdf/PdfToolHero";
import PageThumbGrid from "@/components/tools/PageThumbGrid";
import { ExecutionManager } from "@/lib/execution/ExecutionManager";
import { scanInkCoverage } from "@/lib/execution/pdftools/blankPageScan";
import {
    DEFAULT_SENSITIVITY, detectBlankPages, formatPercent, SENSITIVITY_MAX, SENSITIVITY_MIN, sensitivityToThreshold,
} from "@/lib/execution/pdftools/blankPages";
import { formatPageSelection } from "@/lib/execution/pdftools/pageRange";

export default function RemoveBlankPagesWorkspace() {
    const { requireAuth } = useAuth();
    const router = useRouter();
    const { toolId, file, setFile, setDownloadData } = useSharedTool();

    const [coverage, setCoverage] = useState<number[] | null>(null);
    const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
    const [scanError, setScanError] = useState<string | null>(null);
    const [sensitivity, setSensitivity] = useState(DEFAULT_SENSITIVITY);
    /** Pages the user flipped by hand: true = remove, false = keep. Wins over detection. */
    const [overrides, setOverrides] = useState<Map<number, boolean>>(new Map());
    const [isProcessing, setIsProcessing] = useState(false);

    useEffect(() => {
        if (!file) return;
        const controller = new AbortController();
        (async () => {
            setCoverage(null);
            setScanError(null);
            setOverrides(new Map());
            setSensitivity(DEFAULT_SENSITIVITY);
            setProgress({ done: 0, total: 0 });
            try {
                const result = await scanInkCoverage(file, (done, total) => setProgress({ done, total }), controller.signal);
                if (!controller.signal.aborted) setCoverage(result);
            } catch (error) {
                if (controller.signal.aborted) return;
                console.error(error);
                setScanError("This PDF could not be scanned in your browser. If it is password-protected, unlock it first.");
            } finally {
                if (!controller.signal.aborted) setProgress(null);
            }
        })();
        return () => controller.abort();
    }, [file]);

    const detected = useMemo(() => new Set(coverage ? detectBlankPages(coverage, sensitivity) : []), [coverage, sensitivity]);
    const toRemove = useMemo(() => {
        const result = new Set<number>();
        const total = coverage?.length ?? 0;
        for (let page = 1; page <= total; page++) {
            if (overrides.get(page) ?? detected.has(page)) result.add(page);
        }
        return result;
    }, [coverage, detected, overrides]);

    const toggle = (page: number) => {
        setOverrides((previous) => {
            const next = new Map(previous);
            next.set(page, !toRemove.has(page));
            return next;
        });
    };

    const total = coverage?.length ?? 0;
    const removesEverything = total > 0 && toRemove.size === total;

    const handleRemove = () => {
        setDownloadData(null);
        requireAuth(async () => {
            if (!file || toRemove.size === 0 || removesEverything) return;
            try {
                setIsProcessing(true);
                const result = await ExecutionManager.run({
                    tool: "remove_blank_pages",
                    files: [file],
                    params: { pages: formatPageSelection(toRemove) },
                    mode: "device",
                });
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
                title="Remove Blank Pages from PDF"
                description="Your pages are scanned in your browser and blank or nearly blank ones are proposed. Review them, untick any you want to keep, then remove."
            />

            <div className="mt-12 rounded-3xl border border-[color:var(--border)] bg-[var(--card)] p-8 shadow-lg">
                <div className="space-y-6">
                    <PdfFileInfo file={file} onClear={() => { setFile(null); router.push(`/${toolId}`); }} />

                    <section aria-labelledby="blank-review" className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--background)]/50 p-5">
                        <h3 id="blank-review" className="mb-4 flex items-center gap-2 text-lg font-semibold">
                            <FileMinus size={18} className="text-[var(--primary)]" aria-hidden="true" />
                            Review detected pages
                        </h3>

                        {progress && (
                            <div role="status" className="flex flex-col items-center py-12 text-[color:var(--muted)]">
                                <Loader2 size={32} className="mb-4 animate-spin text-[var(--primary)]" aria-hidden="true" />
                                <p>Scanning pages{progress.total ? ` (${progress.done} of ${progress.total})` : ""}…</p>
                            </div>
                        )}
                        {scanError && <p role="alert" className="text-sm text-rose-600">{scanError}</p>}

                        {coverage && (
                            <>
                                <div className="mb-4">
                                    <label htmlFor="blank-sensitivity" className="block text-sm font-medium">Sensitivity</label>
                                    <input
                                        id="blank-sensitivity"
                                        type="range"
                                        min={SENSITIVITY_MIN}
                                        max={SENSITIVITY_MAX}
                                        value={sensitivity}
                                        onChange={(event) => setSensitivity(Number(event.target.value))}
                                        aria-describedby="blank-sensitivity-help"
                                        className="mt-2 w-full"
                                    />
                                    <p id="blank-sensitivity-help" className="mt-1 text-xs text-[color:var(--muted)]">
                                        Pages with less than {formatPercent(sensitivityToThreshold(sensitivity))} ink are proposed as blank. Move right to
                                        also catch pages that only hold a small footer or page number; move left to propose only truly empty pages.
                                    </p>
                                </div>

                                <p data-testid="blank-summary" aria-live="polite" className="mb-3 text-sm">
                                    {toRemove.size === 0
                                        ? "No pages are marked for removal. Raise the sensitivity, or click a page to mark it."
                                        : `${toRemove.size} of ${total} pages marked for removal: ${formatPageSelection(toRemove)}`}
                                </p>

                                <PageThumbGrid
                                    file={file}
                                    pageCount={total}
                                    selected={toRemove}
                                    onToggle={(page) => toggle(page)}
                                    selectedLabel="Remove"
                                    actionLabel="Remove"
                                    detail={(page) => `ink ${formatPercent(coverage[page - 1])}`}
                                />

                                {overrides.size > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => setOverrides(new Map())}
                                        className="mt-3 text-sm font-medium text-[var(--primary)] underline"
                                    >
                                        Reset to detected pages
                                    </button>
                                )}
                                {removesEverything && (
                                    <p role="alert" className="mt-3 text-sm text-rose-600">Every page is marked. Keep at least one page.</p>
                                )}
                            </>
                        )}
                    </section>

                    <p className="text-xs text-[color:var(--muted)]">
                        Detection compares each page with its own paper colour at low resolution and ignores isolated specks and scanner edges.
                        It can misjudge very faint content, so check the marked pages before you remove them. Other content in the file, such as
                        bookmarks and form data, is left as it is.
                    </p>

                    <PdfActionButton
                        text={`Remove ${toRemove.size} ${toRemove.size === 1 ? "Page" : "Pages"}`}
                        loadingText="Removing pages in your browser..."
                        loading={isProcessing}
                        disabled={!coverage || toRemove.size === 0 || removesEverything}
                        onClick={handleRemove}
                    />
                </div>
            </div>
        </>
    );
}
