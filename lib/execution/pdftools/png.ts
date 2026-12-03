import { zlibSync } from "fflate";

/** Minimal PNG writer (no external dependency): grey, grey+alpha, RGB, RGBA and palette images. */

export type PngColorType = 0 | 2 | 3 | 4 | 6;

export interface PngInput {
    width: number;
    height: number;
    bitDepth: 1 | 2 | 4 | 8 | 16;
    colorType: PngColorType;
    /** Scanlines, each padded to a whole byte, without PNG filter bytes. */
    data: Uint8Array;
    /** RGB triples for colorType 3. */
    palette?: Uint8Array;
}

let crcTable: Uint32Array | null = null;

function crc32(bytes: Uint8Array): number {
    if (!crcTable) {
        crcTable = new Uint32Array(256);
        for (let n = 0; n < 256; n++) {
            let c = n;
            for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
            crcTable[n] = c >>> 0;
        }
    }
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type: string, payload: Uint8Array): Uint8Array {
    const out = new Uint8Array(12 + payload.length);
    const view = new DataView(out.buffer);
    view.setUint32(0, payload.length);
    for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
    out.set(payload, 8);
    view.setUint32(8 + payload.length, crc32(out.subarray(4, 8 + payload.length)));
    return out;
}

export function channelsFor(colorType: PngColorType): number {
    return colorType === 0 || colorType === 3 ? 1 : colorType === 4 ? 2 : colorType === 2 ? 3 : 4;
}

export function bytesPerRow(width: number, bitDepth: number, colorType: PngColorType): number {
    return Math.ceil((width * bitDepth * channelsFor(colorType)) / 8);
}

export function encodePng(input: PngInput): Uint8Array {
    const rowBytes = bytesPerRow(input.width, input.bitDepth, input.colorType);
    if (input.data.length < rowBytes * input.height) throw new Error("PNG pixel data is shorter than the image size.");

    const filtered = new Uint8Array((rowBytes + 1) * input.height);
    for (let y = 0; y < input.height; y++) {
        filtered[y * (rowBytes + 1)] = 0;
        filtered.set(input.data.subarray(y * rowBytes, (y + 1) * rowBytes), y * (rowBytes + 1) + 1);
    }

    const header = new Uint8Array(13);
    const view = new DataView(header.buffer);
    view.setUint32(0, input.width);
    view.setUint32(4, input.height);
    header[8] = input.bitDepth;
    header[9] = input.colorType;

    const parts: Uint8Array[] = [
        new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        chunk("IHDR", header),
    ];
    if (input.colorType === 3) {
        if (!input.palette) throw new Error("A palette is required for indexed PNG images.");
        parts.push(chunk("PLTE", input.palette));
    }
    parts.push(chunk("IDAT", zlibSync(filtered, { level: 6 })), chunk("IEND", new Uint8Array(0)));

    const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
    let offset = 0;
    for (const part of parts) { out.set(part, offset); offset += part.length; }
    return out;
}
