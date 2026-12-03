"use client";

/**
 * Resolves a CMS iconName string (e.g. "Scissors") to a Lucide React icon
 * component. Only icons actually used across PDF tools are included — no
 * dynamic imports or eval are used. Unknown names fall back to FileText.
 */

import {
    FileText,
    ImageDown,
    FileMinus,
    Layers,
    GitCompare,
    Eraser,
    PanelTop,
    Scaling,
    FileOutput,
    Scissors,
    Merge,
    Minimize2,
    RotateCw,
    Lock,
    Unlock,
    FileImage,
    FileCode,
    FileSearch,
    FileDown,
    Globe,
    Pen,
    Highlighter,
    Underline,
    Strikethrough,
    Trash2,
    Copy,
    AlignJustify,
    PlusSquare,
    Crop,
    Type,
    Hash,
    Stamp,
    ScanSearch,
    ScanText,
    Wrench,
    FileSpreadsheet,
    Presentation,
    FileType,
    Download,
    GitBranch,
    type LucideProps,
} from "lucide-react";
import { createElement, type FC } from "react";

type LucideIcon = FC<LucideProps>;

const ICON_MAP: Record<string, LucideIcon> = {
    FileText,
    ImageDown,
    FileMinus,
    Layers,
    GitCompare,
    Eraser,
    PanelTop,
    Scaling,
    FileOutput,
    Scissors,
    Merge,
    Minimize2,
    RotateCw,
    Lock,
    Unlock,
    FileImage,
    FileCode,
    FileSearch,
    FileDown,
    Globe,
    Pen,
    Highlighter,
    Underline,
    Strikethrough,
    Trash2,
    Copy,
    AlignJustify,
    PlusSquare,
    Crop,
    Type,
    Hash,
    Stamp,
    ScanSearch,
    ScanText,
    Wrench,
    FileSpreadsheet,
    Presentation,
    FileType,
    Download,
    GitBranch,
};

/**
 * Returns the Lucide icon component for a given icon name string.
 * Falls back to FileText for unknown names.
 */
export function resolveIcon(iconName: string | undefined | null): LucideIcon {
    if (!iconName || typeof iconName !== "string") return FileText;
    return ICON_MAP[iconName] ?? FileText;
}

/**
 * Fallback icon per tool category, used when a tool has no specific icon
 * (the catalog default for iconName is the generic "FileText").
 */
const CATEGORY_ICON: Record<string, string> = {
    organize: "Merge",
    edit: "Pen",
    convert: "FileDown",
    create: "PlusSquare",
    security: "Lock",
    optimize: "Minimize2",
    studio: "Wrench",
};

/** True when `name` is an icon this resolver can render. */
export function isKnownIconName(name: unknown): name is string {
    return typeof name === "string" && Object.prototype.hasOwnProperty.call(ICON_MAP, name);
}

/** Tool icon: the tool's own iconName, else its category icon, else FileText. */
export function resolveToolIcon(iconName: string | undefined | null, category?: string | null): LucideIcon {
    if (iconName && iconName !== "FileText" && ICON_MAP[iconName]) return ICON_MAP[iconName];
    const categoryIcon = category ? CATEGORY_ICON[category.toLowerCase()] : undefined;
    return (categoryIcon && ICON_MAP[categoryIcon]) || FileText;
}

/** Renders the tool icon element (avoids creating a component during render). */
export function renderToolIcon(
    iconName: string | undefined | null,
    category: string | null | undefined,
    props: LucideProps,
) {
    return createElement(resolveToolIcon(iconName, category), props);
}

export type { LucideIcon };
