import assert from "node:assert/strict";
import React, { act } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createRoot } from "react-dom/client";
import { Badge, Button, Card, Checkbox, Field, FieldError, Input, MarginNote, Radio, Select, StatusDot, Switch, Tabs, Textarea, ToolCardShell } from "../../components/ui";

// Render tests for the Press Room primitives: expected element, ARIA attributes, and that disabled / loading states
// block activation. Colour pairs are asserted in pressRoomPrimitivesContrast.test.ts.

const h = React.createElement;
const html = (node: React.ReactElement) => renderToStaticMarkup(node);

// ---- Button -------------------------------------------------------------------------------------------------------
assert.match(html(h(Button, null, "Go")), /^<button type="button"/, "native button, type=button by default");
assert.match(html(h(Button, { type: "submit" }, "Go")), /type="submit"/);
assert.match(html(h(Button, { href: "/tools" }, "Go")), /^<a [^>]*href="\/tools"/, "href renders an anchor");
assert.doesNotMatch(html(h(Button, { href: "/tools" }, "Go")), /<button/);
const disabled = html(h(Button, { disabled: true }, "Go"));
assert.match(disabled, /disabled=""/);
assert.match(disabled, /cursor-not-allowed/);
assert.doesNotMatch(disabled, /bg-\[var\(--primary\)\]/, "disabled replaces the primary look");
const loading = html(h(Button, { loading: true }, "Merge"));
assert.match(loading, /aria-busy="true"/);
assert.match(loading, /disabled=""/);
assert.match(loading, /PRESSING…/);
assert.doesNotMatch(loading, />Merge</, "loading hides the label");
assert.match(html(h(Button, { loading: true, loadingLabel: "WORKING…" }, "Merge")), /WORKING…/);
const disabledLink = html(h(Button, { href: "/x", disabled: true }, "Go"));
assert.match(disabledLink, /aria-disabled="true"/);
assert.match(disabledLink, /tabindex="-1"/);
for (const variant of ["primary", "secondary", "ghost", "destructive", "link"] as const) {
    const markup = html(h(Button, { variant }, "x"));
    assert.match(markup, /<button/, `${variant} renders a button`);
}
assert.match(html(h(Button, { variant: "primary" }, "x")), /shadow-stamp\)/, "primary carries the stamp shadow");
assert.match(html(h(Button, { variant: "destructive", iconLeft: h("svg", { id: "i" }) }, "Delete")), /<svg id="i"/);

// ---- Badge --------------------------------------------------------------------------------------------------------
assert.match(html(h(Badge, null, "Beta")), /^<span[^>]*rounded-\[var\(--radius-press\)\]/, "badges use the 2px radius token");
assert.doesNotMatch(html(h(Badge, null, "Beta")), /rounded-full/);
for (const variant of ["success", "warning", "error", "info"] as const) {
    const markup = html(h(Badge, { variant }, variant));
    assert.match(markup, /<svg/, `${variant} badge carries an icon`);
    assert.match(markup, new RegExp(`border-\\[var\\(--${variant}\\)\\]`));
    assert.match(markup, /text-\[var\(--foreground\)\]/, "status text is ink");
}
assert.doesNotMatch(html(h(Badge, { variant: "error", icon: null }, "x")), /<svg/, "icon can be hidden explicitly");
assert.match(html(h(Badge, { variant: "stamp" }, "Free")), /-rotate-\[4deg\]/);
assert.doesNotMatch(html(h(Badge, { variant: "stamp" }, "Free")), /animate-/, "stamp is static");
assert.match(html(h(Badge, { variant: "code" }, "ORG-01")), /font-mono/);
assert.match(html(h(StatusDot, { tone: "success" })), /rounded-full/);
assert.match(html(h(StatusDot, {})), /aria-hidden="true"/);

// ---- Card ---------------------------------------------------------------------------------------------------------
assert.match(html(h(Card, null, "x")), /^<div[^>]*border-\[var\(--outline\)\]/);
assert.match(html(h(MarginNote, { title: "Note" }, "body")), /^<aside[^>]*border-l-\[var\(--primary\)\]/);
const toolCard = html(h(ToolCardShell, { code: "ORG-01", title: "Merge PDF", description: "d", category: "Organize", href: "/merge-pdf" }));
assert.match(toolCard, /ORG-01/);
assert.match(toolCard, /<a [^>]*href="\/merge-pdf"/, "title is a link when href is given");
assert.match(toolCard, /OPEN →/);
assert.doesNotMatch(html(h(ToolCardShell, { title: "T" })), /<a /, "no link without href");

// ---- Fields -------------------------------------------------------------------------------------------------------
const field = html(h(Field, { id: "e", label: "Email", hint: "Hint", error: "Bad", children: h(Input, { type: "email" }) }));
assert.match(field, /<label[^>]*for="e"/);
assert.match(field, /<input[^>]*id="e"/);
assert.match(field, /aria-describedby="e-hint e-error"/);
assert.match(field, /aria-invalid="true"/);
assert.match(field, /role="alert"/);
assert.match(field, /<svg/, "field error carries an icon");
assert.doesNotMatch(html(h(Field, { id: "n", label: "N", children: h(Input, {}) })), /aria-invalid/);
assert.equal(html(h(FieldError, {})), "", "empty error renders nothing");
assert.match(html(h(Textarea, {})), /^<textarea/);
assert.match(html(h(Select, null, h("option", { value: "a" }, "A"))), /<select[^>]*appearance-none/);
assert.match(html(h(Checkbox, { id: "c", label: "Agree", invalid: true })), /aria-invalid="true"/);
assert.match(html(h(Checkbox, { id: "c" })), /type="checkbox"/);
assert.match(html(h(Radio, { id: "r", name: "n", label: "One" })), /type="radio"/);
assert.match(html(h(Input, { disabled: true })), /disabled=""/);
const sw = html(h(Switch, { checked: true, "aria-label": "Remember" }));
assert.match(sw, /role="switch"/);
assert.match(sw, /aria-checked="true"/);
assert.match(html(h(Switch, { checked: false, "aria-label": "x", disabled: true })), /disabled=""/);

