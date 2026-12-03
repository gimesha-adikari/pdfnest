import {
    PDFArray,
    PDFDict,
    PDFDocument,
    PDFName,
    PDFNumber,
    PDFRef,
    PDFStream,
    concatTransformationMatrix,
    drawObject,
    popGraphicsState,
    pushGraphicsState,
} from "pdf-lib";

/**
 * Flatten PDF: bake form fields and annotations into the page content.
 *
 * What is flattened (and nothing more):
 *  - AcroForm fields: pdf-lib's form.flatten() draws every widget's appearance
 *    into the page and removes the fields. The AcroForm entry is then dropped.
 *  - Any other annotation that carries a stored appearance stream (/AP /N):
 *    highlights, shapes, ink, stamps, free text, file-attachment icons, ...
 *    The appearance is placed on the page at the annotation's /Rect (PDF 32000
 *    section 12.5.5 matrix algorithm) and the annotation is removed.
 *    A Popup is removed together with a flattened parent.
 *
 * What is deliberately left alone:
 *  - Links (they have no appearance and are navigation, not content).
 *  - Annotations with no stored appearance (nothing exists to bake).
 *  - Hidden / no-view annotations.
 *  - Digital signatures are flattened like other fields, which invalidates them.
 *  - Anything viewers draw without an appearance stream, XFA forms, JavaScript.
 */

export type KeptReason = "link" | "no-appearance" | "hidden" | "popup";

export const KEPT_REASON_LABEL: Record<KeptReason, string> = {
    link: "links stay clickable",
    "no-appearance": "no stored appearance to bake in",
    hidden: "hidden annotations",
    popup: "popup windows of annotations that are not flattened",
};

export interface InteractivitySummary {
    /** AcroForm fields (text boxes, checkboxes, ...). */
    formFields: number;
    /** Non-form annotations that will be baked in, by subtype. */
    flattenable: Record<string, number>;
    /** Annotations that stay as they are, by "Subtype|reason". */
    kept: { subtype: string; reason: KeptReason; count: number }[];
}

interface Resolved {
    subtype: string;
    kind: "flatten" | KeptReason;
    ref?: PDFRef;
    dict: PDFDict;
}

const NO_VIEW_OR_HIDDEN = 2 | 32;

function nameOf(value: unknown): string | undefined {
    return value instanceof PDFName ? value.decodeText() : undefined;
}

function numbers(array: PDFArray | undefined, length: number): number[] | undefined {
    if (!array || array.size() < length) return undefined;
    const out: number[] = [];
    for (let i = 0; i < length; i++) {
        const value = array.lookup(i);
        if (!(value instanceof PDFNumber)) return undefined;
        out.push(value.asNumber());
    }
    return out;
}

/** The normal appearance stream of an annotation (honouring /AS for state dictionaries). */
function normalAppearance(annot: PDFDict): { ref: PDFRef; stream: PDFStream } | undefined {
    const ap = annot.lookupMaybe(PDFName.of("AP"), PDFDict);
    const raw = ap?.get(PDFName.of("N"));
    if (!ap || !raw) return undefined;
    const context = annot.context;
    let target: unknown = raw;
    if (raw instanceof PDFRef) target = context.lookup(raw);
    if (target instanceof PDFStream) return raw instanceof PDFRef ? { ref: raw, stream: target } : undefined;
    if (target instanceof PDFDict) {
        const state = nameOf(annot.lookup(PDFName.of("AS")));
        const picked = state ? target.get(PDFName.of(state)) : undefined;
        if (picked instanceof PDFRef) {
            const stream = context.lookup(picked);
            if (stream instanceof PDFStream) return { ref: picked, stream };
        }
    }
    return undefined;
}

