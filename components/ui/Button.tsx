import * as React from "react";
import Link from "next/link";
import clsx from "clsx";

/**
 * Press Room button (spec §4 "Buttons", §8 "Button states").
 *
 * <Button>Create Account</Button>                      native <button type="button">
 * <Button variant="secondary" href="/tools">Browse</Button>   next/link anchor (same look, link semantics)
 * <Button loading>Merge</Button>                       label becomes "PRESSING…", aria-busy, not activatable
 * <Button variant="destructive" iconLeft={<Trash2 aria-hidden size={16} />}>Delete</Button>
 *
 * Variants: primary (vermilion stamp), secondary (outlined ink), ghost, destructive, link.
 * Colour pairs (checked in tests/unit/pressRoomPrimitives.test.ts): on-primary on primary, foreground on
 * background/surface/container, primary on background/surface, muted on container (disabled).
 * Never put the primary variant on --container: the stamp border is ink and carries the edge.
 */
export type ButtonVariant = "primary" | "secondary" | "ghost" | "destructive" | "link";
export type ButtonSize = "sm" | "md" | "lg";

type Common = {
    variant?: ButtonVariant;
    size?: ButtonSize;
    /** Shows the "pressing" state: disabled, aria-busy, roller strip, `loadingLabel` instead of the children. */
    loading?: boolean;
    /** Text shown while loading (spec: mono-sm "PRESSING…"). */
    loadingLabel?: string;
    iconLeft?: React.ReactNode;
    iconRight?: React.ReactNode;
    className?: string;
    children?: React.ReactNode;
};

type ButtonAsButton = Common &
    Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, keyof Common> & { href?: undefined };
type ButtonAsLink = Common &
    Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, keyof Common | "href"> & {
        href: string;
        disabled?: boolean;
        prefetch?: boolean;
    };

export type ButtonProps = ButtonAsButton | ButtonAsLink;

const base =
    "relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-[var(--radius-press)] " +
    "font-sans text-[14px] font-semibold leading-[18px] tracking-[0.2px] " +
    "transition-[transform,box-shadow,background-color,color,border-color] duration-[var(--duration-stamp)] ease-[var(--ease-stamp)]";

const sizes: Record<ButtonSize, string> = {
    sm: "min-h-9 px-4 py-2",
    md: "min-h-10 px-6 py-2",
    lg: "min-h-14 px-8 py-4",
};

const stamp = "border border-[var(--ink)] [box-shadow:var(--shadow-stamp)]";
const press =
    "hover:translate-x-px hover:translate-y-px hover:[box-shadow:var(--shadow-stamp-hover)] " +
    "active:translate-x-0.5 active:translate-y-0.5 active:[box-shadow:var(--shadow-stamp-active)]";

const variants: Record<ButtonVariant, string> = {
    primary: `${stamp} ${press} bg-[var(--primary)] text-[var(--on-primary)]`,
    secondary:
        "border border-[var(--ink)] bg-transparent text-[var(--foreground)] hover:bg-[var(--container)] " +
        "active:translate-x-px active:translate-y-px",
    ghost:
        "border border-transparent bg-transparent text-[var(--muted)] hover:bg-[var(--container)] hover:text-[var(--foreground)]",
    // Secondary with a primary border and text (primary on background/surface >= 4.5). Hover lifts to --surface,
    // never to --container (primary on container fails 4.5 in Paper).
    destructive:
        "border border-[var(--primary)] bg-transparent text-[var(--primary)] hover:bg-[var(--surface)] " +
        "active:translate-x-px active:translate-y-px",
    link:
        "min-h-0 rounded-none border-0 bg-transparent p-0 text-[var(--primary)] underline decoration-1 underline-offset-2 hover:text-[var(--foreground)]",
};

const disabledClass = "cursor-not-allowed border border-[var(--outline)] bg-[var(--container)] text-[var(--muted)]";

