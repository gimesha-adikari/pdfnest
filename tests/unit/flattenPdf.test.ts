import assert from "node:assert/strict";
import { PDFDict, PDFDocument, PDFName } from "pdf-lib";
import { flattenDocument, inspectInteractivity } from "@/lib/execution/pdftools/flatten";
import { buildFlattenFixture } from "../helpers/flattenFixture";

async function pageText(bytes: Uint8Array): Promise<string> {
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const task = pdfjs.getDocument({ data: new Uint8Array(bytes), useSystemFonts: true });
    const content = await (await (await task.promise).getPage(1)).getTextContent();
    await task.destroy();
    return content.items.map((item) => ("str" in item ? item.str : "")).join(" ");
}

async function main() {
    const source = await buildFlattenFixture();
    const before = inspectInteractivity(await PDFDocument.load(source));
    assert.equal(before.formFields, 2);
    assert.deepEqual(before.flattenable, { Highlight: 1, Square: 1 });
    assert.deepEqual(
        before.kept.map((k) => `${k.subtype}:${k.reason}:${k.count}`).sort(),
        ["Link:link:1", "Text:no-appearance:1"],
    );

    const doc = await PDFDocument.load(source);
    const report = flattenDocument(doc);
    assert.equal(report.formFieldsFlattened, 2);
    assert.deepEqual(report.annotationsFlattened, { Highlight: 1, Square: 1 });
    const out = await doc.save();

    // Inspect the flattened output: no editable fields, none of the flattened kinds left.
    const reloaded = await PDFDocument.load(out);
    const after = inspectInteractivity(reloaded);
    assert.equal(after.formFields, 0);
    assert.deepEqual(after.flattenable, {});
    assert.deepEqual(
        after.kept.map((k) => k.subtype).sort(),
        ["Link", "Text"],
        "only links and appearance-less notes remain",
    );
    assert.equal(reloaded.catalog.has(PDFName.of("AcroForm")), false);

    // pdf-lib's form.flatten() can leave dangling /Annots references; viewers report them as xref errors.
    const annots = reloaded.getPages()[0].node.Annots();
    for (let i = 0; i < (annots?.size() ?? 0); i++) {
        assert.ok(annots!.lookupMaybe(i, PDFDict), `annotation ${i} resolves to a dictionary`);
    }

    // Page text and field values are still on the page, now as plain content.
    const text = await pageText(out);
    assert.match(text, /Fixture text stays/);
    assert.match(text, /Hello field/);

    // The annotation appearances were drawn into the page content.
    const content = reloaded.getPages()[0].node.Contents();
    assert.ok(content, "page has content");
    const xobjects = reloaded.getPages()[0].node.Resources()?.lookup(PDFName.of("XObject"));
    assert.ok(String(xobjects).includes("PlatenFlat"), "annotation appearances are page XObjects");

    // Flattening twice changes nothing further.
    const twice = flattenDocument(await PDFDocument.load(out));
    assert.equal(twice.formFieldsFlattened, 0);
    assert.deepEqual(twice.annotationsFlattened, {});
    console.log("flattenPdf tests passed");
}

main().catch((error) => { console.error(error); process.exit(1); });
