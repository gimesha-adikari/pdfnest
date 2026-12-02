import { fetchJson } from "@/lib/api";
import { NAV_TOOLS_FALLBACK, ToolFAQ, ToolItem } from "@/lib/toolsData";
import { isHiddenOcrV2PublicHref } from "@/lib/ocrV2DevelopmentTools";

function parseJsonField<T>(raw: unknown, field: string, toolHref: string): T[] {
    if (typeof raw !== "string" || raw.trim() === "") return [];

    try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch (err) {
        console.warn(`Ignoring malformed ${field} for tool "${toolHref}":`, err);
        return [];
    }
}

function normalizePublicHref(href: string): string {
    const cleanHref = href.startsWith("/") ? href : `/${href}`;
    if (cleanHref === "/studio") return "/studio-v2";
    if (cleanHref.startsWith("/studio?")) return `/studio-v2${cleanHref.slice("/studio".length)}`;
    return cleanHref;
}

// Static fallback map indexed by lowercase clean href for runtime capability inheritance
const staticFallbackMap = new Map<string, ToolItem>();
for (const item of NAV_TOOLS_FALLBACK) {
    if (item.href) {
        const cleanKey = item.href.startsWith("/") ? item.href.toLowerCase() : `/${item.href.toLowerCase()}`;
        staticFallbackMap.set(cleanKey, item);
    }
}

function resolveIconName(cmsIcon: unknown, bundledIcon: string | undefined): string {
    const cms = typeof cmsIcon === "string" ? cmsIcon.trim() : "";
    if (cms && cms !== "FileText") return cms;
    return bundledIcon || cms || "FileText";
}

/** Optional card chip: plain text only, trimmed, max 24 characters, empty is ignored. */
export function normalizeBadge(value: unknown): string | undefined {
    if (typeof value !== "string") return undefined;
    const text = value.replace(/<[^>]*>/g, "").replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim();
    return text ? text.slice(0, 24).trim() : undefined;
}

export function normalizeTool(rawTool: any): ToolItem | null {
    if (!rawTool || typeof rawTool !== "object") return null;

    const href = rawTool.href || rawTool.Href || rawTool.slug || rawTool.Slug;
    const title = rawTool.title || rawTool.Title || rawTool.name || rawTool.Name;
    const category = rawTool.category || rawTool.Category;
    const description = rawTool.description || rawTool.Description || "";

    if (!href || typeof href !== "string" || !title || typeof title !== "string") {
        console.warn("INVALID TOOL EXCLUDED FROM NORMALIZATION:", rawTool);
        return null;
    }

    // Keep CMS records on the public Studio product pointed at the current UI
    // generation without changing the legacy /studio page itself.
    const publicHref = normalizePublicHref(href);
    const staticFallback = staticFallbackMap.get(publicHref.toLowerCase());
    const normalizeRelated = (related: string[]): string[] => related
        .map(normalizePublicHref)
        .filter((relatedHref) => !isHiddenOcrV2PublicHref(relatedHref));

    const normalized = {
        ID: rawTool.ID || rawTool.id,
        title,
        description,
        href: publicHref,
        category: (category || staticFallback?.category || "organize").toLowerCase(),
        keywords: Array.isArray(rawTool.keywords)
            ? rawTool.keywords
            : parseJsonField<string>(rawTool.keywordsJson || rawTool.KeywordsJson, "keywordsJson", publicHref),
        seoTitle: rawTool.seoTitle || rawTool.SeoTitle || staticFallback?.seoTitle || "",
        seoDescription: rawTool.seoDescription || rawTool.SeoDescription || staticFallback?.seoDescription || "",
        intent: rawTool.intent || rawTool.Intent || staticFallback?.intent || "",
        related: Array.isArray(rawTool.related)
            ? normalizeRelated(rawTool.related)
            : normalizeRelated(parseJsonField<string>(rawTool.relatedJson || rawTool.RelatedJson, "relatedJson", publicHref)),
        faq: Array.isArray(rawTool.faq)
            ? rawTool.faq
            : parseJsonField<ToolFAQ>(rawTool.faqJson || rawTool.FaqJson, "faqJson", publicHref),
        features: Array.isArray(rawTool.features)
            ? rawTool.features
            : parseJsonField<string>(rawTool.featuresJson || rawTool.FeaturesJson, "featuresJson", publicHref),
        isNew: rawTool.isNew !== undefined ? rawTool.isNew : (rawTool.IsNew ?? staticFallback?.isNew ?? false),
        accept: rawTool.accept || rawTool.Accept || staticFallback?.accept || ".pdf",
        multiple: rawTool.multiple !== undefined ? rawTool.multiple : (rawTool.Multiple ?? staticFallback?.multiple ?? false),
        // The backend column defaults to the generic "FileText", which would hide a specific
        // bundled icon, so a generic CMS value only applies when the bundle has none.
        iconName: resolveIconName(rawTool.iconName || rawTool.IconName || rawTool.icon || rawTool.Icon, staticFallback?.iconName),
        // Backend value wins when present; otherwise keep the bundled badge.
        badge: normalizeBadge(rawTool.badge ?? rawTool.Badge) ?? normalizeBadge(staticFallback?.badge),
        // Capability metadata — precedence: CMS field -> static registry fallback
        capability: rawTool.capability || rawTool.Capability || staticFallback?.capability,
        clientCapable: rawTool.clientCapable ?? rawTool.ClientCapable ?? staticFallback?.clientCapable,
        toolPolicy: rawTool.toolPolicy || rawTool.ToolPolicy || staticFallback?.toolPolicy,
        // Processing disclosure is user-facing privacy copy: it comes only from the
        // bundled registry, never from CMS records, so remote data cannot weaken it.
        processingDisclosure: staticFallback?.processingDisclosure,
        offlineReason: rawTool.offlineReason || rawTool.OfflineReason || staticFallback?.offlineReason || staticFallback?.capability?.offlineReason,
    } as ToolItem;

    // Capability copy must match the shipped image-based converter, including
    // when older CMS records still advertise editable text or vector objects.
    if (publicHref.toLowerCase() === "/pdf-to-powerpoint" && staticFallback) {
        return {
            ...normalized,
            title: staticFallback.title,
            description: staticFallback.description,
            seoTitle: staticFallback.seoTitle,
            seoDescription: staticFallback.seoDescription,
            intent: staticFallback.intent,
            keywords: staticFallback.keywords,
            features: staticFallback.features,
            faq: staticFallback.faq,
        };
    }
    return normalized;
}

