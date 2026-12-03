import { PDFDocument, PDFFont, StandardFonts, degrees, rgb } from "pdf-lib";
import { ExecutionError } from "../types";
import { parsePageSelection } from "./pageRange";

/**
 * Header & Footer: stamps text in up to six positions, with {page}, {total},
 * {date} and {bates} tokens.
 *
 * Font: pdf-lib's built-in Helvetica only (WinAnsi, the Western European
 * set). The repo bundles no Unicode font and no fontkit, so Sinhala, Tamil,
 * Cyrillic, CJK etc. cannot be drawn. They are rejected up front with the
 * offending characters listed; nothing is dropped or replaced silently.
 */

export const POSITIONS = ["topLeft", "topCenter", "topRight", "bottomLeft", "bottomCenter", "bottomRight"] as const;
export type Position = (typeof POSITIONS)[number];

export const POSITION_LABEL: Record<Position, string> = {
    topLeft: "Top left",
    topCenter: "Top center",
    topRight: "Top right",
    bottomLeft: "Bottom left",
    bottomCenter: "Bottom center",
    bottomRight: "Bottom right",
};

export interface BatesOptions {
    enabled: boolean;
    prefix: string;
    start: number;
    /** Zero-padded width of the number. */
    digits: number;
    suffix: string;
}

export interface HeaderFooterParams {
    texts: Partial<Record<Position, string>>;
    fontSize: number;
    /** Points from the page edge: to the top of capital letters at the top, to the baseline at the bottom. */
    margin: number;
    /** 1-based pages to stamp; undefined means every page. */
    pages?: number[];
    bates: BatesOptions;
    /** Text for {date} (ISO yyyy-mm-dd by default). */
    date: string;
    /** Preview only: the document holds a single page standing in for page `page` of `total`, Bates offset `index`. */
    preview?: { page: number; total: number; index: number };
}

export const KNOWN_TOKENS = ["page", "total", "date", "bates"] as const;
export const MAX_TEXT_LENGTH = 200;
const CAP_HEIGHT = 0.718; // Helvetica cap height, per 1pt of font size

export function formatBates(options: BatesOptions, index: number): string {
    const digits = Math.min(12, Math.max(1, Math.floor(options.digits)));
    const number = String(Math.floor(options.start) + index).padStart(digits, "0");
    return `${options.prefix}${number}${options.suffix}`;
}

