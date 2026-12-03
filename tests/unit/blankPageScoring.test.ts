import assert from "node:assert/strict";
import {
    DEFAULT_SENSITIVITY, detectBlankPages, measureInkCoverage, sensitivityToThreshold,
} from "@/lib/execution/pdftools/blankPages";

const W = 200;
const H = 280;

function page(paper = 255): Uint8ClampedArray {
    const data = new Uint8ClampedArray(W * H * 4);
    for (let i = 0; i < W * H; i++) data.set([paper, paper, paper, 255], i * 4);
    return data;
}
function rect(data: Uint8ClampedArray, x0: number, y0: number, w: number, h: number, value = 0) {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) data.set([value, value, value, 255], (y * W + x) * 4);
}
/** Deterministic pseudo-random generator so the test is repeatable. */
function rng(seed: number) {
    let s = seed;
    return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
}

const blank = page();
// Text page: eleven 3px-high lines of text-like blocks.
const text = page();
for (let line = 0; line < 11; line++) rect(text, 20, 30 + line * 22, 160, 3);
// Tiny footer: one short line near the bottom ("Page 4").
const footer = page();
rect(footer, 80, 255, 36, 3);
// Scanner noise on grey paper: isolated dark specks, a dark border band, no content.
const noisy = page(200);
const random = rng(7);
for (let i = 0; i < 150; i++) rect(noisy, Math.floor(random() * W), Math.floor(random() * H), 1, 1, 60);
rect(noisy, 0, 0, W, 4, 20);
rect(noisy, 0, 0, 3, H, 20);
// Fully black page is content, not blank.
const black = page(0);

const cov = {
    blank: measureInkCoverage(blank, W, H),
    text: measureInkCoverage(text, W, H),
    footer: measureInkCoverage(footer, W, H),
    noisy: measureInkCoverage(noisy, W, H),
    black: measureInkCoverage(black, W, H),
};

assert.equal(cov.blank, 0);
assert.ok(cov.text > 0.03, `text page has real coverage (${cov.text})`);
assert.ok(cov.noisy < sensitivityToThreshold(0), `specks and edge shadows on grey paper stay under the strictest threshold (${cov.noisy})`);
assert.ok(cov.footer > 0.001 && cov.footer < 0.01, `footer is small but real (${cov.footer})`);
assert.equal(cov.black, 1);

const all = [cov.blank, cov.text, cov.footer, cov.noisy, cov.black];
// Strictest and default: only empty/noisy pages. Highest (1%): the footer-only page is proposed too; real text never is.
assert.deepEqual(detectBlankPages(all, 0), [1, 4]);
assert.deepEqual(detectBlankPages(all, DEFAULT_SENSITIVITY), [1, 4], "default keeps a page that has a footer");
assert.deepEqual(detectBlankPages(all, 100), [1, 3, 4]);
assert.ok(!detectBlankPages(all, 100).includes(2), "a text page is never proposed");
assert.ok(!detectBlankPages(all, 100).includes(5), "a black page is never proposed");

console.log("blankPageScoring tests passed");
