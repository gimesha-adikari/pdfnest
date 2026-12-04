"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
    RotateCw,
    ShieldCheck,
    Loader2,
    FileText,
    ArrowLeft,
    ArrowRight,
    RotateCcw,
    X,
} from "lucide-react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { uploadAndDownloadFile } from "@/lib/api";
import {getFriendlyErrorMessage, handleClientError} from "@/lib/errorHandler";
import { notify } from "@/lib/notify";
import { useAuth } from "@/context/AuthContext";

import { usePreviews } from "@/lib/preview/usePreviews";

import LazyPdfThumbnail from "@/components/pdf/LazyPdfThumbnail";

type FileMeta = {
    thumbnail?: string;
    pageCount?: number;
};

type MetaMap = Record<string, FileMeta>;

interface RotateToolProps {
    baseFile: File | null;
    onRotatedFile: (file: File) => Promise<void>;
}

function getFileKey(file: File) {
    return `${file.name}-${file.size}-${file.lastModified}`;
}

async function inspectPdf(file: File): Promise<FileMeta> {
    let pdf: any = null;
    let page: any = null;
    let canvas: HTMLCanvasElement | null = null;
    try {
        if (typeof window === "undefined") return {};

        const pdfjsLib = await import("pdfjs-dist");
        pdfjsLib.GlobalWorkerOptions.workerSrc =
            window.location.origin + "/pdf.worker.mjs";

        const arrayBuffer = await file.arrayBuffer();
        const typedArray = new Uint8Array(arrayBuffer);
        pdf = await pdfjsLib.getDocument({ data: typedArray }).promise;

        const pageCount = pdf.numPages;
        let thumbnail: string | undefined;

        if (pageCount > 0) {
            page = await pdf.getPage(1);
            const viewport = page.getViewport({ scale: 0.2 });

            canvas = document.createElement("canvas");
            const ctx = canvas.getContext("2d");

            canvas.width = viewport.width;
            canvas.height = viewport.height;

            if (ctx) {
                await page.render({
                    canvas,
                    canvasContext: ctx,
                    viewport,
                }).promise;

                thumbnail = canvas.toDataURL("image/jpeg", 0.65);
            }
        }

        return { pageCount, thumbnail };
    } catch (error) {
        console.error("Failed to inspect PDF:", error);
        return {};
    } finally {
        if (canvas) {
            canvas.width = 0;
            canvas.height = 0;
            canvas.remove();
        }
        if (page && typeof page.cleanup === "function") {
            try { page.cleanup(); } catch {}
        }
        if (pdf && typeof pdf.destroy === "function") {
            try { pdf.destroy(); } catch {}
        }
    }
}

