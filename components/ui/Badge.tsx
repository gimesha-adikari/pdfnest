import * as React from "react";
import clsx from "clsx";
import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";

/**
 * Press Room badge (spec §8 "Semantic badges / chips"). No pills: 2px radius, mono-sm uppercase,
 * 11px floor. Dots and avatars (StatusDot) are the only round things.
 *
 * <Badge>Beta</Badge>                          neutral
 * <Badge variant="success">Done</Badge>        1px status border, status colour at 10% over surface, TEXT = ink,
 *                                              14px icon in the status colour (an error always carries icon + label)
 * <Badge variant="accent">New</Badge>          primary border and text on surface (NEW markers)
 * <Badge variant="code">ORG-01</Badge>         mono code slot (tool codes)
 * <Badge variant="stamp">Free</Badge>          tilted stamp (-4deg, static: nothing animates, so reduced motion is respected)
 *
 * Pairs: foreground on --{status}-subtle over surface (>= 11:1), muted on container (neutral), muted on surface (code),
 * --primary / --success / --secondary text on --background (stamp, >= 4.5), --primary on --surface (accent). Warning never uses amber as text.
 */
export type BadgeVariant = "neutral" | "accent" | "success" | "warning" | "error" | "info" | "code" | "stamp";
export type StampTone = "primary" | "success" | "info" | "warning";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
    variant?: BadgeVariant;
    /** Stamp only: border/text colour. Warning stamps keep ink text (amber is never text). */
    tone?: StampTone;
    /** Replace the default semantic icon, or pass `null` to hide it (semantic variants only). */
    icon?: React.ReactNode | null;
}

const mono = "inline-flex items-center gap-1 font-mono font-medium uppercase";
const small = "px-1.5 py-0.5 text-[11px] leading-[15px] tracking-[0.8px] rounded-[var(--radius-press)] border";

const semantic: Record<"success" | "warning" | "error" | "info", { box: string; iconClass: string; Icon: React.ComponentType<{ size?: number; className?: string; "aria-hidden"?: boolean }> }> = {
    success: { box: "border-[var(--success)] bg-[var(--success-subtle)]", iconClass: "text-[var(--success)]", Icon: CheckCircle2 },
    warning: { box: "border-[var(--warning)] bg-[var(--warning-subtle)]", iconClass: "text-[var(--warning)]", Icon: AlertTriangle },
    error: { box: "border-[var(--error)] bg-[var(--error-subtle)]", iconClass: "text-[var(--error)]", Icon: XCircle },
    info: { box: "border-[var(--info)] bg-[var(--info-subtle)]", iconClass: "text-[var(--info)]", Icon: Info },
};

const stampTone: Record<StampTone, string> = {
    primary: "border-[var(--primary)] text-[var(--primary)]",
    success: "border-[var(--success)] text-[var(--success)]",
    info: "border-[var(--info)] text-[var(--info)]",
    warning: "border-[var(--warning)] text-[var(--foreground)]",
};

export function Badge({ variant = "neutral", tone = "primary", icon, className, children, ...rest }: BadgeProps) {
    if (variant === "stamp") {
        return (
            <span
                {...rest}
                className={clsx(
                    "inline-block -rotate-[4deg] rounded-[var(--radius-press)] border-2 bg-[var(--background)] px-3 py-1",
                    "font-mono text-[13px] font-medium uppercase leading-[18px] tracking-[0.1em]",
                    stampTone[tone],
                    className,
                )}
            >
                {children}
            </span>
        );
    }

    if (variant === "success" || variant === "warning" || variant === "error" || variant === "info") {
        const { box, iconClass, Icon } = semantic[variant];
        return (
            <span {...rest} className={clsx(mono, small, "text-[var(--foreground)]", box, className)}>
                {icon === null ? null : (
                    <span className={clsx("inline-flex shrink-0", iconClass)}>{icon ?? <Icon size={14} aria-hidden />}</span>
                )}
                {children}
            </span>
        );
    }

    return (
        <span
            {...rest}
            className={clsx(
                mono,
                small,
                variant === "code" && "border-[var(--outline)] bg-[var(--surface)] text-[var(--muted)] tabular-nums",
                variant === "accent" && "border-[var(--primary)] bg-[var(--surface)] text-[var(--primary)]",
                variant === "neutral" && "border-[var(--outline)] bg-[var(--container)] text-[var(--muted)]",
                className,
            )}
        >
            {children}
        </span>
    );
}

/** Round status dot (the one place a fully rounded shape is allowed). Decorative: pair it with a text label. */
export function StatusDot({ tone = "neutral", className }: { tone?: "neutral" | "success" | "warning" | "error" | "info"; className?: string }) {
    const colour = { neutral: "bg-[var(--muted)]", success: "bg-[var(--success)]", warning: "bg-[var(--warning)]", error: "bg-[var(--error)]", info: "bg-[var(--info)]" }[tone];
    return <span aria-hidden="true" className={clsx("inline-block h-2 w-2 rounded-full", colour, className)} />;
}
