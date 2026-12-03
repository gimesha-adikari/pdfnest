import {
    PDFArray,
    PDFDict,
    PDFDocument,
    PDFName,
    PDFObject,
    PDFRef,
    PDFStream,
} from "pdf-lib";

/**
 * Sanitize PDF: remove selected hidden/interactive structures from the PDF
 * file structure. Page content streams are never touched, so visible text,
 * images and drawing stay exactly as they are.
 *
 * NOT done: no visible content or hidden text/layers are removed, nothing is
 * redacted or anonymised, XFA scripts and metadata inside images or fonts are
 * not touched. Objects are deleted from the file (not merely unlinked) and
 * the output is written without object streams so it can be inspected.
 */

export type SanitizeOption = "metadata" | "annotations" | "javascript" | "attachments" | "bookmarks";

export const SANITIZE_OPTIONS: readonly SanitizeOption[] = ["metadata", "annotations", "javascript", "attachments", "bookmarks"];

export interface SanitizeInventory {
    /** Keys present in the document Info dictionary. */
    infoFields: number;
    /** XMP metadata streams (catalog plus page level). */
    xmpStreams: number;
    /** Comments and markup annotations (everything except links, form widgets and file attachments). */
    annotations: number;
    /** Links and form-field widgets: kept by "annotations". */
    linksAndWidgets: number;
    /** OpenAction scripts, additional-actions (AA), JavaScript actions and document-level scripts. */
    javascript: number;
    /** Embedded files in the name tree, attachment annotations and associated files. */
    attachments: number;
    /** Outline (bookmark) entries. */
    bookmarks: number;
}

export type SanitizeCounts = Record<keyof SanitizeInventory, number>;

const N = (name: string) => PDFName.of(name);

function nameOf(value: PDFObject | undefined): string | undefined {
    return value instanceof PDFName ? value.decodeText() : undefined;
}

function dictOf(doc: PDFDocument, value: PDFObject | undefined): PDFDict | undefined {
    const resolved = value instanceof PDFRef ? doc.context.lookup(value) : value;
    if (resolved instanceof PDFDict) return resolved;
    if (resolved instanceof PDFStream) return resolved.dict;
    return undefined;
}

function pageList(doc: PDFDocument) {
    return doc.getPages();
}

function annotEntries(doc: PDFDocument, page: ReturnType<typeof pageList>[number]): { ref?: PDFRef; dict: PDFDict }[] {
    const annots = page.node.Annots();
    if (!annots) return [];
    const out: { ref?: PDFRef; dict: PDFDict }[] = [];
    for (let i = 0; i < annots.size(); i++) {
        const raw = annots.get(i);
        const dict = dictOf(doc, raw);
        if (dict) out.push({ ref: raw instanceof PDFRef ? raw : undefined, dict });
    }
    return out;
}

/** A /A or /OpenAction value is a JavaScript action when /S is /JavaScript (following /Next chains). */
function isJavaScriptAction(doc: PDFDocument, value: PDFObject | undefined, seen = new Set<PDFDict>()): boolean {
    const dict = dictOf(doc, value);
    if (!dict || seen.has(dict)) return false;
    seen.add(dict);
    if (nameOf(dict.lookup(N("S"))) === "JavaScript") return true;
    const next = dict.lookup(N("Next"));
    if (next instanceof PDFArray) {
        for (let i = 0; i < next.size(); i++) if (isJavaScriptAction(doc, next.get(i), seen)) return true;
        return false;
    }
    return next ? isJavaScriptAction(doc, dict.get(N("Next")), seen) : false;
}

/** Field tree nodes (AcroForm /Fields and /Kids), each visited once. */
function fieldNodes(doc: PDFDocument): PDFDict[] {
    const acro = dictOf(doc, doc.catalog.get(N("AcroForm")));
    const fields = acro?.lookupMaybe(N("Fields"), PDFArray);
    const out: PDFDict[] = [];
    const seen = new Set<PDFDict>();
    const walk = (array: PDFArray | undefined) => {
        if (!array) return;
        for (let i = 0; i < array.size(); i++) {
            const dict = dictOf(doc, array.get(i));
            if (!dict || seen.has(dict)) continue;
            seen.add(dict);
            out.push(dict);
            walk(dict.lookupMaybe(N("Kids"), PDFArray));
        }
    };
    walk(fields);
    return out;
}

