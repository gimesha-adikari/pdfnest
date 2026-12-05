import assert from "node:assert/strict";
import React, { act } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Receipt, Roller, Tabs, ToolCardShell, visibleReceiptRows } from "../../components/ui";
import { buildReceiptRows, formatBytes, formatSizeChange } from "../../lib/receiptData";
import { buildHomeStats, countCategories } from "../../lib/homeStats";
import PdfUploader, { acceptedTypeLabel, bedLimitLabel } from "../../components/pdf/PdfUploader";
import PdfActionButton from "../../components/pdf/PdfActionButton";
import { ToolsDirectoryView } from "../../components/ui/ToolsDirectory";
import { ToolProvider } from "../../context/ToolContext";
import { NAV_TOOLS_FALLBACK } from "../../lib/toolsData";
import { getToolCode } from "../../lib/toolCodes";

// Stage 3 render tests: Roller, Receipt (only real fields), dropzone states, dynamic home stats, tools directory tabs and counts.
// Colour pairs are asserted in pressRoomShellContrast.test.ts.

const h = React.createElement;
const html = (node: React.ReactElement) => renderToStaticMarkup(node);

// ---- Roller -------------------------------------------------------------------------------------------------------
const determinate = html(h(Roller, { value: 42, label: "Pressing", detail: "3.2 MB" }));
assert.match(determinate, /role="progressbar"/);
assert.match(determinate, /aria-valuemin="0"/);
assert.match(determinate, /aria-valuemax="100"/);
assert.match(determinate, /aria-valuenow="42"/);
assert.match(determinate, /Pressing · 42%/, "mono label carries the percentage");
assert.match(determinate, /width:42%/);
assert.match(determinate, /3\.2 MB/);
assert.match(determinate, /aria-labelledby="[^"]+-label"/);
assert.match(determinate, /tabular-nums/);
assert.doesNotMatch(determinate, /animate-\[roller/, "determinate roller does not scroll");
assert.match(determinate, /motion-safe:transition-\[width\]/, "width animation only without reduced motion");
const indeterminate = html(h(Roller, { label: "Queued" }));
assert.doesNotMatch(indeterminate, /aria-valuenow/, "indeterminate bars omit aria-valuenow");
assert.match(indeterminate, /motion-safe:animate-\[roller_1s_linear_infinite\]/, "hatch scrolls only when motion is allowed");
assert.match(indeterminate, /width:100%/);
assert.match(html(h(Roller, { value: 250 })), /aria-valuenow="100"/, "values clamp");
assert.match(html(h(Roller, { value: -5 })), /aria-valuenow="0"/);
assert.match(html(h(Roller, { value: 12.6 })), /aria-valuenow="13"/, "values round");
const failed = html(h(Roller, { value: 30, state: "failed", label: "Failed" }));
assert.match(failed, /data-roller-state="failed"/);
assert.doesNotMatch(failed, /repeating-linear-gradient/, "failed removes the hatch");
assert.match(failed, /bg-\[var\(--primary\)\]/, "failed keeps the primary fill");

// ---- Receipt: only real fields render -------------------------------------------------------------------------------
assert.deepEqual(visibleReceiptRows([
    { label: "File", value: "a.pdf" }, { label: "Pages", value: undefined }, { label: "Time", value: null }, { label: "X", value: "" }, { label: "Size", value: "1 KB" },
]).map((row) => row.label), ["File", "Size"]);
const full = html(h(Receipt, {
    code: "ORG-01", rows: [{ label: "File", value: "merged.pdf" }, { label: "Size", value: "1.20 MB" }],
    summary: { label: "Size change", value: "−38%" }, actions: h("button", null, "Download File"),
}));
assert.match(full, /RECEIPT|Receipt · ORG-01/i);
assert.match(full, /Receipt · ORG-01/);
assert.match(full, />File</);
assert.match(full, /merged\.pdf/);
assert.match(full, /Size change/);
assert.match(full, /border-dashed/, "perforation is a dashed rule");
assert.match(full, /Download File/);
assert.match(full, /-rotate-\[4deg\]/, "done stamp is tilted");
const sparse = html(h(Receipt, { rows: [{ label: "File", value: "x.pdf" }, { label: "Pages", value: undefined }], summary: { label: "Size change", value: undefined } }));
assert.doesNotMatch(sparse, /Pages/, "a missing field is not invented");
assert.doesNotMatch(sparse, /Size change/);
assert.doesNotMatch(sparse, /Receipt ·/, "no code, no code text");
assert.doesNotMatch(html(h(Receipt, { rows: [] })), /<dl/, "no rows, no list");
// receipt data: nothing but file name, size and (single input) original size and change
assert.deepEqual(buildReceiptRows({ fileName: "a.pdf", resultBytes: 1024 * 1024 }).rows.map((r) => r.label), ["File", "Size"]);
const withSource = buildReceiptRows({ fileName: "a.pdf", resultBytes: 500_000, sourceBytes: 1_000_000 });
assert.deepEqual(withSource.rows.map((r) => r.label), ["File", "Size", "Original"]);
assert.deepEqual(withSource.summary, { label: "Size change", value: "−50%" });
assert.equal(buildReceiptRows({ fileName: "a.pdf", resultBytes: 10, sourceBytes: 0 }).summary, undefined, "a zero-byte source gives no change");
assert.equal(buildReceiptRows({ resultBytes: 10 }).rows.some((r) => r.label === "File"), false);
assert.equal(formatSizeChange(100, 150), "+50%");
assert.equal(formatSizeChange(100, 100), "0%");
assert.equal(formatSizeChange(0, 5), undefined);
assert.equal(formatBytes(87), "87 B");
assert.equal(formatBytes(2048), "2.0 KB");
assert.equal(formatBytes(3 * 1024 * 1024), "3.00 MB");

// ---- Dropzone helpers -------------------------------------------------------------------------------------------------
assert.equal(acceptedTypeLabel(".pdf"), "PDF ONLY");
assert.equal(acceptedTypeLabel("application/pdf"), "PDF ONLY");
assert.equal(acceptedTypeLabel(""), "PDF ONLY");
assert.equal(acceptedTypeLabel(".docx,.doc"), "DOCX · DOC ONLY");
assert.equal(acceptedTypeLabel("*/*"), undefined, "unknown acceptance is omitted, not guessed");
assert.equal(acceptedTypeLabel(".a,.b,.c,.d"), undefined);
assert.equal(bedLimitLabel(".pdf", "100 MB"), "MAX 100 MB · PDF ONLY");
assert.equal(bedLimitLabel(".pdf"), "PDF ONLY", "no limit configured: only the type");
assert.equal(bedLimitLabel("*/*"), undefined, "nothing known: no label");

// ---- Home stats: dynamic ----------------------------------------------------------------------------------------------
const free = buildHomeStats({ toolCount: 54, categoryCount: 7, billingMode: "free" });
assert.deepEqual(free.map((s) => s.id), ["tools", "categories", "cloud"]);
assert.equal(free[0].value, "54");
assert.equal(free[2].value, "$0");
const normal = buildHomeStats({ toolCount: 54, categoryCount: 7, billingMode: "normal" });
assert.deepEqual(normal.map((s) => s.id), ["tools", "categories"], "no $0 claim outside free mode");
assert.equal(buildHomeStats({ toolCount: 54, categoryCount: 7, billingMode: null }).some((s) => s.id === "cloud"), false, "unknown policy: no claim");
assert.equal(buildHomeStats({ toolCount: 3, categoryCount: 2, billingMode: "normal" })[0].value, "3", "counts follow the catalog");
assert.deepEqual(buildHomeStats({ toolCount: 54, categoryCount: 7, billingMode: "normal", sheetLimitMb: 50 }).map((s) => s.id), ["tools", "categories", "limit"], "limit stat only with a real value");
assert.equal(buildHomeStats({ toolCount: 54, categoryCount: 7, billingMode: "normal", sheetLimitMb: 50 })[2].value, "50 MB");
assert.equal(buildHomeStats({ toolCount: 54, categoryCount: 7, billingMode: "normal", sheetLimitMb: undefined }).some((s) => s.id === "limit"), false);
assert.equal(countCategories(NAV_TOOLS_FALLBACK), 7);
assert.equal(countCategories([{ category: "a" }, { category: "a" }, { category: undefined }]), 1);

// ---- PdfActionButton: Button primitive, test hook, loading label -------------------------------------------------------
const action = html(h(PdfActionButton, { text: "Merge PDF", onClick: () => {} }));
assert.match(action, /data-primary-action/);
assert.match(action, /shadow-stamp\)/);
assert.doesNotMatch(action, /from-indigo-500/, "the gradient CTA is gone");
const actionLoading = html(h(PdfActionButton, { text: "Merge PDF", loadingText: "Merging...", loading: true, onClick: () => {} }));
assert.match(actionLoading, /Merging\.\.\./, "the caller's loading text is kept");
assert.match(actionLoading, /aria-busy="true"/);
assert.match(html(h(PdfActionButton, { text: "Go", loading: true, onClick: () => {} })), /PRESSING…/, "default loading label is the primitive's");
assert.match(html(h(PdfActionButton, { text: "Go", disabled: true, onClick: () => {} })), /disabled=""/);

