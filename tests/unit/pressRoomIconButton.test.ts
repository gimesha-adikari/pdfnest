import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import React, { act } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { IconButton } from "../../components/ui";

// IconButton: render semantics and contrast of rest, hover, pressed, focus and disabled states in both themes.
const h = React.createElement;
const html = (n: React.ReactElement) => renderToStaticMarkup(n);
const icon = h("svg", { "aria-hidden": "true" });

const rest = html(h(IconButton, { "aria-label": "Zoom in", icon }));
assert.match(rest, /^<button type="button" aria-label="Zoom in"/, "native button with the required label");
assert.doesNotMatch(rest, /aria-pressed/, "no aria-pressed unless pressed is a boolean");
assert.match(rest, /h-9 w-9/);
assert.match(html(h(IconButton, { "aria-label": "x", icon, size: "sm" })), /h-8 w-8/);
assert.match(rest, /rounded-\[var\(--radius-press\)\]/);
assert.match(rest, /focus-visible:outline-\[var\(--ink\)\]/);
const on = html(h(IconButton, { "aria-label": "Bold", icon, pressed: true }));
assert.match(on, /aria-pressed="true"/);
assert.match(on, /bg-\[var\(--foreground\)\]/, "pressed is an ink fill");
assert.match(html(h(IconButton, { "aria-label": "Bold", icon, pressed: false })), /aria-pressed="false"/);
assert.match(html(h(IconButton, { "aria-label": "x", icon, variant: "secondary" })), /border-\[var\(--outline-strong\)\]/);
assert.doesNotMatch(rest, /indigo|violet|purple|#[0-9a-f]{3,6}/i, "tokens only");
// @ts-expect-error aria-label is required
void h(IconButton, { icon });

async function interaction() {
    const { JSDOM } = await import("jsdom" as string);
    const dom = new JSDOM(`<div id="root"></div>`, { url: "http://localhost:3000/" });
    Object.assign(globalThis, { self: dom.window, window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });
    const { createRoot } = await import("react-dom/client");
    const container = dom.window.document.getElementById("root") as HTMLElement;
    const root = createRoot(container);
    let clicks = 0;
    await act(async () => root.render(h("div", null, h(IconButton, { id: "a", "aria-label": "A", icon, onClick: () => clicks++ }), h(IconButton, { id: "b", "aria-label": "B", icon, disabled: true, onClick: () => clicks++ }))));
    await act(async () => { (container.querySelector("#a") as HTMLElement).click(); (container.querySelector("#b") as HTMLElement).click(); });
    assert.equal(clicks, 1, "disabled icon button does not activate");
}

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
    check("rest icon (muted) on surface (toolbar)", c("muted"), c("surface"), 3);
    check("rest icon (muted) on background", c("muted"), c("background"), 3);
    check("hover icon (foreground) on container", c("foreground"), c("container"), 3);
    check("pressed icon (background on foreground)", c("background"), c("foreground"), 3);
    check("secondary border (outline-strong, 3:1) on surface", c("outline-strong"), c("surface"), 3);
    check("secondary hover border (ink, 3:1) on container", c("ink"), c("container"), 3);
    check("focus outline (ink, 3:1) on surface", c("ink"), c("surface"), 3);
    check("disabled icon (muted) on container", c("muted"), c("container"), 3);
}
interaction().then(() => console.log("icon button render and contrast tests pass"), (e) => { console.error(e); process.exit(1); });
