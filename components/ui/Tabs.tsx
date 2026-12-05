"use client";

import * as React from "react";
import clsx from "clsx";

/**
 * Filing-cabinet index tabs (spec §4 "Index tabs", §8 "Tabs"). Page-level filters.
 *
 * <Tabs ariaLabel="Tool categories" value={value} onValueChange={setValue} idBase="cat"
 *       tabs={[{ id: "all", label: "All" }, { id: "organize", label: "Organize", category: "organize" }]} />
 * <div role="tabpanel" id="cat-panel" aria-labelledby={`cat-tab-${value}`}>…</div>
 *
 * Semantics: tablist + tab buttons with aria-selected / aria-controls (`${idBase}-panel`) and roving tabindex:
 * only the selected tab is in the tab order; ArrowLeft/Right, Home and End move and select. The project has no other
 * roving-tabindex tabs, so this one sets the pattern. Labels are always visible; the per-category top rule is
 * decoration (3:1 against container checked in tests), never the only cue.
 * `kind="filter"` keeps the same look but exposes the tabs as a group of toggle buttons (aria-pressed, normal tab order, no
 * tabpanel): the semantics the /tools directory already shipped and tools-category.spec.ts asserts. `count` renders a
 * tabular-nums count after the label as an aria-hidden hint, so the accessible name stays the label.
 * Pairs: muted on container (inactive), foreground on surface (active).
 */
export type TabCategory = "organize" | "edit" | "convert" | "create" | "security" | "optimize" | "studio";

export interface TabItem {
    id: string;
    label: React.ReactNode;
    /** Per-category top rule colour (--cat-*). Omit for the "All" tab (ink). */
    category?: TabCategory;
    disabled?: boolean;
    /** Optional count shown after the label (aria-hidden; the accessible name stays the label). */
    count?: number;
}

export interface TabsProps {
    tabs: TabItem[];
    value: string;
    onValueChange: (id: string) => void;
    ariaLabel: string;
    /** Prefix for ids: tab = `${idBase}-tab-${id}`, panel = `${idBase}-panel`. */
    idBase?: string;
    className?: string;
    /** "tablist" (default): role=tablist with roving tabindex. "filter": toggle-button group (aria-pressed). */
    kind?: "tablist" | "filter";
}

const rule: Record<TabCategory, string> = {
    organize: "border-t-[var(--cat-organize)]",
    edit: "border-t-[var(--cat-edit)]",
    convert: "border-t-[var(--cat-convert)]",
    create: "border-t-[var(--cat-create)]",
    security: "border-t-[var(--cat-security)]",
    optimize: "border-t-[var(--cat-optimize)]",
    studio: "border-t-[var(--cat-studio)]",
};

export function Tabs({ tabs, value, onValueChange, ariaLabel, idBase = "tabs", className, kind = "tablist" }: TabsProps) {
    const isFilter = kind === "filter";
    const refs = React.useRef<Record<string, HTMLButtonElement | null>>({});
    const enabled = tabs.filter((t) => !t.disabled);
    const selectedId = tabs.some((t) => t.id === value && !t.disabled) ? value : enabled[0]?.id;

    const move = (from: string, delta: number | "first" | "last") => {
        const index = enabled.findIndex((t) => t.id === from);
        let next = index;
        if (delta === "first") next = 0;
        else if (delta === "last") next = enabled.length - 1;
        else next = (index + delta + enabled.length) % enabled.length;
        const target = enabled[next];
        if (!target) return;
        onValueChange(target.id);
        refs.current[target.id]?.focus();
    };

    return (
        <div
            role={isFilter ? "group" : "tablist"}
            aria-label={ariaLabel}
            className={clsx("flex flex-wrap items-end justify-center gap-1 border-b border-[var(--ink)]", className)}
        >
            {tabs.map((tab) => {
                const selected = tab.id === selectedId;
                return (
                    <button
                        key={tab.id}
                        ref={(node) => {
                            refs.current[tab.id] = node;
                        }}
                        type="button"
                        role={isFilter ? undefined : "tab"}
                        id={`${idBase}-tab-${tab.id}`}
                        aria-selected={isFilter ? undefined : selected}
                        aria-pressed={isFilter ? selected : undefined}
                        aria-controls={isFilter ? undefined : `${idBase}-panel`}
                        tabIndex={isFilter ? undefined : selected ? 0 : -1}
                        disabled={tab.disabled}
                        onClick={() => onValueChange(tab.id)}
                        onKeyDown={(event) => {
                            if (event.key === "ArrowRight") { event.preventDefault(); move(tab.id, 1); }
                            else if (event.key === "ArrowLeft") { event.preventDefault(); move(tab.id, -1); }
                            else if (event.key === "Home") { event.preventDefault(); move(tab.id, "first"); }
                            else if (event.key === "End") { event.preventDefault(); move(tab.id, "last"); }
                        }}
                        className={clsx(
                            "-mb-px rounded-t-[var(--radius-press)] border border-t-4 px-4 py-2 font-mono text-[11px] font-medium uppercase leading-[15px] tracking-[0.8px]",
                            "transition-colors duration-[var(--duration-stamp)]",
                            "disabled:cursor-not-allowed disabled:opacity-60",
                            selected
                                ? "border-[var(--ink)] border-b-[var(--surface)] bg-[var(--surface)] text-[var(--foreground)]"
                                : clsx("border-[var(--outline)] border-b-transparent bg-[var(--container)] text-[var(--muted)] hover:text-[var(--foreground)]", tab.category ? rule[tab.category] : "border-t-[var(--ink)]"),
                        )}
                    >
                        {tab.label}
                        {typeof tab.count === "number" ? <span aria-hidden="true" className="ml-2 tabular-nums opacity-80">{tab.count}</span> : null}
                    </button>
                );
            })}
        </div>
    );
}