interface Walked {
    refs: PDFRef[];
    count: number;
}

/** Entries of the /EmbeddedFiles name tree: count and file specification refs. */
function embeddedFileSpecs(doc: PDFDocument): { specs: (PDFRef | PDFDict)[]; refs: PDFRef[] } {
    const names = dictOf(doc, doc.catalog.get(N("Names")));
    const root = names?.get(N("EmbeddedFiles"));
    const specs: (PDFRef | PDFDict)[] = [];
    const refs: PDFRef[] = [];
    const seen = new Set<PDFDict>();
    const walk = (node: PDFObject | undefined) => {
        const dict = dictOf(doc, node);
        if (!dict || seen.has(dict)) return;
        seen.add(dict);
        if (node instanceof PDFRef) refs.push(node);
        const list = dict.lookupMaybe(N("Names"), PDFArray);
        if (list) {
            for (let i = 1; i < list.size(); i += 2) {
                const spec = list.get(i);
                if (spec instanceof PDFRef || spec instanceof PDFDict) specs.push(spec);
            }
        }
        const kids = dict.lookupMaybe(N("Kids"), PDFArray);
        if (kids) for (let i = 0; i < kids.size(); i++) walk(kids.get(i));
    };
    walk(root);
    return { specs, refs };
}

function outlineItems(doc: PDFDocument): Walked {
    const out: Walked = { refs: [], count: 0 };
    const root = doc.catalog.get(N("Outlines"));
    const rootDict = dictOf(doc, root);
    if (!rootDict) return out;
    if (root instanceof PDFRef) out.refs.push(root);
    const seen = new Set<PDFDict>([rootDict]);
    const walk = (first: PDFObject | undefined) => {
        let current = first;
        while (current) {
            const dict = dictOf(doc, current);
            if (!dict || seen.has(dict)) return;
            seen.add(dict);
            if (current instanceof PDFRef) out.refs.push(current);
            out.count++;
            walk(dict.get(N("First")));
            current = dict.get(N("Next"));
        }
    };
    walk(rootDict.get(N("First")));
    return out;
}

function isRemovableAnnotation(subtype: string | undefined): boolean {
    return subtype !== "Link" && subtype !== "Widget" && subtype !== "FileAttachment";
}

export function inspectSanitizable(doc: PDFDocument): SanitizeInventory {
    const info = dictOf(doc, doc.context.trailerInfo.Info);
    let annotations = 0;
    let linksAndWidgets = 0;
    let javascript = 0;
    let attachments = embeddedFileSpecs(doc).specs.length;
    let xmp = doc.catalog.has(N("Metadata")) ? 1 : 0;

    const catalog = doc.catalog;
    if (catalog.has(N("OpenAction")) && isRemovableOpenAction(doc, catalog.get(N("OpenAction")))) javascript++;
    if (catalog.has(N("AA"))) javascript++;
    const names = dictOf(doc, catalog.get(N("Names")));
    if (names?.has(N("JavaScript"))) javascript++;
    if (catalog.has(N("AF"))) attachments++;

    for (const page of pageList(doc)) {
        if (page.node.has(N("Metadata"))) xmp++;
        if (page.node.has(N("AA"))) javascript++;
        for (const { dict } of annotEntries(doc, page)) {
            const subtype = nameOf(dict.lookup(N("Subtype")));
            if (subtype === "FileAttachment") attachments++;
            else if (isRemovableAnnotation(subtype)) annotations++;
            else linksAndWidgets++;
            if (dict.has(N("AA"))) javascript++;
            if (isJavaScriptAction(doc, dict.get(N("A")))) javascript++;
        }
    }
    for (const field of fieldNodes(doc)) {
        if (field.has(N("AA"))) javascript++;
    }
    return {
        infoFields: info ? info.keys().length : 0,
        xmpStreams: xmp,
        annotations,
        linksAndWidgets,
        javascript,
        attachments,
        bookmarks: outlineItems(doc).count,
    };
}

