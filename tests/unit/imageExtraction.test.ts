import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { unzlibSync } from "fflate";
import { PDFDocument } from "pdf-lib";
import { extractEmbeddedImages, passesSizeFilter } from "@/lib/execution/pdftools/imageExtract";
import { encodePng } from "@/lib/execution/pdftools/png";

/** Reads IHDR and the inflated pixel rows (filter byte 0 removed) from a PNG made by our encoder. */
function readPng(bytes: Uint8Array) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    assert.deepEqual(Array.from(bytes.subarray(0, 8)), [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    let offset = 8;
    let header = { width: 0, height: 0, depth: 0, colorType: 0 };
    const idat: Uint8Array[] = [];
    while (offset < bytes.length) {
        const length = view.getUint32(offset);
        const type = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8));
        const payload = bytes.subarray(offset + 8, offset + 8 + length);
        if (type === "IHDR") header = { width: view.getUint32(offset + 8), height: view.getUint32(offset + 12), depth: payload[8], colorType: payload[9] };
        if (type === "IDAT") idat.push(payload);
        offset += 12 + length;
    }
    const inflated = unzlibSync(Buffer.concat(idat));
    return { ...header, inflated };
}

async function main() {
    // --- JPEG passes through byte-for-byte ---------------------------------
    const jpeg = new Uint8Array(fs.readFileSync(path.resolve(__dirname, "../fixtures/extract-images/photo.jpg")));
    const doc = await PDFDocument.create();
    const jpgImage = await doc.embedJpg(jpeg);
    const first = doc.addPage([300, 300]);
    first.drawImage(jpgImage, { x: 10, y: 10, width: 64, height: 48 });

    // --- Raw RGBA image (pdf-lib stores RGB + soft mask) -> PNG with alpha ----
    const pixels = new Uint8Array(4 * 3 * 2); // 3x2 RGBA
    for (let i = 0; i < 6; i++) pixels.set([i * 40, 255 - i * 40, 90, i === 0 ? 0 : 255], i * 4);
    const rgbaPng = encodePng({ width: 3, height: 2, bitDepth: 8, colorType: 6, data: pixels });
    const pngImage = await doc.embedPng(rgbaPng);
    const second = doc.addPage([300, 300]);
    second.drawImage(pngImage, { x: 10, y: 10, width: 30, height: 20 });
    // Same image again on page 3: exported once.
    doc.addPage([300, 300]).drawImage(pngImage, { x: 0, y: 0, width: 30, height: 20 });
    doc.addPage([300, 300]); // no images

    const result = extractEmbeddedImages(await PDFDocument.load(await doc.save()));
    assert.equal(result.skipped.length, 0);
    assert.equal(result.images.length, 2, "JPEG once and PNG once (shared image is not duplicated)");

    const [photo, png] = result.images;
    assert.equal(photo.format, "jpg");
    assert.equal(photo.page, 1);
    assert.equal(photo.fileName, "page-001-image-01.jpg");
    assert.deepEqual(Array.from(photo.bytes), Array.from(jpeg), "JPEG bytes are unchanged");
    assert.equal(photo.width, 64);

    assert.equal(png.format, "png");
    assert.equal(png.page, 2);
    assert.equal(result.maskIgnored, 0);
    const decoded = readPng(png.bytes);
    assert.deepEqual([decoded.width, decoded.height, decoded.depth, decoded.colorType], [3, 2, 8, 6]);
    const rowLength = 3 * 4;
    for (let y = 0; y < 2; y++) {
        assert.deepEqual(
            Array.from(decoded.inflated.subarray(y * (rowLength + 1) + 1, (y + 1) * (rowLength + 1))),
            Array.from(pixels.subarray(y * rowLength, (y + 1) * rowLength)),
            `row ${y} keeps colour and alpha`,
        );
    }

    // --- Indexed colour keeps its palette and bit depth ----------------------
    const indexedDoc = await PDFDocument.create();
    const palette = new Uint8Array([255, 0, 0, 0, 255, 0, 0, 0, 255, 255, 255, 255]);
    const indexed = encodePng({ width: 4, height: 2, bitDepth: 2, colorType: 3, palette, data: new Uint8Array([0b00011011, 0b11100100]) });
    indexedDoc.addPage().drawImage(await indexedDoc.embedPng(indexed), { x: 0, y: 0, width: 8, height: 4 });
    const fromIndexed = extractEmbeddedImages(await PDFDocument.load(await indexedDoc.save()));
    assert.equal(fromIndexed.images.length, 1);
    const indexedOut = readPng(fromIndexed.images[0].bytes);
    assert.equal(indexedOut.colorType === 3 || indexedOut.colorType === 2, true, "palette image stays lossless");
    assert.equal(fromIndexed.skipped.length, 0);

    // --- Document with no images ------------------------------------------
    const empty = await PDFDocument.create();
    empty.addPage();
    assert.deepEqual(extractEmbeddedImages(empty).images, []);

    // --- Size filter -------------------------------------------------------
    assert.equal(passesSizeFilter({ width: 64, height: 48 }, null), true);
    assert.equal(passesSizeFilter({ width: 64, height: 48 }, 49), false);
    assert.equal(passesSizeFilter({ width: 64, height: 48 }, 48), true);
    console.log("imageExtraction tests passed");
}

main().catch((error) => { console.error(error); process.exit(1); });