function PageCard({
                      file,
                      pageNum,
                      meta,
                      selected,
                      rotation,
                      onRotateLeft,
                      onRotateRight,
                      onReset,
                  }: {
    file: File | null;
    pageNum: number;
    meta?: FileMeta;
    selected: boolean;
    rotation: number;
    onRotateLeft: () => void;
    onRotateRight: () => void;
    onReset: () => void;
}) {
    return (
        <div
            className={[
                "relative flex flex-col overflow-hidden rounded-[var(--radius-press)] border p-2 transition",
                selected
                    ? "border-[var(--ink)] bg-[var(--container)] "
                    : "border-[color:var(--outline)] bg-[color:var(--surface)]",
            ].join(" ")}
        >
            <div className="relative aspect-[1/1.28] overflow-hidden rounded-[var(--radius-press)] border border-[color:var(--outline)] bg-[var(--background)]">
                <LazyPdfThumbnail file={file} page={pageNum} scale={0.3} className="h-full w-full">
                    {({ src, isLoading }) =>
                        src ? (
                            <img
                                src={src}
                                alt={`Page ${pageNum}`}
                                className="h-full w-full object-cover"
                                style={{ transform: `rotate(${rotation}deg)` }}
                            />
                        ) : (
                            <div className="flex h-full w-full flex-col items-center justify-center text-[color:var(--muted)] opacity-50">
                                <FileText size={24} className="mb-2" />
                                {isLoading && <Loader2 size={14} className="mt-1 animate-spin" />}
                            </div>
                        )
                    }
                </LazyPdfThumbnail>

                <div className="absolute left-2 top-2 rounded-[var(--radius-press)] bg-[var(--page-overlay-ink)] px-1.5 py-0.5 text-[11px] font-bold text-[var(--page-paper)] ">
                    Pg {pageNum}
                </div>

                {rotation > 0 && (
                    <div className="absolute bottom-2 left-2 rounded-[var(--radius-press)] bg-[var(--primary-container)] px-2 py-0.5 text-[11px] font-bold text-[var(--accent-foreground)]">
                        +{rotation}°
                    </div>
                )}
            </div>

            <div className="mt-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[color:var(--foreground)]">
                        Page {pageNum}
                    </p>
                    <p className="text-[11px] text-[color:var(--muted)]">
                        Rotate this page
                    </p>
                </div>

                <div className="flex items-center gap-1">
                    <button
                        type="button"
                        onClick={onRotateLeft}
                        className="rounded-[var(--radius-press)] border border-[color:var(--outline)] bg-[var(--background)] p-1.5 text-[color:var(--muted)] transition hover:text-[color:var(--foreground)]"
                        title="Rotate left"
                    >
                        <ArrowLeft size={14} />
                    </button>

                    <button
                        type="button"
                        onClick={onRotateRight}
                        className="rounded-[var(--radius-press)] border border-[color:var(--outline)] bg-[var(--background)] p-1.5 text-[color:var(--muted)] transition hover:text-[color:var(--foreground)]"
                        title="Rotate right"
                    >
                        <ArrowRight size={14} />
                    </button>

                    <button
                        type="button"
                        onClick={onReset}
                        className="rounded-[var(--radius-press)] border border-[color:var(--outline)] bg-[var(--background)] p-1.5 text-[color:var(--muted)] transition hover:text-[var(--error)]"
                        title="Reset"
                    >
                        <RotateCcw size={14} />
                    </button>
                </div>
            </div>
        </div>
    );
}

