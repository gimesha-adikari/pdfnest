/**
 * Blank page detection from rendered pixels (pure; no DOM).
 *
 * Each page is rendered at low resolution (see RENDER_LONG_SIDE_PX) and its
 * "ink coverage" is measured: the share of pixels that are clearly darker than
 * the paper. Pages whose coverage is below a user-adjustable threshold are
 * proposed as blank. Nothing is removed until the user confirms the review.
 *
 * How the measurement copes with real documents:
 *  - Paper colour: the background is the 90th percentile of luminance, so grey
 *    or yellowed scans are judged against their own paper, not pure white.
 *  - Ink: a pixel counts as ink when it is more than INK_LUMA_DROP levels
 *    darker than the paper.
 *  - Scanner noise: isolated ink pixels (no ink neighbour left/right/up/down)
 *    are ignored, and the outer EDGE_MARGIN of the page is skipped because
 *    scanners leave shadows and border lines there.
 *  - Dark pages (paper estimate below MIN_PAPER_LUMA) are never "blank".
 *  - Text-only pages score a few percent; a page with only a small footer
 *    scores a few hundredths of a percent, which the default sensitivity
 *    keeps (it only proposes pages below 0.1% ink) and a higher one removes.
 */

export const RENDER_LONG_SIDE_PX = 400;
export const INK_LUMA_DROP = 40;
export const EDGE_MARGIN = 0.03;
export const MIN_PAPER_LUMA = 128;

/** Sensitivity slider range. Step 0..100 maps to 0.01% .. 1% ink, log scale. */
export const SENSITIVITY_MIN = 0;
export const SENSITIVITY_MAX = 100;
export const DEFAULT_SENSITIVITY = 50;

/** Ink fraction (0..1) below which a page is proposed as blank. */
export function sensitivityToThreshold(step: number): number {
    const clamped = Math.min(SENSITIVITY_MAX, Math.max(SENSITIVITY_MIN, step));
    return 0.0001 * Math.pow(10, (clamped / SENSITIVITY_MAX) * 2);
}

export function formatPercent(fraction: number): string {
    const percent = fraction * 100;
    if (percent === 0) return "0%";
    if (percent < 0.01) return "<0.01%";
    return `${percent < 1 ? percent.toFixed(2) : percent.toFixed(1)}%`;
}

/** Share of interior pixels that are real ink (0..1). `rgba` is canvas ImageData order. */
export function measureInkCoverage(rgba: ArrayLike<number>, width: number, height: number): number {
    if (width < 3 || height < 3 || rgba.length < width * height * 4) return 0;

    const luma = new Uint8Array(width * height);
    const histogram = new Uint32Array(256);
    const marginX = Math.floor(width * EDGE_MARGIN);
    const marginY = Math.floor(height * EDGE_MARGIN);
    for (let i = 0; i < width * height; i++) {
        const alpha = rgba[i * 4 + 3] / 255;
        // Transparent pixels show the white page behind them.
        const value = Math.round(
            (0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2]) * alpha + 255 * (1 - alpha),
        );
        luma[i] = value;
        const x = i % width;
        const y = (i - x) / width;
        if (x >= marginX && x < width - marginX && y >= marginY && y < height - marginY) histogram[value]++;
    }

    const interior = (width - 2 * marginX) * (height - 2 * marginY);
    if (interior <= 0) return 0;

    let seen = 0;
    let paper = 255;
    for (let level = 0; level < 256; level++) {
        seen += histogram[level];
        if (seen >= interior * 0.9) { paper = level; break; }
    }
    if (paper < MIN_PAPER_LUMA) return 1;

    const cutoff = paper - INK_LUMA_DROP;
    const isInk = (x: number, y: number) => luma[y * width + x] <= cutoff;
    let ink = 0;
    for (let y = marginY; y < height - marginY; y++) {
        for (let x = marginX; x < width - marginX; x++) {
            if (!isInk(x, y)) continue;
            if (isInk(x - 1, y) || isInk(x + 1, y) || isInk(x, y - 1) || isInk(x, y + 1)) ink++;
        }
    }
    return ink / interior;
}

/** 1-based pages whose coverage is below the threshold implied by `step`. */
export function detectBlankPages(coverage: readonly number[], step: number): number[] {
    const threshold = sensitivityToThreshold(step);
    const pages: number[] = [];
    coverage.forEach((value, index) => {
        if (value < threshold) pages.push(index + 1);
    });
    return pages;
}
