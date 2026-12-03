import {
    PDFArray,
    PDFBool,
    PDFDict,
    PDFDocument,
    PDFHexString,
    PDFName,
    PDFNumber,
    PDFRawStream,
    PDFRef,
    PDFStream,
    PDFString,
    decodePDFRawStream,
} from "pdf-lib";
import { encodePng, type PngColorType } from "./png";

/**
 * Embedded image extraction (the image objects stored in the PDF, not
 * rendered pages).
 *
 *  - DCTDecode (JPEG) images are written out byte-for-byte as .jpg.
 *  - Flate/LZW/ASCII-filtered raw images are rebuilt as lossless .png:
 *    grey, RGB, CMYK (converted to RGB) and indexed colour at their stored
 *    bit depth. A soft mask of the same size becomes the alpha channel for
 *    8-bit grey/RGB images.
 *  - Skipped, and listed in `skipped` with the reason: JPEG 2000 (JPXDecode),
 *    JBIG2 and CCITT fax images, Separation/DeviceN/Lab colour spaces,
 *    multi-stage filters that end in JPEG, and truncated image data.
 *  - Inline images inside page content streams are not extracted.
 *
 * Images are found by walking each page's resources (and nested form
 * XObjects), so unused leftovers in the file are not exported and an image
 * used on several pages is exported once, tagged with its first page.
 */

export interface ExtractedImage {
    id: string;
    page: number;
    index: number;
    width: number;
    height: number;
    format: "jpg" | "png";
    mimeType: "image/jpeg" | "image/png";
    fileName: string;
    bytes: Uint8Array;
}

export interface SkippedImage {
    page: number;
    width?: number;
    height?: number;
    reason: string;
}

export interface ImageExtraction {
    images: ExtractedImage[];
    skipped: SkippedImage[];
    /** Images whose soft mask could not be applied (exported without transparency). */
    maskIgnored: number;
}

type ColorKind = "gray" | "rgb" | "cmyk" | "indexed";
interface ColorSpaceInfo { kind: ColorKind; palette?: Uint8Array }

class Skip extends Error {}

const name = (value: unknown) => (value instanceof PDFName ? value.decodeText() : undefined);
const num = (value: unknown) => (value instanceof PDFNumber ? value.asNumber() : undefined);

function filtersOf(dict: PDFDict): string[] {
    const raw = dict.lookup(PDFName.of("Filter")) ?? dict.lookup(PDFName.of("F"));
    if (raw instanceof PDFName) return [raw.decodeText()];
    if (raw instanceof PDFArray) {
        const out: string[] = [];
        for (let i = 0; i < raw.size(); i++) {
            const item = name(raw.lookup(i));
            if (item) out.push(item);
        }
        return out;
    }
    return [];
}

const SIMPLE_FILTERS = new Set([
    "FlateDecode", "Fl", "LZWDecode", "LZW", "ASCII85Decode", "A85", "ASCIIHexDecode", "AHx", "RunLengthDecode", "RL",
]);

function cmykToRgb(c: number, m: number, y: number, k: number): [number, number, number] {
    return [
        Math.round(255 * (1 - c / 255) * (1 - k / 255)),
        Math.round(255 * (1 - m / 255) * (1 - k / 255)),
        Math.round(255 * (1 - y / 255) * (1 - k / 255)),
    ];
}

function streamBytes(stream: PDFStream): Uint8Array {
    if (!(stream instanceof PDFRawStream)) return stream.getContents();
    return decodePDFRawStream(stream).decode();
}

function resolveColorSpace(raw: unknown, depth = 0): ColorSpaceInfo {
    if (depth > 4) throw new Skip("Unsupported nested colour space");
    const direct = name(raw);
    if (direct) {
        if (direct === "DeviceGray" || direct === "G" || direct === "CalGray") return { kind: "gray" };
        if (direct === "DeviceRGB" || direct === "RGB" || direct === "CalRGB") return { kind: "rgb" };
        if (direct === "DeviceCMYK" || direct === "CMYK") return { kind: "cmyk" };
        throw new Skip(`Unsupported colour space ${direct}`);
    }
    if (!(raw instanceof PDFArray) || raw.size() === 0) throw new Skip("Unsupported colour space");
    const family = name(raw.lookup(0));
    if (family === "CalGray") return { kind: "gray" };
    if (family === "CalRGB") return { kind: "rgb" };
    if (family === "ICCBased") {
        const profile = raw.lookup(1);
        const components = profile instanceof PDFStream ? num(profile.dict.lookup(PDFName.of("N"))) : undefined;
        if (components === 1) return { kind: "gray" };
        if (components === 3) return { kind: "rgb" };
        if (components === 4) return { kind: "cmyk" };
        throw new Skip("Unsupported ICC colour space");
    }
    if (family === "Indexed" || family === "I") {
        const base = resolveColorSpace(raw.lookup(1), depth + 1);
        if (base.kind === "indexed") throw new Skip("Unsupported nested indexed colour space");
        const hival = num(raw.lookup(2)) ?? 255;
        const table = raw.lookup(3);
        let lookup: Uint8Array | undefined;
        if (table instanceof PDFHexString || table instanceof PDFString) lookup = table.asBytes();
        else if (table instanceof PDFStream) lookup = streamBytes(table);
        if (!lookup) throw new Skip("Indexed colour table is missing");
        const step = base.kind === "gray" ? 1 : base.kind === "rgb" ? 3 : 4;
        const entries = Math.min(hival + 1, Math.floor(lookup.length / step));
        const palette = new Uint8Array(entries * 3);
        for (let i = 0; i < entries; i++) {
            const at = i * step;
            const [r, g, b] =
                base.kind === "gray" ? [lookup[at], lookup[at], lookup[at]]
                : base.kind === "rgb" ? [lookup[at], lookup[at + 1], lookup[at + 2]]
                : cmykToRgb(lookup[at], lookup[at + 1], lookup[at + 2], lookup[at + 3]);
            palette.set([r, g, b], i * 3);
        }
        return { kind: "indexed", palette };
    }
    throw new Skip(`Unsupported colour space ${family ?? ""}`.trim());
}