export function getToolCanonicalKey(tool: ToolItem): string {
    const href = tool.href || (tool as any).Href || (tool as any).slug || (tool as any).Slug || "";
    if (!href || typeof href !== "string") return "";
    return href.startsWith("/") ? href.toLowerCase() : `/${href.toLowerCase()}`;
}

export function mergeToolCatalog(
    backendTools: ToolItem[],
    staticTools: ToolItem[]
): ToolItem[] {
    const result: ToolItem[] = [];
    const seenKeys = new Set<string>();

    if (Array.isArray(backendTools)) {
        for (const tool of backendTools) {
            if (!tool) continue;
            const key = getToolCanonicalKey(tool);
            if (key && !isHiddenOcrV2PublicHref(key) && !seenKeys.has(key)) {
                seenKeys.add(key);
                result.push(tool);
            }
        }
    }

    if (Array.isArray(staticTools)) {
        for (const tool of staticTools) {
            if (!tool) continue;
            const key = getToolCanonicalKey(tool);
            if (key && !isHiddenOcrV2PublicHref(key) && !seenKeys.has(key)) {
                seenKeys.add(key);
                result.push(tool);
            }
        }
    }

    return result;
}

export async function getTools(): Promise<ToolItem[]> {
    const staticNormalized = NAV_TOOLS_FALLBACK.map(normalizeTool).filter((t): t is ToolItem => t !== null);

    try {
        const tools = await fetchJson<any[]>("/site-content/tools", {
            next: { revalidate: 3600, tags: ["tools"] },
        });

        if (Array.isArray(tools) && tools.length > 0) {
            const backendNormalized = tools
                .filter((t) => t.isActive !== false && t.is_active !== false && t.IsActive !== false)
                .map(normalizeTool)
                .filter((t): t is ToolItem => t !== null);

            return mergeToolCatalog(backendNormalized, staticNormalized);
        }

        return staticNormalized;
    } catch (err) {
        console.warn("Failed to load tools from backend; using bundled static catalog:", err);
        return staticNormalized;
    }
}

export async function getToolBySlug(slug: string): Promise<ToolItem | undefined> {
    const cleanSlug = slug.startsWith("/") ? slug : `/${slug}`;
    const tools = await getTools();
    return tools.find((t) => t.href === cleanSlug);
}
