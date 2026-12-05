"use client";

import * as React from "react";
import clsx from "clsx";

/**
 * Press Room toggle (spec §8): 36x20 track, off = container + muted border, on = primary; knob = surface with a
 * 1px ink border; 100ms (instant under reduced motion via the global rule). `role="switch"` + aria-checked.
 *
 * <Switch checked={on} onCheckedChange={setOn} aria-label="Remember me" />
 */
export interface SwitchProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onChange" | "role"> {
    checked: boolean;
    onCheckedChange?: (checked: boolean) => void;
}

export const Switch = React.forwardRef<HTMLButtonElement, SwitchProps>(function Switch({ checked, onCheckedChange, disabled, className, onClick, ...rest }, ref) {
    return (
        <button
            ref={ref}
            type="button"
            role="switch"
            aria-checked={checked}
            disabled={disabled}
            {...rest}
            onClick={(event) => {
                onClick?.(event);
                if (!event.defaultPrevented && !disabled) onCheckedChange?.(!checked);
            }}
            className={clsx(
                "relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-[var(--radius-press)] border transition-colors duration-[var(--duration-stamp)]",
                checked ? "border-[var(--primary)] bg-[var(--primary)]" : "border-[var(--outline-strong)] bg-[var(--container)] hover:border-[var(--ink)]",
                "disabled:cursor-not-allowed disabled:border-[var(--outline)] disabled:bg-[var(--container)]",
                className,
            )}
        >
            <span
                aria-hidden="true"
                className={clsx(
                    "absolute top-px h-4 w-4 rounded-[var(--radius-press)] border border-[var(--ink)] bg-[var(--surface)] transition-[left] duration-[var(--duration-stamp)]",
                    checked ? "left-[17px]" : "left-px",
                )}
            />
        </button>
    );
});
