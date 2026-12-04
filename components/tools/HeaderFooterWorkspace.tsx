"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { handleClientError } from "@/lib/errorHandler";
import { useAuth } from "@/context/AuthContext";
import { useSharedTool } from "@/app/(site)/[toolId]/ClientToolLayout";
import PdfFileInfo from "@/components/pdf/PdfFileInfo";
import PdfActionButton from "@/components/pdf/PdfActionButton";
import PdfToolHero from "@/components/pdf/PdfToolHero";
import { ExecutionManager } from "@/lib/execution/ExecutionManager";
import {
    POSITIONS,
    POSITION_LABEL,
    executeHeaderFooter,
    todayIso,
    validateHeaderFooter,
    type BatesOptions,
    type HeaderFooterParams,
    type Position,
} from "@/lib/execution/pdftools/headerFooter";
import { parsePageSelection } from "@/lib/execution/pdftools/pageRange";

import { AlertCircle } from "lucide-react";
const DEFAULT_BATES: BatesOptions = { enabled: false, prefix: "", start: 1, digits: 6, suffix: "" };

export default function HeaderFooterWorkspace() {
    const { requireAuth } = useAuth();
    const router = useRouter();
    const { toolId, file, setFile, setDownloadData } = useSharedTool();

    const [texts, setTexts] = useState<Partial<Record<Position, string>>>({ bottomCenter: "Page {page} of {total}" });
    const [fontSize, setFontSize] = useState(10);
    const [margin, setMargin] = useState(24);
    const [pagesText, setPagesText] = useState("");
    const [bates, setBates] = useState<BatesOptions>(DEFAULT_BATES);
    const [pageCount, setPageCount] = useState(0);
    const [charset, setCharset] = useState<ReadonlySet<number> | null>(null);
    const [previewError, setPreviewError] = useState<string | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const sourceRef = useRef<PDFDocument | null>(null);
    const runIdRef = useRef(0);
    const date = useMemo(() => todayIso(), []);

    useEffect(() => {
        if (!file) return;
        let cancelled = false;
        (async () => {
            try {
                const doc = await PDFDocument.load(await file.arrayBuffer());
                const font = await (await PDFDocument.create()).embedFont(StandardFonts.Helvetica);
                if (cancelled) return;
                sourceRef.current = doc;
                setPageCount(doc.getPageCount());
                setCharset(new Set(font.getCharacterSet()));
            } catch (error) {
                console.error(error);
                if (!cancelled) setPreviewError("This PDF could not be read in your browser. If it is password-protected, unlock it first.");
            }
        })();
        return () => { cancelled = true; };
    }, [file]);

    const pages = useMemo(() => (pagesText.trim() && pageCount ? parsePageSelection(pagesText, pageCount) : null), [pagesText, pageCount]);
    const pageError = pages && !pages.ok ? pages.error : null;
    const params: HeaderFooterParams = useMemo(
        () => ({ texts, fontSize, margin, bates, date, pages: pages?.ok ? pages.pages : undefined }),
        [texts, fontSize, margin, bates, date, pages],
    );
    const problems = useMemo(() => (charset ? validateHeaderFooter(params, charset) : []), [params, charset]);
    const allProblems = pageError ? [pageError, ...problems] : problems;
    const firstTarget = params.pages?.[0] ?? 1;

    // Live preview: stamp a one-page copy of the first page that will be stamped, then draw it.
    useEffect(() => {
        const source = sourceRef.current;
        if (!source || !charset || allProblems.length > 0 || pageCount === 0) return;
        const runId = ++runIdRef.current;
        const timer = setTimeout(async () => {
            try {
                const copy = await PDFDocument.create();
                const [page] = await copy.copyPages(source, [firstTarget - 1]);
                copy.addPage(page);
                await executeHeaderFooter(copy, { ...params, preview: { page: firstTarget, total: pageCount, index: 0 } });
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
    }, [params, charset, pageCount, firstTarget, allProblems.length]);

    const setText = (position: Position, value: string) => setTexts((prev) => ({ ...prev, [position]: value }));

    const setBatesEnabled = (enabled: boolean) => {
        setBates((prev) => ({ ...prev, enabled }));
        if (enabled && !POSITIONS.some((p) => (texts[p] ?? "").includes("{bates}"))) {
            setTexts((prev) => (prev.bottomRight ? prev : { ...prev, bottomRight: "{bates}" }));
        }
    };

    const handleApply = () => {
        setDownloadData(null);
        requireAuth(async () => {
            if (!file || allProblems.length) return;
            try {
                setIsProcessing(true);
                const result = await ExecutionManager.run({
                    tool: "add_header_footer",
                    files: [file],
                    params: { texts, fontSize, margin, bates, date, pages: pagesText },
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

    const inputClass = "mt-1 w-full rounded-[var(--radius-press)] border border-[var(--outline)] bg-transparent px-3 py-2 text-sm";

    return (
        <>
            <PdfToolHero
                title="Add Header & Footer"
                description="Put text at the top and bottom of your pages, with page numbers, the date and optional Bates numbering. Latin text only."
            />

            <div className="mt-12 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-8 ">
                <div className="space-y-6">
                    <PdfFileInfo file={file} onClear={() => { setFile(null); router.push(`/${toolId}`); }} />

                    <div className="grid gap-6 lg:grid-cols-[1fr_minmax(0,340px)]">
                        <div className="space-y-6">
                            <fieldset className="rounded-[var(--radius-press)] border border-[var(--outline)] p-5">
                                <legend className="px-2 text-lg font-semibold">Text</legend>
                                <p className="mb-3 text-xs text-[var(--muted)]">
                                    Tokens: <code>{"{page}"}</code> page number, <code>{"{total}"}</code> page count, <code>{"{date}"}</code> today&apos;s date ({date}), <code>{"{bates}"}</code> Bates number.
                                </p>
                                <div className="grid gap-3 sm:grid-cols-3">
                                    {POSITIONS.map((position) => (
                                        <div key={position}>
                                            <label htmlFor={`hf-${position}`} className="block text-sm font-medium">{POSITION_LABEL[position]}</label>
                                            <input
                                                id={`hf-${position}`}
                                                type="text"
                                                autoComplete="off"
                                                value={texts[position] ?? ""}
                                                onChange={(e) => setText(position, e.target.value)}
                                                className={inputClass}
                                            />
                                        </div>
                                    ))}
                                </div>
                            </fieldset>

                            <fieldset className="rounded-[var(--radius-press)] border border-[var(--outline)] p-5">
                                <legend className="px-2 text-lg font-semibold">Layout</legend>
                                <div className="grid gap-3 sm:grid-cols-3">
                                    <div>
                                        <label htmlFor="hf-size" className="block text-sm font-medium">Font size (pt)</label>
                                        <input id="hf-size" type="number" min={4} max={72} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} className={inputClass} />
                                    </div>
                                    <div>
                                        <label htmlFor="hf-margin" className="block text-sm font-medium">Margin (pt)</label>
                                        <input id="hf-margin" type="number" min={0} max={300} value={margin} onChange={(e) => setMargin(Number(e.target.value))} className={inputClass} />
                                    </div>
                                    <div>
                                        <label htmlFor="hf-pages" className="block text-sm font-medium">Pages (blank for all)</label>
                                        <input id="hf-pages" type="text" placeholder="1,3-5" value={pagesText} onChange={(e) => setPagesText(e.target.value)} className={`${inputClass} font-mono`} />
                                    </div>
                                </div>
                                <p className="mt-2 text-xs text-[var(--muted)]">
                                    {pageCount > 0 ? `This document has ${pageCount} ${pageCount === 1 ? "page" : "pages"}. ` : ""}
                                    Margin is measured to the baseline at the bottom and to the top of capital letters at the top. Text is black Helvetica.
                                </p>
                            </fieldset>

                            <fieldset className="rounded-[var(--radius-press)] border border-[var(--outline)] p-5">
                                <legend className="px-2 text-lg font-semibold">Bates numbering</legend>
                                <label className="flex items-center gap-2 text-sm">
                                    <input className="accent-[var(--primary)]" type="checkbox" checked={bates.enabled} onChange={(e) => setBatesEnabled(e.target.checked)} />
                                    Number the stamped pages with <code>{"{bates}"}</code>
                                </label>
                                {bates.enabled && (
                                    <div className="mt-3 grid gap-3 sm:grid-cols-4">
                                        <div>
                                            <label htmlFor="hf-prefix" className="block text-sm font-medium">Prefix</label>
                                            <input id="hf-prefix" type="text" value={bates.prefix} onChange={(e) => setBates({ ...bates, prefix: e.target.value })} className={inputClass} />
                                        </div>
                                        <div>
                                            <label htmlFor="hf-start" className="block text-sm font-medium">Start number</label>
                                            <input id="hf-start" type="number" min={0} value={bates.start} onChange={(e) => setBates({ ...bates, start: Number(e.target.value) })} className={inputClass} />
                                        </div>
                                        <div>
                                            <label htmlFor="hf-digits" className="block text-sm font-medium">Digits</label>
                                            <input id="hf-digits" type="number" min={1} max={12} value={bates.digits} onChange={(e) => setBates({ ...bates, digits: Number(e.target.value) })} className={inputClass} />
                                        </div>
                                        <div>
                                            <label htmlFor="hf-suffix" className="block text-sm font-medium">Suffix</label>
                                            <input id="hf-suffix" type="text" value={bates.suffix} onChange={(e) => setBates({ ...bates, suffix: e.target.value })} className={inputClass} />
                                        </div>
                                    </div>
                                )}
                            </fieldset>

                            <div role="alert" data-testid="hf-problems" className="min-h-[1.25rem] space-y-1 text-sm text-[var(--foreground)]">
                                {allProblems.map((message) => <p key={message} className="flex items-start gap-2 border-l-2 border-[var(--error)] pl-2"><AlertCircle size={14} aria-hidden="true" className="mt-1 shrink-0 text-[var(--error)]" /><span>{message}</span></p>)}
                            </div>
                        </div>

                        <section aria-labelledby="hf-preview-title">
                            <h3 id="hf-preview-title" className="mb-2 text-sm font-medium">Preview (page {firstTarget})</h3>
                            <div className="overflow-hidden rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--page-paper)]">
                                {allProblems.length > 0 ? (
                                    <p className="p-6 text-sm text-[var(--muted)]">Fix the problems on the left to see the preview.</p>
                                ) : (
                                    <canvas ref={canvasRef} aria-label={`Preview of page ${firstTarget} with the header and footer`} role="img" className="h-auto w-full" data-testid="hf-preview" />
                                )}
                            </div>
                            {previewError && <p className="mt-2 text-xs text-[var(--foreground)]">{previewError}</p>}
                        </section>
                    </div>

                    <div className="rounded-[var(--radius-press)] border border-[var(--warning)] bg-[var(--warning-subtle)] p-4 text-xs text-[var(--muted)]">
                        <p className="font-semibold">Limits</p>
                        <ul className="mt-1 list-disc pl-5">
                            <li>Latin text only: letters, digits, punctuation and Western European accents. Other scripts such as Sinhala or Tamil are rejected, not drawn, because this tool has no Unicode font.</li>
                            <li>Text is added on top of the page content. It does not move or resize existing content, so it can overlap what is already there.</li>
                            <li>If left, center and right text on one line would overlap or run off the page, the tool tells you instead of stamping.</li>
                        </ul>
                    </div>

                    <PdfActionButton
                        text="Add header & footer"
                        loadingText="Stamping in your browser..."
                        loading={isProcessing}
                        disabled={!charset || allProblems.length > 0}
                        onClick={handleApply}
                    />
                </div>
            </div>
        </>
    );
}
