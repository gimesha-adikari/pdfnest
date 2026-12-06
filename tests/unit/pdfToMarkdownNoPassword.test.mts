import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";
import React, { act } from "react";
import * as preparation from "../../lib/security/pdfInputPreparation";

// Mount the real PdfToMarkdownWorkspace and capture the FormData it submits.
// The landing page's cloud-only uploader always hands this workspace decrypted
// bytes, so the source password must never be sent with the conversion request.
const require = createRequire(import.meta.url);
const mocks: Record<string, unknown> = {};
function load<T>(file: string): T {
    const { outputText } = ts.transpileModule(fs.readFileSync(file, "utf8"), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
    });
    const loaded = { exports: {} };
    new Function("require", "module", "exports", outputText)((name: string) =>
        name in mocks ? mocks[name] : require(name), loaded, loaded.exports);
    return loaded.exports as T;
}

const jsdom = "jsdom";
const { JSDOM } = await import(jsdom);
const dom = new JSDOM('<div id="root"></div>', { url: "http://127.0.0.1:3000/pdf-to-markdown/workspace" });
Object.assign(globalThis, { window: dom.window, document: dom.window.document,
    HTMLElement: dom.window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });
globalThis.fetch = async () => { throw new Error("Unexpected network request in password fixture"); };
const { createRoot } = await import("react-dom/client");

const empty = () => null;
const interop = (value: object) => ({ ...value, __esModule: true });
const submissions: Array<{ endpoint: string; formData: FormData }> = [];

// A decrypted upload that still carries the transient source password, exactly
// as PdfUploader leaves it after a successful unlock.
const file = new File([new Uint8Array([37, 80, 68, 70, 45])], "protected.pdf", { type: "application/pdf" });
preparation.setTransientOriginalPassword(file, "source-password");
preparation.markPdfInputPreparation(file, {
    sourceProtected: true,
    bytesState: "decrypted",
    preparedOn: "device",
    processingMode: "cloud",
    cloudSubmissionInitiated: false,
    cloudProcessingAuthorizedForTool: "pdf-to-markdown",
} as Parameters<typeof preparation.markPdfInputPreparation>[1]);
assert.equal((file as File & { originalPassword?: string }).originalPassword, "source-password");

Object.assign(mocks, {
    "next/navigation": { useRouter: () => ({ push: () => {}, replace: () => {} }) },
    "lucide-react": new Proxy({}, { get: () => empty }),
    "@/context/AuthContext": { useAuth: () => ({ requireAuth: (action: () => void) => action() }) },
    "@/app/(site)/[toolId]/ClientToolLayout": { useSharedTool: () => ({
        toolId: "pdf-to-markdown", file, setFile: () => {}, setDownloadData: () => {},
    }) },
    "@/lib/notify": { notify: (message: string, kind: string) => {
        if (kind === "error") throw new Error(`Unexpected error notification: ${message}`);
    } },
    "@/components/pdf/PdfFileInfo": interop({ default: empty }),
    "@/components/pdf/PdfToolHero": interop({ default: empty }),
    "@/components/pdf/PdfActionButton": interop({ default: ({ text, onClick, disabled }: { text: string; onClick: () => void; disabled?: boolean }) =>
        React.createElement("button", { onClick, disabled, "data-action": "convert" }, text) }),
    "@/hooks/useAsyncTask": { useAsyncTask: () => ({
        taskId: "", isSubmitting: false, progress: 0, status: null, error: null, isCancelling: false,
        submitTask: async (endpoint: string, formData: FormData) => { submissions.push({ endpoint, formData }); return "task"; },
        cancelTask: async () => {}, resetTask: () => {},
    }) },
    "@/lib/security/pdfInputPreparation": preparation,
    "@/lib/ocr": { getOCRLanguages: async () => ({ languages: [{ code: "eng", name: "English" }] }) },
});
for (const name of ["Button", "Field", "Input", "Roller"]) mocks[`@/components/ui/${name}`] = load(`components/ui/${name}.tsx`);

try {
    const Workspace = load<{ default: React.ComponentType }>("components/tools/PdfToMarkdownWorkspace.tsx").default;
    const root = createRoot(document.getElementById("root")!);
    await act(async () => { root.render(React.createElement(Workspace)); });

    const button = document.querySelector('button[data-action="convert"]') as HTMLButtonElement | null;
    assert.ok(button, "the convert action must render for a ready file");
    await act(async () => { button.click(); });

    assert.equal(submissions.length, 1, "exactly one conversion request must be submitted");
    const [{ endpoint, formData }] = submissions;
    assert.equal(endpoint, "/api/conversion/pdf-to-markdown-async");
    assert.equal(formData.get("file"), file, "the decrypted file is submitted");
    assert.equal(formData.get("lang"), "eng");
    assert.equal(formData.has("password"), false, "the source password must not be sent");
    assert.equal(formData.has("file_password"), false, "the source password must not be sent as file_password");
    for (const [, value] of formData.entries()) {
        assert.notEqual(value, "source-password", "no form field may carry the source password");
    }

    await act(async () => { root.unmount(); });
    console.log("PASS PDF to Markdown submission carries no source password");
} finally {
    dom.window.close();
}