/** An OpenAction that is an action dictionary other than a plain GoTo (a destination array only sets the opening view). */
function isRemovableOpenAction(doc: PDFDocument, value: PDFObject | undefined): boolean {
    const dict = dictOf(doc, value);
    if (!dict) return false;
    return nameOf(dict.lookup(N("S"))) !== "GoTo";
}

function drop(doc: PDFDocument, value: PDFObject | undefined) {
    if (value instanceof PDFRef) doc.context.delete(value);
}

/** Deletes an action object, its /JS script and its /Next chain from the file. */
function dropAction(doc: PDFDocument, value: PDFObject | undefined, seen = new Set<PDFDict>()) {
    const dict = dictOf(doc, value);
    if (dict && !seen.has(dict)) {
        seen.add(dict);
        drop(doc, dict.get(N("JS")));
        const next = dict.lookup(N("Next"));
        if (next instanceof PDFArray) {
            for (let i = 0; i < next.size(); i++) dropAction(doc, next.get(i), seen);
        } else {
            dropAction(doc, dict.get(N("Next")), seen);
        }
    }
    drop(doc, value);
}

/** Removes an action-bearing entry (/A, /OpenAction, or an /AA dictionary of actions) and the objects it points at. */
function removeEntry(doc: PDFDocument, dict: PDFDict, key: string) {
    const raw = dict.get(N(key));
    if (raw === undefined) return;
    if (key === "AA") {
        const aa = dictOf(doc, raw);
        if (aa) for (const trigger of aa.keys()) dropAction(doc, aa.get(trigger));
        drop(doc, raw);
    } else {
        dropAction(doc, raw);
    }
    dict.delete(N(key));
}

export function sanitizeDocument(doc: PDFDocument, options: ReadonlySet<SanitizeOption>): SanitizeCounts {
    const before = inspectSanitizable(doc);
    const catalog = doc.catalog;

    if (options.has("javascript")) {
        if (catalog.has(N("OpenAction")) && isRemovableOpenAction(doc, catalog.get(N("OpenAction")))) removeEntry(doc, catalog, "OpenAction");
        removeEntry(doc, catalog, "AA");
        const names = dictOf(doc, catalog.get(N("Names")));
        if (names) removeScriptTree(doc, names);
        for (const page of pageList(doc)) {
            removeEntry(doc, page.node, "AA");
            for (const { dict } of annotEntries(doc, page)) {
                removeEntry(doc, dict, "AA");
                if (isJavaScriptAction(doc, dict.get(N("A")))) removeEntry(doc, dict, "A");
            }
        }
        for (const field of fieldNodes(doc)) removeEntry(doc, field, "AA");
    }

    if (options.has("attachments")) {
        const { specs, refs } = embeddedFileSpecs(doc);
        for (const spec of specs) removeFileSpec(doc, spec);
        const names = dictOf(doc, catalog.get(N("Names")));
        if (names?.has(N("EmbeddedFiles"))) {
            for (const ref of refs) doc.context.delete(ref);
            names.delete(N("EmbeddedFiles"));
        }
        const af = catalog.get(N("AF"));
        if (af) {
            const array = af instanceof PDFRef ? doc.context.lookup(af) : af;
            if (array instanceof PDFArray) for (let i = 0; i < array.size(); i++) removeFileSpec(doc, array.get(i));
            drop(doc, af);
            catalog.delete(N("AF"));
        }
        for (const page of pageList(doc)) {
            filterAnnots(doc, page, (subtype) => subtype === "FileAttachment", (dict) => removeFileSpec(doc, dict.get(N("FS"))));
        }
    }

    if (options.has("annotations")) {
        for (const page of pageList(doc)) {
            filterAnnots(doc, page, (subtype) => isRemovableAnnotation(subtype));
        }
    }

    if (options.has("bookmarks")) {
        const walked = outlineItems(doc);
        for (const ref of walked.refs) doc.context.delete(ref);
        catalog.delete(N("Outlines"));
    }

    if (options.has("metadata")) {
        const info = doc.context.trailerInfo.Info;
        drop(doc, info);
        doc.context.trailerInfo.Info = undefined;
        removeMetadataStream(doc, catalog);
        for (const page of pageList(doc)) removeMetadataStream(doc, page.node);
    }

    const after = inspectSanitizable(doc);
    const removed = {} as SanitizeCounts;
    for (const key of Object.keys(before) as (keyof SanitizeInventory)[]) {
        removed[key] = Math.max(0, before[key] - after[key]);
    }
    return removed;
}

