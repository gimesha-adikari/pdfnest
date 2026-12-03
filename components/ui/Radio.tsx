import * as React from "react";
import clsx from "clsx";

/**
 * Press Room radio: 16px round (round shapes are reserved for dots/avatars/radios), 1px muted border,
 * checked = primary ring with a primary dot. Native input underneath.
 *
 * <Radio name="mode" value="fast" label="Fast" />
 */
export interface RadioProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
    label?: React.ReactNode;
}

export const Radio = React.forwardRef<HTMLInputElement, RadioProps>(function Radio({ label, className, id, ...rest }, ref) {
    return (
        <label htmlFor={id} className={clsx("inline-flex items-start gap-2.5 text-[15px] leading-[22px] text-[var(--foreground)]", rest.disabled && "cursor-not-allowed text-[var(--muted)]", className)}>
            <input
                ref={ref}
                id={id}
                type="radio"
                {...rest}
                className={clsx(
                    "mt-[3px] h-4 w-4 shrink-0 cursor-pointer appearance-none rounded-full border border-[var(--outline-strong)] bg-[var(--surface)]",
                    "transition-colors duration-[var(--duration-stamp)] hover:border-[var(--ink)]",
                    "checked:border-[var(--primary)] checked:bg-[radial-gradient(circle,var(--primary)_0_4px,transparent_4.5px)]",
                    "disabled:cursor-not-allowed disabled:border-[var(--outline)] disabled:bg-[var(--container)]",
                )}
            />
            {label ? <span>{label}</span> : null}
        </label>
    );
});
