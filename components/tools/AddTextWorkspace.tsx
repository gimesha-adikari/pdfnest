"use client";

import { useMemo, useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
    Type,
    Loader2,
    ShieldCheck,
    ChevronLeft,
    ChevronRight,
    Eye,
    MousePointerSquareDashed,
    Trash2,
    Plus,
} from "lucide-react";

import { getFriendlyErrorMessage, handleClientError } from "@/lib/errorHandler";
import { notify } from "@/lib/notify";
import { useAuth } from "@/context/AuthContext";
import { useSharedTool } from "@/app/(site)/[toolId]/ClientToolLayout";
import PdfFileInfo from "@/components/pdf/PdfFileInfo";
import PdfActionButton from "@/components/pdf/PdfActionButton";
import PdfToolHero from "@/components/pdf/PdfToolHero";
import { ExecutionManager } from "@/lib/execution/ExecutionManager";
import { ProcessingModeSelector } from "@/components/shared/ProcessingModeSelector";
import { ProcessingMode } from "@/lib/execution/types";
import { getInitialProcessingMode } from "@/lib/security/pdfInputPreparation";

import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Button } from "@/components/ui/Button";
interface CustomPdfFile extends File {
    originalPassword?: string;
}

interface PdfJsRenderTask {
    cancel: () => void;
    promise: Promise<void>;
}

interface PdfJsPage {
    getViewport: (options: { scale: number }) => { width: number; height: number };
    render: (options: {
        canvasContext: CanvasRenderingContext2D;
        viewport: unknown;
    }) => PdfJsRenderTask;
}

interface PdfJsDocument {
    numPages: number;
    getPage: (pageNumber: number) => Promise<PdfJsPage>;
}

interface TextElement {
    id: string;
    text: string;
    x: number; // PDF points from Top-Left
    y: number; // PDF points from Top-Left
    page: number;
    fontSize: number;
    color: string;
}

