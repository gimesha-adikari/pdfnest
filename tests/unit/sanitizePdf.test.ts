import assert from "node:assert/strict";
import { PDFArray, PDFDocument, PDFRawStream, decodePDFRawStream } from "pdf-lib";
import {
    inspectSanitizable, loadForSanitize, sanitizeDocument, saveSanitized, type SanitizeOption,
} from "@/lib/execution/pdftools/sanitize";
import { SANITIZE_MARKERS, buildSanitizeFixture } from "../helpers/sanitizeFixture";

// pdf-lib writes Info text as UTF-16BE hex strings, so also expose that form to the byte search.
const utf16Hex = (value: string) => Buffer.from(value, "utf16le").swap16().toString("hex").toUpperCase();
const latin1 = (bytes: Uint8Array) => {
    const raw = Buffer.from(bytes).toString("latin1");
    return raw + "\n" + raw.toUpperCase();
};
const hasMarker = (haystack: string, marker: string) => haystack.includes(marker) || haystack.includes(utf16Hex(marker));

function contentBytes(doc: PDFDocument, index: number): string {
    const contents = doc.getPage(index).node.Contents();
    const streams = contents instanceof PDFArray
        ? Array.from({ length: contents.size() }, (_, i) => doc.context.lookup(contents.get(i)))
        : [contents];
    return streams
        .map((stream) => Buffer.from(decodePDFRawStream(stream as PDFRawStream).decode()).toString("latin1"))
        .join("\n");
}

async function run(options: SanitizeOption[]) {
    const original = await buildSanitizeFixture();
    const doc = await loadForSanitize(original);
    const before = inspectSanitizable(doc);
    const removed = sanitizeDocument(doc, new Set(options));
    const out = await saveSanitized(doc);
    const reloaded = await loadForSanitize(out);
    return { original, before, removed, out, after: inspectSanitizable(reloaded), reloaded };
}

async function main() {
    // The fixture really contains everything we claim to remove.
    const original = await buildSanitizeFixture();
    const text = latin1(original);
    for (const marker of Object.values(SANITIZE_MARKERS)) assert.ok(hasMarker(text, marker), `fixture has ${marker}`);
    const inventory = inspectSanitizable(await loadForSanitize(original));
    assert.deepEqual(inventory, {
        infoFields: inventory.infoFields,
        xmpStreams: 1,
        annotations: 1,
        linksAndWidgets: 1,
        javascript: 3, // OpenAction, page AA, document JavaScript name tree
        attachments: 2, // name-tree file + FileAttachment annotation
        bookmarks: 2,
    });
    assert.ok(inventory.infoFields >= 2);

    // Everything selected: nothing left in the bytes or the structure.
    const all = await run(["metadata", "annotations", "javascript", "attachments", "bookmarks"]);
    const outText = latin1(all.out);
    for (const marker of Object.values(SANITIZE_MARKERS)) assert.ok(!hasMarker(outText, marker), `output has no ${marker}`);
    for (const token of ["/OpenAction", "/EmbeddedFiles", "/Outlines", "/Metadata", "/Info", "/JavaScript", "/FileAttachment", "/Filespec", "/AA"]) {
        assert.ok(!outText.includes(token), `output has no ${token}`);
    }
    assert.deepEqual(all.after, { infoFields: 0, xmpStreams: 0, annotations: 0, linksAndWidgets: 1, javascript: 0, attachments: 0, bookmarks: 0 });
    assert.equal(all.removed.annotations, 1);
    assert.equal(all.removed.javascript, 3);
    assert.equal(all.removed.attachments, 2);
    assert.equal(all.removed.bookmarks, 2);
    // The link survives; page content is byte-identical; page count unchanged.
    assert.ok(outText.includes("/Link"));
    const before = await loadForSanitize(all.original);
    assert.equal(all.reloaded.getPageCount(), 2);
    for (const i of [0, 1]) assert.equal(contentBytes(all.reloaded, i), contentBytes(before, i));
    assert.ok(contentBytes(all.reloaded, 0).includes("Tj"), "page text operators are present");

    // Only metadata: the rest is untouched.
    const onlyMeta = await run(["metadata"]);
    assert.equal(onlyMeta.after.infoFields, 0);
    assert.equal(onlyMeta.after.xmpStreams, 0);
    assert.equal(onlyMeta.after.annotations, 1);
    assert.equal(onlyMeta.after.javascript, 3);
    assert.equal(onlyMeta.after.attachments, 2);
    assert.equal(onlyMeta.after.bookmarks, 2);
    const metaText = latin1(onlyMeta.out);
    assert.ok(!hasMarker(metaText, SANITIZE_MARKERS.title) && !hasMarker(metaText, SANITIZE_MARKERS.xmp));
    assert.ok(hasMarker(metaText, SANITIZE_MARKERS.comment) && hasMarker(metaText, SANITIZE_MARKERS.bookmark));

    // Only attachments: the annotation comment and bookmarks stay, attachment bytes are gone.
    const onlyFiles = await run(["attachments"]);
    assert.equal(onlyFiles.after.attachments, 0);
    assert.equal(onlyFiles.after.annotations, 1);
    assert.ok(!hasMarker(latin1(onlyFiles.out), SANITIZE_MARKERS.attachment));

    // Nothing selected changes no counts.
    const none = await run([]);
    assert.deepEqual(none.removed, { infoFields: 0, xmpStreams: 0, annotations: 0, linksAndWidgets: 0, javascript: 0, attachments: 0, bookmarks: 0 });

    console.log("PASS: sanitize PDF");
}

main().catch((error) => { console.error(error); process.exit(1); });
