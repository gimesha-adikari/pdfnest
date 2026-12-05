import * as React from "react";
import clsx from "clsx";

/**
 * Selectable toggle tile (spec §8 Tabs/selection rules): a native button for option choices such as compression level,
 * crop mode or redaction mode.
 *
 * <Tile selected={level === "low"} onClick={...}>Low</Tile>
 * <Tile selected badge="Pg 3">…</Tile>                 mono badge slot (top-right)
 * <Tile selected toggle={false}>…</Tile>               visuals only, no aria-pressed (for call sites that already expose
 *                                                      their state another way, so no aria is added)
 *
 * States: idle = outline-strong border (3:1) on surface; hover = ink border; selected = 2px primary ring + primary border
 * (primary vs surface 4.99 / 6.00, >= 3:1); focus-visible = 2px ink outline, 2px offset; disabled = container fill, muted
 * text (4.62 / 5.08), flat outline border. Text is always foreground or muted, never primary (primary on container fails).
 * Radius 2px via --radius-press.
 */
export interface TileProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "type"> {
    selected?: boolean;
    /** Mono badge shown top-right, for example a page number or "Recommended". */
    badge?: React.ReactNode;
    /** Expose `selected` as aria-pressed (default). Pass false when the call site must not gain an aria attribute. */
    toggle?: boolean;
    type?: "button" | "submit" | "reset";
}

export const Tile = React.forwardRef<HTMLButtonElement, TileProps>(function Tile(
    { selected = false, badge, toggle = true, type = "button", className, children, ...rest },
    ref,
) {
    return (
        <button
            ref={ref}
            type={type}
            aria-pressed={toggle ? selected : undefined}
            data-selected={selected ? "true" : "false"}
            {...rest}
            className={clsx(
                "relative flex flex-col rounded-[var(--radius-press)] border p-4 text-left text-[var(--foreground)]",
                "transition-colors duration-[var(--duration-stamp)]",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]",
                "disabled:cursor-not-allowed disabled:border-[var(--outline)] disabled:bg-[var(--container)] disabled:text-[var(--muted)]",
                selected
                    ? "border-[var(--primary)] bg-[var(--surface)] ring-2 ring-[var(--primary)]"
                    : "border-[var(--outline-strong)] bg-[var(--surface)] enabled:hover:border-[var(--ink)]",
                className,
            )}
        >
            {badge ? (
                <span className="absolute right-2 top-2 border border-[var(--outline)] bg-[var(--container)] px-1.5 font-mono text-[11px] font-medium uppercase leading-[15px] tracking-[0.8px] tabular-nums text-[var(--foreground)] rounded-[var(--radius-press)]">
                    {badge}
                </span>
            ) : null}
            {children}
        </button>
    );
});
