import * as React from "react";
import clsx from "clsx";
import { controlClass } from "@/components/ui/Field";

/** Multi-line text control in the Press Room control look. Pair with <Field>. */
export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea({ className, rows = 4, ...rest }, ref) {
    return <textarea ref={ref} rows={rows} {...rest} className={clsx(controlClass, "resize-y", className)} />;
});
