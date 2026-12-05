import * as React from "react";
import clsx from "clsx";
import { AlertCircle } from "lucide-react";

/**
 * Label / FieldHint / FieldError helpers and the shared control look (spec §8 "Inputs, selects").
 *
 * <Field id="email" label="Email" hint="We never share it." error={error}>
 *   <Input type="email" />            Field injects id, aria-describedby and aria-invalid into its single child
 * </Field>
 *
 * Controls: surface bg, 2px radius, border --muted at rest (3:1 against surface/background, WCAG 1.4.11),
 * ink on hover, ink border + the global 2px ink focus outline on focus-visible, placeholder --muted.
 * Error: primary border + icon + mono-sm message (vermilion is the error colour, so icon + text always appear).
 * Disabled: container bg, muted text, outline border, not-allowed.
 * The header search keeps its --outline border and is not built from this class.
 */
export const controlClass =
    "w-full rounded-[var(--radius-press)] border border-[var(--outline-strong)] bg-[var(--surface)] px-3 py-2 " +
    "text-[15px] leading-[22px] text-[var(--foreground)] placeholder:text-[var(--muted)] " +
    "transition-colors duration-[var(--duration-stamp)] hover:border-[var(--ink)] focus-visible:border-[var(--ink)] " +
    "disabled:cursor-not-allowed disabled:border-[var(--outline)] disabled:bg-[var(--container)] disabled:text-[var(--muted)] disabled:hover:border-[var(--outline)] " +
    "aria-[invalid=true]:border-[var(--primary)]";

export function Label({ className, children, ...rest }: React.LabelHTMLAttributes<HTMLLabelElement>) {
    return (
        <label {...rest} className={clsx("mb-1.5 block text-[14px] font-semibold leading-[18px] tracking-[0.2px] text-[var(--foreground)]", className)}>
            {children}
        </label>
    );
}

export function FieldHint({ className, children, ...rest }: React.HTMLAttributes<HTMLParagraphElement>) {
    return (
        <p {...rest} className={clsx("mt-1.5 text-[13px] leading-[19px] text-[var(--muted)]", className)}>
            {children}
        </p>
    );
}

export function FieldError({ className, children, ...rest }: React.HTMLAttributes<HTMLParagraphElement>) {
    if (!children) return null;
    return (
        <p
            role="alert"
            {...rest}
            className={clsx("mt-1.5 flex items-start gap-1.5 font-mono text-[11px] font-medium uppercase leading-[15px] tracking-[0.8px] text-[var(--primary)]", className)}
        >
            <AlertCircle size={14} aria-hidden className="mt-px shrink-0" />
            <span>{children}</span>
        </p>
    );
}

export interface FieldProps {
    id: string;
    label: React.ReactNode;
    hint?: React.ReactNode;
    error?: React.ReactNode;
    className?: string;
    /** Exactly one control element (Input, Textarea, Select). */
    children: React.ReactElement<{ id?: string; "aria-describedby"?: string; "aria-invalid"?: React.AriaAttributes["aria-invalid"] }>;
}

export function Field({ id, label, hint, error, className, children }: FieldProps) {
    const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(" ") || undefined;
    return (
        <div className={className}>
            <Label htmlFor={id}>{label}</Label>
            {React.cloneElement(children, { id, "aria-describedby": describedBy, "aria-invalid": error ? true : undefined })}
            {hint ? <FieldHint id={`${id}-hint`}>{hint}</FieldHint> : null}
            <FieldError id={`${id}-error`}>{error}</FieldError>
        </div>
    );
}