function classify(entry: PDFRef | PDFDict, dict: PDFDict): Resolved {
    const subtype = nameOf(dict.lookup(PDFName.of("Subtype"))) ?? "Unknown";
    const ref = entry instanceof PDFRef ? entry : undefined;
    const flags = dict.lookup(PDFName.of("F"));
    const flagValue = flags instanceof PDFNumber ? flags.asNumber() : 0;
    if (subtype === "Link") return { subtype, kind: "link", ref, dict };
    if (subtype === "Popup") return { subtype, kind: "popup", ref, dict };
    if ((flagValue & NO_VIEW_OR_HIDDEN) !== 0) return { subtype, kind: "hidden", ref, dict };
    const appearance = normalAppearance(dict);
    const bbox = appearance && numbers(appearance.stream.dict.lookupMaybe(PDFName.of("BBox"), PDFArray), 4);
    const rect = numbers(dict.lookupMaybe(PDFName.of("Rect"), PDFArray), 4);
    if (!appearance || !bbox || !rect) return { subtype, kind: "no-appearance", ref, dict };
    return { subtype, kind: "flatten", ref, dict };
}

function pageAnnotations(doc: PDFDocument): { page: number; items: Resolved[] }[] {
    return doc.getPages().map((page, index) => {
        const annots = page.node.Annots();
        const items: Resolved[] = [];
        if (annots) {
            for (let i = 0; i < annots.size(); i++) {
                const raw = annots.get(i);
                const dict = annots.lookupMaybe(i, PDFDict);
                if (dict && (raw instanceof PDFRef || raw instanceof PDFDict)) items.push(classify(raw, dict));
            }
        }
        // A Popup follows its parent: it is removed only if that parent is flattened.
        const flattened = new Set(items.filter((item) => item.kind === "flatten" && item.ref).map((item) => item.ref));
        for (const item of items) {
            if (item.kind !== "popup") continue;
            const parent = item.dict.get(PDFName.of("Parent"));
            if (parent instanceof PDFRef && flattened.has(parent)) item.kind = "flatten";
        }
        return { page: index + 1, items };
    });
}

function countFormFields(doc: PDFDocument): number {
    if (!doc.catalog.has(PDFName.of("AcroForm"))) return 0;
    try {
        return doc.getForm().getFields().length;
    } catch {
        return 0;
    }
}

/** What flattening would do to this document. Does not modify it. */
export function inspectInteractivity(doc: PDFDocument): InteractivitySummary {
    const formFieldCount = countFormFields(doc);
    const flattenable: Record<string, number> = {};
    const keptMap = new Map<string, { subtype: string; reason: KeptReason; count: number }>();
    for (const { items } of pageAnnotations(doc)) {
        for (const item of items) {
            // Widgets of AcroForm fields are reported as form fields, not annotations.
            if (item.subtype === "Widget" && item.kind === "flatten" && formFieldCount > 0) continue;
            // A Popup that goes with its flattened parent is not reported separately.
            if (item.kind === "flatten" && item.subtype === "Popup") continue;
            if (item.kind === "flatten") {
                flattenable[item.subtype] = (flattenable[item.subtype] ?? 0) + 1;
            } else {
                const key = `${item.subtype}|${item.kind}`;
                const existing = keptMap.get(key) ?? { subtype: item.subtype, reason: item.kind, count: 0 };
                existing.count += 1;
                keptMap.set(key, existing);
            }
        }
    }
    return { formFields: formFieldCount, flattenable, kept: Array.from(keptMap.values()) };
}

