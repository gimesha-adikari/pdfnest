import assert from "node:assert/strict";
import { PDFDocument, StandardFonts, degrees } from "pdf-lib";
import {
    PRESET_SIZES, anchorForRotation, computePlacement, executeResize, resolveBaseSize, targetSize, unitToPoints, validateResize, type ResizeParams,
} from "@/lib/execution/pdftools/resizePages";

const near = (a: number, b: number, eps = 0.6) => assert.ok(Math.abs(a - b) <= eps, `${a} is not within ${eps} of ${b}`);

async function textItems(bytes: Uint8Array) {
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const task = pdfjs.getDocument({ data: new Uint8Array(bytes), useSystemFonts: true });
    const doc = await task.promise;
    const pages = [];
    for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i);
        const view = page.view; // [x0, y0, x1, y1]
        const items = (await page.getTextContent()).items.map((it) => ({ str: (it as { str: string }).str, t: (it as { transform: number[] }).transform }));
        pages.push({ width: view[2] - view[0], height: view[3] - view[1], rotate: page.rotate, items });
    }
    await task.destroy();
    return pages;
}

const base = (over: Partial<ResizeParams> = {}): ResizeParams => ({ preset: "a4", fit: "fit", orientation: "auto", margin: 0, ...over });

async function main() {
    // sizes and units
    assert.deepEqual(resolveBaseSize({ preset: "letter" }), { label: "Letter (8.5 × 11 in)", width: 612, height: 792 });
    near(unitToPoints(210, "mm"), 595.28);
    near(unitToPoints(8.5, "in"), 612);
    assert.ok("error" in resolveBaseSize({ preset: "custom", customWidth: 0, customHeight: 10, unit: "mm" }));
    assert.ok("error" in resolveBaseSize({ preset: "custom", customWidth: 5000, customHeight: 10, unit: "in" }));
    assert.ok("error" in resolveBaseSize({ preset: "custom", customWidth: 5, customHeight: 5, unit: "pt" }));
    near((resolveBaseSize({ preset: "custom", customWidth: 100, customHeight: 200, unit: "mm" }) as { width: number }).width, 283.46);
    assert.equal(validateResize(base({ margin: -1 })), "Margin must be between 0 and 300 points.");

    // orientation
    assert.deepEqual(targetSize(PRESET_SIZES.a4, "auto", 500, 400), { width: 841.89, height: 595.28 });
    assert.deepEqual(targetSize(PRESET_SIZES.a4, "auto", 400, 500), { width: 595.28, height: 841.89 });
    assert.deepEqual(targetSize(PRESET_SIZES.a4, "landscape", 400, 500), { width: 841.89, height: 595.28 });
    assert.deepEqual(targetSize(PRESET_SIZES.a4, "portrait", 500, 400), { width: 595.28, height: 841.89 });

    // fit stays inside the margin, fill covers the page, both centred and uniform
    const fit = computePlacement(400, 500, 600, 800, "fit", 20);
    near(fit.scale, Math.min(560 / 400, 760 / 500));
    near(fit.x0 * 2 + 400 * fit.scale, 600);
    near(fit.y0 * 2 + 500 * fit.scale, 800);
    assert.ok(fit.x0 >= 20 - 0.01 && fit.y0 >= 20 - 0.01);
    const fill = computePlacement(400, 500, 600, 800, "fill", 20);
    near(fill.scale, Math.max(600 / 400, 800 / 500));
    assert.ok(400 * fill.scale >= 600 - 0.01 && 500 * fill.scale >= 800 - 0.01);
    assert.deepEqual(anchorForRotation(0, 5, 6, 400, 500, 2), { x: 5, y: 6, angle: 0 });

    // end to end
    const src = await PDFDocument.create();
    const font = await src.embedFont(StandardFonts.Helvetica);
    const p1 = src.addPage([400, 500]);
    p1.drawText("Plain page", { x: 40, y: 440, size: 20, font });
    const p2 = src.addPage([400, 500]);
    p2.drawText("Rotated page", { x: 40, y: 440, size: 20, font });
    p2.setRotation(degrees(90));
    const p3 = src.addPage([400, 500]);
    p3.setCropBox(50, 50, 300, 400);
    p3.drawText("Cropped page", { x: 60, y: 430, size: 20, font });
    const p4 = src.addPage([300, 300]);
    p4.drawText("Untouched page", { x: 20, y: 150, size: 20, font });

    const loaded = await PDFDocument.load(await src.save());
    loaded.setTitle("Keeps title");
    await executeResize(loaded, base({ pages: "1-3" }));
    const out = await PDFDocument.load(await loaded.save());
    assert.equal(out.getTitle(), "Keeps title");
    const pages = await textItems(await out.save());
    assert.equal(pages.length, 4);

    // page 1: A4 portrait, text scaled by 1.488 and centred vertically
    near(pages[0].width, 595.28);
    near(pages[0].height, 841.89);
    assert.equal(pages[0].items[0].str, "Plain page");
    const s1 = Math.min(595.28 / 400, 841.89 / 500);
    near(pages[0].items[0].t[4], 40 * s1);
    near(pages[0].items[0].t[5], (841.89 - 500 * s1) / 2 + 440 * s1);

    // page 2: landscape A4, rotation baked in (page rotate 0), text runs downward
    near(pages[1].width, 841.89);
    near(pages[1].height, 595.28);
    assert.equal(pages[1].rotate, 0);
    assert.equal(pages[1].items[0].str, "Rotated page");
    const s2 = Math.min(841.89 / 500, 595.28 / 400);
    near(pages[1].items[0].t[4], (841.89 - 500 * s2) / 2 + 440 * s2);
    near(pages[1].items[0].t[5], 0 + (400 - 40) * s2);
    near(pages[1].items[0].t[1], -s2 * 20, 0.5); // baseline vector points down

    // page 3: crop box origin respected (text sits 10,380 inside the 300x400 crop)
    near(pages[2].width, 595.28);
    const s3 = Math.min(595.28 / 300, 841.89 / 400);
    near(pages[2].items[0].t[4], 10 * s3);
    near(pages[2].items[0].t[5], (841.89 - 400 * s3) / 2 + 380 * s3);

    // page 4 was not selected: unchanged size
    near(pages[3].width, 300, 0.01);
    near(pages[3].height, 300, 0.01);
    assert.equal(pages[3].items[0].str, "Untouched page");

    // fill mode and a custom size
    const second = await PDFDocument.load(await src.save());
    await executeResize(second, base({ preset: "custom", customWidth: 100, customHeight: 100, unit: "mm", fit: "fill", pages: "1" }));
    const filled = await textItems(await second.save());
    near(filled[0].width, 283.46);
    near(filled[0].height, 283.46);

    await assert.rejects(executeResize(await PDFDocument.load(await src.save()), base({ pages: "9" })), /outside/);
    console.log("PASS: resize pages");
}

main().catch((error) => { console.error(error); process.exit(1); });
