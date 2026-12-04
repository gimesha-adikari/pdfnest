import * as React from "react";
import Link from "next/link";
import clsx from "clsx";

/**
 * Press Room cards (spec §4). Props only; nothing here knows about the tool catalog.
 *
 * <Card>…</Card>                                        surface, 1px outline, 2px radius, p-6; `interactive` adds hover border ink
 * <MarginNote title="Privacy">Body</MarginNote>         left rule in primary, mono title
 * <ToolCardShell code="ORG-01" icon={<Merge size={22} />} title="Merge PDF" description="…"
 *                category="Organize" href="/merge-pdf" />
 *
 * Pairs: foreground / muted / primary on --surface (5.56 / 4.99 in Paper). Cards sit on --background, never on --container.
 */
export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
    /** Hover border goes to ink (150ms). */
    interactive?: boolean;
    as?: "div" | "section" | "article";
}

export function Card({ interactive, as: Tag = "div", className, children, ...rest }: CardProps) {
    return (
        <Tag
            {...(rest as React.HTMLAttributes<HTMLElement>)}
            className={clsx(
                "rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-6 text-[var(--foreground)]",
                interactive && "transition-colors duration-[var(--duration-sheet)] hover:border-[var(--ink)]",
                className,
            )}
        >
            {children}
        </Tag>
    );
}

export interface MarginNoteProps extends Omit<React.HTMLAttributes<HTMLElement>, "title"> {
    title: React.ReactNode;
}

export function MarginNote({ title, className, children, ...rest }: MarginNoteProps) {
    return (
        <aside
            {...rest}
            className={clsx(
                "rounded-[var(--radius-press)] border border-l-2 border-[var(--outline)] border-l-[var(--primary)] bg-[var(--surface)] p-6",
                className,
            )}
        >
            <h3 className="mb-2 font-mono text-[11px] font-medium uppercase leading-[15px] tracking-wider text-[var(--foreground)]">{title}</h3>
            <div className="text-[13px] leading-[19px] text-[var(--muted)]">{children}</div>
        </aside>
    );
}

export interface ToolCardShellProps extends Omit<React.HTMLAttributes<HTMLElement>, "title"> {
    /** Derived tool code such as ORG-01 (see lib/toolCodes.ts). */
    code?: string;
    /** 22px lucide icon, already coloured by the caller (primary or secondary). */
    icon?: React.ReactNode;
    title: React.ReactNode;
    description?: React.ReactNode;
    /** Category label for the footer row. */
    category?: React.ReactNode;
    /** When set the title becomes a stretched link covering the whole card. */
    href?: string;
    prefetch?: boolean;
    actionLabel?: string;
    /** Optional extra row (for example a Badge) between the description and the footer. */
    meta?: React.ReactNode;
    /** With `href`: the whole card is the anchor (the anchor contains the h3) instead of a stretched title link. */
    wrap?: boolean;
}

/** Folded-corner shell: 24px fold top-right (outline colour), mono code slot, footer row with category · OPEN →. */
export function ToolCardShell({ code, icon, title, description, category, href, prefetch, actionLabel = "OPEN →", meta, wrap, className, ...rest }: ToolCardShellProps) {
    const asAnchor = Boolean(href && wrap);
    const Root = (asAnchor ? Link : "article") as React.ElementType;
    const rootProps = asAnchor ? { href, prefetch } : {};
    return (
        <Root
            {...(rest as object)}
            {...rootProps}
            className={clsx(
                "group relative flex flex-col rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-6",
                "transition-colors duration-[var(--duration-sheet)] hover:border-[var(--ink)] focus-within:border-[var(--ink)]",
                "[clip-path:polygon(0_0,calc(100%-24px)_0,100%_24px,100%_100%,0_100%)]",
                className,
            )}
        >
            <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" className="pointer-events-none absolute right-0 top-0">
                <path d="M0 0 L24 24 L0 24 Z" fill="var(--outline)" fillOpacity="0.35" />
                <path d="M0.5 0 L23.5 23.5" stroke="var(--outline)" strokeWidth="1" fill="none" />
                <path d="M0.5 0 V23.5 H23.5" stroke="var(--outline)" strokeWidth="1" fill="none" />
            </svg>

            <div className="mb-4 flex items-start justify-between gap-4 pr-6">
                {code ? <span className="font-mono text-[11px] font-medium uppercase leading-[15px] tracking-[0.8px] tabular-nums text-[var(--muted)]">{code}</span> : <span />}
                {icon ? <span className="inline-flex shrink-0" aria-hidden="true">{icon}</span> : null}
            </div>

            <h3 className="font-display text-[22px] font-medium leading-7 tracking-[-0.25px] text-[var(--foreground)] transition-colors group-hover:text-[var(--primary)]">
                {href && !asAnchor ? (
                    <Link href={href} prefetch={prefetch} className="after:absolute after:inset-0 after:content-['']">
                        {title}
                    </Link>
                ) : (
                    title
                )}
            </h3>

            {description ? <p className="mt-2 flex-1 text-[13px] leading-[19px] text-[var(--muted)]">{description}</p> : <span className="flex-1" />}
            {meta ? <div className="mt-3">{meta}</div> : null}

            <div className="mt-6 flex items-center justify-between border-t border-[var(--outline)] pt-3 font-mono text-[11px] font-medium uppercase leading-[15px] tracking-[0.8px]">
                <span className="font-mono text-[var(--muted)]">{category}</span>
                <span className="font-mono text-[var(--primary)]" aria-hidden={href ? "true" : undefined}>{actionLabel}</span>
            </div>
        </Root>
    );
}