// ---- Tabs filter kind + ToolCardShell wrap ------------------------------------------------------------------------------
const filter = html(h(Tabs, { kind: "filter", ariaLabel: "Tool categories", value: "all", onValueChange: () => {}, tabs: [
    { id: "all", label: "All", count: 54 }, { id: "convert", label: "Convert", category: "convert", count: 10 },
] }));
assert.match(filter, /role="group"/);
assert.doesNotMatch(filter, /role="tab"/);
assert.match(filter, /aria-pressed="true"/);
assert.match(filter, /aria-pressed="false"/);
assert.match(filter, /<span aria-hidden="true"[^>]*>10<\/span>/, "count is an aria-hidden hint");
assert.match(filter, /border-t-\[var\(--cat-convert\)\]/);
const wrapped = html(h(ToolCardShell, { wrap: true, href: "/merge-pdf", code: "ORG-01", title: "Merge PDF", category: "organize" }));
assert.match(wrapped, /^<a [^>]*href="\/merge-pdf"/, "wrap makes the whole card the anchor");
assert.match(wrapped, /<a[^>]*>[\s\S]*<h3/, "the anchor contains the h3");
assert.match(wrapped, /<span class="font-mono[^"]*">organize<\/span>/);
assert.doesNotMatch(html(h(ToolCardShell, { href: "/x", title: "T" })), /^<a /, "default keeps the stretched title link");