export default function AddTextWorkspace() {
    const { requireAuth } = useAuth();
    const router = useRouter();
    const { toolId, file, setFile, setDownloadData } = useSharedTool();

    // Canvas Engine State
    const [pdfDocument, setPdfDocument] = useState<PdfJsDocument | null>(null);
    const [currentPage, setCurrentPage] = useState<number>(1);
    const [totalPages, setTotalPages] = useState<number>(0);
    const [isRenderingCanvas, setIsRenderingCanvas] = useState<boolean>(false);

    // Matrix Scaling State (Maps HTML pixels -> PDF Points natively)
    const [pdfDimensions, setPdfDimensions] = useState({ width: 0, height: 0 });
    const [displayDimensions, setDisplayDimensions] = useState({ width: 0, height: 0 });

    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const containerRef = useRef<HTMLDivElement | null>(null);
    const renderTaskRef = useRef<PdfJsRenderTask | null>(null);

    // Document Editor State
    const [elements, setElements] = useState<TextElement[]>([]);
    const [activeId, setActiveId] = useState<string | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [success, setSuccess] = useState(false);
    const [processingMode, setProcessingMode] = useState<ProcessingMode>(() => getInitialProcessingMode(file));

    // Drag tracking system
    const dragRef = useRef<{
        id: string;
        startX: number;
        startY: number;
        initialPdfX: number;
        initialPdfY: number;
    } | null>(null);

    const scaleFactor = useMemo(() => {
        if (pdfDimensions.width === 0 || displayDimensions.width === 0) return 1;
        return displayDimensions.width / pdfDimensions.width;
    }, [pdfDimensions, displayDimensions]);

    // Derived active element config mapping
    const activeElement = elements.find((el) => el.id === activeId);

    useEffect(() => {
        if (!file) {
            setPdfDocument(null);
            setTotalPages(0);
            setCurrentPage(1);
            return;
        }

        const loadPdf = async () => {
            try {
                setIsRenderingCanvas(true);
                const pdfjsLib = await import("pdfjs-dist");
                pdfjsLib.GlobalWorkerOptions.workerSrc = window.location.origin + "/pdf.worker.mjs";

                const arrayBuffer = await file.arrayBuffer();
                const typedArray = new Uint8Array(arrayBuffer);
                const loadingTask = pdfjsLib.getDocument({ data: typedArray });
                const pdf = await loadingTask.promise;

                setPdfDocument(pdf as unknown as PdfJsDocument);
                setTotalPages(pdf.numPages);
                setCurrentPage(1);
            } catch (err) {
                console.error("Failed to parse document context:", err);
            } finally {
                setIsRenderingCanvas(false);
            }
        };

        loadPdf();
    }, [file]);

    useEffect(() => {
        if (!pdfDocument || !canvasRef.current) return;

        const renderPage = async () => {
            try {
                setIsRenderingCanvas(true);

                if (renderTaskRef.current) renderTaskRef.current.cancel();

                const page = await pdfDocument.getPage(currentPage);
                const canvas = canvasRef.current;
                if (!canvas) return;

                const ctx = canvas.getContext("2d");
                if (!ctx) return;

                const baseViewport = page.getViewport({ scale: 1.0 });
                const renderViewport = page.getViewport({ scale: 1.5 });

                canvas.width = renderViewport.width;
                canvas.height = renderViewport.height;

                const renderTask = page.render({
                    canvasContext: ctx,
                    viewport: renderViewport,
                });
                renderTaskRef.current = renderTask;

                await renderTask.promise;
                renderTaskRef.current = null;

                setTimeout(() => {
                    if (canvasRef.current) {
                        setPdfDimensions({ width: baseViewport.width, height: baseViewport.height });
                        setDisplayDimensions({
                            width: canvasRef.current.clientWidth,
                            height: canvasRef.current.clientHeight,
                        });
                    }
                }, 0);
            } catch (err: unknown) {
                if ((err as Error)?.name !== "RenderingCancelledException") {
                    console.error("Canvas raster skipped:", err);
                }
            } finally {
                setIsRenderingCanvas(false);
            }
        };

        renderPage();

        const updateDisplaySize = () => {
            if (canvasRef.current) {
                setDisplayDimensions({
                    width: canvasRef.current.clientWidth,
                    height: canvasRef.current.clientHeight,
                });
            }
        };

        window.addEventListener("resize", updateDisplaySize);
        return () => {
            window.removeEventListener("resize", updateDisplaySize);
            if (renderTaskRef.current) renderTaskRef.current.cancel();
        };
    }, [pdfDocument, currentPage]);

    // Pointer Drag Physics System
    useEffect(() => {
        const handlePointerMove = (e: PointerEvent) => {
            if (!dragRef.current || pdfDimensions.width === 0) return;

            const { id, startX, startY, initialPdfX, initialPdfY } = dragRef.current;

            const deltaPdfX = (e.clientX - startX) / scaleFactor;
            const deltaPdfY = (e.clientY - startY) / scaleFactor;

            setElements((prev) =>
                prev.map((el) => {
                    if (el.id === id) {
                        return {
                            ...el,
                            x: Math.max(0, initialPdfX + deltaPdfX),
                            y: Math.max(0, initialPdfY + deltaPdfY),
                        };
                    }
                    return el;
                })
            );
        };

        const handlePointerUp = () => {
            dragRef.current = null;
        };

        window.addEventListener("pointermove", handlePointerMove);
        window.addEventListener("pointerup", handlePointerUp);

        return () => {
            window.removeEventListener("pointermove", handlePointerMove);
            window.removeEventListener("pointerup", handlePointerUp);
        };
    }, [scaleFactor, pdfDimensions]);

    // Box Controls
    const addTextBox = () => {
        const newId = Math.random().toString(36).substring(7);
        const newElement: TextElement = {
            id: newId,
            text: "Type here...",
            x: 50,
            y: 50,
            page: currentPage,
            fontSize: 24,
            color: "#000000",
        };
        setElements([...elements, newElement]);
        setActiveId(newId);
    };

    const updateActiveElement = (updates: Partial<TextElement>) => {
        if (!activeId) return;
        setElements((prev) =>
            prev.map((el) => (el.id === activeId ? { ...el, ...updates } : el))
        );
    };

    const deleteActiveElement = () => {
        if (!activeId) return;
        setElements((prev) => prev.filter((el) => el.id !== activeId));
        setActiveId(null);
    };

    const handleTextProcessing = async () => {
        if (!file) return;
        const validElements = elements.filter((e) => e.text.trim() !== "");

        if (validElements.length === 0) {
            notify("Please add at least one text box with text content.", "warning");
            return;
        }

        const validFile = file as CustomPdfFile;

        setDownloadData(null);
        requireAuth(async () => {
            try {
                setIsProcessing(true);
                setSuccess(false);

                const response = await ExecutionManager.run({
                    tool: "add_text",
                    files: [validFile],
                    params: {
                        elements: validElements,
                    },
                    mode: processingMode,
                    password: validFile.originalPassword,
                });

                setDownloadData({
                    blob: response.blob,
                    fileName: `${validFile.name.replace(/\.pdf$/i, "")}-text-added.pdf`,
                });

                setSuccess(true);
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

    const surfaceClass =
        "w-full flex flex-col items-center justify-center rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] p-4 relative overflow-hidden min-h-[420px]";

    return (
        <>
            <PdfToolHero
                title="Add Text to PDF"
                description="Drag, drop, and type. Place text boxes anywhere on your document pages effortlessly like a real editor."
            />

            <div className="mt-12 w-full rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-8 ">
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                    {/* Controls Sidebar */}
                    <div className="space-y-6 lg:col-span-5">
                        <PdfFileInfo
                            file={file}
                            onClear={() => {
                                setFile(null);
                                router.push(`/${toolId}`);
                            }}
                        />

                        <div className="space-y-5 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] p-5">
                            <div className="flex items-center justify-between">
                                <h3 className="flex items-center gap-2 text-sm font-medium text-[var(--foreground)]">
                                    <Type size={16} className="text-[var(--primary)]" />
                                    Text Box Properties
                                </h3>

                                <Button variant="primary" size="sm"
                                    onClick={addTextBox}
                                >
                                    <Plus size={12} /> Add Box
                                </Button>
                            </div>

                            {activeElement ? (
                                <div className="animate-fadeIn space-y-4">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="flex flex-col gap-1.5">
                                            <label className="text-[11px] font-semibold uppercase text-[var(--muted)]">
                                                Font Size (pt)
                                            </label>
                                            <Input
                                                type="number"
                                                min={8}
                                                max={144}
                                                value={activeElement.fontSize}
                                                onChange={(e) =>
                                                    updateActiveElement({ fontSize: parseInt(e.target.value) || 24 })
                                                }
                                            />
                                        </div>

                                        <div className="flex flex-col gap-1.5">
                                            <label className="text-[11px] font-semibold uppercase text-[var(--muted)]">
                                                Text Color
                                            </label>
                                            <div className="flex h-full items-center gap-2">
                                                <input
                                                    type="color"
                                                    value={activeElement.color}
                                                    onChange={(e) => updateActiveElement({ color: e.target.value })}
                                                    className="h-9 w-9 cursor-pointer rounded-[var(--radius-press)] border-0 bg-transparent p-0"
                                                />
                                                <span className="font-mono text-sm text-[var(--muted)]">
                          {activeElement.color.toUpperCase()}
                        </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between border-t border-[var(--outline)] pt-2">
                    <span className="text-xs font-mono text-[var(--muted)]">
                      X: {Math.round(activeElement.x)} Y: {Math.round(activeElement.y)}
                    </span>
                                        <Button variant="ghost" size="sm"
                                            onClick={deleteActiveElement}
                                        >
                                            <Trash2 size={14} /> Remove Box
                                        </Button>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center rounded-[var(--radius-press)] border-2 border-dashed border-[var(--outline)] py-6 text-center text-[var(--muted)]">
                                    <MousePointerSquareDashed size={24} className="mb-2 opacity-50" />
                                    <p className="text-sm font-medium">No box selected</p>
                                    <p className="mt-1 text-xs text-[var(--muted)]">Click a box on the canvas or add a new one.</p>
                                </div>
                            )}
                        </div>

                        <div className="w-full">
                            <ProcessingModeSelector
                                mode={processingMode}
                                onChange={setProcessingMode}
                                disabled={isProcessing}
                            />
                        </div>

                        <PdfActionButton
                            text="Stamp Text onto Document"
                            loadingText="Rendering Vector Blocks..."
                            loading={isProcessing}
                            disabled={isProcessing || isRenderingCanvas || elements.length === 0}
                            onClick={handleTextProcessing}
                        />
                    </div>

                    {/* WYSIWYG Document Editor Preview Panel */}
                    <div className="relative flex w-full flex-col rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] p-6 lg:col-span-7">
                        {isRenderingCanvas && (
                            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center rounded-[var(--radius-press)] bg-[var(--background)] text-xs font-medium text-[var(--muted)] ">
                                <Loader2 className="mb-2 animate-spin motion-reduce:animate-none text-[var(--primary)]" size={24} />
                                Rendering Document Matrix...
                            </div>
                        )}

                        <div className="mb-4 flex w-full items-center justify-between border-b border-[var(--outline)] pb-3 text-sm font-semibold text-[var(--foreground)]">
              <span className="flex items-center gap-2">
                <Eye size={16} className="text-[var(--primary)]" /> Interactive Canvas
              </span>

                            {totalPages > 0 && (
                                <div className="select-none rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] px-2 py-0.5 font-mono text-xs text-[var(--muted)]">
                                    <Button variant="ghost" size="sm"
                                        type="button"
                                        disabled={currentPage <= 1}
                                        onClick={() => setCurrentPage((p) => p - 1)}
                                    >
                                        <ChevronLeft size={14} />
                                    </Button>
                                    <span className="mx-2">
                    Page {currentPage} of {totalPages}
                  </span>
                                    <Button variant="ghost" size="sm"
                                        type="button"
                                        disabled={currentPage >= totalPages}
                                        onClick={() => setCurrentPage((p) => p + 1)}
                                    >
                                        <ChevronRight size={14} />
                                    </Button>
                                </div>
                            )}
                        </div>

                        {/* Interactive Wrapper Engine */}
                        <div className={surfaceClass} onClick={() => setActiveId(null)}>
                            <div
                                ref={containerRef}
                                className="relative max-w-full rounded border border-[var(--outline)] bg-[var(--surface)] "
                                onClick={(e) => e.stopPropagation()}
                            >
                                <canvas
                                    ref={canvasRef}
                                    className="block h-auto max-w-full rounded pointer-events-none"
                                />

                                {/* Absolute positioned interactive editor overlays */}
                                {elements
                                    .filter((el) => el.page === currentPage)
                                    .map((el) => {
                                        const isActive = activeId === el.id;

                                        const POINT_TO_PX = 96 / 72;
                                        const renderedFontSize = el.fontSize * POINT_TO_PX * scaleFactor;

                                        return (
                                            <div
                                                key={el.id}
                                                onPointerDown={(e) => {
                                                    e.stopPropagation();
                                                    setActiveId(el.id);
                                                    dragRef.current = {
                                                        id: el.id,
                                                        startX: e.clientX,
                                                        startY: e.clientY,
                                                        initialPdfX: el.x,
                                                        initialPdfY: el.y,
                                                    };
                                                }}
                                                style={{
                                                    position: "absolute",
                                                    left: `${el.x * scaleFactor}px`,
                                                    top: `${el.y * scaleFactor}px`,
                                                    minWidth: "40px",
                                                }}
                                                className={`z-10 cursor-move transition-shadow ${
                                                    isActive
                                                        ? "z-20 rounded-[var(--radius-press)] bg-[var(--page-overlay-fill)] ring-2 ring-[var(--page-overlay)] "
                                                        : "hover:ring-1 hover:ring-[var(--page-overlay-ink)]"
                                                }`}
                                            >
                        <Textarea
                            value={el.text}
                            onChange={(e) => {
                                setElements((prev) =>
                                    prev.map((item) =>
                                        item.id === el.id ? { ...item, text: e.target.value } : item
                                    )
                                );
                            }}
                            onPointerDown={(e) => e.stopPropagation()}
                            onFocus={() => setActiveId(el.id)}
                            style={{
                                fontSize: `${renderedFontSize}px`,
                                color: el.color,
                                fontFamily: "Helvetica, Arial, sans-serif",
                                lineHeight: "1.2",
                                whiteSpace: "pre",
                            }}
                            onInput={(e) => {
                                const target = e.target as HTMLTextAreaElement;
                                target.style.height = "auto";
                                target.style.width = "auto";
                                target.style.height = `${target.scrollHeight}px`;
                                target.style.width = `${target.scrollWidth}px`;
                            }}
                            rows={el.text.split("\n").length || 1}
                        />
                                            </div>
                                        );
                                    })}
                            </div>
                        </div>

                        {success && (
                            <div className="mt-6 flex items-start gap-3 rounded-[var(--radius-press)] border border-[var(--success)] bg-[var(--success-subtle)] p-4 text-[var(--foreground)]">
                                <ShieldCheck className="mt-0.5 shrink-0 text-[var(--foreground)]" size={16} />
                                <div className="text-xs">
                                    <p className="font-semibold text-[var(--foreground)]">
                                        Text successfully applied!
                                    </p>
                                    <p className="mt-0.5 text-[var(--muted)]">
                                        The text boxes and configuration layers were stamped securely into your PDF vectors.
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}