import { Marked, type Tokens } from "marked";
import DOMPurify from "isomorphic-dompurify";
import Prism from "prismjs";
import "prismjs/components/prism-clike";
import "prismjs/components/prism-javascript";
import "prismjs/components/prism-typescript";
import "prismjs/components/prism-markup";
import "prismjs/components/prism-markdown";
import "prismjs/components/prism-json";
import "prismjs/components/prism-yaml";
import "prismjs/components/prism-bash";
import "prismjs/components/prism-go";
import "prismjs/components/prism-python";
import "prismjs/components/prism-sql";

/**
 * Safe Markdown to HTML. Repo-derived and user-derived Markdown is untrusted: raw HTML and images are
 * shown as text, and the result is sanitized with an allow-list before it can reach the DOM.
 */

const LANGUAGES: Record<string, string> = {
    bash: "bash", sh: "bash", shell: "bash", zsh: "bash",
    json: "json", yaml: "yaml", yml: "yaml",
    go: "go", golang: "go",
    typescript: "typescript", ts: "typescript", tsx: "typescript",
    python: "python", py: "python",
    markdown: "markdown", md: "markdown",
    sql: "sql",
};

const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ESC[c]);

function highlight(code: string, lang: string): string {
    const name = LANGUAGES[lang.toLowerCase()];
    if (!name || !Prism.languages[name] || code.length > 200_000) return escapeHtml(code);
    try {
        return Prism.highlight(code, Prism.languages[name], name);
    } catch {
        return escapeHtml(code);
    }
}

const marked = new Marked({ gfm: true, breaks: false });
marked.use({
    renderer: {
        // Raw HTML (block or inline, including comments) is displayed as text, never as markup.
        html(token: Tokens.HTML | Tokens.Tag) {
            return escapeHtml(token.text);
        },
        // Images are not rendered (no remote loads); the alt text is shown instead.
        image(token: Tokens.Image) {
            return escapeHtml(token.text || "");
        },
        // mermaid and unknown languages stay plain, styled code blocks.
        code(token: Tokens.Code) {
            const lang = (token.lang ?? "").trim().split(/\s+/)[0].toLowerCase();
            const name = LANGUAGES[lang];
            const cls = name ? ` class="language-${name}"` : "";
            return `<pre><code${cls}>${highlight(token.text, lang)}</code></pre>\n`;
        },
    },
});

const ALLOWED_TAGS = [
    "h1", "h2", "h3", "h4", "h5", "h6", "p", "ul", "ol", "li", "table", "thead", "tbody", "tr", "th", "td",
    "code", "pre", "em", "strong", "del", "blockquote", "hr", "a", "br", "span",
];
const ALLOWED_ATTR = ["href", "title", "class", "align"];
const SAFE_CLASS = /^(?:token|[a-z-]+|language-[a-z]+)$/;

function sanitize(html: string): string {
    const attrHook = (_node: Element, data: { attrName: string; attrValue: string; keepAttr?: boolean }) => {
        if (data.attrName === "class") {
            const ok = data.attrValue.split(/\s+/).filter(Boolean).every((c) => SAFE_CLASS.test(c));
            if (!ok) data.keepAttr = false;
        }
    };
    const nodeHook = (node: Element) => {
        if (node.tagName === "A") {
            if (node.getAttribute("href")) {
                node.setAttribute("target", "_blank");
                node.setAttribute("rel", "noopener noreferrer nofollow");
            } else {
                node.removeAttribute("target");
                node.removeAttribute("rel");
            }
        }
        // Only code highlighting may carry classes; nothing else can pick up page styles.
        const cls = node.getAttribute?.("class");
        if (cls && !["SPAN", "CODE"].includes(node.tagName)) node.removeAttribute("class");
        if (cls && node.tagName === "SPAN" && !/^token(?: [a-z-]+)*$/.test(cls)) node.removeAttribute("class");
        if (cls && node.tagName === "CODE" && !/^language-[a-z]+$/.test(cls)) node.removeAttribute("class");
    };
    DOMPurify.addHook("uponSanitizeAttribute", attrHook as never);
    DOMPurify.addHook("afterSanitizeAttributes", nodeHook as never);
    try {
        return DOMPurify.sanitize(html, {
            ALLOWED_TAGS,
            ALLOWED_ATTR,
            ALLOW_DATA_ATTR: false,
            ALLOW_ARIA_ATTR: false,
            ALLOWED_URI_REGEXP: /^(?:https?:|mailto:)/i,
            USE_PROFILES: undefined,
        }) as string;
    } finally {
        DOMPurify.removeHook("uponSanitizeAttribute", attrHook as never);
        DOMPurify.removeHook("afterSanitizeAttributes", nodeHook as never);
    }
}

/** Renders Markdown to sanitized HTML. Empty or whitespace-only input renders an empty string. */
export function renderMarkdownSafe(source: string | undefined | null): string {
    if (typeof source !== "string" || source.trim() === "") return "";
    const html = marked.parse(source, { async: false }) as string;
    const clean = sanitize(html);
    // Wrap tables after sanitizing so wide tables scroll inside their own box (fixed, trusted markup).
    return clean.replace(/<table>/g, '<div class="md-table-wrap"><table>').replace(/<\/table>/g, "</table></div>");
}