function isInvertedDecode(dict: PDFDict): boolean {
    const decode = dict.lookup(PDFName.of("Decode"));
    if (!(decode instanceof PDFArray) || decode.size() < 2) return false;
    for (let i = 0; i + 1 < decode.size(); i += 2) {
        if (num(decode.lookup(i)) !== 1 || num(decode.lookup(i + 1)) !== 0) return false;
    }
    return true;
}

interface RasterImage { width: number; height: number; bpc: number; kind: ColorKind; data: Uint8Array; palette?: Uint8Array; invert: boolean }

function readRaster(stream: PDFStream, dict: PDFDict): RasterImage {
    const width = num(dict.lookup(PDFName.of("Width")));
    const height = num(dict.lookup(PDFName.of("Height")));
    if (!width || !height) throw new Skip("Missing image size");
    const isMask = dict.lookup(PDFName.of("ImageMask")) instanceof PDFBool && (dict.lookup(PDFName.of("ImageMask")) as PDFBool).asBoolean();
    const bpc = isMask ? 1 : num(dict.lookup(PDFName.of("BitsPerComponent"))) ?? 8;
    const colorSpace = isMask
        ? ({ kind: "gray" } as ColorSpaceInfo)
        : resolveColorSpace(dict.lookup(PDFName.of("ColorSpace")) ?? dict.lookup(PDFName.of("CS")));
    if (![1, 2, 4, 8, 16].includes(bpc)) throw new Skip(`Unsupported bit depth ${bpc}`);
    if ((colorSpace.kind === "rgb" || colorSpace.kind === "cmyk") && bpc !== 8 && !(colorSpace.kind === "rgb" && bpc === 16)) {
        throw new Skip(`Unsupported ${colorSpace.kind.toUpperCase()} bit depth ${bpc}`);
    }
    if (colorSpace.kind === "indexed" && bpc === 16) throw new Skip("Unsupported indexed bit depth 16");

    let data: Uint8Array;
    try {
        data = streamBytes(stream);
    } catch {
        throw new Skip("Image data could not be decoded");
    }
    const components = colorSpace.kind === "rgb" ? 3 : colorSpace.kind === "cmyk" ? 4 : 1;
    const needed = Math.ceil((width * bpc * components) / 8) * height;
    if (data.length < needed) throw new Skip("Image data is truncated");
    return {
        width, height, bpc, kind: colorSpace.kind, data, palette: colorSpace.palette,
        invert: colorSpace.kind !== "indexed" && isInvertedDecode(dict),
    };
}

function encodeRaster(image: RasterImage, alpha?: Uint8Array): Uint8Array {
    const { width, height, bpc, kind, palette } = image;
    let data = image.data;
    if (image.invert) data = data.map((value) => 255 - value);

    if (kind === "indexed") {
        return encodePng({ width, height, bitDepth: bpc as 1 | 2 | 4 | 8, colorType: 3, data, palette });
    }
    if (kind === "gray") {
        if (alpha && bpc === 8) {
            const out = new Uint8Array(width * height * 2);
            for (let i = 0; i < width * height; i++) { out[i * 2] = data[i]; out[i * 2 + 1] = alpha[i]; }
            return encodePng({ width, height, bitDepth: 8, colorType: 4, data: out });
        }
        return encodePng({ width, height, bitDepth: bpc as 1 | 2 | 4 | 8 | 16, colorType: 0, data });
    }
    if (kind === "cmyk") {
        const out = new Uint8Array(width * height * 3);
        for (let i = 0; i < width * height; i++) {
            const [r, g, b] = cmykToRgb(data[i * 4], data[i * 4 + 1], data[i * 4 + 2], data[i * 4 + 3]);
            out.set([r, g, b], i * 3);
        }
        return encodePng({ width, height, bitDepth: 8, colorType: 2, data: out });
    }
    if (alpha && bpc === 8) {
        const out = new Uint8Array(width * height * 4);
        for (let i = 0; i < width * height; i++) {
            out[i * 4] = data[i * 3]; out[i * 4 + 1] = data[i * 3 + 1]; out[i * 4 + 2] = data[i * 3 + 2]; out[i * 4 + 3] = alpha[i];
        }
        return encodePng({ width, height, bitDepth: 8, colorType: 6 as PngColorType, data: out });
    }
    return encodePng({ width, height, bitDepth: bpc as 8 | 16, colorType: 2, data });
}

