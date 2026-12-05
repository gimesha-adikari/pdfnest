import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, normalize } from "node:path";

// Guards the server module graph of the shared tool workspace route (app/(site)/[toolId]/workspace) and of the download
// route. Their client components are still evaluated on the server during SSR, so any static import of the Markdown
// sanitizer (isomorphic-dompurify -> jsdom) makes the server load jsdom. On the Vercel Node runtime that fails with
// ERR_REQUIRE_ESM (@exodus/bytes is ESM), and the route returns 500. The only allowed cut is next/dynamic with
// ssr: false, which Next.js never evaluates on the server.

const root = join(__dirname, "..", "..");
const FORBIDDEN_PACKAGES = new Set(["jsdom", "isomorphic-dompurify", "dompurify", "html-encoding-sniffer"]);
const SANITIZER_MODULE = "lib/markdown/renderMarkdown.ts";
const ROUTE_PAGES = ["app/(site)/[toolId]/workspace/page.tsx", "app/(site)/[toolId]/download/page.tsx"];

const read = (rel: string): string | null => {
    const abs = join(root, rel);
    return existsSync(abs) && statSync(abs).isFile() ? readFileSync(abs, "utf8") : null;
};

function resolveImport(from: string, spec: string): string | null {
    let base: string;
    if (spec.startsWith("@/")) base = spec.slice(2);
    else if (spec.startsWith(".")) base = normalize(join(dirname(from), spec));
    else return null;
    for (const candidate of [base, `${base}.ts`, `${base}.tsx`, `${base}.js`, `${base}.mjs`, join(base, "index.ts"), join(base, "index.tsx")]) {
        if (read(candidate) !== null) return normalize(candidate);
    }
    return null;
}

type Edge = { spec: string; cut: boolean };

// Returns the imports a module evaluates on the server. Type-only imports are erased, comments are ignored, and
// dynamic(() => import(...)) with ssr: false is reported as a cut (never followed).
function serverEdges(src: string): Edge[] {
    const code = src.replace(/\/\*[\s\S]*?\*\//g, "");
    const edges: Edge[] = [];
    const dynamicCall = /dynamic\(\s*\(\)\s*=>\s*import\(\s*["']([^"']+)["']\s*\)\s*(?:,\s*\{([^}]*)\})?\s*\)/g;
    let m: RegExpExecArray | null;
    while ((m = dynamicCall.exec(code))) edges.push({ spec: m[1], cut: /ssr\s*:\s*false/.test(m[2] ?? "") });
    const rest = code.replace(dynamicCall, "");
    const staticImport = /^\s*(?:import|export)\s+(?!type\s)[^;'"`]*?\bfrom\s*["']([^"']+)["']/gm;
    while ((m = staticImport.exec(rest))) edges.push({ spec: m[1], cut: false });
    const sideEffectImport = /^\s*import\s*["']([^"']+)["']/gm;
    while ((m = sideEffectImport.exec(rest))) edges.push({ spec: m[1], cut: false });
    const lazyImport = /import\(\s*["']([^"']+)["']\s*\)/g;
    while ((m = lazyImport.exec(rest))) edges.push({ spec: m[1], cut: false });
    return edges;
}

type Walk = { files: Map<string, string | null>; forbidden: { file: string; pkg: string }[]; chainTo: (f: string) => string[] };

function walk(entries: string[]): Walk {
    const parent = new Map<string, string | null>();
    const queue: string[] = [];
    for (const e of entries) {
        if (!parent.has(e)) {
            parent.set(e, null);
            queue.push(e);
        }
    }
    const forbidden: { file: string; pkg: string }[] = [];
    for (let i = 0; i < queue.length; i++) {
        const file = queue[i];
        const src = read(file);
        if (src === null) continue;
        for (const edge of serverEdges(src)) {
            if (edge.cut) continue;
            if (FORBIDDEN_PACKAGES.has(edge.spec) || FORBIDDEN_PACKAGES.has(edge.spec.split("/")[0])) {
                forbidden.push({ file, pkg: edge.spec });
                continue;
            }
            const target = resolveImport(file, edge.spec);
            if (target && !parent.has(target)) {
                parent.set(target, file);
                queue.push(target);
            }
        }
    }
    const chainTo = (f: string) => {
        const chain: string[] = [];
        for (let cur: string | null | undefined = f; cur; cur = parent.get(cur)) chain.unshift(cur);
        return chain;
    };
    return { files: parent, forbidden, chainTo };
}

// Layouts and templates are part of every route's server graph, so each route's entries include its ancestors.
function routeEntries(page: string): string[] {
    const entries = [page];
    const segments = dirname(page).split("/");
    for (let i = 1; i <= segments.length; i++) {
        for (const name of ["layout.tsx", "template.tsx"]) {
            const candidate = join(...segments.slice(0, i), name);
            if (read(candidate) !== null) entries.unshift(candidate);
        }
    }
    return entries;
}

// Positive control: the detector must see a real static chain to the sanitizer, otherwise the route check below
// could pass vacuously.
{
    const control = walk(["components/markdown/MarkdownView.tsx"]);
    assert.ok(control.files.has(SANITIZER_MODULE), "control: MarkdownView must statically reach the sanitizer");
    assert.ok(
        control.forbidden.some((f) => f.pkg === "isomorphic-dompurify"),
        "control: the detector must flag the isomorphic-dompurify import",
    );
}

for (const page of ROUTE_PAGES) {
    const entries = routeEntries(page);
    const result = walk(entries);
    assert.ok(result.files.size > 50, `${page}: walk looks too small (${result.files.size} files), the import resolver is broken`);
    if (page.includes("workspace")) {
        assert.ok(result.files.has("components/tools/PdfToMarkdownWorkspace.tsx"), `${page}: walk did not reach the tool workspaces`);
    }
    assert.equal(
        result.files.has(SANITIZER_MODULE),
        false,
        `${page}: the server graph reaches the Markdown sanitizer. Chain: ${result.chainTo(SANITIZER_MODULE).join(" -> ")}. ` +
            "Load MarkdownPreview or MarkdownView with next/dynamic and ssr: false instead.",
    );
    assert.deepEqual(
        result.forbidden,
        [],
        `${page}: a server-evaluated module imports jsdom or the sanitizer package: ${JSON.stringify(result.forbidden)}`,
    );
}

console.log("workspaceServerGraph.test.ts: ok");
