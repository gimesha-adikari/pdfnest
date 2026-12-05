import * as React from "react";
import clsx from "clsx";
import { Check } from "lucide-react";

/**
 * Press Room checkbox (spec §8): 16px, 2px radius, 1px muted border; checked = primary fill + on-primary tick.
 * Native input underneath, so keyboard, forms and labels behave natively.
 *
 * <Checkbox id="terms" label="I agree" />
 *
 * File name is CheckboxField.tsx because components/ui/checkbox.tsx (legacy indigo checkbox, migrated in stage 4)
 * would collide on case-insensitive file systems.
 */
export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
    label?: React.ReactNode;
    /** Marks the field invalid (primary border); describe the error with <FieldError>. */
    invalid?: boolean;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox({ label, invalid, className, id, ...rest }, ref) {
    return (
        <label htmlFor={id} className={clsx("inline-flex items-start gap-2.5 text-[15px] leading-[22px] text-[var(--foreground)]", rest.disabled && "cursor-not-allowed text-[var(--muted)]", className)}>
            <span className="relative mt-[3px] inline-flex h-4 w-4 shrink-0">
                <input
                    ref={ref}
                    id={id}
                    type="checkbox"
                    aria-invalid={invalid || undefined}
                    {...rest}
                    className={clsx(
                        "peer h-4 w-4 cursor-pointer appearance-none rounded-[var(--radius-press)] border border-[var(--outline-strong)] bg-[var(--surface)]",
                        "transition-colors duration-[var(--duration-stamp)] hover:border-[var(--ink)]",
                        "checked:border-[var(--primary)] checked:bg-[var(--primary)]",
                        "disabled:cursor-not-allowed disabled:border-[var(--outline)] disabled:bg-[var(--container)]",
                        "aria-[invalid=true]:border-[var(--primary)]",
                    )}
                />
                <Check aria-hidden size={12} strokeWidth={3} className="pointer-events-none absolute left-0.5 top-0.5 hidden text-[var(--on-primary)] peer-checked:block" />
            </span>
            {label ? <span>{label}</span> : null}
        </label>
    );
});