/** Alpha channel from a same-size 8-bit grey soft mask, or undefined if not usable. */
function readSoftMask(dict: PDFDict, width: number, height: number): Uint8Array | undefined {
    const mask = dict.lookup(PDFName.of("SMask"));
    if (!(mask instanceof PDFStream)) return undefined;
    try {
        const raster = readRaster(mask, mask.dict);
        if (raster.kind !== "gray" || raster.bpc !== 8 || raster.width !== width || raster.height !== height) return undefined;
        return raster.invert ? raster.data.map((value) => 255 - value) : raster.data.subarray(0, width * height);
    } catch {
        return undefined;
    }
}

function convertImage(stream: PDFStream): { width: number; height: number; format: "jpg" | "png"; bytes: Uint8Array; maskIgnored: boolean } {
    const dict = stream.dict;
    const width = num(dict.lookup(PDFName.of("Width"))) ?? 0;
    const height = num(dict.lookup(PDFName.of("Height"))) ?? 0;
    const filters = filtersOf(dict);
    const last = filters[filters.length - 1];

    if (last === "DCTDecode" || last === "DCT") {
        if (filters.length > 1) throw new Skip("JPEG image wrapped in another filter");
        const hasMask = dict.lookup(PDFName.of("SMask")) instanceof PDFStream;
        return { width, height, format: "jpg", bytes: stream.getContents(), maskIgnored: hasMask };
    }
    if (last === "JPXDecode") throw new Skip("JPEG 2000 images are not supported");
    if (last === "JBIG2Decode") throw new Skip("JBIG2 images are not supported");
    if (last === "CCITTFaxDecode" || last === "CCF") throw new Skip("CCITT fax images are not supported");
    if (filters.some((filter) => !SIMPLE_FILTERS.has(filter))) throw new Skip(`Unsupported image filter ${last}`);

    const raster = readRaster(stream, dict);
    const wantsMask = dict.lookup(PDFName.of("SMask")) instanceof PDFStream;
    const alpha = wantsMask ? readSoftMask(dict, raster.width, raster.height) : undefined;
    const usable = alpha !== undefined && raster.bpc === 8 && (raster.kind === "gray" || raster.kind === "rgb");
    return {
        width: raster.width,
        height: raster.height,
        format: "png",
        bytes: encodeRaster(raster, usable ? alpha : undefined),
        maskIgnored: wantsMask && !usable,
    };
}

function* imagesIn(
    resources: PDFDict | undefined,
    visited: Set<PDFRef>,
): Generator<{ ref: PDFRef; stream: PDFStream }> {
    const xobjects = resources?.lookupMaybe(PDFName.of("XObject"), PDFDict);
    if (!xobjects) return;
    for (const key of xobjects.keys()) {
        const ref = xobjects.get(key);
        if (!(ref instanceof PDFRef) || visited.has(ref)) continue;
        visited.add(ref);
        const stream = xobjects.context.lookup(ref);
        if (!(stream instanceof PDFStream)) continue;
        const subtype = name(stream.dict.lookup(PDFName.of("Subtype")));
        if (subtype === "Image") yield { ref, stream };
        else if (subtype === "Form") yield* imagesIn(stream.dict.lookupMaybe(PDFName.of("Resources"), PDFDict), visited);
    }
}

export function extractEmbeddedImages(doc: PDFDocument): ImageExtraction {
    const result: ImageExtraction = { images: [], skipped: [], maskIgnored: 0 };
    const visited = new Set<PDFRef>();

    doc.getPages().forEach((page, pageIndex) => {
        const pageNumber = pageIndex + 1;
        let index = 0;
        for (const { ref, stream } of imagesIn(page.node.Resources(), visited)) {
            const width = num(stream.dict.lookup(PDFName.of("Width")));
            const height = num(stream.dict.lookup(PDFName.of("Height")));
            try {
                const converted = convertImage(stream);
                index += 1;
                if (converted.maskIgnored) result.maskIgnored += 1;
                const label = `page-${String(pageNumber).padStart(3, "0")}-image-${String(index).padStart(2, "0")}.${converted.format}`;
                result.images.push({
                    id: ref.tag,
                    page: pageNumber,
                    index,
                    width: converted.width,
                    height: converted.height,
                    format: converted.format,
                    mimeType: converted.format === "jpg" ? "image/jpeg" : "image/png",
                    fileName: label,
                    bytes: converted.bytes,
                });
            } catch (error) {
                const reason = error instanceof Skip ? error.message : "Image could not be converted";
                result.skipped.push({ page: pageNumber, width, height, reason });
            }
        }
    });
    return result;
}

/** Whether an image passes the optional "skip small images" filter. */
export function passesSizeFilter(image: Pick<ExtractedImage, "width" | "height">, minSide: number | null): boolean {
    return minSide === null || Math.min(image.width, image.height) >= minSide;
}
