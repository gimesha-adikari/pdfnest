import * as React from "react";
import clsx from "clsx";
import { ChevronDown } from "lucide-react";
import { controlClass } from "@/components/ui/Field";

/** Native select in the Press Room control look with a lucide chevron. Pair with <Field>. */
export type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement>;

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(function Select({ className, children, ...rest }, ref) {
    return (
        <span className="relative block">
            <select ref={ref} {...rest} className={clsx(controlClass, "appearance-none pr-9", className)}>
                {children}
            </select>
            <ChevronDown aria-hidden size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
        </span>
    );
});
