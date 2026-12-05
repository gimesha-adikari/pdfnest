import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import React, { act } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Tile } from "../../components/ui";

// Tile primitive: render semantics, then the contrast of its selected, hover and disabled states in both themes.
const h = React.createElement;
const html = (n: React.ReactElement) => renderToStaticMarkup(n);

const idle = html(h(Tile, null, "Low"));
assert.match(idle, /^<button type="button" aria-pressed="false"/, "native button, aria-pressed by default");
assert.match(idle, /data-selected="false"/);
assert.match(idle, /rounded-\[var\(--radius-press\)\]/, "2px radius token");
assert.doesNotMatch(idle, /rounded-(?:md|lg|xl|full)/);
const sel = html(h(Tile, { selected: true, badge: "Pg 3" }, "Low"));
assert.match(sel, /aria-pressed="true"/);
assert.match(sel, /ring-2 ring-\[var\(--primary\)\]/, "selected ring is primary");
assert.match(sel, /font-mono[^>]*>Pg 3</, "mono badge slot");
assert.doesNotMatch(html(h(Tile, { toggle: false, selected: true }, "x")), /aria-pressed/, "toggle=false adds no aria");
assert.match(html(h(Tile, { disabled: true }, "x")), /disabled=""/);
assert.match(idle, /focus-visible:outline-\[var\(--ink\)\]/, "focus-visible ink outline");
assert.doesNotMatch(idle, /indigo|violet|purple|#[0-9a-f]{3,6}/i, "tokens only");

async function interaction() {
    const { JSDOM } = await import("jsdom" as string);
    const dom = new JSDOM(`<div id="root"></div>`, { url: "http://localhost:3000/" });
    Object.assign(globalThis, { self: dom.window, window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });
    const { createRoot } = await import("react-dom/client");
    const container = dom.window.document.getElementById("root") as HTMLElement;
    const root = createRoot(container);
    let clicks = 0;
    await act(async () => root.render(h("div", null, h(Tile, { id: "a", onClick: () => clicks++ }, "A"), h(Tile, { id: "b", disabled: true, onClick: () => clicks++ }, "B"))));
    await act(async () => { (container.querySelector("#a") as HTMLElement).click(); (container.querySelector("#b") as HTMLElement).click(); });
    assert.equal(clicks, 1, "disabled tile does not activate");
}

// Contrast
const css = readFileSync(join(__dirname, "..", "..", "app/globals.css"), "utf8");
type Rgb = [number, number, number];
const hex = (v: string): Rgb => [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16)) as Rgb;
const lum = ([r, g, b]: Rgb) => { const f = (x: number) => ((x /= 255) <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4); return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a: Rgb, b: Rgb) => { const [x, y] = [lum(a), lum(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
for (const theme of ["light", "dark"] as const) {
    const block = css.match(new RegExp(`\\[data-theme="${theme}"\\]\\s*\\{([^}]*)\\}`))!;
    const t: Record<string, string> = {};
    for (const m of block[1].matchAll(/--([\w-]+):\s*([^;]+);/g)) t[m[1]] = m[2].trim();
    const c = (n: string) => hex(t[n]);
    const check = (name: string, fg: Rgb, bg: Rgb, min = 4.5) => assert.ok(ratio(fg, bg) >= min, `${theme}: ${name} ${ratio(fg, bg).toFixed(2)}:1 < ${min}`);
    check("idle label (foreground) on surface", c("foreground"), c("surface"));
    check("idle border (outline-strong, 3:1) on surface", c("outline-strong"), c("surface"), 3);
    check("selected ring/border (primary, 3:1) on surface", c("primary"), c("surface"), 3);
    check("selected ring vs page background (3:1)", c("primary"), c("background"), 3);
    check("hover border (ink, 3:1) on surface", c("ink"), c("surface"), 3);
    check("focus outline (ink, 3:1) on background", c("ink"), c("background"), 3);
    check("disabled label (muted) on container", c("muted"), c("container"));
    check("badge (foreground) on container", c("foreground"), c("container"));
}
interaction().then(() => console.log("tile render and contrast tests pass"), (e) => { console.error(e); process.exit(1); });