function removeMetadataStream(doc: PDFDocument, dict: PDFDict) {
    const raw = dict.get(N("Metadata"));
    if (raw === undefined) return;
    drop(doc, raw);
    dict.delete(N("Metadata"));
}

function removeScriptTree(doc: PDFDocument, names: PDFDict) {
    const raw = names.get(N("JavaScript"));
    if (raw === undefined) return;
    const seen = new Set<PDFDict>();
    const walk = (node: PDFObject | undefined) => {
        const dict = dictOf(doc, node);
        if (!dict || seen.has(dict)) return;
        seen.add(dict);
        const list = dict.lookupMaybe(N("Names"), PDFArray);
        if (list) {
            for (let i = 1; i < list.size(); i += 2) {
                const action = dictOf(doc, list.get(i));
                if (action) drop(doc, action.get(N("JS")));
                drop(doc, list.get(i));
            }
        }
        const kids = dict.lookupMaybe(N("Kids"), PDFArray);
        if (kids) for (let i = 0; i < kids.size(); i++) walk(kids.get(i));
        drop(doc, node);
    };
    walk(raw);
    names.delete(N("JavaScript"));
}

function removeFileSpec(doc: PDFDocument, spec: PDFObject | undefined) {
    const dict = dictOf(doc, spec);
    if (dict) {
        const ef = dictOf(doc, dict.get(N("EF")));
        if (ef) for (const key of ef.keys()) drop(doc, ef.get(key));
        drop(doc, dict.get(N("EF")));
    }
    drop(doc, spec);
}

function filterAnnots(
    doc: PDFDocument,
    page: ReturnType<typeof pageList>[number],
    shouldRemove: (subtype: string | undefined) => boolean,
    onRemove?: (dict: PDFDict) => void,
) {
    const annots = page.node.Annots();
    if (!annots) return;
    const kept: PDFObject[] = [];
    for (let i = 0; i < annots.size(); i++) {
        const raw = annots.get(i);
        const dict = dictOf(doc, raw);
        const subtype = dict ? nameOf(dict.lookup(N("Subtype"))) : undefined;
        if (dict && shouldRemove(subtype)) {
            onRemove?.(dict);
            const ap = dictOf(doc, dict.get(N("AP")));
            if (ap) for (const key of ap.keys()) drop(doc, ap.get(key));
            drop(doc, dict.get(N("AP")));
            drop(doc, dict.get(N("Popup")));
            drop(doc, raw);
        } else {
            kept.push(raw);
        }
    }
    if (kept.length === annots.size()) return;
    if (kept.length === 0) {
        const entry = page.node.get(N("Annots"));
        drop(doc, entry);
        page.node.delete(N("Annots"));
    } else {
        const next = doc.context.obj(kept);
        const entry = page.node.get(N("Annots"));
        if (entry instanceof PDFRef) doc.context.assign(entry, next);
        else page.node.set(N("Annots"), next);
    }
}

/** Loads a PDF without letting pdf-lib stamp its own Producer/ModDate. */
export function loadForSanitize(bytes: ArrayBuffer | Uint8Array): Promise<PDFDocument> {
    return PDFDocument.load(bytes, { updateMetadata: false });
}

/** Writes uncompressed object structure so the result can be inspected byte by byte. */
export function saveSanitized(doc: PDFDocument): Promise<Uint8Array> {
    return doc.save({ useObjectStreams: false, updateFieldAppearances: false });
}