async function interaction() {
    const moduleName = "jsdom"; // variable specifier: jsdom ships no types
    const { JSDOM } = await import(moduleName);
    const dom = new JSDOM(`<div id="root"></div>`, { url: "http://localhost:3000/" });
    Object.assign(globalThis, { self: dom.window, window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });
    // react-dom decides at load time whether the `input` event is supported (canUseDOM), so it must load after the jsdom globals exist.
    const { createRoot } = await import("react-dom/client");
    const container = dom.window.document.getElementById("root") as HTMLElement;
    const root = createRoot(container);
    const dispatch = (el: Element, type: string, init: Record<string, unknown> = {}) => {
        const event = new dom.window.Event(type, { bubbles: true, cancelable: true });
        Object.assign(event, init);
        el.dispatchEvent(event);
        return event;
    };

    // ---- Dropzone states ---------------------------------------------------------------------------------------------
    let accepted = 0;
    await act(async () => root.render(h(PdfUploader, {
        onFilesAccepted: () => { accepted += 1; },
        accept: ".pdf",
        maxSize: "100 MB",
        validateFile: (file: File) => (file.name === "bad.pdf" ? "This file is not allowed." : null),
    })));
    const zone = container.querySelector("[data-dropzone]")!;
    assert.ok(zone, "dropzone renders");
    assert.equal(zone.getAttribute("data-state"), "idle");
    assert.equal(zone.getAttribute("data-drag-active"), "false");
    assert.ok(zone.querySelector("input[type=file]"), "native file input is kept");
    assert.equal(zone.querySelector("input[type=file]")!.getAttribute("aria-label"), "Select or Drop Files Here", "the input keeps its original accessible name");
    assert.match(zone.textContent!, /Drop PDFs onto the platen/);
    assert.match(zone.textContent!, /MAX 100 MB · PDF ONLY/);
    assert.match(zone.textContent!, /Platen bed · 8\.5×11 \/ A4/, "PDF-only tools show the paper size");
    assert.equal(zone.querySelectorAll("svg[width='16']").length >= 6, true, "four crop marks and two registration targets");
    assert.ok(zone.querySelector(".border-dashed"), "inner bed keeps the dashed border");
    assert.equal(zone.querySelectorAll("button").length, 0, "the select-files stamp is not a second control");
    await act(async () => { dispatch(zone, "dragover"); });
    assert.equal(zone.getAttribute("data-drag-active"), "true", "drag-over is flagged");
    assert.equal(zone.getAttribute("data-state"), "drag");
    assert.match(zone.querySelector(".border-dashed")!.className, /border-\[var\(--primary\)\]/, "drag-over border is primary");
    await act(async () => { dispatch(zone, "dragleave", { relatedTarget: null }); });
    assert.equal(zone.getAttribute("data-drag-active"), "false", "leaving clears it");
    const bad = new dom.window.File([new Uint8Array([1])], "bad.pdf", { type: "application/pdf" });
    await act(async () => { dispatch(zone, "dragover"); });
    await act(async () => { dispatch(zone, "drop", { dataTransfer: { files: [bad] } }); });
    assert.equal(zone.getAttribute("data-drag-active"), "false", "drop clears the drag flag");
    assert.equal(zone.getAttribute("data-state"), "error");
    const alert = zone.querySelector("[role=alert]")!;
    assert.equal(alert.textContent, "This file is not allowed.", "the live region carries the message only");
    assert.ok(alert.parentElement!.querySelector("svg"), "error has an icon");
    assert.match(alert.parentElement!.textContent!, /Error/, "error has a text label");
    assert.equal(accepted, 0, "a rejected file is never accepted");
    await act(async () => root.render(h("div")));

    // no limit configured -> only the type label
    await act(async () => root.render(h(PdfUploader, { onFilesAccepted: () => {}, accept: ".pdf" })));
    assert.doesNotMatch(container.textContent!, /MAX /, "no invented limit");
    assert.match(container.textContent!, /PDF ONLY/);
    await act(async () => root.render(h(PdfUploader, { onFilesAccepted: () => {}, accept: "*/*", multiple: true })));
    assert.match(container.textContent!, /Drop files onto the platen/);
    assert.doesNotMatch(container.textContent!, /8\.5×11/, "non-PDF tools show only PLATEN BED");
    assert.match(container.textContent!, /Platen bed/);
    assert.doesNotMatch(container.textContent!, /ONLY/, "unknown type: no claim");
    assert.match(container.textContent!, /Select files/);
    await act(async () => root.render(h("div")));

    // ---- Tools directory: tabs, counts, cards, empty state ------------------------------------------------------------------
    const total = NAV_TOOLS_FALLBACK.length;
    const byCategory = (slug: string) => NAV_TOOLS_FALLBACK.filter((t) => t.category === slug).length;
    let current = "all";
    const Directory = ({ category }: { category: string }) =>
        h(ToolProvider, { initialTools: NAV_TOOLS_FALLBACK, children: h(ToolsDirectoryView, { category: category as "all", onCategoryChange: (next) => { current = next; } }) });
    await act(async () => root.render(h(Directory, { category: "all" })));
    assert.match(container.querySelector("section")!.textContent!, new RegExp(`^${total} Document Utilities`), "eyebrow is the live catalog count");
    const buttons = Array.from(container.querySelectorAll<HTMLButtonElement>("[role=group][aria-label='Tool categories'] button"));
    assert.equal(buttons.length, 8, "All plus seven categories");
    assert.equal(buttons[0].getAttribute("aria-pressed"), "true");
    assert.equal(buttons[0].querySelector("span")!.textContent, String(total), "All tab count is the catalog size");
    const tabCounts = buttons.slice(1).map((b) => Number(b.querySelector("span")!.textContent));
    assert.equal(tabCounts.reduce((a, b) => a + b, 0), total, "category counts add up to the catalog");
    assert.equal(tabCounts[0], byCategory("organize"));
    assert.match(container.textContent!, new RegExp(`Showing ${total} tools`));
    const cards = Array.from(container.querySelectorAll("a[href^='/']")).filter((a) => a.querySelector("h3"));
    assert.equal(cards.length, total, "every tool has a card (anchor containing the h3)");
    const codes = cards.map((a) => a.querySelector("span.font-mono")!.textContent);
    assert.equal(codes[0], getToolCode(NAV_TOOLS_FALLBACK[0].href), "cards show the derived code in span.font-mono");
    assert.equal(new Set(codes).size, total, "codes are unique");
    assert.equal(container.querySelectorAll("dl > div").length, 7, "ledger has one cell per category");
    await act(async () => { buttons[3].click(); });
    assert.equal(current, "convert", "clicking a tab reports its category (URL handling lives in ToolsDirectoryFromUrl)");
    await act(async () => root.render(h(Directory, { category: "convert" })));
    assert.match(container.textContent!, new RegExp(`Showing ${byCategory("convert")} tools`));
    assert.equal(Array.from(container.querySelectorAll("a[href^='/']")).filter((a) => a.querySelector("h3")).length, byCategory("convert"));
    const search = container.querySelector<HTMLInputElement>("input[type=text]")!;
    await act(async () => {
        const setter = Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, "value")!.set!;
        setter.call(search, "zzzz-no-such-tool");
        search.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
    });
    assert.match(container.textContent!, /Showing 0 tools/);
    assert.match(container.textContent!, /No tools found/, "empty state for no matches");
    await act(async () => root.render(h("div")));
}

interaction().then(() => console.log("press room shell render tests pass"), (error) => { console.error(error); process.exit(1); });
