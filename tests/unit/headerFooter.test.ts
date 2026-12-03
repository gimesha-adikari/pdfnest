import assert from "node:assert/strict";
import { PDFDocument, StandardFonts, degrees } from "pdf-lib";
import {
    executeHeaderFooter, findUnsupportedChars, formatBates, layoutOnPage, replaceTokens, validateHeaderFooter, visualToPage,
    type HeaderFooterParams,
} from "@/lib/execution/pdftools/headerFooter";

const base = (over: Partial<HeaderFooterParams> = {}): HeaderFooterParams => ({
    texts: { bottomCenter: "Page {page} of {total}" },
    fontSize: 10,
    margin: 24,
    bates: { enabled: false, prefix: "", start: 1, digits: 6, suffix: "" },
    date: "2026-12-03",
    ...over,
});

async function main() {
    const probe = await PDFDocument.create();
    const helvetica = await probe.embedFont(StandardFonts.Helvetica);
    const charset = new Set(helvetica.getCharacterSet());

    // Bates formatting
    assert.equal(formatBates({ enabled: true, prefix: "ACME-", start: 7, digits: 6, suffix: "-C" }, 0), "ACME-000007-C");
    assert.equal(formatBates({ enabled: true, prefix: "", start: 99, digits: 3, suffix: "" }, 2), "101");
    assert.equal(formatBates({ enabled: true, prefix: "", start: 1, digits: 2, suffix: "" }, 1000), "1001", "never truncates");

    // Tokens
    const ctx = { page: 3, total: 12, date: "2026-12-03", bates: "B-0003" };
    assert.equal(replaceTokens("p{page}/{total} {date} {bates} {page}", ctx), "p3/12 2026-12-03 B-0003 3");
    assert.equal(replaceTokens("{unknown} {PAGE}", ctx), "{unknown} {PAGE}");

    // Latin accepted, other scripts rejected with the offending characters named
    assert.deepEqual(findUnsupportedChars("Café – “quoted” ©", charset), []);
    assert.deepEqual(findUnsupportedChars("අ ABC தமிழ்", charset).slice(0, 2), ["අ", "த"]);
    const sinhala = validateHeaderFooter(base({ texts: { topLeft: "ශ්‍රී ලංකා" } }), charset);
    assert.equal(sinhala.length, 1);
    assert.match(sinhala[0], /Latin text/);
    assert.match(sinhala[0], /Sinhala, Tamil/);
    assert.match(validateHeaderFooter(base({ texts: { topLeft: "line\nbreak" } }), charset)[0], /line break/);
    assert.deepEqual(validateHeaderFooter(base(), charset), []);
    assert.match(validateHeaderFooter(base({ texts: {} }), charset)[0], /at least one position/);
    assert.match(validateHeaderFooter(base({ texts: { topLeft: "{nope}" } }), charset)[0], /unknown token \{nope\}/);
    assert.match(validateHeaderFooter(base({ texts: { topLeft: "{bates}" } }), charset)[0], /Bates numbering to be switched on/);
    assert.match(validateHeaderFooter(base({ bates: { enabled: true, prefix: "", start: 1, digits: 6, suffix: "" } }), charset)[0], /no position contains \{bates\}/);

    // Rotation mapping round-trips: map visual -> page, then page -> visual with the clockwise-rotation formula
    const W = 300, H = 500;
    const forward = (x: number, y: number, r: number) =>
        r === 90 ? [y, W - x] : r === 180 ? [W - x, H - y] : r === 270 ? [H - y, x] : [x, y];
    for (const r of [0, 90, 180, 270]) {
        const at = visualToPage(40, 70, r, W, H);
        assert.deepEqual(forward(at.x, at.y, r).map(Math.round), [40, 70], `rotation ${r}`);
        assert.equal(at.angle, r);
    }

    // Layout: right text is flush to the margin; overlap and overflow are reported
    const layout = layoutOnPage([{ position: "bottomRight", text: "ABC" }], helvetica, 10, 20, 300, 400);
    assert.ok(Math.abs(layout.placements[0].vx + layout.placements[0].width - 280) < 0.001);
    assert.match(layoutOnPage([{ position: "topLeft", text: "x".repeat(20) }, { position: "topCenter", text: "y".repeat(20) }], helvetica, 12, 20, 300, 400).error ?? "", /overlap/);
    assert.match(layoutOnPage([{ position: "topLeft", text: "x".repeat(200) }], helvetica, 12, 20, 300, 400).error ?? "", /wider than the page/);

    // End to end: Bates numbers run across the selected pages only; unselected pages are untouched
    const doc = await PDFDocument.create();
    for (let i = 0; i < 4; i++) doc.addPage([400, 500]);
    doc.getPage(1).setRotation(degrees(90));
    await executeHeaderFooter(doc, base({
        texts: { topLeft: "{date}", bottomRight: "{bates}", bottomCenter: "{page}/{total}" },
        pages: [2, 4],
        bates: { enabled: true, prefix: "X-", start: 5, digits: 4, suffix: "" },
    }));
    const out = await PDFDocument.load(await doc.save());
    assert.equal(out.getPageCount(), 4);
    assert.ok(out.getPage(0).node.Contents() === undefined, "page 1 untouched");
    assert.ok(out.getPage(2).node.Contents() === undefined, "page 3 untouched");
    assert.ok(out.getPage(1).node.Contents() !== undefined, "page 2 stamped");
    assert.ok(out.getPage(3).node.Contents() !== undefined, "page 4 stamped");

    // a non-Latin string fails the run instead of producing garbled output
    await assert.rejects(
        executeHeaderFooter(await PDFDocument.create().then((d) => { d.addPage(); return d; }), base({ texts: { topLeft: "ශ්‍රී" } })),
        (e: Error) => /Latin text/.test(e.message),
    );

    console.log("PASS: header & footer");
}

main().catch((error) => { console.error(error); process.exit(1); });
