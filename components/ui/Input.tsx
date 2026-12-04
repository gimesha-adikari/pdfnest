import * as React from "react";
import clsx from "clsx";
import { controlClass } from "@/components/ui/Field";

/** Text input in the Press Room control look. Pair with <Field> for label, hint and error wiring. */
export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(function Input({ className, type = "text", ...rest }, ref) {
    return <input ref={ref} type={type} {...rest} className={clsx(controlClass, className)} />;
});
