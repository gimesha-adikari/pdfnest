import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

const require = createRequire(import.meta.url);
function load<T>(file: string, mocks: Record<string, unknown>): T {
    const { outputText } = ts.transpileModule(fs.readFileSync(file, "utf8"), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
    });
    const loaded = { exports: {} };
    new Function("require", "module", "exports", outputText)((name: string) => {
        if (name in mocks) return mocks[name];
        if (name.startsWith("@/") || name.startsWith("next/")) throw new Error(`Unmocked import: ${name}`);
        return require(name);
    }, loaded, loaded.exports);
    return loaded.exports as T;
}

let health: Record<string, unknown> = {};
const healthModule = { useBackendHealth: () => health };
const icon = () => null;
const common = {
    "@/context/BackendHealthContext": healthModule,
    "lucide-react": new Proxy({}, { get: () => icon }),
    "next/link": { __esModule: true, default: ({ children, href }: React.PropsWithChildren<{ href: string }>) => React.createElement("a", { href }, children) },
};
const Notice = load<{ default: React.ComponentType<{ toolName?: string }> }>("components/pdf/BackendUnavailableNotice.tsx", common);
const { StudioV2Entry } = load<{ StudioV2Entry: React.ComponentType<{ isCreating: boolean; error: string | null; onUpload: (file: File) => Promise<unknown> }> }>(
    "components/studio-v2/StudioV2Entry.tsx",
    {
        ...common,
        "@/components/pdf/PdfUploader": { __esModule: true, default: () => React.createElement("div", { "data-testid": "uploader" }) },
        "@/components/pdf/BackendUnavailableNotice": Notice,
        "@/lib/processingCopy": { RETENTION_DETAILS_HREF: "/privacy#security", STUDIO_SESSION_STORAGE_COPY: "storage copy" },
        "@/lib/studio-v2/sourceAdmission": { validateStudioPdfSourceFile: () => null },
    },
);

const render = (isCreating = false) => renderToStaticMarkup(
    React.createElement(StudioV2Entry, { isCreating, error: null, onUpload: async () => undefined }),
);
const base = { checkHealth: async () => true, checkWorkerHealth: async () => true, workerReadiness: "ready", error: null };

health = { ...base, status: "online", isAvailable: true };
let html = render();
assert.match(html, /data-testid="uploader"/, "online: Studio shows its uploader");
assert.doesNotMatch(html, /backend-unavailable-execution-panel/);

health = { ...base, status: "offline", isAvailable: false };
html = render();
assert.match(html, /backend-unavailable-execution-panel/, "offline: Studio shows the shared unavailable notice");
assert.match(html, /PDF Studio requires the Platen PDF processing service/);
assert.doesNotMatch(html, /data-testid="uploader"/, "offline: uploader is not offered");

health = { ...base, status: "checking", isAvailable: false };
html = render();
assert.match(html, /Checking service availability/, "checking: same pending wording as other backend-only tools");
assert.doesNotMatch(html, /data-testid="uploader"/);

health = { ...base, status: "offline", isAvailable: false };
assert.match(render(true), /Preparing Studio document/, "an in-flight creation keeps its progress view");

console.log("PASS: Studio entry shows the shared backend-unavailable notice instead of the uploader");