export function todayIso(now = new Date()): string {
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function replaceTokens(
    template: string,
    context: { page: number; total: number; date: string; bates?: string },
): string {
    return template.replace(/\{(page|total|date|bates)\}/g, (_match, token: string) => {
        if (token === "page") return String(context.page);
        if (token === "total") return String(context.total);
        if (token === "date") return context.date;
        return context.bates ?? "";
    });
}

/** Distinct characters of `text` that the font cannot draw (code points beyond its character set, or control characters). */
export function findUnsupportedChars(text: string, characterSet: ReadonlySet<number>): string[] {
    const bad: string[] = [];
    for (const char of text) {
        const code = char.codePointAt(0)!;
        if (!characterSet.has(code) && !bad.includes(char)) bad.push(char);
    }
    return bad;
}

function describeChar(char: string): string {
    return char === "\n" || char === "\r" ? "a line break" : char === "\t" ? "a tab" : `"${char}"`;
}

/** All problems with the input as user-facing messages. Empty array means it can run. */
export function validateHeaderFooter(params: HeaderFooterParams, characterSet: ReadonlySet<number>): string[] {
    const errors: string[] = [];
    const filled = POSITIONS.filter((p) => (params.texts[p] ?? "").length > 0);
    if (filled.length === 0) errors.push("Type text for at least one position.");
    for (const position of filled) {
        const text = params.texts[position]!;
        if (text.length > MAX_TEXT_LENGTH) errors.push(`${POSITION_LABEL[position]}: keep it under ${MAX_TEXT_LENGTH} characters.`);
        const literal = replaceTokens(text, { page: 1, total: 1, date: params.date, bates: params.bates.enabled ? "0" : "" });
        const unknown = text.match(/\{[^{}]*\}/g)?.filter((t) => !KNOWN_TOKENS.some((k) => t === `{${k}}`));
        if (unknown?.length) errors.push(`${POSITION_LABEL[position]}: unknown token ${unknown[0]}. Use {page}, {total}, {date} or {bates}.`);
        const bad = findUnsupportedChars(literal, characterSet);
        if (bad.length) {
            errors.push(
                `${POSITION_LABEL[position]}: this tool can only write Latin text (letters, digits, punctuation and Western European accents). ` +
                    `It cannot draw ${bad.slice(0, 5).map(describeChar).join(", ")}${bad.length > 5 ? " and others" : ""}. ` +
                    "Sinhala, Tamil and other scripts are not supported yet.",
            );
        }
    }
    const usesBates = filled.some((p) => params.texts[p]!.includes("{bates}"));
    if (usesBates && !params.bates.enabled) errors.push("{bates} needs Bates numbering to be switched on.");
    if (params.bates.enabled && !usesBates) errors.push("Bates numbering is on, but no position contains {bates}.");
    if (params.bates.enabled) {
        const batesBad = findUnsupportedChars(`${params.bates.prefix}${params.bates.suffix}`, characterSet);
        if (batesBad.length) errors.push(`Bates prefix or suffix: cannot draw ${batesBad.slice(0, 5).map(describeChar).join(", ")}. Use Latin characters only.`);
        if (!Number.isInteger(params.bates.start) || params.bates.start < 0) errors.push("Bates start number must be a whole number, 0 or more.");
        if (!Number.isInteger(params.bates.digits) || params.bates.digits < 1 || params.bates.digits > 12) errors.push("Bates digits must be between 1 and 12.");
    }
    if (!Number.isFinite(params.fontSize) || params.fontSize < 4 || params.fontSize > 72) errors.push("Font size must be between 4 and 72 points.");
    if (!Number.isFinite(params.margin) || params.margin < 0 || params.margin > 300) errors.push("Margin must be between 0 and 300 points.");
    return errors;
}

/**
 * Maps a point in the VISUAL page (as displayed, origin bottom-left, size w x h
 * after /Rotate) to unrotated page coordinates, plus the text angle that keeps
 * text upright on screen. `w`/`h` are the unrotated crop-box size.
 */
export function visualToPage(
    vx: number,
    vy: number,
    rotation: number,
    w: number,
    h: number,
): { x: number; y: number; angle: number } {
    switch (((rotation % 360) + 360) % 360) {
        case 90:
            return { x: w - vy, y: vx, angle: 90 };
        case 180:
            return { x: w - vx, y: h - vy, angle: 180 };
        case 270:
            return { x: vy, y: h - vx, angle: 270 };
        default:
            return { x: vx, y: vy, angle: 0 };
    }
}

interface Placement {
    position: Position;
    text: string;
    width: number;
    vx: number;
    vy: number;
}

export function layoutOnPage(
    texts: { position: Position; text: string }[],
    font: Pick<PDFFont, "widthOfTextAtSize">,
    fontSize: number,
    margin: number,
    visualWidth: number,
    visualHeight: number,
): { placements: Placement[]; error?: string } {
    const placements: Placement[] = texts.map(({ position, text }) => {
        const width = font.widthOfTextAtSize(text, fontSize);
        const vx = position.endsWith("Left") ? margin : position.endsWith("Right") ? visualWidth - margin - width : (visualWidth - width) / 2;
        const vy = position.startsWith("top") ? visualHeight - margin - fontSize * CAP_HEIGHT : margin;
        return { position, text, width, vx, vy };
    });
    for (const row of ["top", "bottom"]) {
        const inRow = placements.filter((p) => p.position.startsWith(row)).sort((a, b) => a.vx - b.vx);
        for (let i = 0; i < inRow.length; i++) {
            const p = inRow[i];
            if (p.vx < 0 || p.vx + p.width > visualWidth) {
                return { placements, error: `${POSITION_LABEL[p.position]} text is wider than the page.` };
            }
            const next = inRow[i + 1];
            if (next && p.vx + p.width + 4 > next.vx) {
                return { placements, error: `${POSITION_LABEL[p.position]} and ${POSITION_LABEL[next.position].toLowerCase()} text would overlap.` };
            }
        }
    }
    return { placements };
}

export async function executeHeaderFooter(source: PDFDocument, params: HeaderFooterParams): Promise<PDFDocument> {
    const font = await source.embedFont(StandardFonts.Helvetica);
    const characterSet = new Set(font.getCharacterSet());
    const errors = validateHeaderFooter(params, characterSet);
    if (errors.length) throw new ExecutionError("INVALID_INPUT", errors[0]);

    const total = params.preview?.total ?? source.getPageCount();
    const targets = params.preview ? [1] : (params.pages ?? Array.from({ length: total }, (_, i) => i + 1));
    const filled = POSITIONS.filter((p) => (params.texts[p] ?? "").length > 0);

    targets.forEach((pageNumber, index) => {
        if (pageNumber < 1 || pageNumber > total) throw new ExecutionError("INVALID_INPUT", `Page ${pageNumber} is outside this document.`);
        const page = source.getPage(pageNumber - 1);
        const crop = page.getCropBox();
        const rotation = page.getRotation().angle;
        const swap = rotation % 180 !== 0;
        const visualW = swap ? crop.height : crop.width;
        const visualH = swap ? crop.width : crop.height;
        const context = {
            page: params.preview?.page ?? pageNumber,
            total,
            date: params.date,
            bates: params.bates.enabled ? formatBates(params.bates, params.preview?.index ?? index) : undefined,
        };
        const resolved = filled.map((position) => ({ position, text: replaceTokens(params.texts[position]!, context) }));
        const { placements, error } = layoutOnPage(resolved, font, params.fontSize, params.margin, visualW, visualH);
        if (error) throw new ExecutionError("INVALID_INPUT", `Page ${pageNumber}: ${error} Shorten the text, reduce the font size or the margin.`);
        for (const p of placements) {
            const at = visualToPage(p.vx, p.vy, rotation, crop.width, crop.height);
            page.drawText(p.text, {
                x: crop.x + at.x,
                y: crop.y + at.y,
                size: params.fontSize,
                font,
                color: rgb(0, 0, 0),
                rotate: degrees(at.angle),
            });
        }
    });
    return source;
}

/** Entry used by the execution engine: params come from the workspace as plain values. */
export async function runHeaderFooter(source: PDFDocument, raw: Record<string, unknown>): Promise<PDFDocument> {
    const pagesText = typeof raw.pages === "string" ? raw.pages.trim() : "";
    let pages: number[] | undefined;
    if (pagesText) {
        const parsed = parsePageSelection(pagesText, source.getPageCount());
        if (!parsed.ok) throw new ExecutionError("INVALID_INPUT", parsed.error);
        pages = parsed.pages;
    }
    return executeHeaderFooter(source, {
        texts: (raw.texts as HeaderFooterParams["texts"]) ?? {},
        fontSize: Number(raw.fontSize),
        margin: Number(raw.margin),
        pages,
        bates: raw.bates as BatesOptions,
        date: typeof raw.date === "string" && raw.date ? raw.date : todayIso(),
    });
}
