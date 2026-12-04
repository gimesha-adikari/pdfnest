"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, ImageDown, Loader2 } from "lucide-react";
import { PDFDocument } from "pdf-lib";
import { handleClientError } from "@/lib/errorHandler";
import { useAuth } from "@/context/AuthContext";
import { useSharedTool } from "@/app/(site)/[toolId]/ClientToolLayout";
import PdfFileInfo from "@/components/pdf/PdfFileInfo";
import PdfActionButton from "@/components/pdf/PdfActionButton";
import PdfToolHero from "@/components/pdf/PdfToolHero";
import { ExecutionManager } from "@/lib/execution/ExecutionManager";
import { extractEmbeddedImages, passesSizeFilter, type ImageExtraction } from "@/lib/execution/pdftools/imageExtract";

import { Input } from "@/components/ui/Input";
const DEFAULT_MIN_SIDE = 64;

export default function ExtractPdfImagesWorkspace() {
    const { requireAuth } = useAuth();
    const router = useRouter();
    const { toolId, file, setFile, setDownloadData } = useSharedTool();

    const [extraction, setExtraction] = useState<ImageExtraction | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isReading, setIsReading] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [skipSmall, setSkipSmall] = useState(false);
    const [minSide, setMinSide] = useState(DEFAULT_MIN_SIDE);

    useEffect(() => {
        if (!file) return;
        let cancelled = false;
        (async () => {
            setIsReading(true);
            setExtraction(null);
            setError(null);
            try {
                const doc = await PDFDocument.load(await file.arrayBuffer());
                await new Promise((resolve) => setTimeout(resolve, 0));
                if (!cancelled) setExtraction(extractEmbeddedImages(doc));
            } catch (err) {
                console.error(err);
                if (!cancelled) setError("This PDF could not be read in your browser. If it is password-protected, unlock it first.");
            } finally {
                if (!cancelled) setIsReading(false);
            }
        })();
        return () => { cancelled = true; };
    }, [file]);

    const activeMinSide = skipSmall && minSide > 0 ? minSide : null;
    const visible = useMemo(
        () => (extraction?.images ?? []).filter((image) => passesSizeFilter(image, activeMinSide)),
        [extraction, activeMinSide],
    );
    const urls = useMemo(
        () => visible.map((image) => URL.createObjectURL(new Blob([image.bytes as BlobPart], { type: image.mimeType }))),
        [visible],
    );
    useEffect(() => () => urls.forEach((url) => URL.revokeObjectURL(url)), [urls]);

    const hiddenBySize = (extraction?.images.length ?? 0) - visible.length;

    const handleZip = () => {
        setDownloadData(null);
        requireAuth(async () => {
            if (!file || visible.length === 0) return;
            try {
                setIsProcessing(true);
                const result = await ExecutionManager.run({
                    tool: "extract_images",
                    files: [file],
                    params: { minSide: activeMinSide ?? 0 },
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
                title="Extract Images from PDF"
                description="Pull out the pictures stored inside your PDF at their original quality. JPEGs stay JPEGs; other images are saved as PNG. This is different from turning pages into images."
            />

            <div className="mt-12 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-8 ">
                <div className="space-y-6">
                    <PdfFileInfo file={file} onClear={() => { setFile(null); router.push(`/${toolId}`); }} />

                    <section aria-labelledby="images-found" className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] p-5">
                        <h3 id="images-found" className="mb-3 flex items-center gap-2 font-display text-[22px] leading-7 tracking-[-0.25px] font-medium">
                            <ImageDown size={18} className="text-[var(--primary)]" aria-hidden="true" />
                            Images in this PDF
                        </h3>

                        {isReading && (
                            <p role="status" className="flex items-center gap-2 text-sm text-[var(--muted)]">
                                <Loader2 size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> Reading images…
                            </p>
                        )}
                        {error && <p role="alert" className="text-sm text-[var(--foreground)]">{error}</p>}

                        {extraction && (
                            <>
                                <div className="mb-4 flex flex-col gap-3 text-sm sm:flex-row sm:items-center">
                                    <label className="flex items-center gap-2">
                                        <input className="accent-[var(--primary)]" type="checkbox" checked={skipSmall} onChange={(event) => setSkipSmall(event.target.checked)} />
                                        Skip small images
                                    </label>
                                    <label className="flex flex-wrap items-center gap-2">
                                        <span>smaller than</span>
                                        <Input
                                            type="number"
                                            min={1}
                                            max={4096}
                                            value={minSide}
                                            disabled={!skipSmall}
                                            onChange={(event) => setMinSide(Math.max(1, Number(event.target.value) || 1))}
                                            aria-label="Minimum image size in pixels"
                                        />
                                        <span>px on either side</span>
                                    </label>
                                </div>

                                <p data-testid="image-count" aria-live="polite" className="mb-3 text-sm font-medium">
                                    {extraction.images.length === 0
                                        ? "No embedded images found."
                                        : `${visible.length} ${visible.length === 1 ? "image" : "images"} found${hiddenBySize > 0 ? ` (${hiddenBySize} hidden by the size filter)` : ""}.`}
                                </p>

                                {extraction.images.length === 0 && (
                                    <p className="text-sm text-[var(--muted)]">
                                        This PDF stores no extractable pictures; its pages are made of text and vector graphics, or its images use a format
                                        listed below. To save whole pages as pictures instead, use{" "}
                                        <Link href="/pdf-to-images" className="font-medium text-[var(--primary)] underline">PDF to Images</Link>.
                                    </p>
                                )}

                                {visible.length > 0 && (
                                    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4" aria-label="Extracted images">
                                        {visible.map((image, index) => (
                                            <li key={image.id} className="rounded-[var(--radius-press)] border border-[var(--outline)] p-2" data-testid="image-item">
                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                <img
                                                    src={urls[index]}
                                                    alt={`Image ${image.index} from page ${image.page}, ${image.width} by ${image.height} pixels`}
                                                    className="h-28 w-full rounded-[var(--radius-press)] bg-[var(--background)] object-contain"
                                                />
                                                <p className="mt-2 text-xs text-[var(--muted)]">
                                                    Page {image.page} · {image.width}×{image.height} · {image.format.toUpperCase()}
                                                </p>
                                                <a
                                                    href={urls[index]}
                                                    download={image.fileName}
                                                    aria-label={`Download ${image.fileName}`}
                                                    className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[var(--primary)] underline"
                                                >
                                                    <Download size={12} aria-hidden="true" /> Download
                                                </a>
                                            </li>
                                        ))}
                                    </ul>
                                )}

                                {extraction.skipped.length > 0 && (
                                    <div data-testid="image-skipped" className="mt-4 rounded-[var(--radius-press)] border border-[var(--warning)] bg-[var(--warning-subtle)] p-3 text-xs">
                                        <p className="font-semibold">{extraction.skipped.length} {extraction.skipped.length === 1 ? "image" : "images"} could not be extracted</p>
                                        <ul className="mt-1 list-disc pl-5">
                                            {extraction.skipped.map((item, index) => (
                                                <li key={index}>Page {item.page}: {item.reason}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                                {extraction.maskIgnored > 0 && (
                                    <p className="mt-3 text-xs text-[var(--muted)]">
                                        {extraction.maskIgnored} {extraction.maskIgnored === 1 ? "image has" : "images have"} a transparency mask that could not be
                                        applied, so {extraction.maskIgnored === 1 ? "it is" : "they are"} saved without transparency.
                                    </p>
                                )}
                            </>
                        )}
                    </section>

                    <p className="text-xs text-[var(--muted)]">
                        Images are read from the file&apos;s image objects. Pictures drawn inline in a page&apos;s content, and formats such as JPEG 2000,
                        JBIG2 and CCITT fax, are not extracted. Images used on several pages are exported once.
                    </p>

                    <PdfActionButton
                        text={`Download ${visible.length || ""} ${visible.length === 1 ? "Image" : "Images"} as ZIP`.replace("  ", " ")}
                        loadingText="Building ZIP in your browser..."
                        loading={isProcessing}
                        disabled={visible.length === 0}
                        onClick={handleZip}
                    />
                </div>
            </div>
        </>
    );
}
