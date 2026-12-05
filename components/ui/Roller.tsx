import * as React from "react";
import clsx from "clsx";

/**
 * Processing roller (spec §8 "Processing roller (progress)"). The Press Room progress bar.
 *
 * <Roller value={42} label="Pressing" detail="3.2 MB" />        determinate: "PRESSING · 42%", fill width = value
 * <Roller label="Pressing" />                                    indeterminate: full fill, hatch scrolls at 1s linear
 * <Roller value={100} state="complete" label="Done" />
 * <Roller value={30} state="failed" label="Failed" />           hatch removed (fill stays primary); the caller shows the error note
 *
 * Track 16px, container fill, 1px ink border, 2px radius. Fill = primary (4.14 / 5.45 against container, >= 3:1), 2px ink
 * leading edge (the "roller" line) and a 45deg hatch of ink at 15%. Label is mono-sm uppercase (tabular-nums) above the
 * track, with an optional muted detail on the right. role=progressbar: aria-valuemin/max always, aria-valuenow only when
 * determinate (indeterminate bars omit it, per WAI-ARIA). Reduced motion: no scrolling hatch, the width jumps.
 */
export type RollerState = "active" | "complete" | "failed";

export interface RollerProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
    /** 0-100. Omit for an indeterminate roller. Values are clamped and rounded. */
    value?: number;
    /** Mono label before the percentage, e.g. "Pressing". Shown uppercase. */
    label?: string;
    /** Muted text on the right (elapsed time, size). */
    detail?: React.ReactNode;
    state?: RollerState;
}

export function clampPercent(value: number): number {
    if (!Number.isFinite(value)) return 0;
    return Math.min(100, Math.max(0, Math.round(value)));
}

const mono = "font-mono text-[11px] font-medium uppercase leading-[15px] tracking-[0.8px] tabular-nums";

export function Roller({ value, label = "Pressing", detail, state = "active", className, id, ...rest }: RollerProps) {
    const autoId = React.useId();
    const labelId = `${id ?? autoId}-label`;
    const determinate = typeof value === "number";
    const percent = determinate ? clampPercent(value) : undefined;
    const text = determinate ? `${label} · ${percent}%` : label;

    return (
        <div {...rest} id={id} data-roller-state={state} className={clsx("w-full", className)}>
            <div className="mb-1 flex items-baseline justify-between gap-3">
                <span id={labelId} className={clsx(mono, "text-[var(--foreground)]")}>{text}</span>
                {detail ? <span className={clsx(mono, "text-[var(--muted)]")}>{detail}</span> : null}
            </div>
            <div
                role="progressbar"
                aria-labelledby={labelId}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percent}
                className="relative h-4 w-full overflow-hidden rounded-[var(--radius-press)] border border-[var(--ink)] bg-[var(--container)]"
            >
                <div
                    data-roller-fill
                    className="relative h-full overflow-hidden border-r-2 border-[var(--ink)] bg-[var(--primary)] motion-safe:transition-[width] motion-safe:duration-150 motion-safe:ease-linear"
                    style={{ width: determinate ? `${percent}%` : "100%" }}
                >
                    {state !== "failed" ? (
                        <span
                            aria-hidden="true"
                            className={clsx(
                                "absolute inset-y-0 -left-3 -right-3 [background-image:repeating-linear-gradient(45deg,color-mix(in_srgb,var(--ink)_15%,transparent)_0_2px,transparent_2px_6px)]",
                                !determinate && "motion-safe:animate-[roller_1s_linear_infinite]",
                            )}
                        />
                    ) : null}
                </div>
            </div>
        </div>
    );
}

/**
 * Visual-only roller bar (no role, no label): for call sites that already expose their own progressbar wrapper, label and
 * aria-value attributes and must keep them unchanged. Same track, fill, edge and hatch as <Roller>.
 */
export function RollerBar({ value, state = "active" }: { value?: number; state?: RollerState }) {
    const determinate = typeof value === "number";
    const percent = determinate ? clampPercent(value) : undefined;
    return (
        <div aria-hidden="true" className="relative h-4 w-full overflow-hidden rounded-[var(--radius-press)] border border-[var(--ink)] bg-[var(--container)]">
            <div
                data-roller-fill
                className="relative h-full overflow-hidden border-r-2 border-[var(--ink)] bg-[var(--primary)] motion-safe:transition-[width] motion-safe:duration-150 motion-safe:ease-linear"
                style={{ width: determinate ? `${percent}%` : "100%" }}
            >
                {state !== "failed" ? (
                    <span
                        className={clsx(
                            "absolute inset-y-0 -left-3 -right-3 [background-image:repeating-linear-gradient(45deg,color-mix(in_srgb,var(--ink)_15%,transparent)_0_2px,transparent_2px_6px)]",
                            !determinate && "motion-safe:animate-[roller_1s_linear_infinite]",
                        )}
                    />
                ) : null}
            </div>
        </div>
    );
}
