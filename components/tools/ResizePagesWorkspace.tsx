"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PDFDocument } from "pdf-lib";
import { handleClientError } from "@/lib/errorHandler";
import { useAuth } from "@/context/AuthContext";
import { useSharedTool } from "@/app/(site)/[toolId]/ClientToolLayout";
import PdfFileInfo from "@/components/pdf/PdfFileInfo";
import PdfActionButton from "@/components/pdf/PdfActionButton";
import PdfToolHero from "@/components/pdf/PdfToolHero";
import { ExecutionManager } from "@/lib/execution/ExecutionManager";
import { inspectInteractivity, type InteractivitySummary } from "@/lib/execution/pdftools/flatten";
import { parsePageSelection } from "@/lib/execution/pdftools/pageRange";
import {
    PRESET_SIZES,
    executeResize,
    validateResize,
    type Fit,
    type Orientation,
    type PagePreset,
    type ResizeParams,
    type Unit,
} from "@/lib/execution/pdftools/resizePages";

import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
export default function ResizePagesWorkspace() {
    const { requireAuth } = useAuth();
    const router = useRouter();
    const { toolId, file, setFile, setDownloadData } = useSharedTool();

    const [preset, setPreset] = useState<PagePreset>("a4");
    const [customWidth, setCustomWidth] = useState(210);
    const [customHeight, setCustomHeight] = useState(297);
    const [unit, setUnit] = useState<Unit>("mm");
    const [fit, setFit] = useState<Fit>("fit");
    const [orientation, setOrientation] = useState<Orientation>("auto");
    const [margin, setMargin] = useState(0);
    const [pagesText, setPagesText] = useState("");
    const [flattenFirst, setFlattenFirst] = useState(true);
    const [pageCount, setPageCount] = useState(0);
    const [interactive, setInteractive] = useState<InteractivitySummary | null>(null);
    const [readError, setReadError] = useState<string | null>(null);
    const [previewError, setPreviewError] = useState<string | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const sourceRef = useRef<PDFDocument | null>(null);
    const runIdRef = useRef(0);

    useEffect(() => {
        if (!file) return;
        let cancelled = false;
        (async () => {
            try {
                const doc = await PDFDocument.load(await file.arrayBuffer());
                if (cancelled) return;
                sourceRef.current = doc;
                setPageCount(doc.getPageCount());
                setInteractive(inspectInteractivity(doc));
            } catch (error) {
                console.error(error);
                if (!cancelled) setReadError("This PDF could not be read in your browser. If it is password-protected, unlock it first.");
            }
        })();
        return () => { cancelled = true; };
    }, [file]);

    const selection = useMemo(() => (pagesText.trim() && pageCount ? parsePageSelection(pagesText, pageCount) : null), [pagesText, pageCount]);
    const pageError = selection && !selection.ok ? selection.error : null;
    const params: ResizeParams = useMemo(
        () => ({ preset, customWidth, customHeight, unit, fit, orientation, margin, pages: pagesText, flattenFirst }),
        [preset, customWidth, customHeight, unit, fit, orientation, margin, pagesText, flattenFirst],
    );
    const problem = pageError ?? validateResize(params);
    const firstTarget = selection?.ok ? selection.pages[0] : 1;
    const hasInteractive = interactive !== null && (interactive.formFields > 0 || Object.keys(interactive.flattenable).length > 0);
    const hasLinksOrOthers = interactive !== null && interactive.kept.length > 0;

    useEffect(() => {
        const source = sourceRef.current;
        if (!source || problem || pageCount === 0) return;
        const runId = ++runIdRef.current;
        const timer = setTimeout(async () => {
            try {
                const copy = await PDFDocument.create();
                const [page] = await copy.copyPages(source, [firstTarget - 1]);
                copy.addPage(page);
                await executeResize(copy, { ...params, pages: "" });
                const bytes = await copy.save();
                const pdfjsLib = await import("pdfjs-dist");
                pdfjsLib.GlobalWorkerOptions.workerSrc = window.location.origin + "/pdf.worker.mjs";
                const task = pdfjsLib.getDocument({ data: bytes });
                const pdf = await task.promise;
                const rendered = await pdf.getPage(1);
                const viewport = rendered.getViewport({ scale: 1 });
                const scale = Math.min(1, 520 / viewport.width) * (window.devicePixelRatio || 1);
                const scaled = rendered.getViewport({ scale });
                const canvas = canvasRef.current;
                if (canvas && runId === runIdRef.current) {
                    canvas.width = scaled.width;
                    canvas.height = scaled.height;
                    await rendered.render({ canvas, canvasContext: canvas.getContext("2d")!, viewport: scaled }).promise;
                    setPreviewError(null);
                }
                await task.destroy();
            } catch (error) {
                console.error(error);
                if (runId === runIdRef.current) setPreviewError("The preview could not be drawn for this page.");
            }
        }, 250);
        return () => clearTimeout(timer);
    }, [params, pageCount, firstTarget, problem]);

    const handleResize = () => {
        setDownloadData(null);
        requireAuth(async () => {
            if (!file || problem) return;
            try {
                setIsProcessing(true);
                const result = await ExecutionManager.run({
                    tool: "resize_pdf",
                    files: [file],
                    params: { ...params },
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
                title="Resize PDF Pages"
                description="Scale the pages of your PDF to A3, A4, A5, Letter, Legal or a custom size. Content is scaled evenly, never stretched."
            />

            <div className="mt-12 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-8 ">
                <div className="space-y-6">
                    <PdfFileInfo file={file} onClear={() => { setFile(null); router.push(`/${toolId}`); }} />
                    {readError && <p role="alert" className="text-sm text-[var(--foreground)]">{readError}</p>}

                    <div className="grid gap-6 lg:grid-cols-[1fr_minmax(0,340px)]">
                        <div className="space-y-6">
                            <fieldset className="rounded-[var(--radius-press)] border border-[var(--outline)] p-5">
                                <legend className="px-2 text-lg font-semibold">New size</legend>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    <div>
                                        <label htmlFor="rs-preset" className="block text-sm font-medium">Page size</label>
                                        <Select id="rs-preset" value={preset} onChange={(e) => setPreset(e.target.value as PagePreset)}>
                                            {(Object.keys(PRESET_SIZES) as (keyof typeof PRESET_SIZES)[]).map((key) => (
                                                <option key={key} value={key}>{PRESET_SIZES[key].label}</option>
                                            ))}
                                            <option value="custom">Custom size</option>
                                        </Select>
                                    </div>
                                    <div>
                                        <label htmlFor="rs-orientation" className="block text-sm font-medium">Orientation</label>
                                        <Select id="rs-orientation" value={orientation} onChange={(e) => setOrientation(e.target.value as Orientation)}>
                                            <option value="auto">Match each page</option>
                                            <option value="portrait">Portrait</option>
                                            <option value="landscape">Landscape</option>
                                        </Select>
                                    </div>
                                </div>
                                {preset === "custom" && (
                                    <div className="mt-3 grid gap-3 sm:grid-cols-3">
                                        <div>
                                            <label htmlFor="rs-width" className="block text-sm font-medium">Width</label>
                                            <Input id="rs-width" type="number" min={0} step="any" value={customWidth} onChange={(e) => setCustomWidth(Number(e.target.value))} />
                                        </div>
                                        <div>
                                            <label htmlFor="rs-height" className="block text-sm font-medium">Height</label>
                                            <Input id="rs-height" type="number" min={0} step="any" value={customHeight} onChange={(e) => setCustomHeight(Number(e.target.value))} />
                                        </div>
                                        <div>
                                            <label htmlFor="rs-unit" className="block text-sm font-medium">Unit</label>
                                            <Select id="rs-unit" value={unit} onChange={(e) => setUnit(e.target.value as Unit)}>
                                                <option value="mm">Millimetres</option>
                                                <option value="in">Inches</option>
                                                <option value="pt">Points</option>
                                            </Select>
                                        </div>
                                    </div>
                                )}
                                <p className="mt-2 text-xs text-[var(--muted)]">
                                    Sizes are given portrait. &quot;Match each page&quot; turns the new page to landscape when the original page is wider than it is tall.
                                </p>
                            </fieldset>

                            <fieldset className="rounded-[var(--radius-press)] border border-[var(--outline)] p-5">
                                <legend className="px-2 text-lg font-semibold">Scaling</legend>
                                <div className="space-y-2 text-sm">
                                    <label className="flex items-start gap-2">
                                        <input type="radio" name="rs-fit" checked={fit === "fit"} onChange={() => setFit("fit")} className="mt-1 accent-[var(--primary)]" />
                                        <span><span className="font-medium">Fit</span> – scale the whole page to fit inside the new page, centred, with a margin.</span>
                                    </label>
                                    <label className="flex items-start gap-2">
                                        <input type="radio" name="rs-fit" checked={fit === "fill"} onChange={() => setFit("fill")} className="mt-1 accent-[var(--primary)]" />
                                        <span><span className="font-medium">Fill</span> – scale to cover the new page. Parts that do not fit fall outside the page edge: they are hidden, not deleted from the file.</span>
                                    </label>
                                </div>
                                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                                    <div>
                                        <label htmlFor="rs-margin" className="block text-sm font-medium">Margin for Fit (pt)</label>
                                        <Input id="rs-margin" type="number" min={0} max={300} value={margin} disabled={fit === "fill"} onChange={(e) => setMargin(Number(e.target.value))} />
                                    </div>
                                    <div>
                                        <label htmlFor="rs-pages" className="block text-sm font-medium">Pages (blank for all)</label>
                                        <Input id="rs-pages" type="text" placeholder="1,3-5" value={pagesText} onChange={(e) => setPagesText(e.target.value)} className="font-mono" />
                                    </div>
                                </div>
                                <p className="mt-2 text-xs text-[var(--muted)]">
                                    {pageCount > 0 ? `This document has ${pageCount} ${pageCount === 1 ? "page" : "pages"}. ` : ""}
                                    Pages you leave out keep their size.
                                </p>
                            </fieldset>

                            <section aria-labelledby="rs-interactive" className="rounded-[var(--radius-press)] border border-[var(--outline)] p-5">
                                <h3 id="rs-interactive" className="font-display text-[22px] leading-7 tracking-[-0.25px] font-medium">Annotations, links and forms</h3>
                                <p className="mt-2 text-sm text-[var(--muted)]" data-testid="rs-interactive">
                                    {interactive === null
                                        ? "Inspecting the file…"
                                        : !hasInteractive && !hasLinksOrOthers
                                            ? "This PDF has no annotations, links or form fields."
                                            : `This PDF has ${interactive.formFields} form field${interactive.formFields === 1 ? "" : "s"}, ${Object.values(interactive.flattenable).reduce((a, b) => a + b, 0)} annotation${Object.values(interactive.flattenable).reduce((a, b) => a + b, 0) === 1 ? "" : "s"} with a stored appearance and ${interactive.kept.reduce((a, k) => a + k.count, 0)} link or other annotation${interactive.kept.reduce((a, k) => a + k.count, 0) === 1 ? "" : "s"} that cannot be flattened.`}
                                </p>
                                {hasInteractive && (
                                    <label className="mt-3 flex items-start gap-2 text-sm">
                                        <input type="checkbox" checked={flattenFirst} onChange={(e) => setFlattenFirst(e.target.checked)} className="mt-1 accent-[var(--primary)]" />
                                        <span>Flatten form fields and annotations first so they stay visible. This applies to every page of the file, not only the resized ones, and they are no longer editable.</span>
                                    </label>
                                )}
                            </section>

                            <p role="alert" data-testid="rs-problem" className="min-h-[1.25rem] text-sm text-[var(--foreground)]">{problem}</p>
                        </div>

                        <section aria-labelledby="rs-preview-title">
                            <h3 id="rs-preview-title" className="mb-2 text-sm font-medium">Preview (page {firstTarget})</h3>
                            <div className="overflow-hidden rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--container)] p-2">
                                {problem ? (
                                    <p className="p-6 text-sm text-[var(--muted)]">Fix the problem on the left to see the preview.</p>
                                ) : (
                                    <canvas ref={canvasRef} role="img" aria-label={`Preview of page ${firstTarget} at the new size`} className="h-auto w-full bg-[var(--page-paper)]" data-testid="rs-preview" />
                                )}
                            </div>
                            {previewError && <p className="mt-2 text-xs text-[var(--foreground)]">{previewError}</p>}
                        </section>
                    </div>

                    <div className="rounded-[var(--radius-press)] border border-[var(--warning)] bg-[var(--warning-subtle)] p-4 text-xs text-[var(--muted)]">
                        <p className="font-semibold">What changes and what is kept</p>
                        <ul className="mt-1 list-disc pl-5">
                            <li>Text and images on the resized pages are kept and scaled evenly, so text stays selectable. Page rotation is applied, so pages look the same way up.</li>
                            <li>Links and other annotations on resized pages are removed because their positions no longer match. Form fields and annotations with a stored appearance can be flattened first (above).</li>
                            <li>Document metadata, bookmarks and attachments stay. Bookmarks still open the right page; a bookmark that targets a position on the page may point to its old position.</li>
                            <li>This is not Crop PDF: nothing is cut away unless you choose Fill, and then the overflow is only hidden.</li>
                        </ul>
                    </div>

                    <PdfActionButton
                        text="Resize pages"
                        loadingText="Resizing in your browser..."
                        loading={isProcessing}
                        disabled={Boolean(problem) || pageCount === 0}
                        onClick={handleResize}
                    />
                </div>
            </div>
        </>
    );
}
