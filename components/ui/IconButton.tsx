import * as React from "react";
import clsx from "clsx";

/**
 * Icon-only button for toolbars, steppers and overlays (spec §4 icon button, §8 button states).
 *
 * <IconButton aria-label="Zoom in" icon={<ZoomIn size={16} aria-hidden="true" />} onClick={...} />
 * <IconButton aria-label="Bold" pressed={bold} icon={...} />      active toolbar tool (ink fill) and aria-pressed
 * <IconButton aria-label="Close" variant="secondary" size="sm" icon={...} />
 *
 * `aria-label` is required (the type enforces it). Sizes: sm 32px, md 36px (the spec's icon button). 2px radius.
 * States: ghost = muted icon, hover container + foreground + outline-strong border (3:1, stage 5a); secondary = 1px outline-strong border (3:1), hover ink border;
 * pressed = ink fill with background-coloured icon (background on foreground 15:1 / 14:1); focus-visible = 2px ink outline,
 * 2px offset (3:1); disabled = muted on container, flat outline border, not-allowed. Tokens only.
 * `pressed` adds aria-pressed only when it is a boolean; leave it undefined for plain action buttons.
 */
export type IconButtonVariant = "ghost" | "secondary";
export type IconButtonSize = "sm" | "md";

export interface IconButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "aria-label" | "children" | "type"> {
    "aria-label": string;
    icon: React.ReactNode;
    variant?: IconButtonVariant;
    size?: IconButtonSize;
    /** Active/selected toolbar tool. Boolean adds aria-pressed; undefined adds nothing. */
    pressed?: boolean;
    type?: "button" | "submit" | "reset";
}

const sizes: Record<IconButtonSize, string> = { sm: "h-8 w-8", md: "h-9 w-9" };

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
    { icon, variant = "ghost", size = "md", pressed, type = "button", className, ...rest },
    ref,
) {
    return (
        <button
            ref={ref}
            type={type}
            aria-pressed={typeof pressed === "boolean" ? pressed : undefined}
            data-pressed={pressed ? "true" : undefined}
            {...rest}
            className={clsx(
                "inline-flex shrink-0 items-center justify-center rounded-[var(--radius-press)] border",
                "transition-colors duration-[var(--duration-stamp)]",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]",
                "disabled:cursor-not-allowed disabled:border-[var(--outline)] disabled:bg-[var(--container)] disabled:text-[var(--muted)]",
                sizes[size],
                pressed
                    ? "border-[var(--ink)] bg-[var(--foreground)] text-[var(--background)]"
                    : variant === "secondary"
                        ? "border-[var(--outline-strong)] bg-transparent text-[var(--foreground)] enabled:hover:border-[var(--ink)] enabled:hover:bg-[var(--container)]"
                        : "border-transparent bg-transparent text-[var(--muted)] enabled:hover:border-[var(--outline-strong)] enabled:hover:bg-[var(--container)] enabled:hover:text-[var(--foreground)]",
                className,
            )}
        >
            {icon}
        </button>
    );
});
