import assert from "node:assert/strict";
// @ts-expect-error jsdom ships no type declarations; it is already installed via isomorphic-dompurify
import { JSDOM } from "jsdom";
import { renderMarkdownSafe } from "../../lib/markdown/renderMarkdown";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const parse = (md: string): any => new JSDOM(`<body>${renderMarkdownSafe(md)}</body>`).window.document;

// Nothing executable may survive: no active elements, no event handlers, no unsafe URLs, no stray classes.
function assertInert(md: string, label: string) {
    const html = renderMarkdownSafe(md);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const doc: any = new JSDOM(`<body>${html}</body>`).window.document;
    for (const sel of ["script", "iframe", "img", "svg", "form", "style", "object", "embed", "link", "meta", "input", "button", "video", "audio", "base"]) {
        assert.equal(doc.querySelectorAll(sel).length, 0, `${label}: <${sel}> survived`);
    }
    for (const el of Array.from(doc.querySelectorAll("*")) as Element[]) {
        for (const a of Array.from(el.attributes) as Attr[]) {
            assert.ok(!/^on/i.test(a.name), `${label}: ${a.name} survived on <${el.tagName}>`);
            assert.ok(["href", "title", "class", "align", "target", "rel"].includes(a.name), `${label}: unexpected attribute ${a.name}`);
        }
        if (el.tagName === "A") {
            const href = el.getAttribute("href");
            if (href !== null) {
                assert.match(href, /^(https?:|mailto:)/i, `${label}: unsafe href ${href}`);
                assert.equal(el.getAttribute("target"), "_blank");
                assert.equal(el.getAttribute("rel"), "noopener noreferrer nofollow");
            }
        }
        const cls = el.getAttribute("class");
        if (cls) assert.ok(/^(token( [a-z-]+)*|language-[a-z]+|md-table-wrap)$/.test(cls), `${label}: class ${cls}`);
    }
    assert.ok(!/javascript:/i.test(doc.body.innerHTML.replace(/&[a-z]+;/g, "")) || !doc.querySelector("[href*='javascript' i]"), `${label}: javascript: URL`);
}

const hostile: Record<string, string> = {
    script: "# t\n\n<script>alert(1)</script>\n\ntext <script>alert(2)</script> text",
    imgOnerror: "<img src=x onerror=alert(1)> and ![x](https://evil.test/p.png) and ![y](data:image/svg+xml;base64,PHN2Zz4=)",
    jsLink: "[a](javascript:alert(1)) [b](JaVaScRiPt:alert(1)) [c](  javascript:alert(1)) [d](java\tscript:alert(1))",
    dataLink: "[a](data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==) <a href=\"data:text/html,<script>1</script>\">x</a>",
    vbLink: "[a](vbscript:msgbox(1)) [file](file:///etc/passwd) [rel](../x) [anchor](#top)",
    iframe: "<iframe src=\"https://evil.test\"></iframe>\n\n<iframe srcdoc=\"<script>alert(1)</script>\"></iframe>",
    svg: "<svg onload=alert(1)><script>alert(2)</script><foreignObject><body onload=alert(3)></foreignObject></svg>",
    comment: "<!-- <script>alert(1)</script> -->\n\ntext <!--[if IE]><script>x</script><![endif]-->",
    tableHtml: "| a | b |\n|---|---|\n| <img src=x onerror=alert(1)> | <b onmouseover=alert(2)>x</b> |\n| <script>alert(3)</script> | <a href=\"javascript:alert(4)\">l</a> |",
    form: "<form action=\"https://evil.test\"><input name=p><button>Go</button></form><style>body{display:none}</style>",
    classInjection: "<span class=\"fixed inset-0 bg-black\">overlay</span> <div class=\"fixed inset-0\">x</div>",
    fenceLang: "```\"><script>alert(1)</script>\ncode\n```\n\n```javascript onload=alert(1)\nx\n```",
    htmlInCode: "```html\n<script>alert(1)</script>\n```\n\n`<img src=x onerror=alert(1)>`",
    autolink: "<javascript:alert(1)> <https://ok.test> <mailto:a@b.test>",
    link: "[x](https://a.test \"t\" onclick=\"alert(1)\") [y](<https://a.test/\" onclick=\"alert(1)>)",
};
for (const [name, md] of Object.entries(hostile)) assertInert(md, name);

