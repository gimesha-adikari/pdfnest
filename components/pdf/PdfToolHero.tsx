"use client";

import React from "react";
import { usePathname } from "next/navigation";
import type { LucideProps } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { getToolCode, TOOL_CATEGORY_LABEL } from "@/lib/toolCodes";
import { NAV_TOOLS_FALLBACK } from "@/lib/toolsData";

type LucideIcon = React.ComponentType<LucideProps>;

interface PdfToolHeroProps {
    title: string;
    description: string;
    icon?: LucideIcon | React.ReactNode;
}

/** Tool route segment for "/merge-pdf", "/merge-pdf/workspace" and "/merge-pdf/download". */
function toolHrefFromPath(pathname: string | null): string | null {
    const segment = pathname?.split("/").filter(Boolean)[0];
    return segment ? `/${segment}` : null;
}

/**
 * Tool page header (spec §4, §8): a tilted stamp with the derived tool code and category ("ORG-01 · ORGANIZE", from
 * lib/toolCodes.ts and the catalog, omitted for tools outside the catalog), the title in the display face, the lede, and the
 * icon in a 48px tile. Used by the upload page and by the tool workspaces. `data-tool-hero` is the stable test hook.
 */
export default function PdfToolHero({
    title,
    description,
    icon,
}: PdfToolHeroProps) {
    const pathname = usePathname();
    const href = toolHrefFromPath(pathname);
    const code = href ? getToolCode(href) : undefined;
    const category = href ? NAV_TOOLS_FALLBACK.find((tool) => tool.href === href)?.category : undefined;

    let iconNode: React.ReactNode = null;

    if (!icon) {
        iconNode = null;
    } else if (React.isValidElement(icon)) {
        iconNode = icon;
    } else {
        const IconComponent = icon as LucideIcon;
        iconNode = (
            <IconComponent
                size={24}
                strokeWidth={1.75}
                className="text-[var(--primary)]"
            />
        );
    }

    return (
        <div data-tool-hero className="mb-8 max-w-3xl">
            {code && category ? (
                <Badge variant="stamp" data-tool-stamp className="mb-5">
                    {code} · {TOOL_CATEGORY_LABEL[category]}
                </Badge>
            ) : null}

            <div className="flex items-start gap-4">
                {iconNode && (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-press)] border border-[var(--ink)] bg-[var(--surface)] text-[var(--primary)]">
                        {iconNode}
                    </div>
                )}

                <div className="min-w-0">
                    <h1 className="font-display text-[30px] font-medium leading-[34px] tracking-[-0.5px] text-[var(--foreground)] [text-wrap:balance] sm:text-[44px] sm:leading-[48px] sm:tracking-[-0.75px]">{title}</h1>

                    <p className="mt-3 max-w-2xl text-[15px] leading-[22px] text-[var(--muted)] [text-wrap:pretty] sm:text-[17px] sm:leading-[26px]">
                        {description}
                    </p>
                </div>
            </div>
        </div>
    );
}