function buildClass(variant: ButtonVariant, size: ButtonSize, disabled: boolean, loading: boolean, extra?: string) {
    // Disabled replaces the variant look entirely (class order between two bg-* utilities is not reliable).
    // Loading keeps the variant look so the roller strip reads in the same colour, but cannot be pressed.
    const look = disabled
        ? variant === "link"
            ? "min-h-0 cursor-not-allowed rounded-none border-0 bg-transparent p-0 text-[var(--muted)] no-underline"
            : disabledClass
        : variants[variant];
    return clsx(
        base,
        variant !== "link" && sizes[size],
        look,
        loading && !disabled && "pointer-events-none cursor-progress overflow-hidden",
        extra,
    );
}

/**
 * Class string of a Button for a non-interactive visual (for example the "Select files" stamp inside the dropzone, where the
 * whole bed is one native file input). Render it on an aria-hidden element so no second control is exposed.
 */
export function buttonClassName(variant: ButtonVariant = "primary", size: ButtonSize = "md", className?: string): string {
    return buildClass(variant, size, false, false, className);
}

function Content({ props }: { props: Pick<Common, "loading" | "loadingLabel" | "iconLeft" | "iconRight" | "children"> }) {
    const { loading, loadingLabel = "PRESSING…", iconLeft, iconRight, children } = props;
    if (loading) {
        return (
            <>
                <span className="font-mono text-[11px] font-medium uppercase leading-[15px] tracking-[0.8px]">{loadingLabel}</span>
                {/* Indeterminate roller strip along the bottom edge (spec §8); static under reduced motion. */}
                <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -left-3 -right-3 bottom-0 h-0.5 bg-[repeating-linear-gradient(45deg,currentColor_0_2px,transparent_2px_6px)] opacity-60 motion-safe:animate-[roller_1s_linear_infinite]"
                />
            </>
        );
    }
    return (
        <>
            {iconLeft ? <span className="inline-flex shrink-0">{iconLeft}</span> : null}
            {children}
            {iconRight ? <span className="inline-flex shrink-0">{iconRight}</span> : null}
        </>
    );
}

export const Button = React.forwardRef<HTMLButtonElement | HTMLAnchorElement, ButtonProps>(function Button(props, ref) {
    const { variant = "primary", size = "md", loading = false, loadingLabel, iconLeft, iconRight, className, children } = props;
    const content = <Content props={{ loading, loadingLabel, iconLeft, iconRight, children }} />;

    if (typeof props.href === "string") {
        const {
            href, disabled, prefetch, onClick,
            variant: _v, size: _s, loading: _l, loadingLabel: _ll, iconLeft: _il, iconRight: _ir, className: _c, children: _ch,
            ...rest
        } = props as ButtonAsLink;
        void _v; void _s; void _l; void _ll; void _il; void _ir; void _c; void _ch;
        const inactive = Boolean(disabled) || loading;
        return (
            <Link
                ref={ref as React.Ref<HTMLAnchorElement>}
                href={href}
                prefetch={prefetch}
                {...rest}
                aria-disabled={inactive || undefined}
                aria-busy={loading || undefined}
                tabIndex={inactive ? -1 : rest.tabIndex}
                onClick={(event) => {
                    if (inactive) {
                        event.preventDefault();
                        return;
                    }
                    onClick?.(event);
                }}
                className={buildClass(variant, size, Boolean(disabled), loading, className)}
            >
                {content}
            </Link>
        );
    }

    const {
        disabled, type = "button", onClick,
        variant: _v, size: _s, loading: _l, loadingLabel: _ll, iconLeft: _il, iconRight: _ir, className: _c, children: _ch,
        ...rest
    } = props as ButtonAsButton;
    void _v; void _s; void _l; void _ll; void _il; void _ir; void _c; void _ch;
    const inactive = Boolean(disabled) || loading;
    return (
        <button
            ref={ref as React.Ref<HTMLButtonElement>}
            type={type}
            {...rest}
            disabled={inactive}
            aria-busy={loading || undefined}
            onClick={inactive ? undefined : onClick}
            className={buildClass(variant, size, Boolean(disabled), loading, className)}
        >
            {content}
        </button>
    );
});