/** Bakes one annotation's appearance into its page; returns false if it could not be placed. */
function bake(doc: PDFDocument, pageIndex: number, item: Resolved, serial: number): boolean {
    const appearance = normalAppearance(item.dict);
    if (!appearance) return false;
    const bbox = numbers(appearance.stream.dict.lookupMaybe(PDFName.of("BBox"), PDFArray), 4);
    const rectRaw = numbers(item.dict.lookupMaybe(PDFName.of("Rect"), PDFArray), 4);
    if (!bbox || !rectRaw) return false;
    const matrix = numbers(appearance.stream.dict.lookupMaybe(PDFName.of("Matrix"), PDFArray), 6) ?? [1, 0, 0, 1, 0, 0];

    // Algorithm 8.1: map the transformed appearance box onto the annotation rectangle.
    const [a, b, c, d, e, f] = matrix;
    const corners: [number, number][] = [
        [bbox[0], bbox[1]], [bbox[2], bbox[1]], [bbox[0], bbox[3]], [bbox[2], bbox[3]],
    ];
    const xs = corners.map(([x, y]) => a * x + c * y + e);
    const ys = corners.map(([x, y]) => b * x + d * y + f);
    const box = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
    const rect = {
        x0: Math.min(rectRaw[0], rectRaw[2]), x1: Math.max(rectRaw[0], rectRaw[2]),
        y0: Math.min(rectRaw[1], rectRaw[3]), y1: Math.max(rectRaw[1], rectRaw[3]),
    };
    const boxW = box.x1 - box.x0;
    const boxH = box.y1 - box.y0;
    const sx = boxW === 0 ? 1 : (rect.x1 - rect.x0) / boxW;
    const sy = boxH === 0 ? 1 : (rect.y1 - rect.y0) / boxH;
    const tx = rect.x0 - box.x0 * sx;
    const ty = rect.y0 - box.y0 * sy;

    const page = doc.getPages()[pageIndex];
    const name = page.node.newXObject(`PlatenFlat${serial}`, appearance.ref);
    page.pushOperators(
        pushGraphicsState(),
        concatTransformationMatrix(sx, 0, 0, sy, tx, ty),
        drawObject(name),
        popGraphicsState(),
    );
    return true;
}

export interface FlattenReport {
    formFieldsFlattened: number;
    annotationsFlattened: Record<string, number>;
    kept: InteractivitySummary["kept"];
}

/** Flattens `doc` in place and reports exactly what was and was not flattened. */
export function flattenDocument(doc: PDFDocument): FlattenReport {
    const before = inspectInteractivity(doc);
    let formFieldsFlattened = 0;

    if (before.formFields > 0) {
        const form = doc.getForm();
        try {
            form.flatten();
            formFieldsFlattened = before.formFields;
        } catch {
            try {
                form.flatten({ updateFieldAppearances: false });
                formFieldsFlattened = before.formFields;
            } catch {
                // Widgets with stored appearances are baked below as plain annotations.
            }
        }
    }

    const annotationsFlattened: Record<string, number> = {};
    let serial = 0;
    const perPage = pageAnnotations(doc);
    perPage.forEach(({ items }, pageIndex) => {
        const annots = doc.getPages()[pageIndex].node.Annots();
        if (!annots) return;
        const removedRefs = new Set<PDFRef>();
        const removedDicts = new Set<PDFDict>();
        for (const item of items) {
            if (item.kind !== "flatten") continue;
            if (item.subtype === "Popup") {
                if (item.ref) removedRefs.add(item.ref);
                else removedDicts.add(item.dict);
                continue;
            }
            if (!bake(doc, pageIndex, item, serial++)) continue;
            if (item.ref) removedRefs.add(item.ref);
            else removedDicts.add(item.dict);
            if (item.subtype === "Widget" && before.formFields > 0 && formFieldsFlattened === 0) {
                formFieldsFlattened += 1;
            } else {
                annotationsFlattened[item.subtype] = (annotationsFlattened[item.subtype] ?? 0) + 1;
            }
        }
        const remaining = doc.context.obj([]);
        for (let i = 0; i < annots.size(); i++) {
            const raw = annots.get(i);
            // pdf-lib's form.flatten() deletes widget objects but can leave their references behind.
            const dangling = raw instanceof PDFRef && doc.context.lookup(raw) === undefined;
            const gone = dangling || (raw instanceof PDFRef ? removedRefs.has(raw) : raw instanceof PDFDict && removedDicts.has(raw));
            if (!gone) remaining.push(raw);
        }
        const node = doc.getPages()[pageIndex].node;
        if (remaining.size() === 0) node.delete(PDFName.of("Annots"));
        else node.set(PDFName.of("Annots"), remaining);
    });

    // With every widget gone the AcroForm has nothing left to describe.
    const stillHasWidgets = pageAnnotations(doc).some(({ items }) => items.some((item) => item.subtype === "Widget"));
    if (!stillHasWidgets) doc.catalog.delete(PDFName.of("AcroForm"));

    return { formFieldsFlattened, annotationsFlattened, kept: inspectInteractivity(doc).kept };
}

export async function executeFlatten(doc: PDFDocument): Promise<PDFDocument> {
    flattenDocument(doc);
    return doc;
}
