import type { ToolCategory } from "@/lib/toolsData";

/**
 * ONE icon-colour rule for the whole product (resolves spec §5.1 issue 2): an icon is drawn in its category's --cat-* colour.
 * Home cards, directory cards, the tool hero tile and the header menu all use this map. Icons are decorative (aria-hidden next
 * to a text label), so they only need 3:1 against --surface: every --cat-* passes in both themes
 * (tests/unit/pressRoomShellContrast.test.ts). Class names are written out in full so Tailwind can see them.
 */
export const CATEGORY_ICON_CLASS: Record<ToolCategory, string> = {
    organize: "text-[var(--cat-organize)]",
    edit: "text-[var(--cat-edit)]",
    convert: "text-[var(--cat-convert)]",
    create: "text-[var(--cat-create)]",
    security: "text-[var(--cat-security)]",
    optimize: "text-[var(--cat-optimize)]",
    studio: "text-[var(--cat-studio)]",
};

/** Fallback for tools outside the catalog (CMS-only entries). */
export const DEFAULT_ICON_CLASS = "text-[var(--primary)]";

export function categoryIconClass(category: string | undefined | null): string {
    return (category && (CATEGORY_ICON_CLASS as Record<string, string>)[category]) || DEFAULT_ICON_CLASS;
}
