import { PDFArray, PDFDict, PDFDocument, PDFName, PDFRef, degrees } from "pdf-lib";
import { ExecutionError } from "../types";
import { flattenDocument } from "./flatten";
import { parsePageSelection } from "./pageRange";

/**
 * Resize Pages: scales the visible page (its crop box, /Rotate applied) onto a
 * new page size by embedding it as a form XObject.
 *
 * Done in place on the same document, so document-level data (metadata,
 * bookmarks, attachments, scripts) stays and page references remain valid.
 *
 * What changes on a resized page:
 *  - content is scaled uniformly (never stretched), centred; "fit" keeps
 *    everything inside the margin, "fill" covers the page and the overflow
 *    falls outside the page edge (it is hidden, not deleted from the file);
 *  - /Rotate is baked in, so the page displays the same way up;
 *  - crop/trim/bleed/art boxes are replaced by the new page box;
 *  - annotations and links are removed (their rectangles no longer match).
 *    Annotations and form fields that have a stored appearance can first be
 *    flattened (whole document) so they stay visible in the new pages.
 * Pages that are not selected are not touched.
 */

export type PagePreset = "a3" | "a4" | "a5" | "letter" | "legal" | "custom";
export type Fit = "fit" | "fill";
export type Orientation = "auto" | "portrait" | "landscape";
export type Unit = "mm" | "in" | "pt";

/** Portrait sizes in PDF points (1/72 in). */
export const PRESET_SIZES: Record<Exclude<PagePreset, "custom">, { label: string; width: number; height: number }> = {
    a3: { label: "A3 (297 × 420 mm)", width: 841.89, height: 1190.55 },
    a4: { label: "A4 (210 × 297 mm)", width: 595.28, height: 841.89 },
    a5: { label: "A5 (148 × 210 mm)", width: 419.53, height: 595.28 },
    letter: { label: "Letter (8.5 × 11 in)", width: 612, height: 792 },
    legal: { label: "Legal (8.5 × 14 in)", width: 612, height: 1008 },
};

export const MIN_PAGE_POINTS = 36;
export const MAX_PAGE_POINTS = 14400;

export interface ResizeParams {
    preset: PagePreset;
    customWidth?: number;
    customHeight?: number;
    unit?: Unit;
    fit: Fit;
    orientation: Orientation;
    /** Points of space kept around the content in "fit" mode. */
    margin: number;
    /** Comma/range text for the pages to resize; blank for all. */
    pages?: string;
    /** Flatten annotations and form fields (whole document) before resizing. */
    flattenFirst?: boolean;
}

export function unitToPoints(value: number, unit: Unit): number {
    return unit === "mm" ? (value * 72) / 25.4 : unit === "in" ? value * 72 : value;
}

/** Portrait width/height in points for the chosen size, or an error message. */
export function resolveBaseSize(params: Pick<ResizeParams, "preset" | "customWidth" | "customHeight" | "unit">): { width: number; height: number } | { error: string } {
    if (params.preset !== "custom") return PRESET_SIZES[params.preset];
    const unit = params.unit ?? "mm";
    const w = unitToPoints(Number(params.customWidth), unit);
    const h = unitToPoints(Number(params.customHeight), unit);
    if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return { error: "Enter a width and a height for the custom size." };
    if (w < MIN_PAGE_POINTS || h < MIN_PAGE_POINTS) return { error: "The custom size is smaller than 0.5 inch (36 points) on a side." };
    if (w > MAX_PAGE_POINTS || h > MAX_PAGE_POINTS) return { error: "The custom size is larger than 200 inches (14,400 points) on a side, the PDF limit." };
    return { width: w, height: h };
}

/** Target page size for a source page of visual size vw x vh. */
export function targetSize(base: { width: number; height: number }, orientation: Orientation, vw: number, vh: number): { width: number; height: number } {
    const short = Math.min(base.width, base.height);
    const long = Math.max(base.width, base.height);
    const landscape = orientation === "landscape" || (orientation === "auto" && vw > vh);
    return landscape ? { width: long, height: short } : { width: short, height: long };
}

/** Uniform scale and the bottom-left corner of the scaled visible area on the new page. */
export function computePlacement(
    vw: number,
    vh: number,
    tw: number,
    th: number,
    fit: Fit,
    margin: number,
): { scale: number; x0: number; y0: number } {
    const m = fit === "fit" ? Math.max(0, margin) : 0;
    const availW = Math.max(1, tw - 2 * m);
    const availH = Math.max(1, th - 2 * m);
    const scale = fit === "fit" ? Math.min(availW / vw, availH / vh) : Math.max(tw / vw, th / vh);
    return { scale, x0: (tw - vw * scale) / 2, y0: (th - vh * scale) / 2 };
}