export default function RotateTool({ baseFile, onRotatedFile }: RotateToolProps) {
    const { requireAuth } = useAuth();

    const [pageCount, setPageCount] = useState(0);
    const [metadata, setMetadata] = useState<MetaMap>({});
    const [pageRotations, setPageRotations] = useState<Record<number, number>>({});
    const [isProcessing, setIsProcessing] = useState(false);
    const [isReadingTotal, setIsReadingTotal] = useState(false);
    const [success, setSuccess] = useState(false);

    const totalSizeMB = useMemo(() => {
        if (!baseFile) return "0.00";
        return (baseFile.size / 1024 / 1024).toFixed(2);
    }, [baseFile]);

    useEffect(() => {
        if (!baseFile) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setPageCount(0);
            setMetadata({});
            setPageRotations({});
            return;
        }

        const parsePdfGeometry = async () => {
            setSuccess(false);
            setPageRotations({});
            setMetadata({});
            setIsReadingTotal(true);

            try {
                const result = await inspectPdf(baseFile);
                setMetadata((prev) => ({
                    ...prev,
                    [getFileKey(baseFile)]: result,
                }));

                setPageCount(result.pageCount ?? 0);
            } catch (error) {
                console.error(error);
                notify("Could not read the structural metadata of this document.","error");
            } finally {
                setIsReadingTotal(false);
            }
        };

        void parsePdfGeometry();
    }, [baseFile]);

    const rotatePageClockwise = (pageNum: number) => {
        setPageRotations((prev) => ({
            ...prev,
            [pageNum]: ((prev[pageNum] || 0) + 90) % 360,
        }));
    };

    const rotatePageCounterClockwise = (pageNum: number) => {
        setPageRotations((prev) => ({
            ...prev,
            [pageNum]: ((prev[pageNum] || 0) + 270) % 360,
        }));
    };

    const clearAllRotations = () => setPageRotations({});

    const rotateAllClockwise = () => {
        setPageRotations((prev) => {
            const updated: Record<number, number> = {};
            for (let i = 1; i <= pageCount; i++) {
                updated[i] = ((prev[i] || 0) + 90) % 360;
            }
            return updated;
        });
    };

    const handleRotateProcessing = () => {
        requireAuth(async () => {
            if (!baseFile) return;

            try {
                setIsProcessing(true);
                setSuccess(false);

                const groupedRotations: Record<string, number> = {};
                Object.entries(pageRotations).forEach(([pageStr, degrees]) => {
                    if (degrees > 0) {
                        groupedRotations[pageStr] = degrees;
                    }
                });

                if (Object.keys(groupedRotations).length === 0) {
                    notify("Rotate at least one page first.","error");
                    return;
                }

                const formData = new FormData();
                formData.append("file", baseFile);
                formData.append("rotations", JSON.stringify(groupedRotations));

                const responseBlob = await uploadAndDownloadFile(
                    "/api/structure/rotate",
                    formData
                );

                const rotatedFile = new File([responseBlob], "rotated-document.pdf", {
                    type: "application/pdf",
                });

                await onRotatedFile(rotatedFile);

                setSuccess(true);
                setPageRotations({});
                notify("Rotated PDF loaded into Studio.","success");
            }catch (err) {
                console.error(err);
                handleClientError(err);
            } finally {
                setIsProcessing(false);
            }
        });
    };

    if (!baseFile) return null;

    return (
        <section className="flex h-full w-full flex-col overflow-hidden rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] ">
            <div className="flex items-center justify-between border-b border-[var(--outline)] px-4 py-3">
                <div className="min-w-0">
                    <h3 className="flex items-center gap-2 text-sm font-bold text-[var(--foreground)]">
                        <RotateCw size={16} />
                        Rotate PDF
                    </h3>
                    <p className="text-xs text-muted">
                        Rotate pages in the current document, then save the result back into Studio.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={clearAllRotations}
                    disabled={isProcessing}
                    className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-background p-2 text-muted transition hover:bg-[var(--surface)]
                    hover:text-[var(--foreground)] disabled:cursor-not-allowed disabled:opacity-40"
                    title="Reset rotations"
                >
                    <X size={16} />
                </button>
            </div>

            <div className="flex flex-1 min-h-0 flex-col gap-4 overflow-y-auto p-4">
                <div className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-(--background)/40 p-3">
                    <div className="flex items-center justify-between gap-3">
                        <div>
                            <p className="text-sm font-semibold text-[var(--foreground)]">
                                Current document
                            </p>
                            <p className="text-xs text-muted">
                                The open PDF is the base document.
                            </p>
                        </div>

                        <span className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--accent-subtle)] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[var(--foreground)]">
                            Base
                        </span>
                    </div>

                    <div className="mt-3 flex items-center gap-3 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-2.5">
                        <div className="relative h-16 w-12 shrink-0 overflow-hidden rounded-[var(--radius-press)] border border-[var(--outline)]
                        bg-background">
                            {metadata[getFileKey(baseFile)]?.thumbnail ? (
                                <img
                                    src={metadata[getFileKey(baseFile)]?.thumbnail}
                                    alt={baseFile.name}
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <div className="flex h-full w-full items-center justify-center text-muted">
                                    <FileText size={16} />
                                </div>
                            )}
                        </div>

                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-[var(--foreground)]">
                                {baseFile.name}
                            </p>
                            <p className="text-xs text-muted">
                                {pageCount > 0 ? `${pageCount} pages` : "Reading pages..."}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-[var(--radius-press)] border border-[var(--outline)] p-4">
                        <p className="text-xs uppercase tracking-wider text-muted">
                            Source document size
                        </p>
                        <p className="mt-1 text-2xl font-bold text-[var(--foreground)]">
                            {totalSizeMB} MB
                        </p>
                    </div>

                    <div className="rounded-[var(--radius-press)] border border-[var(--outline)] p-4">
                        <p className="text-xs uppercase tracking-wider text-muted">
                            Rotated pages
                        </p>
                        <p className="mt-1 text-2xl font-bold text-[var(--foreground)]">
                            {Object.values(pageRotations).filter((deg) => deg > 0).length} / {pageCount}
                        </p>
                    </div>
                </div>

                {success && (
                    <div className="flex items-start gap-3 rounded-[var(--radius-press)] border border-[var(--success)]
                    bg-[var(--success-subtle)] p-4 text-[var(--foreground)] ">
                        <ShieldCheck className="mt-0.5 shrink-0 text-[var(--success)]" size={18} />
                        <div>
                            <p className="text-sm font-semibold">Rotation loaded into Studio.</p>
                            <p className="mt-1 text-xs text-[var(--foreground)] ">
                                The rotated PDF replaced the current document and is now part of the Studio history.
                            </p>
                        </div>
                    </div>
                )}

                <div className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-(--background)/40 p-3">
                    <div className="mb-3 flex items-center justify-between gap-3">
                        <div>
                            <p className="text-sm font-semibold text-[var(--foreground)]">
                                Page rotation grid
                            </p>
                            <p className="text-xs text-muted">
                                Rotate each page independently or rotate all pages together.
                            </p>
                        </div>

                        {pageCount > 0 && !isReadingTotal && (
                            <div className="flex gap-3 text-sm">
                                <button
                                    type="button"
                                    onClick={rotateAllClockwise}
                                    className="font-medium text-[var(--foreground)] transition hover:text-[var(--foreground)]"
                                >
                                    Rotate all 90°
                                </button>
                                <button
                                    type="button"
                                    onClick={clearAllRotations}
                                    className="font-medium text-[color:var(--muted)] transition hover:text-[var(--error)]"
                                >
                                    Reset
                                </button>
                            </div>
                        )}
                    </div>

                    {isReadingTotal ? (
                        <div className="flex flex-col items-center justify-center py-12 text-muted">
                            <Loader2 size={32} className="mb-4 animate-spin text-[var(--foreground)]" />
                            <p>Parsing document geometry grids...</p>
                        </div>
                    ) : (
                        <div className="grid max-h-115 grid-cols-2 gap-3 overflow-y-auto p-1 sm:grid-cols-3 xl:grid-cols-4">
                            {Array.from({ length: pageCount }).map((_, idx) => {
                                const pageNum = idx + 1;
                                const rotation = pageRotations[pageNum] || 0;

                                return (
                                    <PageCard
                                        key={pageNum}
                                        file={baseFile}
                                        pageNum={pageNum}
                                        selected={rotation > 0}
                                        rotation={rotation}
                                        onRotateLeft={() => rotatePageCounterClockwise(pageNum)}
                                        onRotateRight={() => rotatePageClockwise(pageNum)}
                                        onReset={() =>
                                            setPageRotations((prev) => {
                                                const next = { ...prev };
                                                delete next[pageNum];
                                                return next;
                                            })
                                        }
                                    />
                                );
                            })}
                        </div>
                    )}
                </div>

                <button
                    type="button"
                    onClick={handleRotateProcessing}
                    disabled={isProcessing}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-press)] bg-[var(--primary-container)] px-4 py-3 text-sm font-bold text-[var(--accent-foreground)] transition hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {isProcessing ? (
                        <>
                            <Loader2 size={16} className="animate-spin" />
                            Applying rotation...
                        </>
                    ) : (
                        <>
                            <RotateCw size={16} />
                            Apply rotation to current document
                        </>
                    )}
                </button>
            </div>
        </section>
    );
}