// ---- Tabs ---------------------------------------------------------------------------------------------------------
const tabItems = [{ id: "all", label: "All" }, { id: "organize", label: "Organize", category: "organize" as const }, { id: "edit", label: "Edit", category: "edit" as const, disabled: true }, { id: "convert", label: "Convert", category: "convert" as const }];
const tabsMarkup = html(h(Tabs, { tabs: tabItems, value: "organize", onValueChange: () => {}, ariaLabel: "Categories", idBase: "cat" }));
assert.match(tabsMarkup, /role="tablist"[^>]*aria-label="Categories"/);
assert.equal((tabsMarkup.match(/role="tab"/g) ?? []).length, 4);
assert.match(tabsMarkup, /id="cat-tab-organize"[^>]*aria-selected="true"[^>]*aria-controls="cat-panel"[^>]*tabindex="0"/);
assert.equal((tabsMarkup.match(/tabindex="-1"/g) ?? []).length, 3, "roving tabindex: only the selected tab is tabbable");
assert.match(tabsMarkup, /border-t-\[var\(--cat-convert\)\]/, "inactive tabs carry their per-category top rule");
assert.doesNotMatch(tabsMarkup, /border-t-\[var\(--cat-organize\)\]/, "the active tab uses ink for all borders");
assert.match(tabsMarkup, />Organize</, "labels are always visible");

async function interaction() {
    // ---- Interaction (jsdom) --------------------------------------------------------------------------------------------
    const moduleName = "jsdom"; // variable specifier: jsdom ships no types
    const { JSDOM } = await import(moduleName);
    const dom = new JSDOM(`<div id="root"></div>`, { url: "http://localhost:3000/" });
    Object.assign(globalThis, { self: dom.window, window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });
    const container = dom.window.document.getElementById("root")!;
    const root = createRoot(container);
    const click = (el: Element) => el.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true, cancelable: true }));
    const key = (el: Element, k: string) => el.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));

    let clicks = 0;
    await act(async () => root.render(h("div", null,
        h(Button, { onClick: () => clicks++, id: "ok" }, "Go"),
        h(Button, { onClick: () => clicks++, id: "dis", disabled: true }, "Go"),
        h(Button, { onClick: () => clicks++, id: "load", loading: true }, "Go"),
        h(Button, { onClick: () => clicks++, id: "link", href: "/x", disabled: true }, "Go"),
    )));
    await act(async () => { click(container.querySelector("#ok")!); });
    assert.equal(clicks, 1, "enabled button activates");
    await act(async () => { click(container.querySelector("#dis")!); click(container.querySelector("#load")!); });
    assert.equal(clicks, 1, "disabled and loading buttons do not activate");
    const linkEvent = new dom.window.MouseEvent("click", { bubbles: true, cancelable: true });
    await act(async () => { container.querySelector("#link")!.dispatchEvent(linkEvent); });
    assert.equal(clicks, 1, "disabled link does not call onClick");
    assert.equal(linkEvent.defaultPrevented, true, "disabled link does not navigate");

    let selected = "all";
    const Harness = () => {
        const [value, setValue] = React.useState("all");
        selected = value;
        return h(Tabs, { tabs: tabItems, value, onValueChange: setValue, ariaLabel: "Categories", idBase: "t" });
    };
    await act(async () => root.render(h(Harness)));
    const tab = (id: string) => container.querySelector(`#t-tab-${id}`) as HTMLElement;
    await act(async () => { tab("all").focus(); key(tab("all"), "ArrowRight"); });
    assert.equal(selected, "organize", "ArrowRight selects the next tab");
    await act(async () => { key(tab("organize"), "ArrowRight"); });
    assert.equal(selected, "convert", "disabled tabs are skipped");
    await act(async () => { key(tab("convert"), "ArrowRight"); });
    assert.equal(selected, "all", "wraps around");
    await act(async () => { key(tab("all"), "End"); });
    assert.equal(selected, "convert");
    await act(async () => { key(tab("convert"), "Home"); });
    assert.equal(selected, "all");
    assert.equal(dom.window.document.activeElement?.id, "t-tab-all", "focus follows selection");

    let on = false;
    const SwitchHarness = () => {
        const [value, setValue] = React.useState(false);
        on = value;
        return h(React.Fragment, null,
            h(Switch, { id: "s1", checked: value, onCheckedChange: setValue, "aria-label": "demo" }),
            h(Switch, { id: "s2", checked: false, onCheckedChange: () => { on = true; }, disabled: true, "aria-label": "off" }));
    };
    await act(async () => root.render(h(SwitchHarness)));
    await act(async () => { click(container.querySelector("#s1")!); });
    assert.equal(on, true, "switch toggles");
    assert.equal(container.querySelector("#s1")!.getAttribute("aria-checked"), "true");
    await act(async () => { click(container.querySelector("#s1")!); });
    assert.equal(on, false);
    await act(async () => { click(container.querySelector("#s2")!); });
    assert.equal(on, false, "disabled switch does not toggle");

    await act(async () => root.unmount());
    dom.window.close();
    console.log("press room primitives: render and interaction tests pass");

}

interaction().catch((error) => { console.error(error); process.exit(1); });