/**
 * Anchor point and counter-clockwise angle for drawing the unrotated content
 * so that, once /Rotate is baked in, its visual box has bottom-left (x0, y0).
 * cw/ch is the unrotated crop size, s the scale.
 */
export function anchorForRotation(rotation: number, x0: number, y0: number, cw: number, ch: number, s: number): { x: number; y: number; angle: number } {
    switch (((rotation % 360) + 360) % 360) {
        case 90:
            return { x: x0, y: y0 + cw * s, angle: 270 };
        case 180:
            return { x: x0 + cw * s, y: y0 + ch * s, angle: 180 };
        case 270:
            return { x: x0 + ch * s, y: y0, angle: 90 };
        default:
            return { x: x0, y: y0, angle: 0 };
    }
}

export function validateResize(params: ResizeParams): string | null {
    const base = resolveBaseSize(params);
    if ("error" in base) return base.error;
    if (!Number.isFinite(params.margin) || params.margin < 0 || params.margin > 300) return "Margin must be between 0 and 300 points.";
    return null;
}

function contentRefs(doc: PDFDocument, node: PDFDict): PDFRef[] {
    const contents = node.get(PDFName.of("Contents"));
    const refs: PDFRef[] = [];
    if (contents instanceof PDFRef) refs.push(contents);
    const resolved = contents instanceof PDFRef ? doc.context.lookup(contents) : contents;
    if (resolved instanceof PDFArray) {
        for (let i = 0; i < resolved.size(); i++) {
            const item = resolved.get(i);
            if (item instanceof PDFRef) refs.push(item);
        }
    }
    return refs;
}

export interface ResizeReport {
    resized: number;
    annotationsRemoved: number;
}

export async function executeResize(doc: PDFDocument, params: ResizeParams): Promise<PDFDocument> {
    const problem = validateResize(params);
    if (problem) throw new ExecutionError("INVALID_INPUT", problem);
    const base = resolveBaseSize(params) as { width: number; height: number };
    const total = doc.getPageCount();
    let targets = Array.from({ length: total }, (_, i) => i + 1);
    if (params.pages && params.pages.trim()) {
        const parsed = parsePageSelection(params.pages, total);
        if (!parsed.ok) throw new ExecutionError("INVALID_INPUT", parsed.error);
        targets = parsed.pages;
    }

    if (params.flattenFirst) flattenDocument(doc);

    // Content streams can be shared between pages; only delete ones no untouched page uses.
    const targetSet = new Set(targets);
    const keep = new Set<PDFRef>();
    doc.getPages().forEach((page, index) => {
        if (!targetSet.has(index + 1)) contentRefs(doc, page.node).forEach((ref) => keep.add(ref));
    });
    const replaced = new Set<PDFRef>();

    for (const pageNumber of targets) {
        const page = doc.getPage(pageNumber - 1);
        const crop = page.getCropBox();
        const rotation = page.getRotation().angle;
        const swap = rotation % 180 !== 0;
        const vw = swap ? crop.height : crop.width;
        const vh = swap ? crop.width : crop.height;
        const target = targetSize(base, params.orientation, vw, vh);
        const { scale, x0, y0 } = computePlacement(vw, vh, target.width, target.height, params.fit, params.margin);
        const anchor = anchorForRotation(rotation, x0, y0, crop.width, crop.height, scale);

        const embedded = await doc.embedPage(page, {
            left: crop.x,
            bottom: crop.y,
            right: crop.x + crop.width,
            top: crop.y + crop.height,
        });

        // pdf-lib embeds lazily (at save). Embed now, while the page still holds its original content.
        await embedded.embed();

        contentRefs(doc, page.node).forEach((ref) => replaced.add(ref));
        page.node.delete(PDFName.of("Contents"));
        page.node.set(PDFName.of("Resources"), doc.context.obj({ Font: {}, XObject: {}, ExtGState: {} }));
        page.node.delete(PDFName.of("Annots"));
        for (const box of ["TrimBox", "BleedBox", "ArtBox"]) page.node.delete(PDFName.of(box));
        page.setRotation(degrees(0));
        page.setMediaBox(0, 0, target.width, target.height);
        page.setCropBox(0, 0, target.width, target.height);

        page.drawPage(embedded, {
            x: anchor.x,
            y: anchor.y,
            xScale: scale,
            yScale: scale,
            rotate: degrees(anchor.angle),
        });
    }
    // The original streams were copied into the embedded pages above; drop the now-unused originals.
    for (const ref of replaced) if (!keep.has(ref)) doc.context.delete(ref);
    return doc;
}