// Raw HTML is shown as text, not as markup.
const raw = renderMarkdownSafe("a <b>bold?</b> and <script>alert(1)</script>");
assert.ok(raw.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));
assert.ok(raw.includes("&lt;b&gt;bold?&lt;/b&gt;"));
// Images are never loaded: only the alt text remains.
assert.ok(!renderMarkdownSafe("![alt text](https://evil.test/p.png)").includes("<img"));
assert.ok(renderMarkdownSafe("![alt text](https://evil.test/p.png)").includes("alt text"));

// Links: http(s) and mailto stay, everything else loses its href but keeps its text.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let d: any = parse("[a](https://a.test) [m](mailto:x@y.test) [j](javascript:alert(1)) [d](data:text/plain,hi) [r](.env.example)");
const links = (Array.from(d.querySelectorAll("a")) as any[]);
assert.deepEqual(links.map((a) => a.getAttribute("href")), ["https://a.test", "mailto:x@y.test", null, null, null]);
assert.deepEqual(links.map((a) => a.textContent), ["a", "m", "j", "d", "r"]);

// Structure: headings, lists, tables, code blocks and inline code become the expected elements.
d = parse(
    "# One\n\n## Two\n\n### Three\n\n- a\n- b\n\n1. x\n2. y\n\n> quoted\n\n---\n\n" +
        "| H1 | H2 |\n| --- | --- |\n| c1 | `c2` |\n\nInline `code` and **bold** and *em*.\n\n" +
        "```go\nfunc main() {}\n```\n\n```mermaid\nflowchart LR\n  n0[\"a\"]\n```\n\n```unknownlang\nplain\n```",
);
assert.deepEqual(["h1", "h2", "h3"].map((t) => d.querySelectorAll(t).length), [1, 1, 1]);
assert.equal(d.querySelectorAll("ul > li").length, 2);
assert.equal(d.querySelectorAll("ol > li").length, 2);
assert.equal(d.querySelectorAll("blockquote").length, 1);
assert.equal(d.querySelectorAll("hr").length, 1);
assert.equal(d.querySelectorAll(".md-table-wrap > table").length, 1);
assert.equal(d.querySelectorAll("table th").length, 2);
assert.equal(d.querySelectorAll("table td").length, 2);
assert.equal(d.querySelectorAll("p > code").length, 1);
assert.equal(d.querySelectorAll("table td code").length, 1);
assert.equal(d.querySelectorAll("strong").length, 1);
assert.equal(d.querySelectorAll("em").length, 1);
assert.equal(d.querySelectorAll("pre").length, 3);
assert.ok(d.querySelectorAll("pre code.language-go span.token.keyword").length >= 1, "Go is highlighted");
const mermaid = (Array.from(d.querySelectorAll("pre code")) as any[]).find((c) => c.textContent?.includes("flowchart LR"))!;
assert.equal(mermaid.querySelectorAll("span").length, 0, "mermaid stays a plain code block");
assert.equal(mermaid.getAttribute("class"), null);
const plain = (Array.from(d.querySelectorAll("pre code")) as any[]).find((c) => c.textContent === "plain\n" || c.textContent === "plain")!;
assert.equal(plain.querySelectorAll("span").length, 0);

// Languages: each supported fence highlights; others stay plain.
for (const [lang, code] of [["bash", "echo $HOME # c"], ["json", '{"a": 1}'], ["yaml", "a: b"], ["typescript", "const a: number = 1;"], ["python", "def f(): return 1"], ["markdown", "# t"], ["sql", "SELECT 1;"]] as const) {
    assert.ok(parse("```" + lang + "\n" + code + "\n```").querySelectorAll("pre code span.token").length > 0, `${lang} highlights`);
}

// Empty or missing input renders nothing.
for (const v of [undefined, null, "", "   \n "]) assert.equal(renderMarkdownSafe(v), "");

// The shipped generated docs shapes render fully (note, title, table, fenced mermaid, links).
d = parse("> Generated from static analysis by Platen Repository Analyzer; review before publishing.\n\n# demo\n\n## Modules\n\n| Module | Files |\n| --- | ---: |\n| `a` | 1 |\n\n```mermaid\nflowchart LR\n  n0[\"a\"]\n```\n\nSee [`.env.example`](.env.example).\n");
assert.equal(d.querySelectorAll("blockquote, h1, h2, table, pre").length, 5);
console.log("markdownRender tests passed");
